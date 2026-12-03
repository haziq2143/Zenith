import { z } from 'zod';
import { isoDateSchema } from '@/lib/validation/common';

export const weeklyReviewSchema = z.object({
  week_start_date: isoDateSchema,
  week_end_date: isoDateSchema,
  wins: z.string().trim().max(2000).optional().nullable(),
  challenges: z.string().trim().max(2000).optional().nullable(),
  reflection: z.string().trim().min(1, 'Refleksi mingguan wajib diisi.').max(6000),
  next_week_focus: z.string().trim().max(2000).optional().nullable(),
  metrics_snapshot: z.record(z.string(), z.unknown()).default({}),
});

export const monthlyReviewSchema = z.object({
  month_start_date: isoDateSchema,
  highlights: z.string().trim().max(2000).optional().nullable(),
  lessons_learned: z.string().trim().max(2000).optional().nullable(),
  reflection: z.string().trim().min(1, 'Refleksi bulanan wajib diisi.').max(8000),
  next_month_focus: z.string().trim().max(2000).optional().nullable(),
  metrics_snapshot: z.record(z.string(), z.unknown()).default({}),
});
