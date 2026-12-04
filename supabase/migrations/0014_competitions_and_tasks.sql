-- 0014_competitions_and_tasks.sql
-- Manajemen Lomba dan Tugas (terhubung dengan learning_subjects)

CREATE TABLE IF NOT EXISTS public.competitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  organizer text,
  category text,
  status text NOT NULL DEFAULT 'exploring' CHECK (
    status IN (
      'exploring',
      'registered',
      'in_progress',
      'submitted',
      'finalist',
      'finished',
      'withdrawn'
    )
  ),
  registration_deadline date,
  submission_deadline date,
  event_date date,
  team_info text,
  url text,
  result_notes text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_competitions_user_status
  ON public.competitions(user_id, status);

CREATE INDEX IF NOT EXISTS idx_competitions_deadlines
  ON public.competitions(user_id, submission_deadline, registration_deadline);

CREATE TRIGGER trg_competitions_updated_at
  BEFORE UPDATE ON public.competitions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  competition_id uuid REFERENCES public.competitions(id) ON DELETE SET NULL,
  subject_id uuid REFERENCES public.learning_subjects(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  context_label text,
  due_date date,
  due_time time,
  priority text NOT NULL DEFAULT 'medium' CHECK (
    priority IN ('low', 'medium', 'high', 'critical')
  ),
  status text NOT NULL DEFAULT 'todo' CHECK (
    status IN ('todo', 'in_progress', 'review', 'done')
  ),
  submission_url text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_status_due
  ON public.tasks(user_id, status, due_date);

CREATE INDEX IF NOT EXISTS idx_tasks_competition
  ON public.tasks(competition_id);

CREATE INDEX IF NOT EXISTS idx_tasks_subject
  ON public.tasks(subject_id);

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "competitions_owner_all" ON public.competitions;
CREATE POLICY "competitions_owner_all" ON public.competitions
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "tasks_owner_all" ON public.tasks;
CREATE POLICY "tasks_owner_all" ON public.tasks
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.competitions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
