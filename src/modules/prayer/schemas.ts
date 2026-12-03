import { z } from 'zod';
import { isValidIanaTimezone } from '@/lib/dates/timezone';

export const prayerPreferencesSchema = z.object({
  location_label: z.string().trim().min(2, 'Nama lokasi minimal 2 karakter.').max(120),
  latitude: z.coerce
    .number()
    .min(-90, 'Latitude harus antara -90 dan 90.')
    .max(90, 'Latitude harus antara -90 dan 90.'),
  longitude: z.coerce
    .number()
    .min(-180, 'Longitude harus antara -180 dan 180.')
    .max(180, 'Longitude harus antara -180 dan 180.'),
  calculation_method: z.enum([
    'kemenag',
    'mwl',
    'isna',
    'egypt',
    'makkah',
    'karachi',
    'singapore',
    'tehran',
    'turkey',
  ]),
  madhab: z.enum(['shafi', 'hanafi']),
  timezone: z
    .string()
    .trim()
    .refine(isValidIanaTimezone, 'Zona waktu IANA tidak valid (contoh: Asia/Jakarta).'),
  reminders_enabled: z.boolean().default(false),
  reminder_offset_minutes: z.coerce.number().int().min(0).max(60).default(10),
});

export type PrayerPreferencesInput = z.infer<typeof prayerPreferencesSchema>;
