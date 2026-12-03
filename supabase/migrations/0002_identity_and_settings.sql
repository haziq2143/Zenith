-- 0002_identity_and_settings.sql
-- Entitas identitas dan preferensi pengguna (akses privat single-user)

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  bio text,
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  timezone text NOT NULL DEFAULT 'Asia/Jakarta',
  locale text NOT NULL DEFAULT 'id',
  week_starts_on smallint NOT NULL DEFAULT 1 CHECK (week_starts_on BETWEEN 0 AND 6),
  daily_plan_target_pct smallint NOT NULL DEFAULT 80 CHECK (daily_plan_target_pct BETWEEN 1 AND 100),
  monthly_books_target smallint NOT NULL DEFAULT 2 CHECK (monthly_books_target >= 0),
  monthly_journal_target smallint NOT NULL DEFAULT 10 CHECK (monthly_journal_target >= 0),
  monthly_exercise_target smallint NOT NULL DEFAULT 12 CHECK (monthly_exercise_target >= 0),
  monthly_learning_target smallint NOT NULL DEFAULT 20 CHECK (monthly_learning_target >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON public.user_settings(user_id);

CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
