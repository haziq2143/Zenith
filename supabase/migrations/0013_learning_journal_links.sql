-- 0013_learning_journal_links.sql
-- Daftar link jurnal / paper yang harus dipelajari per bidang di Akademi Belajar

CREATE TABLE IF NOT EXISTS public.learning_journal_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  url text NOT NULL,
  title text,
  status text NOT NULL DEFAULT 'to_study' CHECK (
    status IN ('to_study', 'studying', 'completed')
  ),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_learning_journal_links_user_subject
  ON public.learning_journal_links(user_id, subject_id);

CREATE INDEX IF NOT EXISTS idx_learning_journal_links_user_status
  ON public.learning_journal_links(user_id, status);

CREATE TRIGGER trg_learning_journal_links_updated_at
  BEFORE UPDATE ON public.learning_journal_links
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.learning_journal_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "learning_journal_links_owner_all" ON public.learning_journal_links;
CREATE POLICY "learning_journal_links_owner_all" ON public.learning_journal_links
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_journal_links TO authenticated;
