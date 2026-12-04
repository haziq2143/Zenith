import type { SupabaseClient } from '@supabase/supabase-js';
import {
  getLocalDateString,
  getLocalTimeString,
  getMonthBounds,
  getWeekBounds,
} from '@/lib/dates/timezone';
import type { PrayerScheduleResult } from '@/lib/prayer/provider';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getPrayerScheduleForDate } from '@/modules/prayer/service';
import { getScheduleDataForRange } from '@/modules/schedule/service';
import type { ExpandedActivity } from '@/modules/schedule/recurrence';
import { getHabitsAndGoalsOverview, type HabitWithStats } from '@/modules/habits/service';
import type { Book, Competition, Goal, LearningSubject, Task } from '@/types/database';

export interface CommandCenterData {
  todayStr: string;
  nowHm: string;
  timezone: string;
  displayName: string;
  dailyPlanTargetPct: number;
  todayActivities: ExpandedActivity[];
  nextActivity: ExpandedActivity | null;
  priorityActivities: ExpandedActivity[];
  priorityGoals: Goal[];
  habitsToday: HabitWithStats[];
  prayerResult: PrayerScheduleResult;
  learningSummary: {
    weekStudyMinutes: number;
    monthStudySessions: number;
    completedTopics: number;
    totalTopics: number;
    subjects: Pick<LearningSubject, 'id' | 'name'>[];
  };
  currentBooks: Book[];
  upcomingTasks: Task[];
  activeCompetitions: Competition[];
}

export async function getCommandCenterData(
  supabase: SupabaseClient,
  userId: string,
  emailFallback: string
): Promise<CommandCenterData> {
  const { profile, settings } = await getUserIdentityContext(supabase, userId);
  const todayStr = getLocalDateString(settings.timezone);
  const nowHm = getLocalTimeString(settings.timezone);
  const week = getWeekBounds(todayStr, settings.week_starts_on);
  const month = getMonthBounds(todayStr);

  const [
    scheduleData,
    habitsData,
    prayerResult,
    { data: weekStudies },
    { data: monthStudies },
    { data: topicsData },
    { data: subjectsData },
    { data: readingBooks },
    { data: upcomingTasksData },
    { data: activeCompetitionsData },
  ] = await Promise.all([
    getScheduleDataForRange(supabase, userId, todayStr, todayStr),
    getHabitsAndGoalsOverview(supabase, userId, todayStr),
    getPrayerScheduleForDate(supabase, userId, todayStr),
    supabase
      .from('study_sessions')
      .select('duration_minutes')
      .eq('user_id', userId)
      .gte('session_date', week.start)
      .lte('session_date', week.end),
    supabase
      .from('study_sessions')
      .select('id')
      .eq('user_id', userId)
      .gte('session_date', month.start)
      .lte('session_date', month.end),
    supabase.from('learning_topics').select('status').eq('user_id', userId),
    supabase
      .from('learning_subjects')
      .select('id, name')
      .eq('user_id', userId)
      .eq('is_archived', false)
      .order('sort_order', { ascending: true }),
    supabase
      .from('books')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'reading')
      .order('updated_at', { ascending: false })
      .limit(3),
    supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .neq('status', 'done')
      .order('due_date', { ascending: true, nullsFirst: false })
      .limit(5),
    supabase
      .from('competitions')
      .select('*')
      .eq('user_id', userId)
      .not('status', 'in', '(finished,withdrawn)')
      .order('submission_deadline', { ascending: true, nullsFirst: false })
      .limit(3),
  ]);

  const todayActivities = scheduleData.activities;
  const plannedActs = todayActivities.filter((a) => a.status === 'planned');
  const nextActivity =
    plannedActs.find((a) => a.start_time && a.start_time.slice(0, 5) >= nowHm) ??
    plannedActs[0] ??
    null;

  const priorityActivities = todayActivities.filter((a) => a.is_daily_priority);
  const priorityGoals = habitsData.goals.filter(
    (g) => g.status === 'active' && g.is_daily_priority
  );

  const habitsToday = habitsData.habitsWithStats.filter(
    (h) => h.stats.isScheduledToday
  );

  const topicRows = (topicsData ?? []) as Array<{ status: string }>;

  return {
    todayStr,
    nowHm,
    timezone: settings.timezone,
    displayName: profile?.full_name?.trim() || emailFallback.split('@')[0] || 'Pemilik',
    dailyPlanTargetPct: settings.daily_plan_target_pct,
    todayActivities,
    nextActivity,
    priorityActivities,
    priorityGoals,
    habitsToday,
    prayerResult,
    learningSummary: {
      weekStudyMinutes: ((weekStudies ?? []) as Array<{ duration_minutes: number }>).reduce(
        (acc, s) => acc + s.duration_minutes,
        0
      ),
      monthStudySessions: (monthStudies ?? []).length,
      completedTopics: topicRows.filter((t) => t.status === 'completed').length,
      totalTopics: topicRows.length,
      subjects: (subjectsData ?? []) as Pick<LearningSubject, 'id' | 'name'>[],
    },
    currentBooks: (readingBooks ?? []) as Book[],
    upcomingTasks: (upcomingTasksData ?? []) as Task[],
    activeCompetitions: (activeCompetitionsData ?? []) as Competition[],
  };
}
