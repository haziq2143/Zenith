import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile, UserSettings } from '@/types/database';
import { DEFAULT_TIMEZONE } from '@/lib/dates/timezone';

export const getUserIdentityContext = cache(
  async (
    supabase: SupabaseClient,
    userId: string
  ): Promise<{
    profile: Profile | null;
    settings: UserSettings;
  }> => {
    const [{ data: profileData }, { data: settingsData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    ]);

    const fallbackSettings: UserSettings = {
      id: '',
      user_id: userId,
      timezone: DEFAULT_TIMEZONE,
      locale: 'id',
      week_starts_on: 1,
      daily_plan_target_pct: 80,
      monthly_books_target: 2,
      monthly_journal_target: 10,
      monthly_exercise_target: 12,
      monthly_learning_target: 20,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return {
      profile: (profileData as Profile | null) ?? null,
      settings: (settingsData as UserSettings | null) ?? fallbackSettings,
    };
  }
);

export async function exportAllUserData(supabase: SupabaseClient, userId: string) {
  const [
    profile,
    settings,
    prayerPreferences,
    goals,
    categories,
    activities,
    subjects,
    paths,
    topics,
    studySessions,
    books,
    readingSessions,
    bookNotes,
    habits,
    habitLogs,
    runningSessions,
    workoutSessions,
    journalEntries,
    knowledgeNotes,
    tags,
    weeklyReviews,
    monthlyReviews,
    learningJournalLinks,
    competitions,
    tasks,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId),
    supabase.from('user_settings').select('*').eq('user_id', userId),
    supabase.from('prayer_preferences').select('*').eq('user_id', userId),
    supabase.from('goals').select('*').eq('user_id', userId),
    supabase.from('activity_categories').select('*').eq('user_id', userId),
    supabase.from('activities').select('*').eq('user_id', userId),
    supabase.from('learning_subjects').select('*').eq('user_id', userId),
    supabase.from('learning_paths').select('*').eq('user_id', userId),
    supabase.from('learning_topics').select('*').eq('user_id', userId),
    supabase.from('study_sessions').select('*').eq('user_id', userId),
    supabase.from('books').select('*').eq('user_id', userId),
    supabase.from('reading_sessions').select('*').eq('user_id', userId),
    supabase.from('book_notes').select('*').eq('user_id', userId),
    supabase.from('habits').select('*').eq('user_id', userId),
    supabase.from('habit_logs').select('*').eq('user_id', userId),
    supabase.from('running_sessions').select('*').eq('user_id', userId),
    supabase.from('workout_sessions').select('*').eq('user_id', userId),
    supabase.from('journal_entries').select('*').eq('user_id', userId),
    supabase.from('knowledge_notes').select('*').eq('user_id', userId),
    supabase.from('tags').select('*').eq('user_id', userId),
    supabase.from('weekly_reviews').select('*').eq('user_id', userId),
    supabase.from('monthly_reviews').select('*').eq('user_id', userId),
    supabase.from('learning_journal_links').select('*').eq('user_id', userId),
    supabase.from('competitions').select('*').eq('user_id', userId),
    supabase.from('tasks').select('*').eq('user_id', userId),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    product: 'ZENITH',
    version: '1.0',
    data: {
      profile: profile.data ?? [],
      settings: settings.data ?? [],
      prayerPreferences: prayerPreferences.data ?? [],
      goals: goals.data ?? [],
      activityCategories: categories.data ?? [],
      activities: activities.data ?? [],
      learningSubjects: subjects.data ?? [],
      learningPaths: paths.data ?? [],
      learningTopics: topics.data ?? [],
      studySessions: studySessions.data ?? [],
      books: books.data ?? [],
      readingSessions: readingSessions.data ?? [],
      bookNotes: bookNotes.data ?? [],
      habits: habits.data ?? [],
      habitLogs: habitLogs.data ?? [],
      runningSessions: runningSessions.data ?? [],
      workoutSessions: workoutSessions.data ?? [],
      journalEntries: journalEntries.data ?? [],
      knowledgeNotes: knowledgeNotes.data ?? [],
      tags: tags.data ?? [],
      weeklyReviews: weeklyReviews.data ?? [],
      monthlyReviews: monthlyReviews.data ?? [],
      learningJournalLinks: learningJournalLinks.data ?? [],
      competitions: competitions.data ?? [],
      tasks: tasks.data ?? [],
    },
  };
}
