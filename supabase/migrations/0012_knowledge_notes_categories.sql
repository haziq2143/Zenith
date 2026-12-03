-- 0012_knowledge_notes_categories.sql
-- Menambahkan kategori catatan pembelajaran (artikel, belajar, buku, dll.), URL sumber, dan tautan sesi belajar

ALTER TABLE public.knowledge_notes
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'belajar',
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS study_session_id uuid REFERENCES public.study_sessions(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_knowledge_notes_category
  ON public.knowledge_notes(user_id, category);

CREATE INDEX IF NOT EXISTS idx_knowledge_notes_study_session
  ON public.knowledge_notes(study_session_id);
