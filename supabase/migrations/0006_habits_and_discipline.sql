-- 0006_habits_and_discipline.sql
-- Entitas Habit & Discipline: definisi habit dan log harian

CREATE TABLE IF NOT EXISTS public.habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id uuid REFERENCES public.goals(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  habit_type text NOT NULL DEFAULT 'boolean' CHECK (habit_type IN ('boolean', 'numeric')),
  frequency_type text NOT NULL DEFAULT 'daily' CHECK (
    frequency_type IN ('daily', 'specific_days', 'weekly_target')
  ),
  target_days smallint[] NOT NULL DEFAULT '{1,2,3,4,5,6,0}',
  weekly_target_count smallint CHECK (
    weekly_target_count IS NULL OR weekly_target_count BETWEEN 1 AND 7
  ),
  target_value numeric(10, 2) CHECK (target_value IS NULL OR target_value > 0),
  unit text,
  allow_multiple_logs boolean NOT NULL DEFAULT false,
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_habits_user_archived ON public.habits(user_id, is_archived);
CREATE INDEX IF NOT EXISTS idx_habits_goal ON public.habits(goal_id);

CREATE TRIGGER trg_habits_updated_at
  BEFORE UPDATE ON public.habits
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.habit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id uuid NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'skipped', 'partial')),
  numeric_value numeric(10, 2),
  is_primary boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date ON public.habit_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit_date ON public.habit_logs(habit_id, log_date);
CREATE UNIQUE INDEX IF NOT EXISTS uq_habit_logs_single_per_day
  ON public.habit_logs(habit_id, log_date)
  WHERE is_primary = true;

CREATE TRIGGER trg_habit_logs_updated_at
  BEFORE UPDATE ON public.habit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
