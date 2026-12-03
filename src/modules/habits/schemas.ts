import { z } from 'zod';
import { isoDateSchema, uuidSchema } from '@/lib/validation/common';

export const habitInputSchema = z.object({
  title: z.string().trim().min(1, 'Nama kebiasaan wajib diisi.').max(120),
  description: z.string().trim().max(500).optional().nullable(),
  goal_id: uuidSchema.optional().nullable().or(z.literal('')),
  habit_type: z.enum(['boolean', 'numeric']).default('boolean'),
  frequency_type: z.enum(['daily', 'specific_days', 'weekly_target']).default('daily'),
  target_days: z.array(z.number().int().min(0).max(6)).default([1, 2, 3, 4, 5, 6, 0]),
  weekly_target_count: z.coerce.number().int().min(1).max(7).optional().nullable(),
  target_value: z.coerce.number().positive('Nilai target harus lebih dari 0.').optional().nullable(),
  unit: z.string().trim().max(30).optional().nullable(),
});

export const habitLogSchema = z.object({
  habit_id: uuidSchema,
  log_date: isoDateSchema,
  status: z.enum(['completed', 'skipped', 'partial']).default('completed'),
  numeric_value: z.coerce.number().nonnegative().optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const goalInputSchema = z.object({
  title: z.string().trim().min(1, 'Judul target wajib diisi.').max(140),
  description: z.string().trim().max(800).optional().nullable(),
  domain: z
    .enum(['general', 'learning', 'library', 'habits', 'physical', 'journal'])
    .default('general'),
  target_value: z.coerce.number().positive().optional().nullable(),
  current_value: z.coerce.number().nonnegative().default(0),
  unit: z.string().trim().max(30).optional().nullable(),
  target_date: isoDateSchema.optional().nullable().or(z.literal('')),
  status: z.enum(['active', 'completed', 'paused', 'archived']).default('active'),
  is_daily_priority: z.boolean().default(false),
});
