import type { SupabaseClient } from '@supabase/supabase-js';
import type { Book, BookNote, ReadingSession } from '@/types/database';

export interface BookWithCover extends Book {
  coverUrl: string | null;
}

export async function getSignedCoverUrls(
  supabase: SupabaseClient,
  books: Book[]
): Promise<Map<string, string>> {
  const paths = books
    .map((b) => b.cover_storage_path)
    .filter((p): p is string => Boolean(p));

  const map = new Map<string, string>();
  if (paths.length === 0) return map;

  const { data } = await supabase.storage
    .from('book-covers')
    .createSignedUrls(paths, 3600);

  if (data) {
    for (const item of data) {
      if (item.path && item.signedUrl) {
        map.set(item.path, item.signedUrl);
      }
    }
  }
  return map;
}

export async function getLibraryOverview(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  books: BookWithCover[];
  stats: {
    totalBooks: number;
    readingCount: number;
    completedCount: number;
    totalPagesRead: number;
    totalReadingMinutes: number;
  };
}> {
  const [{ data: booksData }, { data: sessionsData }] = await Promise.all([
    supabase
      .from('books')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('reading_sessions')
      .select('pages_read, duration_minutes')
      .eq('user_id', userId),
  ]);

  const rawBooks = (booksData ?? []) as Book[];
  const coverMap = await getSignedCoverUrls(supabase, rawBooks);

  const books: BookWithCover[] = rawBooks.map((b) => ({
    ...b,
    coverUrl: b.cover_storage_path ? coverMap.get(b.cover_storage_path) ?? null : null,
  }));

  const sessionRows = (sessionsData ?? []) as Array<{
    pages_read: number;
    duration_minutes: number | null;
  }>;

  return {
    books,
    stats: {
      totalBooks: books.length,
      readingCount: books.filter((b) => b.status === 'reading').length,
      completedCount: books.filter((b) => b.status === 'completed').length,
      totalPagesRead: sessionRows.reduce((acc, s) => acc + (s.pages_read || 0), 0),
      totalReadingMinutes: sessionRows.reduce(
        (acc, s) => acc + (s.duration_minutes || 0),
        0
      ),
    },
  };
}

export async function getBookDetail(
  supabase: SupabaseClient,
  userId: string,
  bookId: string
): Promise<{
  book: BookWithCover | null;
  sessions: ReadingSession[];
  notes: BookNote[];
}> {
  const [{ data: bookData }, { data: sessionsData }, { data: notesData }] =
    await Promise.all([
      supabase
        .from('books')
        .select('*')
        .eq('id', bookId)
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('reading_sessions')
        .select('*')
        .eq('book_id', bookId)
        .eq('user_id', userId)
        .order('session_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('book_notes')
        .select('*')
        .eq('book_id', bookId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    ]);

  const bookRow = bookData as Book | null;
  if (!bookRow) {
    return { book: null, sessions: [], notes: [] };
  }

  const coverMap = await getSignedCoverUrls(supabase, [bookRow]);
  return {
    book: {
      ...bookRow,
      coverUrl: bookRow.cover_storage_path
        ? coverMap.get(bookRow.cover_storage_path) ?? null
        : null,
    },
    sessions: (sessionsData ?? []) as ReadingSession[],
    notes: (notesData ?? []) as BookNote[],
  };
}
