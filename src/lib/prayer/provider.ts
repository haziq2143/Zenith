import { Coordinates, PrayerTimes } from 'adhan';
import { resolveCalculationParameters } from './methods';
import type { PrayerCalculationMethod, PrayerMadhab } from '@/types/database';
import { getLocalTimeString } from '@/lib/dates/timezone';

export type PrayerName = 'Subuh' | 'Zuhur' | 'Asar' | 'Magrib' | 'Isya';

export interface PrayerScheduleItem {
  name: PrayerName;
  time: string; // HH:MM dalam zona waktu pengguna
}

export interface ComputedPrayerSchedule {
  date: string;
  timezone: string;
  subuh: string;
  zuhur: string;
  asar: string;
  magrib: string;
  isya: string;
  items: PrayerScheduleItem[];
  providerSource: string;
}

export interface PrayerScheduleResult {
  configured: boolean;
  schedule: ComputedPrayerSchedule | null;
  nextPrayer: PrayerScheduleItem | null;
  isStale: boolean;
  lastUpdatedAt: string | null;
  statusNote: string | null;
}

function formatInTimezone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

export function calculateLocalPrayerTimes(params: {
  dateStr: string;
  latitude: number;
  longitude: number;
  method: PrayerCalculationMethod;
  madhab: PrayerMadhab;
  timezone: string;
}): ComputedPrayerSchedule {
  const [y, m, d] = params.dateStr.split('-').map(Number);
  const targetDate = new Date(y || 2026, (m || 1) - 1, d || 1);
  const coordinates = new Coordinates(params.latitude, params.longitude);
  const calcParams = resolveCalculationParameters(params.method, params.madhab);
  const prayerTimes = new PrayerTimes(coordinates, targetDate, calcParams);

  const subuh = formatInTimezone(prayerTimes.fajr, params.timezone);
  const zuhur = formatInTimezone(prayerTimes.dhuhr, params.timezone);
  const asar = formatInTimezone(prayerTimes.asr, params.timezone);
  const magrib = formatInTimezone(prayerTimes.maghrib, params.timezone);
  const isya = formatInTimezone(prayerTimes.isha, params.timezone);

  return {
    date: params.dateStr,
    timezone: params.timezone,
    subuh,
    zuhur,
    asar,
    magrib,
    isya,
    items: [
      { name: 'Subuh', time: subuh },
      { name: 'Zuhur', time: zuhur },
      { name: 'Asar', time: asar },
      { name: 'Magrib', time: magrib },
      { name: 'Isya', time: isya },
    ],
    providerSource: 'adhan_local',
  };
}

export function findNextPrayer(
  items: PrayerScheduleItem[],
  timezone: string,
  now: Date = new Date()
): PrayerScheduleItem | null {
  if (items.length === 0) return null;
  const nowHm = getLocalTimeString(timezone, now);
  for (const item of items) {
    if (item.time > nowHm) {
      return item;
    }
  }
  return items[0] ?? null;
}
