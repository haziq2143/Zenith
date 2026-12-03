import { z } from 'zod';
import { isValidIanaTimezone } from '@/lib/dates/timezone';

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1, 'Nama lengkap wajib diisi.').max(100),
  bio: z.string().trim().max(400).optional().nullable(),
});

export const userSettingsUpdateSchema = z.object({
  timezone: z
    .string()
    .trim()
    .refine(isValidIanaTimezone, 'Zona waktu IANA tidak valid.'),
  week_starts_on: z.coerce.number().int().min(0).max(6),
  daily_plan_target_pct: z.coerce.number().int().min(1).max(100),
  monthly_books_target: z.coerce.number().int().min(0).max(100),
  monthly_journal_target: z.coerce.number().int().min(0).max(200),
  monthly_exercise_target: z.coerce.number().int().min(0).max(100),
  monthly_learning_target: z.coerce.number().int().min(0).max(200),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type UserSettingsUpdateInput = z.infer<typeof userSettingsUpdateSchema>;
