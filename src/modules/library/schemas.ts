import { z } from 'zod';
import { isoDateSchema, uuidSchema } from '@/lib/validation/common';

export const bookInputSchema = z
  .object({
    title: z.string().trim().min(1, 'Judul buku wajib diisi.').max(200),
    author: z.string().trim().min(1, 'Nama penulis wajib diisi.').max(140),
    category: z.string().trim().max(80).optional().nullable(),
    description: z.string().trim().max(1500).optional().nullable(),
    total_pages: z.coerce.number().int().positive().max(20000).optional().nullable(),
    current_page: z.coerce.number().int().nonnegative().max(20000).default(0),
    status: z
      .enum(['want_to_read', 'reading', 'completed', 'paused', 'abandoned'])
      .default('want_to_read'),
    rating: z.coerce.number().int().min(1).max(5).optional().nullable(),
    review: z.string().trim().max(4000).optional().nullable(),
  })
  .refine(
    (val) => {
      if (val.total_pages && val.current_page > val.total_pages) return false;
      return true;
    },
    {
      message: 'Halaman saat ini tidak boleh melebihi total halaman.',
      path: ['current_page'],
    }
  );

export const readingSessionSchema = z.object({
  book_id: uuidSchema,
  session_date: isoDateSchema,
  end_page: z.coerce.number().int().nonnegative().max(20000),
  duration_minutes: z.coerce.number().int().positive().max(1440).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const bookNoteSchema = z.object({
  book_id: uuidSchema,
  note_type: z.enum(['note', 'highlight', 'quote']).default('note'),
  page_number: z.coerce.number().int().nonnegative().max(20000).optional().nullable(),
  chapter: z.string().trim().max(120).optional().nullable(),
  content: z.string().trim().min(1, 'Isi catatan atau kutipan wajib diisi.').max(4000),
});
