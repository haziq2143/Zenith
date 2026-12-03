'use client';

import * as React from 'react';
import { Download, MapPin, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  PRAYER_CITY_PRESETS,
  PRAYER_METHOD_OPTIONS,
} from '@/lib/prayer/methods';
import type { PrayerScheduleResult } from '@/lib/prayer/provider';
import type {
  PrayerCalculationMethod,
  PrayerMadhab,
  PrayerPreferences,
  Profile,
  UserSettings,
} from '@/types/database';
import {
  exportPersonalDataAction,
  updateProfileAction,
  updateUserSettingsAction,
} from '../actions';
import { updatePrayerPreferencesAction } from '@/modules/prayer/actions';

interface SettingsClientProps {
  profile: Profile | null;
  settings: UserSettings;
  prayerPreferences: PrayerPreferences | null;
  prayerPreview: PrayerScheduleResult;
  userEmail: string;
}

export function SettingsClient({
  profile,
  settings,
  prayerPreferences,
  prayerPreview,
  userEmail,
}: SettingsClientProps) {
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Profil
  const [fullName, setFullName] = React.useState(profile?.full_name ?? '');
  const [bio, setBio] = React.useState(profile?.bio ?? '');
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Preferensi
  const [timezone, setTimezone] = React.useState(settings.timezone);
  const [weekStartsOn, setWeekStartsOn] = React.useState(String(settings.week_starts_on));
  const [dailyPlanPct, setDailyPlanPct] = React.useState(String(settings.daily_plan_target_pct));
  const [booksTarget, setBooksTarget] = React.useState(String(settings.monthly_books_target));
  const [journalTarget, setJournalTarget] = React.useState(String(settings.monthly_journal_target));
  const [exerciseTarget, setExerciseTarget] = React.useState(String(settings.monthly_exercise_target));
  const [learningTarget, setLearningTarget] = React.useState(String(settings.monthly_learning_target));
  const [savingSettings, setSavingSettings] = React.useState(false);

  // Waktu Salat
  const [locationLabel, setLocationLabel] = React.useState(
    prayerPreferences?.location_label ?? ''
  );
  const [latitude, setLatitude] = React.useState(
    prayerPreferences?.latitude !== null && prayerPreferences?.latitude !== undefined
      ? String(prayerPreferences.latitude)
      : ''
  );
  const [longitude, setLongitude] = React.useState(
    prayerPreferences?.longitude !== null && prayerPreferences?.longitude !== undefined
      ? String(prayerPreferences.longitude)
      : ''
  );
  const [calcMethod, setCalcMethod] = React.useState<PrayerCalculationMethod>(
    prayerPreferences?.calculation_method ?? 'kemenag'
  );
  const [madhab, setMadhab] = React.useState<PrayerMadhab>(
    prayerPreferences?.madhab ?? 'shafi'
  );
  const [prayerTimezone, setPrayerTimezone] = React.useState(
    prayerPreferences?.timezone ?? settings.timezone
  );
  const [remindersEnabled, setRemindersEnabled] = React.useState(
    prayerPreferences?.reminders_enabled ?? false
  );
  const [reminderOffset, setReminderOffset] = React.useState(
    String(prayerPreferences?.reminder_offset_minutes ?? 10)
  );
  const [savingPrayer, setSavingPrayer] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    const res = await updateProfileAction({
      full_name: fullName,
      bio: bio || null,
    });
    setSavingProfile(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success ? res.message ?? 'Profil disimpan.' : res.error,
    });
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setFeedback(null);
    const res = await updateUserSettingsAction({
      timezone,
      week_starts_on: Number(weekStartsOn),
      daily_plan_target_pct: Number(dailyPlanPct),
      monthly_books_target: Number(booksTarget),
      monthly_journal_target: Number(journalTarget),
      monthly_exercise_target: Number(exerciseTarget),
      monthly_learning_target: Number(learningTarget),
    });
    setSavingSettings(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success ? res.message ?? 'Preferensi disimpan.' : res.error,
    });
  }

  async function handleSavePrayer(e: React.FormEvent) {
    e.preventDefault();
    setSavingPrayer(true);
    setFeedback(null);
    const res = await updatePrayerPreferencesAction({
      location_label: locationLabel,
      latitude: Number(latitude),
      longitude: Number(longitude),
      calculation_method: calcMethod,
      madhab,
      timezone: prayerTimezone,
      reminders_enabled: remindersEnabled,
      reminder_offset_minutes: Number(reminderOffset),
    });
    setSavingPrayer(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success ? res.message ?? 'Pengaturan salat disimpan.' : res.error,
    });
  }

  function applyCityPreset(label: string) {
    const city = PRAYER_CITY_PRESETS.find((c) => c.label === label);
    if (!city) return;
    setLocationLabel(city.label);
    setLatitude(String(city.latitude));
    setLongitude(String(city.longitude));
    setPrayerTimezone(city.timezone);
  }

  async function handleExport() {
    setExporting(true);
    setFeedback(null);
    const res = await exportPersonalDataAction();
    setExporting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    const blob = new Blob([res.data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `zenith-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', text: 'Ekspor data pribadi berhasil diunduh.' });
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-[2px] border px-4 py-3 text-xs leading-relaxed ${
            feedback.type === 'success'
              ? 'border-[var(--forest-700)]/30 bg-[var(--forest-100)] text-[var(--forest-700)]'
              : 'border-[var(--burgundy-700)]/30 bg-[var(--burgundy-100)] text-[var(--burgundy-700)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profil */}
        <div className="lg:col-span-5">
          <EditorialPanel
            eyebrow="Identitas"
            title="Profil Pribadi"
            subtitle={`Akun privat terdaftar: ${userEmail}`}
          >
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Field label="Nama Tampilan" htmlFor="profile-name" required>
                <Input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  required
                />
              </Field>

              <Field label="Catatan Prinsip / Bio Singkat" htmlFor="profile-bio">
                <Textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Arah hidup, fokus tahun ini, atau moto pribadi..."
                />
              </Field>

              <Button type="submit" loading={savingProfile}>
                Simpan Profil
              </Button>
            </form>
          </EditorialPanel>
        </div>

        {/* Preferensi & Target */}
        <div className="lg:col-span-7">
          <EditorialPanel
            eyebrow="Preferensi & Metrik Awal"
            title="Zona Waktu & Target Evaluasi"
            subtitle="Target berfungsi sebagai kompas evaluasi, bukan alat menghakimi diri."
          >
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Zona Waktu IANA" htmlFor="settings-tz" required>
                  <Select
                    id="settings-tz"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  >
                    <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                    <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                    <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                    <option value="Asia/Singapore">Asia/Singapore</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="UTC">UTC</option>
                  </Select>
                </Field>

                <Field label="Awal Pekan" htmlFor="settings-week-start">
                  <Select
                    id="settings-week-start"
                    value={weekStartsOn}
                    onChange={(e) => setWeekStartsOn(e.target.value)}
                  >
                    <option value="1">Senin</option>
                    <option value="0">Minggu</option>
                    <option value="6">Sabtu</option>
                  </Select>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Field label="Target Rencana Harian (%)" htmlFor="target-daily">
                  <Input
                    id="target-daily"
                    type="number"
                    min={1}
                    max={100}
                    value={dailyPlanPct}
                    onChange={(e) => setDailyPlanPct(e.target.value)}
                  />
                </Field>
                <Field label="Target Buku / Bulan" htmlFor="target-books">
                  <Input
                    id="target-books"
                    type="number"
                    min={0}
                    max={100}
                    value={booksTarget}
                    onChange={(e) => setBooksTarget(e.target.value)}
                  />
                </Field>
                <Field label="Target Jurnal / Bulan" htmlFor="target-journal">
                  <Input
                    id="target-journal"
                    type="number"
                    min={0}
                    max={200}
                    value={journalTarget}
                    onChange={(e) => setJournalTarget(e.target.value)}
                  />
                </Field>
                <Field label="Target Olahraga / Bulan" htmlFor="target-exercise">
                  <Input
                    id="target-exercise"
                    type="number"
                    min={0}
                    max={100}
                    value={exerciseTarget}
                    onChange={(e) => setExerciseTarget(e.target.value)}
                  />
                </Field>
                <Field label="Target Sesi Belajar / Bulan" htmlFor="target-learning">
                  <Input
                    id="target-learning"
                    type="number"
                    min={0}
                    max={200}
                    value={learningTarget}
                    onChange={(e) => setLearningTarget(e.target.value)}
                  />
                </Field>
              </div>

              <Button type="submit" loading={savingSettings}>
                Simpan Preferensi
              </Button>
            </form>
          </EditorialPanel>
        </div>
      </div>

      {/* Pengaturan Waktu Salat */}
      <EditorialPanel
        eyebrow="Integrasi Ibadah"
        title="Pengaturan Waktu Salat"
        subtitle="Lokasi diatur secara eksplisit oleh Anda (tidak pernah ditebak otomatis). Jadwal salat bersifat acuan waktu, bukan aktivitas selesai otomatis."
        action={
          prayerPreview.configured ? (
            <Badge tone={prayerPreview.isStale ? 'gold' : 'forest'}>
              {prayerPreview.isStale ? 'Cache Tersimpan' : 'Kalkulasi Aktif'}
            </Badge>
          ) : (
            <Badge tone="neutral">Belum Dikonfigurasi</Badge>
          )
        }
      >
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSavePrayer} className="space-y-4 lg:col-span-8">
            <Field
              label="Pilih Kota Cepat (Opsional)"
              htmlFor="prayer-preset"
              hint="Memilih kota mengisi koordinat dan zona waktu yang dapat Anda sesuaikan manual."
            >
              <Select
                id="prayer-preset"
                defaultValue=""
                onChange={(e) => applyCityPreset(e.target.value)}
              >
                <option value="">— Pilih kota acuan di Indonesia —</option>
                {PRAYER_CITY_PRESETS.map((city) => (
                  <option key={city.label} value={city.label}>
                    {city.label}
                  </option>
                ))}
              </Select>
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Label Lokasi" htmlFor="prayer-location" required>
                <Input
                  id="prayer-location"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="Contoh: Jakarta Selatan"
                  required
                />
              </Field>
              <Field label="Latitude" htmlFor="prayer-lat" required>
                <Input
                  id="prayer-lat"
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="-6.2088"
                  required
                />
              </Field>
              <Field label="Longitude" htmlFor="prayer-lng" required>
                <Input
                  id="prayer-lng"
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="106.8456"
                  required
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Metode Perhitungan" htmlFor="prayer-method">
                <Select
                  id="prayer-method"
                  value={calcMethod}
                  onChange={(e) => setCalcMethod(e.target.value as PrayerCalculationMethod)}
                >
                  {PRAYER_METHOD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Mazhab (Waktu Asar)" htmlFor="prayer-madhab">
                <Select
                  id="prayer-madhab"
                  value={madhab}
                  onChange={(e) => setMadhab(e.target.value as PrayerMadhab)}
                >
                  <option value="shafi">Syafi&apos;i / Standar</option>
                  <option value="hanafi">Hanafi</option>
                </Select>
              </Field>

              <Field label="Zona Waktu Jadwal" htmlFor="prayer-tz">
                <Select
                  id="prayer-tz"
                  value={prayerTimezone}
                  onChange={(e) => setPrayerTimezone(e.target.value)}
                >
                  <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                  <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                  <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                  <option value="Asia/Singapore">Asia/Singapore</option>
                  <option value="UTC">UTC</option>
                </Select>
              </Field>
            </div>

            <div className="flex flex-wrap items-center gap-6 border-t border-[var(--border-hairline)] pt-4">
              <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remindersEnabled}
                  onChange={(e) => setRemindersEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--navy-900)]"
                />
                <span>Aktifkan penanda pengingat visual sebelum waktu salat</span>
              </label>

              {remindersEnabled ? (
                <div className="flex items-center gap-2">
                  <label htmlFor="reminder-offset" className="text-xs text-[var(--ink-secondary)]">
                    Menit sebelumnya:
                  </label>
                  <Input
                    id="reminder-offset"
                    type="number"
                    min={0}
                    max={60}
                    value={reminderOffset}
                    onChange={(e) => setReminderOffset(e.target.value)}
                    className="w-20"
                  />
                </div>
              ) : null}
            </div>

            <Button type="submit" loading={savingPrayer}>
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Simpan Pengaturan Salat</span>
            </Button>
          </form>

          <div className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 lg:col-span-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--gold-700)]">
              Pratinjau Hari Ini
            </p>
            {prayerPreview.configured && prayerPreview.schedule ? (
              <div className="mt-3 space-y-2">
                {prayerPreview.schedule.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between border-b border-[var(--border-hairline)] py-1.5 text-sm last:border-none"
                  >
                    <span className="text-[var(--ink-secondary)]">{item.name}</span>
                    <span className="font-mono tabular-nums font-medium text-[var(--navy-900)]">
                      {item.time}
                    </span>
                  </div>
                ))}
                {prayerPreview.statusNote ? (
                  <p className="pt-2 text-[11px] text-[var(--gold-700)]">
                    {prayerPreview.statusNote}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Belum ada lokasi tersimpan. Pilih kota atau masukkan koordinat untuk menampilkan jadwal Subuh hingga Isya.
              </p>
            )}
          </div>
        </div>
      </EditorialPanel>

      {/* Data & Privasi */}
      <EditorialPanel
        eyebrow="Kedaulatan Data"
        title="Data & Privasi"
        subtitle="Seluruh data Anda diproteksi oleh Supabase Row Level Security (RLS) dan hanya dapat diakses oleh akun Anda sendiri."
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--forest-700)]" strokeWidth={1.5} />
            <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <p className="font-medium text-[var(--ink-primary)]">
                Ekspor Arsip Lengkap (JSON)
              </p>
              <p>
                Unduh seluruh jadwal, sesi belajar, koleksi buku, catatan habit, latihan fisik, jurnal, dan review mingguan/bulanan kapan saja.
              </p>
            </div>
          </div>
          <Button variant="secondary" onClick={handleExport} loading={exporting}>
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Ekspor Semua Data</span>
          </Button>
        </div>
      </EditorialPanel>
    </div>
  );
}
