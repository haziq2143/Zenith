-- 0009_rls_policies.sql
-- Row Level Security (RLS) ketat untuk seluruh 25 tabel dan bucket Supabase Storage

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurrence_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_time_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.running_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_entry_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_reviews ENABLE ROW LEVEL SECURITY;

-- Profiles (memakai id = auth.uid())
CREATE POLICY "profiles_owner_all" ON public.profiles
  FOR ALL
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Helper DO block untuk menerapkan kebijakan standar kepemilikan user_id
DO $$
DECLARE
  tbl text;
  user_owned_tables text[] := ARRAY[
    'user_settings',
    'goals',
    'activity_categories',
    'recurrence_rules',
    'activities',
    'prayer_preferences',
    'prayer_time_cache',
    'learning_subjects',
    'learning_paths',
    'learning_topics',
    'study_sessions',
    'books',
    'reading_sessions',
    'book_notes',
    'habits',
    'habit_logs',
    'running_sessions',
    'workout_sessions',
    'journal_entries',
    'knowledge_notes',
    'tags',
    'journal_entry_tags',
    'weekly_reviews',
    'monthly_reviews'
  ];
BEGIN
  FOREACH tbl IN ARRAY user_owned_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', tbl || '_owner_all', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl || '_owner_all',
      tbl
    );
  END LOOP;
END;
$$;

-- Supabase Storage: Bucket privat untuk sampul buku
INSERT INTO storage.buckets (id, name, public)
VALUES ('book-covers', 'book-covers', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "book_covers_owner_select" ON storage.objects;
CREATE POLICY "book_covers_owner_select" ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'book-covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "book_covers_owner_insert" ON storage.objects;
CREATE POLICY "book_covers_owner_insert" ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'book-covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "book_covers_owner_update" ON storage.objects;
CREATE POLICY "book_covers_owner_update" ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'book-covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'book-covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "book_covers_owner_delete" ON storage.objects;
CREATE POLICY "book_covers_owner_delete" ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'book-covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
