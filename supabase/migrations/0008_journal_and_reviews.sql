-- 0008_journal_and_reviews.sql
-- Entitas Knowledge Journal, tags, knowledge notes, dan weekly/monthly reviews

CREATE TABLE IF NOT EXISTS public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_type text NOT NULL DEFAULT 'daily_reflection' CHECK (
    entry_type IN (
      'daily_reflection',
      'knowledge_note',
      'idea',
      'learning_note',
      'free_writing'
    )
  ),
  title text NOT NULL,
  content_markdown text NOT NULL,
  entry_date date NOT NULL,
  subject_id uuid REFERENCES public.learning_subjects(id) ON DELETE SET NULL,
  study_session_id uuid REFERENCES public.study_sessions(id) ON DELETE SET NULL,
  book_id uuid REFERENCES public.books(id) ON DELETE SET NULL,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_journal_entries_user_date ON public.journal_entries(user_id, entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_journal_entries_type ON public.journal_entries(user_id, entry_type);
CREATE INDEX IF NOT EXISTS idx_journal_entries_archived ON public.journal_entries(user_id, is_archived);

CREATE TRIGGER trg_journal_entries_updated_at
  BEFORE UPDATE ON public.journal_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.knowledge_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content_markdown text NOT NULL,
  source_reference text,
  subject_id uuid REFERENCES public.learning_subjects(id) ON DELETE SET NULL,
  book_id uuid REFERENCES public.books(id) ON DELETE SET NULL,
  journal_entry_id uuid REFERENCES public.journal_entries(id) ON DELETE SET NULL,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_knowledge_notes_user ON public.knowledge_notes(user_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_knowledge_notes_subject ON public.knowledge_notes(subject_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_notes_book ON public.knowledge_notes(book_id);

CREATE TRIGGER trg_knowledge_notes_updated_at
  BEFORE UPDATE ON public.knowledge_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_tags_user ON public.tags(user_id);

CREATE TRIGGER trg_tags_updated_at
  BEFORE UPDATE ON public.tags
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.journal_entry_tags (
  journal_entry_id uuid NOT NULL REFERENCES public.journal_entries(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (journal_entry_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_journal_entry_tags_tag ON public.journal_entry_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_journal_entry_tags_user ON public.journal_entry_tags(user_id);

CREATE TABLE IF NOT EXISTS public.weekly_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start_date date NOT NULL,
  week_end_date date NOT NULL,
  metrics_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  wins text,
  challenges text,
  reflection text NOT NULL,
  next_week_focus text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, week_start_date)
);

CREATE INDEX IF NOT EXISTS idx_weekly_reviews_user_date ON public.weekly_reviews(user_id, week_start_date DESC);

CREATE TRIGGER trg_weekly_reviews_updated_at
  BEFORE UPDATE ON public.weekly_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.monthly_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month_start_date date NOT NULL,
  metrics_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  highlights text,
  lessons_learned text,
  reflection text NOT NULL,
  next_month_focus text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, month_start_date)
);

CREATE INDEX IF NOT EXISTS idx_monthly_reviews_user_date ON public.monthly_reviews(user_id, month_start_date DESC);

CREATE TRIGGER trg_monthly_reviews_updated_at
  BEFORE UPDATE ON public.monthly_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
