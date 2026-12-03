import { z } from 'zod';
import { isoDateSchema, uuidSchema } from '@/lib/validation/common';

export const journalEntrySchema = z.object({
  entry_type: z
    .enum([
      'daily_reflection',
      'knowledge_note',
      'idea',
      'learning_note',
      'free_writing',
    ])
    .default('daily_reflection'),
  title: z.string().trim().min(1, 'Judul entri wajib diisi.').max(200),
  content_markdown: z.string().trim().min(1, 'Isi tulisan wajib diisi.').max(50000),
  entry_date: isoDateSchema,
  subject_id: uuidSchema.optional().nullable().or(z.literal('')),
  book_id: uuidSchema.optional().nullable().or(z.literal('')),
  tags: z.array(z.string().trim().min(1).max(40)).default([]),
});

export const knowledgeNoteSchema = z.object({
  title: z.string().trim().min(1, 'Judul catatan pembelajaran wajib diisi.').max(200),
  content_markdown: z.string().trim().min(1, 'Isi catatan wajib diisi.').max(50000),
  category: z
    .enum(['belajar', 'artikel', 'buku', 'video', 'riset', 'praktik', 'lainnya'])
    .default('belajar'),
  source_reference: z.string().trim().max(300).optional().nullable(),
  source_url: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      'URL sumber harus diawali http:// atau https://'
    )
    .optional()
    .nullable()
    .or(z.literal('')),
  subject_id: uuidSchema.optional().nullable().or(z.literal('')),
  book_id: uuidSchema.optional().nullable().or(z.literal('')),
  study_session_id: uuidSchema.optional().nullable().or(z.literal('')),
});
