import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  calculateLocalPrayerTimes,
  findNextPrayer,
  type PrayerScheduleResult,
} from '@/lib/prayer/provider';
import type { PrayerPreferences, PrayerTimeCache } from '@/types/database';
import { getLocalDateString } from '@/lib/dates/timezone';

export const getPrayerPreferences = cache(
  async (
    supabase: SupabaseClient,
    userId: string
  ): Promise<PrayerPreferences | null> => {
    const { data } = await supabase
      .from('prayer_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    return data as PrayerPreferences | null;
  }
);

export const getPrayerScheduleForDate = cache(
  async (
    supabase: SupabaseClient,
    userId: string,
    dateStr?: string
  ): Promise<PrayerScheduleResult> => {
    const prefs = await getPrayerPreferences(supabase, userId);

    if (!prefs || prefs.latitude === null || prefs.longitude === null) {
      return {
        configured: false,
        schedule: null,
        nextPrayer: null,
        isStale: false,
        lastUpdatedAt: null,
        statusNote:
          'Lokasi waktu salat belum diatur. Atur lokasi secara manual di Pengaturan.',
      };
    }

    const targetDate = dateStr ?? getLocalDateString(prefs.timezone);

    const { data: cached } = await supabase
      .from('prayer_time_cache')
      .select('*')
      .eq('user_id', userId)
      .eq('cache_date', targetDate)
      .eq('calculation_method', prefs.calculation_method)
      .maybeSingle();

    const cacheRow = cached as PrayerTimeCache | null;

    try {
      const computed = calculateLocalPrayerTimes({
        dateStr: targetDate,
        latitude: Number(prefs.latitude),
        longitude: Number(prefs.longitude),
        method: prefs.calculation_method,
        madhab: prefs.madhab,
        timezone: prefs.timezone,
      });

      const cacheMatches =
        cacheRow &&
        !cacheRow.is_stale &&
        Number(cacheRow.latitude) === Number(prefs.latitude) &&
        Number(cacheRow.longitude) === Number(prefs.longitude) &&
        cacheRow.timezone === prefs.timezone &&
        cacheRow.subuh.slice(0, 5) === computed.subuh &&
        cacheRow.zuhur.slice(0, 5) === computed.zuhur &&
        cacheRow.asar.slice(0, 5) === computed.asar &&
        cacheRow.magrib.slice(0, 5) === computed.magrib &&
        cacheRow.isya.slice(0, 5) === computed.isya;

      const nowIso = cacheRow?.fetched_at ?? new Date().toISOString();

      // Hanya tulis ke database jika cache belum ada atau parameter berubah
      if (!cacheMatches) {
        const updatedIso = new Date().toISOString();
        await supabase.from('prayer_time_cache').upsert(
          {
            user_id: userId,
            cache_date: targetDate,
            latitude: prefs.latitude,
            longitude: prefs.longitude,
            calculation_method: prefs.calculation_method,
            timezone: prefs.timezone,
            subuh: `${computed.subuh}:00`,
            zuhur: `${computed.zuhur}:00`,
            asar: `${computed.asar}:00`,
            magrib: `${computed.magrib}:00`,
            isya: `${computed.isya}:00`,
            provider_source: computed.providerSource,
            fetched_at: updatedIso,
            is_stale: false,
          },
          { onConflict: 'user_id,cache_date,calculation_method' }
        );
      }

      const todayStr = getLocalDateString(prefs.timezone);
      const nextPrayer =
        targetDate === todayStr ? findNextPrayer(computed.items, prefs.timezone) : null;

      return {
        configured: true,
        schedule: computed,
        nextPrayer,
        isStale: false,
        lastUpdatedAt: nowIso,
        statusNote: null,
      };
    } catch {
      if (!cacheRow) {
        return {
          configured: true,
          schedule: null,
          nextPrayer: null,
          isStale: true,
          lastUpdatedAt: null,
          statusNote:
            'Gagal menghitung jadwal salat dan data cache belum tersedia.',
        };
      }

      const items = [
        { name: 'Subuh' as const, time: cacheRow.subuh.slice(0, 5) },
        { name: 'Zuhur' as const, time: cacheRow.zuhur.slice(0, 5) },
        { name: 'Asar' as const, time: cacheRow.asar.slice(0, 5) },
        { name: 'Magrib' as const, time: cacheRow.magrib.slice(0, 5) },
        { name: 'Isya' as const, time: cacheRow.isya.slice(0, 5) },
      ];

      return {
        configured: true,
        schedule: {
          date: targetDate,
          timezone: cacheRow.timezone,
          subuh: items[0]!.time,
          zuhur: items[1]!.time,
          asar: items[2]!.time,
          magrib: items[3]!.time,
          isya: items[4]!.time,
          items,
          providerSource: cacheRow.provider_source,
        },
        nextPrayer: findNextPrayer(items, prefs.timezone),
        isStale: true,
        lastUpdatedAt: cacheRow.fetched_at,
        statusNote:
          'Menampilkan data jadwal tersimpan (cache) karena pembaruan gagal.',
      };
    }
  }
);
