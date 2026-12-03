-- 0007_physical_development.sql
-- Entitas Physical Development: sesi lari dan latihan kekuatan/workout

CREATE TABLE IF NOT EXISTS public.running_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  title text,
  distance_km numeric(6, 2) CHECK (distance_km IS NULL OR distance_km > 0),
  duration_seconds integer NOT NULL CHECK (duration_seconds > 0),
  pace_sec_per_km integer CHECK (pace_sec_per_km IS NULL OR pace_sec_per_km > 0),
  elevation_gain_m integer CHECK (elevation_gain_m IS NULL OR elevation_gain_m >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_running_sessions_user_date ON public.running_sessions(user_id, session_date);

CREATE TRIGGER trg_running_sessions_updated_at
  BEFORE UPDATE ON public.running_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  workout_type text NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  exercises_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  perceived_effort smallint CHECK (perceived_effort IS NULL OR perceived_effort BETWEEN 1 AND 10),
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_workout_sessions_user_date ON public.workout_sessions(user_id, session_date);

CREATE TRIGGER trg_workout_sessions_updated_at
  BEFORE UPDATE ON public.workout_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
