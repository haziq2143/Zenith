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

export interface AnalyticsRawDataset {
  activities: Array<{ scheduled_date: string; status: string }>;
  studies: Array<{ session_date: string; subject_id: string; duration_minutes: number }>;
  readings: Array<{ session_date: string; pages_read: number }>;
  booksCompleted: Array<{ completed_on: string | null }>;
  habitLogs: Array<{ log_date: string }>;
  runs: Array<{ session_date: string; distance_km: number | null; duration_seconds: number }>;
  workouts: Array<{ session_date: string; duration_minutes: number }>;
  journals: Array<{ entry_date: string }>;
}

function inRange(date: string | null | undefined, start: string, end: string): boolean {
  return Boolean(date && date >= start && date <= end);
}

/**
 * Mengagregasi metrik untuk satu rentang tanggal secara murni di memori
 * sehingga database hanya perlu di-query 1 kali per tabel.
 */
export function aggregatePeriodMetrics(
  raw: AnalyticsRawDataset,
  startDate: string,
  endDate: string
): PeriodMetrics {
  const acts = raw.activities.filter((a) => inRange(a.scheduled_date, startDate, endDate));
  const studies = raw.studies.filter((s) => inRange(s.session_date, startDate, endDate));
  const readings = raw.readings.filter((r) => inRange(r.session_date, startDate, endDate));
  const booksDone = raw.booksCompleted.filter((b) =>
    inRange(b.completed_on, startDate, endDate)
  );
  const habitLogs = raw.habitLogs.filter((h) => inRange(h.log_date, startDate, endDate));
  const runs = raw.runs.filter((r) => inRange(r.session_date, startDate, endDate));
  const workouts = raw.workouts.filter((w) => inRange(w.session_date, startDate, endDate));
  const journals = raw.journals.filter((j) => inRange(j.entry_date, startDate, endDate));

  const runMinutes = Math.round(
    runs.reduce((a, r) => a + (r.duration_seconds || 0), 0) / 60
  );
  const woMinutes = workouts.reduce((a, w) => a + (w.duration_minutes || 0), 0);

  return {
    startDate,
    endDate,
    activitiesTotal: acts.length,
    activitiesCompleted: acts.filter((a) => a.status === 'completed').length,
    studyMinutes: studies.reduce((a, s) => a + (s.duration_minutes || 0), 0),
    studySessions: studies.length,
    pagesRead: readings.reduce((a, r) => a + (r.pages_read || 0), 0),
    booksCompleted: booksDone.length,
    habitLogsCompleted: habitLogs.length,
    physicalSessions: runs.length + workouts.length,
    physicalMinutes: runMinutes + woMinutes,
    runningKm:
      Math.round(runs.reduce((a, r) => a + Number(r.distance_km ?? 0), 0) * 100) / 100,
    journalEntries: journals.length,
  };
}

export async function getAnalyticsOverview(
  supabase: SupabaseClient,
  userId: string,
  todayStr: string,
  settings: UserSettings
): Promise<AnalyticsOverview> {
  const currentWeek = getWeekBounds(todayStr, settings.week_starts_on);
  const prevWeek = getWeekBounds(addDays(currentWeek.start, -1), settings.week_starts_on);

  const currentMonth = getMonthBounds(todayStr);
  const prevMonth = getMonthBounds(addDays(currentMonth.start, -1));

  // Ambil rentang terlebar sekali saja agar hemat round-trip ke PostgreSQL
  const minDate = [prevMonth.start, prevWeek.start].sort()[0] ?? prevMonth.start;
  const maxDate = [currentMonth.end, currentWeek.end].sort().reverse()[0] ?? currentMonth.end;

  const [
    { data: acts },
    { data: studies },
    { data: readings },
    { data: booksDone },
    { data: habitLogs },
    { data: runs },
    { data: workouts },
    { data: journals },
    { data: subjects },
    { data: weeklyReviews },
    { data: monthlyReviews },
  ] = await Promise.all([
    supabase
      .from('activities')
      .select('scheduled_date, status')
      .eq('user_id', userId)
      .gte('scheduled_date', minDate)
      .lte('scheduled_date', maxDate),
    supabase
      .from('study_sessions')
      .select('session_date, subject_id, duration_minutes')
      .eq('user_id', userId)
      .gte('session_date', minDate)
      .lte('session_date', maxDate),
    supabase
      .from('reading_sessions')
      .select('session_date, pages_read')
      .eq('user_id', userId)
      .gte('session_date', minDate)
      .lte('session_date', maxDate),
    supabase
      .from('books')
      .select('completed_on')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('completed_on', minDate)
      .lte('completed_on', maxDate),
    supabase
      .from('habit_logs')
      .select('log_date')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('log_date', minDate)
      .lte('log_date', maxDate),
    supabase
      .from('running_sessions')
      .select('session_date, distance_km, duration_seconds')
      .eq('user_id', userId)
      .gte('session_date', minDate)
      .lte('session_date', maxDate),
    supabase
      .from('workout_sessions')
      .select('session_date, duration_minutes')
      .eq('user_id', userId)
      .gte('session_date', minDate)
      .lte('session_date', maxDate),
    supabase
      .from('journal_entries')
      .select('entry_date')
      .eq('user_id', userId)
      .gte('entry_date', minDate)
      .lte('entry_date', maxDate),
    supabase.from('learning_subjects').select('id, name').eq('user_id', userId),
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

  const raw: AnalyticsRawDataset = {
    activities: (acts ?? []) as AnalyticsRawDataset['activities'],
    studies: (studies ?? []) as AnalyticsRawDataset['studies'],
    readings: (readings ?? []) as AnalyticsRawDataset['readings'],
    booksCompleted: (booksDone ?? []) as AnalyticsRawDataset['booksCompleted'],
    habitLogs: (habitLogs ?? []) as AnalyticsRawDataset['habitLogs'],
    runs: (runs ?? []) as AnalyticsRawDataset['runs'],
    workouts: (workouts ?? []) as AnalyticsRawDataset['workouts'],
    journals: (journals ?? []) as AnalyticsRawDataset['journals'],
  };

  const daily = aggregatePeriodMetrics(raw, todayStr, todayStr);
  const weekly = aggregatePeriodMetrics(raw, currentWeek.start, currentWeek.end);
  const previousWeek = aggregatePeriodMetrics(raw, prevWeek.start, prevWeek.end);
  const monthly = aggregatePeriodMetrics(raw, currentMonth.start, currentMonth.end);
  const previousMonth = aggregatePeriodMetrics(raw, prevMonth.start, prevMonth.end);

  const subjectNameById = new Map(
    ((subjects ?? []) as Array<{ id: string; name: string }>).map((s) => [s.id, s.name])
  );
  const bySubjectMap = new Map<string, { minutes: number; sessions: number }>();

  for (const row of raw.studies) {
    if (!inRange(row.session_date, currentMonth.start, currentMonth.end)) continue;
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
    const dayStudy = raw.studies
      .filter((s) => s.session_date === day)
      .reduce((acc, s) => acc + s.duration_minutes, 0);

    const dayCompletedActs = raw.activities.filter(
      (a) => a.scheduled_date === day && a.status === 'completed'
    ).length;

    const dayHabits = raw.habitLogs.filter((h) => h.log_date === day).length;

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
