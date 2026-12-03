-- 0004_learning_academy.sql
-- Entitas Learning Academy: subjects, paths, topics/subtopics, dan study sessions

CREATE TABLE IF NOT EXISTS public.learning_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_learning_subjects_user ON public.learning_subjects(user_id, is_archived, sort_order);

CREATE TRIGGER trg_learning_subjects_updated_at
  BEFORE UPDATE ON public.learning_subjects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  target_hours numeric(6, 2) CHECK (target_hours IS NULL OR target_hours >= 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_learning_paths_user_subject ON public.learning_paths(user_id, subject_id);

CREATE TRIGGER trg_learning_paths_updated_at
  BEFORE UPDATE ON public.learning_paths
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.learning_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.learning_subjects(id) ON DELETE CASCADE,
  path_id uuid REFERENCES public.learning_paths(id) ON DELETE SET NULL,
  parent_topic_id uuid REFERENCES public.learning_topics(id) ON DELETE CASCADE,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'not_started' CHECK (
    status IN ('not_started', 'in_progress', 'completed')
  ),
  sort_order integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_learning_topics_user_subject ON public.learning_topics(user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_learning_topics_path ON public.learning_topics(path_id);
CREATE INDEX IF NOT EXISTS idx_learning_topics_parent ON public.learning_topics(parent_topic_id);

CREATE TRIGGER trg_learning_topics_updated_at
  BEFORE UPDATE ON public.learning_topics
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.learning_subjects(id) ON DELETE RESTRICT,
  path_id uuid REFERENCES public.learning_paths(id) ON DELETE SET NULL,
  topic_id uuid REFERENCES public.learning_topics(id) ON DELETE SET NULL,
  session_date date NOT NULL,
  started_at timestamptz,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  summary text,
  key_takeaways text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_date ON public.study_sessions(user_id, session_date);
CREATE INDEX IF NOT EXISTS idx_study_sessions_subject ON public.study_sessions(subject_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_topic ON public.study_sessions(topic_id);

CREATE TRIGGER trg_study_sessions_updated_at
  BEFORE UPDATE ON public.study_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
