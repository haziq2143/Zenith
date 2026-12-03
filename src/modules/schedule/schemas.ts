import { z } from 'zod';
import { isoDateSchema, timeStringSchema, uuidSchema } from '@/lib/validation/common';

export const activityInputSchema = z
  .object({
    title: z.string().trim().min(1, 'Judul aktivitas wajib diisi.').max(160),
    description: z.string().trim().max(1000).optional().nullable(),
    scheduled_date: isoDateSchema,
    start_time: timeStringSchema.optional().nullable().or(z.literal('')),
    end_time: timeStringSchema.optional().nullable().or(z.literal('')),
    category_id: uuidSchema.optional().nullable().or(z.literal('')),
    goal_id: uuidSchema.optional().nullable().or(z.literal('')),
    priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
    status: z.enum(['planned', 'completed', 'skipped', 'rescheduled']).default('planned'),
    is_daily_priority: z.boolean().default(false),
    linked_module: z
      .enum(['learning', 'library', 'habits', 'physical', 'journal', 'goals'])
      .optional()
      .nullable()
      .or(z.literal('')),
    notes: z.string().trim().max(2000).optional().nullable(),
    recurrence: z
      .object({
        enabled: z.boolean(),
        frequency: z.enum(['daily', 'weekly', 'monthly']).default('weekly'),
        interval_count: z.coerce.number().int().min(1).max(30).default(1),
        days_of_week: z.array(z.number().int().min(0).max(6)).default([]),
        ends_on: isoDateSchema.optional().nullable().or(z.literal('')),
      })
      .optional(),
  })
  .refine(
    (val) => {
      if (val.start_time && val.end_time) {
        return val.end_time >= val.start_time;
      }
      return true;
    },
    {
      message: 'Waktu selesai harus sama atau setelah waktu mulai.',
      path: ['end_time'],
    }
  );

export const activityCategorySchema = z.object({
  name: z.string().trim().min(1, 'Nama kategori wajib diisi.').max(60),
  color_token: z.enum(['navy', 'gold', 'burgundy', 'forest', 'slate', 'stone']).default('navy'),
});

export type ActivityInput = z.infer<typeof activityInputSchema>;
