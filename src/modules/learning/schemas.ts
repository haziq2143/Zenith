import { z } from 'zod';
import { isoDateSchema, uuidSchema } from '@/lib/validation/common';

export const learningSubjectSchema = z.object({
  name: z.string().trim().min(2, 'Nama bidang minimal 2 karakter.').max(100),
  description: z.string().trim().max(500).optional().nullable(),
});

export const learningPathSchema = z.object({
  subject_id: uuidSchema,
  title: z.string().trim().min(2, 'Judul jalur belajar wajib diisi.').max(140),
  description: z.string().trim().max(600).optional().nullable(),
  target_hours: z.coerce.number().nonnegative().max(5000).optional().nullable(),
});

export const learningTopicSchema = z.object({
  subject_id: uuidSchema,
  path_id: uuidSchema.optional().nullable().or(z.literal('')),
  parent_topic_id: uuidSchema.optional().nullable().or(z.literal('')),
  title: z.string().trim().min(1, 'Judul topik wajib diisi.').max(160),
  status: z.enum(['not_started', 'in_progress', 'completed']).default('not_started'),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const studySessionSchema = z.object({
  subject_id: uuidSchema,
  path_id: uuidSchema.optional().nullable().or(z.literal('')),
  topic_id: uuidSchema.optional().nullable().or(z.literal('')),
  session_date: isoDateSchema,
  duration_minutes: z.coerce
    .number()
    .int()
    .min(1, 'Durasi minimal 1 menit.')
    .max(1440, 'Durasi maksimal 1440 menit.'),
  summary: z.string().trim().max(400).optional().nullable(),
  key_takeaways: z.string().trim().max(2000).optional().nullable(),
  notes: z.string().trim().max(4000).optional().nullable(),
});

export const learningJournalLinkSchema = z.object({
  subject_id: uuidSchema,
  url: z
    .string()
    .trim()
    .min(1, 'Link jurnal wajib diisi.')
    .max(1000)
    .refine(
      (val) => /^https?:\/\/.+/i.test(val),
      'Link jurnal harus diawali http:// atau https://'
    ),
  title: z.string().trim().max(200).optional().nullable(),
  status: z.enum(['to_study', 'studying', 'completed']).default('to_study'),
});
