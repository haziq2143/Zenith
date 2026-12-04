import { z } from 'zod';
import { isoDateSchema, timeStringSchema, uuidSchema } from '@/lib/validation/common';

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => !val || /^https?:\/\/.+/i.test(val),
    'URL harus diawali http:// atau https://'
  )
  .optional()
  .nullable()
  .or(z.literal(''));

export const competitionInputSchema = z.object({
  title: z.string().trim().min(1, 'Nama lomba wajib diisi.').max(180),
  organizer: z.string().trim().max(140).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  status: z
    .enum([
      'exploring',
      'registered',
      'in_progress',
      'submitted',
      'finalist',
      'finished',
      'withdrawn',
    ])
    .default('exploring'),
  registration_deadline: isoDateSchema.optional().nullable().or(z.literal('')),
  submission_deadline: isoDateSchema.optional().nullable().or(z.literal('')),
  event_date: isoDateSchema.optional().nullable().or(z.literal('')),
  team_info: z.string().trim().max(200).optional().nullable(),
  url: optionalHttpUrl,
  result_notes: z.string().trim().max(1000).optional().nullable(),
  notes: z.string().trim().max(3000).optional().nullable(),
});

export const taskInputSchema = z.object({
  title: z.string().trim().min(1, 'Judul tugas wajib diisi.').max(180),
  description: z.string().trim().max(2000).optional().nullable(),
  competition_id: uuidSchema.optional().nullable().or(z.literal('')),
  subject_id: uuidSchema.optional().nullable().or(z.literal('')),
  context_label: z.string().trim().max(80).optional().nullable(),
  due_date: isoDateSchema.optional().nullable().or(z.literal('')),
  due_time: timeStringSchema.optional().nullable().or(z.literal('')),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  status: z.enum(['todo', 'in_progress', 'review', 'done']).default('todo'),
  submission_url: optionalHttpUrl,
});
