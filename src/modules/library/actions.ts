'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatZodError, uuidSchema, type ActionResult } from '@/lib/validation/common';
import type { Book, BookNote, ReadingSession } from '@/types/database';
import { bookInputSchema, bookNoteSchema, readingSessionSchema } from './schemas';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';

export async function createBookAction(
  formData: FormData
): Promise<ActionResult<Book>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const raw = {
    title: formData.get('title'),
    author: formData.get('author'),
    category: formData.get('category') || null,
    description: formData.get('description') || null,
    total_pages: formData.get('total_pages') ? Number(formData.get('total_pages')) : null,
    current_page: formData.get('current_page') ? Number(formData.get('current_page')) : 0,
    status: formData.get('status') || 'want_to_read',
  };

  const parsed = bookInputSchema.safeParse(raw);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  let coverPath: string | null = null;
  const coverFile = formData.get('cover');
  if (coverFile instanceof File && coverFile.size > 0) {
    if (coverFile.size > 3 * 1024 * 1024) {
      return { success: false, error: 'Ukuran sampul maksimal 3 MB.' };
    }
    const ext = coverFile.name.split('.').pop()?.toLowerCase() || 'jpg';
    const allowedExt = ['jpg', 'jpeg', 'png', 'webp'];
    if (!allowedExt.includes(ext)) {
      return { success: false, error: 'Format sampul harus JPG, PNG, atau WEBP.' };
    }

    const filePath = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('book-covers')
      .upload(filePath, coverFile, { contentType: coverFile.type, upsert: false });

    if (uploadErr) {
      return { success: false, error: 'Gagal mengunggah sampul buku ke penyimpanan.' };
    }
    coverPath = filePath;
  }

  const { settings } = await getUserIdentityContext(supabase, user.id);
  const todayStr = getLocalDateString(settings.timezone);

  const { data, error } = await supabase
    .from('books')
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      author: parsed.data.author,
      category: parsed.data.category || null,
      description: parsed.data.description || null,
      cover_storage_path: coverPath,
      total_pages: parsed.data.total_pages ?? null,
      current_page: parsed.data.current_page,
      status: parsed.data.status,
      started_on: parsed.data.status === 'reading' ? todayStr : null,
      completed_on: parsed.data.status === 'completed' ? todayStr : null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menambahkan buku.' };

  revalidatePath('/');
  revalidatePath('/library');
  revalidatePath('/analytics');
  return { success: true, data: data as Book, message: 'Buku ditambahkan ke perpustakaan.' };
}

export async function updateBookAction(
  bookId: string,
  rawInput: unknown
): Promise<ActionResult<Book>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(bookId).success) {
    return { success: false, error: 'ID buku tidak valid.' };
  }

  const parsed = bookInputSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { settings } = await getUserIdentityContext(supabase, user.id);
  const todayStr = getLocalDateString(settings.timezone);

  const { data: existing } = await supabase
    .from('books')
    .select('started_on, completed_on')
    .eq('id', bookId)
    .eq('user_id', user.id)
    .maybeSingle();

  const { data, error } = await supabase
    .from('books')
    .update({
      title: parsed.data.title,
      author: parsed.data.author,
      category: parsed.data.category || null,
      description: parsed.data.description || null,
      total_pages: parsed.data.total_pages ?? null,
      current_page: parsed.data.current_page,
      status: parsed.data.status,
      rating: parsed.data.rating ?? null,
      review: parsed.data.review || null,
      started_on:
        existing?.started_on ??
        (parsed.data.status === 'reading' || parsed.data.status === 'completed' ? todayStr : null),
      completed_on:
        parsed.data.status === 'completed' ? existing?.completed_on ?? todayStr : null,
    })
    .eq('id', bookId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal memperbarui buku.' };

  revalidatePath('/');
  revalidatePath('/library');
  revalidatePath(`/library/${bookId}`);
  revalidatePath('/analytics');
  return { success: true, data: data as Book, message: 'Detail buku diperbarui.' };
}

export async function deleteBookAction(bookId: string): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(bookId).success) {
    return { success: false, error: 'ID buku tidak valid.' };
  }

  const { data: book } = await supabase
    .from('books')
    .select('cover_storage_path')
    .eq('id', bookId)
    .eq('user_id', user.id)
    .maybeSingle();

  const { error } = await supabase
    .from('books')
    .delete()
    .eq('id', bookId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus buku.' };

  if (book?.cover_storage_path) {
    await supabase.storage.from('book-covers').remove([book.cover_storage_path]);
  }

  revalidatePath('/');
  revalidatePath('/library');
  revalidatePath('/analytics');
  return { success: true, data: { id: bookId }, message: 'Buku dihapus dari perpustakaan.' };
}

export async function logReadingSessionAction(
  rawInput: unknown
): Promise<ActionResult<ReadingSession>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = readingSessionSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data: book } = await supabase
    .from('books')
    .select('*')
    .eq('id', parsed.data.book_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!book) return { success: false, error: 'Buku tidak ditemukan.' };

  if (book.total_pages && parsed.data.end_page > book.total_pages) {
    return {
      success: false,
      error: `Halaman akhir tidak boleh melebihi total ${book.total_pages} halaman.`,
    };
  }

  const startPage = book.current_page ?? 0;
  const pagesRead = Math.max(0, parsed.data.end_page - startPage);

  const { data: sessionRow, error: sessErr } = await supabase
    .from('reading_sessions')
    .insert({
      user_id: user.id,
      book_id: parsed.data.book_id,
      session_date: parsed.data.session_date,
      start_page: startPage,
      end_page: parsed.data.end_page,
      pages_read: pagesRead,
      duration_minutes: parsed.data.duration_minutes ?? null,
      notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (sessErr || !sessionRow) {
    return { success: false, error: 'Gagal mencatat sesi membaca.' };
  }

  const isCompleted =
    Boolean(book.total_pages && parsed.data.end_page >= book.total_pages);

  await supabase
    .from('books')
    .update({
      current_page: parsed.data.end_page,
      status: isCompleted ? 'completed' : 'reading',
      started_on: book.started_on ?? parsed.data.session_date,
      completed_on: isCompleted ? book.completed_on ?? parsed.data.session_date : book.completed_on,
    })
    .eq('id', book.id)
    .eq('user_id', user.id);

  revalidatePath('/');
  revalidatePath('/library');
  revalidatePath(`/library/${book.id}`);
  revalidatePath('/analytics');
  return {
    success: true,
    data: sessionRow as ReadingSession,
    message: isCompleted ? 'Selamat, buku selesai dibaca.' : 'Progres membaca tercatat.',
  };
}

export async function createBookNoteAction(
  rawInput: unknown
): Promise<ActionResult<BookNote>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = bookNoteSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('book_notes')
    .insert({
      user_id: user.id,
      book_id: parsed.data.book_id,
      note_type: parsed.data.note_type,
      page_number: parsed.data.page_number ?? null,
      chapter: parsed.data.chapter || null,
      content: parsed.data.content,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menyimpan catatan buku.' };

  revalidatePath(`/library/${parsed.data.book_id}`);
  return { success: true, data: data as BookNote, message: 'Catatan buku ditambahkan.' };
}

export async function deleteBookNoteAction(
  noteId: string,
  bookId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(noteId).success) {
    return { success: false, error: 'ID catatan tidak valid.' };
  }

  const { error } = await supabase
    .from('book_notes')
    .delete()
    .eq('id', noteId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus catatan.' };

  revalidatePath(`/library/${bookId}`);
  return { success: true, data: { id: noteId } };
}
