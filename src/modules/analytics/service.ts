import type { SupabaseClient } from '@supabase/supabase-js';
import { addDays, getMonthBounds, getWeekBounds } from '@/lib/dates/timezone';
import type {
  MonthlyReview,
  UserSettings,
  WeeklyReview,
} from '@/types/database';

export interface PeriodMetrics {
  startDate: string;
  endDate: string;
  activitiesTotal: number;
  activitiesCompleted: number;
  studyMinutes: number;
  studySessions: number;
  pagesRead: number;
  booksCompleted: number;
  habitLogsCompleted: number;
  physicalSessions: number;
  physicalMinutes: number;
  runningKm: number;
  journalEntries: number;
}

export interface SubjectHoursDatum {
  name: string;
  hours: number;
  sessions: number;
}

export interface DailyActivityTrendDatum {
  date: string;
  label: string;
  studyMinutes: number;
  completedActivities: number;
  habitsDone: number;
}

export interface AnalyticsOverview {
  todayStr: string;
  settings: UserSettings;
  daily: PeriodMetrics;
  weekly: PeriodMetrics;
  previousWeek: PeriodMetrics;
  monthly: PeriodMetrics;
  previousMonth: PeriodMetrics;
  studyBySubject: SubjectHoursDatum[];
  weeklyTrend: DailyActivityTrendDatum[];
  weeklyReviews: WeeklyReview[];
  monthlyReviews: MonthlyReview[];
}

async function computePeriodMetrics(
  supabase: SupabaseClient,
  userId: string,
  startDate: string,
  endDate: string
): Promise<PeriodMetrics> {
  const [
    { data: acts },
    { data: studies },
    { data: readings },
    { data: booksDone },
    { data: habitLogs },
    { data: runs },
    { data: workouts },
    { data: journals },
  ] = await Promise.all([
    supabase
      .from('activities')
      .select('status')
      .eq('user_id', userId)
      .gte('scheduled_date', startDate)
      .lte('scheduled_date', endDate),
    supabase
      .from('study_sessions')
      .select('duration_minutes')
      .eq('user_id', userId)
      .gte('session_date', startDate)
      .lte('session_date', endDate),
    supabase
      .from('reading_sessions')
      .select('pages_read')
      .eq('user_id', userId)
      .gte('session_date', startDate)
      .lte('session_date', endDate),
    supabase
      .from('books')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('completed_on', startDate)
      .lte('completed_on', endDate),
    supabase
      .from('habit_logs')
      .select('status')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('log_date', startDate)
      .lte('log_date', endDate),
    supabase
      .from('running_sessions')
      .select('distance_km, duration_seconds')
      .eq('user_id', userId)
      .gte('session_date', startDate)
      .lte('session_date', endDate),
    supabase
      .from('workout_sessions')
      .select('duration_minutes')
      .eq('user_id', userId)
      .gte('session_date', startDate)
      .lte('session_date', endDate),
    supabase
      .from('journal_entries')
      .select('id')
      .eq('user_id', userId)
      .gte('entry_date', startDate)
      .lte('entry_date', endDate),
  ]);

  const actRows = (acts ?? []) as Array<{ status: string }>;
  const studyRows = (studies ?? []) as Array<{ duration_minutes: number }>;
  const readRows = (readings ?? []) as Array<{ pages_read: number }>;
  const runRows = (runs ?? []) as Array<{
    distance_km: number | null;
    duration_seconds: number;
  }>;
  const woRows = (workouts ?? []) as Array<{ duration_minutes: number }>;

  const runMinutes = Math.round(
    runRows.reduce((a, r) => a + (r.duration_seconds || 0), 0) / 60
  );
  const woMinutes = woRows.reduce((a, w) => a + (w.duration_minutes || 0), 0);

  return {
    startDate,
    endDate,
    activitiesTotal: actRows.length,
    activitiesCompleted: actRows.filter((a) => a.status === 'completed').length,
    studyMinutes: studyRows.reduce((a, s) => a + (s.duration_minutes || 0), 0),
    studySessions: studyRows.length,
    pagesRead: readRows.reduce((a, r) => a + (r.pages_read || 0), 0),
    booksCompleted: (booksDone ?? []).length,
    habitLogsCompleted: (habitLogs ?? []).length,
    physicalSessions: runRows.length + woRows.length,
    physicalMinutes: runMinutes + woMinutes,
    runningKm:
      Math.round(runRows.reduce((a, r) => a + Number(r.distance_km ?? 0), 0) * 100) /
      100,
    journalEntries: (journals ?? []).length,
  };
}

export async function getAnalyticsOverview(
  supabase: SupabaseClient,
  userId: string,
  todayStr: string,
  settings: UserSettings
): Promise<AnalyticsOverview> {
  const currentWeek = getWeekBounds(todayStr, settings.week_starts_on);
  const prevWeekRef = addDays(currentWeek.start, -1);
  const prevWeek = getWeekBounds(prevWeekRef, settings.week_starts_on);

  const currentMonth = getMonthBounds(todayStr);
  const prevMonthRef = addDays(currentMonth.start, -1);
  const prevMonth = getMonthBounds(prevMonthRef);

  const [
    daily,
    weekly,
    previousWeek,
    monthly,
    previousMonth,
    { data: subjects },
    { data: monthStudies },
    { data: weekActs },
    { data: weekStudies },
    { data: weekHabits },
    { data: weeklyReviews },
    { data: monthlyReviews },
  ] = await Promise.all([
    computePeriodMetrics(supabase, userId, todayStr, todayStr),
    computePeriodMetrics(supabase, userId, currentWeek.start, currentWeek.end),
    computePeriodMetrics(supabase, userId, prevWeek.start, prevWeek.end),
    computePeriodMetrics(supabase, userId, currentMonth.start, currentMonth.end),
    computePeriodMetrics(supabase, userId, prevMonth.start, prevMonth.end),
    supabase.from('learning_subjects').select('id, name').eq('user_id', userId),
    supabase
      .from('study_sessions')
      .select('subject_id, duration_minutes')
      .eq('user_id', userId)
      .gte('session_date', currentMonth.start)
      .lte('session_date', currentMonth.end),
    supabase
      .from('activities')
      .select('scheduled_date, status')
      .eq('user_id', userId)
      .gte('scheduled_date', currentWeek.start)
      .lte('scheduled_date', currentWeek.end),
    supabase
      .from('study_sessions')
      .select('session_date, duration_minutes')
      .eq('user_id', userId)
      .gte('session_date', currentWeek.start)
      .lte('session_date', currentWeek.end),
    supabase
      .from('habit_logs')
      .select('log_date, status')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('log_date', currentWeek.start)
      .lte('log_date', currentWeek.end),
    supabase
      .from('weekly_reviews')
      .select('*')
      .eq('user_id', userId)
      .order('week_start_date', { ascending: false })
      .limit(12),
    supabase
      .from('monthly_reviews')
      .select('*')
      .eq('user_id', userId)
      .order('month_start_date', { ascending: false })
      .limit(12),
  ]);

  const subjectNameById = new Map(
    ((subjects ?? []) as Array<{ id: string; name: string }>).map((s) => [s.id, s.name])
  );
  const bySubjectMap = new Map<string, { minutes: number; sessions: number }>();

  for (const row of (monthStudies ?? []) as Array<{
    subject_id: string;
    duration_minutes: number;
  }>) {
    const prev = bySubjectMap.get(row.subject_id) ?? { minutes: 0, sessions: 0 };
    bySubjectMap.set(row.subject_id, {
      minutes: prev.minutes + row.duration_minutes,
      sessions: prev.sessions + 1,
    });
  }

  const studyBySubject: SubjectHoursDatum[] = Array.from(bySubjectMap.entries())
    .map(([subjId, agg]) => ({
      name: subjectNameById.get(subjId) ?? 'Lainnya',
      hours: Math.round((agg.minutes / 60) * 10) / 10,
      sessions: agg.sessions,
    }))
    .sort((a, b) => b.hours - a.hours);

  const weeklyTrend: DailyActivityTrendDatum[] = currentWeek.days.map((day) => {
    const dayStudy = ((weekStudies ?? []) as Array<{
      session_date: string;
      duration_minutes: number;
    }>)
      .filter((s) => s.session_date === day)
      .reduce((acc, s) => acc + s.duration_minutes, 0);

    const dayCompletedActs = ((weekActs ?? []) as Array<{
      scheduled_date: string;
      status: string;
    }>).filter((a) => a.scheduled_date === day && a.status === 'completed').length;

    const dayHabits = ((weekHabits ?? []) as Array<{ log_date: string }>).filter(
      (h) => h.log_date === day
    ).length;

    return {
      date: day,
      label: day.slice(5),
      studyMinutes: dayStudy,
      completedActivities: dayCompletedActs,
      habitsDone: dayHabits,
    };
  });

  return {
    todayStr,
    settings,
    daily,
    weekly,
    previousWeek,
    monthly,
    previousMonth,
    studyBySubject,
    weeklyTrend,
    weeklyReviews: (weeklyReviews ?? []) as WeeklyReview[],
    monthlyReviews: (monthlyReviews ?? []) as MonthlyReview[],
  };
}
