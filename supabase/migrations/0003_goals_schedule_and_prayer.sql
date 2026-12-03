-- 0003_goals_schedule_and_prayer.sql
-- Entitas goals, manajemen jadwal, dan integrasi waktu salat

CREATE TABLE IF NOT EXISTS public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  domain text NOT NULL DEFAULT 'general' CHECK (
    domain IN ('general', 'learning', 'library', 'habits', 'physical', 'journal')
  ),
  target_value numeric(10, 2),
  current_value numeric(10, 2) NOT NULL DEFAULT 0,
  unit text,
  target_date date,
  status text NOT NULL DEFAULT 'active' CHECK (
    status IN ('active', 'completed', 'paused', 'archived')
  ),
  is_daily_priority boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_goals_user_status ON public.goals(user_id, status);
CREATE INDEX IF NOT EXISTS idx_goals_user_priority ON public.goals(user_id, is_daily_priority);

CREATE TRIGGER trg_goals_updated_at
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.activity_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  color_token text NOT NULL DEFAULT 'navy',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_activity_categories_user ON public.activity_categories(user_id);

CREATE TRIGGER trg_activity_categories_updated_at
  BEFORE UPDATE ON public.activity_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.recurrence_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  interval_count integer NOT NULL DEFAULT 1 CHECK (interval_count >= 1),
  days_of_week smallint[] NOT NULL DEFAULT '{}',
  ends_on date,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_recurrence_rules_user ON public.recurrence_rules(user_id);

CREATE TRIGGER trg_recurrence_rules_updated_at
  BEFORE UPDATE ON public.recurrence_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.activity_categories(id) ON DELETE SET NULL,
  recurrence_rule_id uuid REFERENCES public.recurrence_rules(id) ON DELETE SET NULL,
  goal_id uuid REFERENCES public.goals(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  scheduled_date date NOT NULL,
  start_time time,
  end_time time,
  timezone_snapshot text NOT NULL DEFAULT 'Asia/Jakarta',
  priority text NOT NULL DEFAULT 'medium' CHECK (
    priority IN ('low', 'medium', 'high', 'critical')
  ),
  status text NOT NULL DEFAULT 'planned' CHECK (
    status IN ('planned', 'completed', 'skipped', 'rescheduled')
  ),
  is_daily_priority boolean NOT NULL DEFAULT false,
  linked_module text CHECK (
    linked_module IN ('learning', 'library', 'habits', 'physical', 'journal', 'goals')
  ),
  linked_entity_id uuid,
  notes text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_activities_time_order CHECK (
    end_time IS NULL OR start_time IS NULL OR end_time >= start_time
  )
);

CREATE INDEX IF NOT EXISTS idx_activities_user_date ON public.activities(user_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_activities_user_status ON public.activities(user_id, status);
CREATE INDEX IF NOT EXISTS idx_activities_category ON public.activities(category_id);
CREATE INDEX IF NOT EXISTS idx_activities_goal ON public.activities(goal_id);
CREATE INDEX IF NOT EXISTS idx_activities_recurrence ON public.activities(recurrence_rule_id);

CREATE TRIGGER trg_activities_updated_at
  BEFORE UPDATE ON public.activities
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.prayer_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  location_label text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  calculation_method text NOT NULL DEFAULT 'kemenag' CHECK (
    calculation_method IN (
      'kemenag',
      'mwl',
      'isna',
      'egypt',
      'makkah',
      'karachi',
      'singapore',
      'tehran',
      'turkey'
    )
  ),
  madhab text NOT NULL DEFAULT 'shafi' CHECK (madhab IN ('shafi', 'hanafi')),
  timezone text NOT NULL DEFAULT 'Asia/Jakarta',
  reminders_enabled boolean NOT NULL DEFAULT false,
  reminder_offset_minutes smallint NOT NULL DEFAULT 10 CHECK (reminder_offset_minutes BETWEEN 0 AND 60),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_prayer_preferences_user ON public.prayer_preferences(user_id);

CREATE TRIGGER trg_prayer_preferences_updated_at
  BEFORE UPDATE ON public.prayer_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.prayer_time_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cache_date date NOT NULL,
  latitude numeric(9, 6) NOT NULL,
  longitude numeric(9, 6) NOT NULL,
  calculation_method text NOT NULL,
  timezone text NOT NULL,
  subuh time NOT NULL,
  zuhur time NOT NULL,
  asar time NOT NULL,
  magrib time NOT NULL,
  isya time NOT NULL,
  provider_source text NOT NULL DEFAULT 'adhan_local',
  fetched_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  is_stale boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, cache_date, calculation_method)
);

CREATE INDEX IF NOT EXISTS idx_prayer_cache_user_date ON public.prayer_time_cache(user_id, cache_date);

CREATE TRIGGER trg_prayer_time_cache_updated_at
  BEFORE UPDATE ON public.prayer_time_cache
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
