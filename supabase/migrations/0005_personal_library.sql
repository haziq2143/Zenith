-- 0005_personal_library.sql
-- Entitas Personal Library: koleksi buku, sesi membaca, catatan & kutipan

CREATE TABLE IF NOT EXISTS public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  author text NOT NULL,
  category text,
  description text,
  cover_storage_path text,
  total_pages integer CHECK (total_pages IS NULL OR total_pages > 0),
  current_page integer NOT NULL DEFAULT 0 CHECK (current_page >= 0),
  status text NOT NULL DEFAULT 'want_to_read' CHECK (
    status IN ('want_to_read', 'reading', 'completed', 'paused', 'abandoned')
  ),
  rating smallint CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  review text,
  started_on date,
  completed_on date,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_books_pages CHECK (total_pages IS NULL OR current_page <= total_pages)
);

CREATE INDEX IF NOT EXISTS idx_books_user_status ON public.books(user_id, status);

CREATE TRIGGER trg_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.reading_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  start_page integer CHECK (start_page IS NULL OR start_page >= 0),
  end_page integer CHECK (end_page IS NULL OR end_page >= 0),
  pages_read integer NOT NULL DEFAULT 0 CHECK (pages_read >= 0),
  duration_minutes integer CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_reading_sessions_user_date ON public.reading_sessions(user_id, session_date);
CREATE INDEX IF NOT EXISTS idx_reading_sessions_book ON public.reading_sessions(book_id);

CREATE TRIGGER trg_reading_sessions_updated_at
  BEFORE UPDATE ON public.reading_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.book_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  note_type text NOT NULL DEFAULT 'note' CHECK (note_type IN ('note', 'highlight', 'quote')),
  page_number integer CHECK (page_number IS NULL OR page_number >= 0),
  chapter text,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_book_notes_user_book ON public.book_notes(user_id, book_id);

CREATE TRIGGER trg_book_notes_updated_at
  BEFORE UPDATE ON public.book_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
