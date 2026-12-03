import type { SupabaseClient } from '@supabase/supabase-js';
import type { Goal, Habit, HabitLog } from '@/types/database';
import { addDays } from '@/lib/dates/timezone';
import { calculateHabitStats, type HabitStats } from './streak';

export interface HabitWithStats {
  habit: Habit;
  logs: HabitLog[];
  todayLog: HabitLog | null;
  stats: HabitStats;
}

export async function getHabitsAndGoalsOverview(
  supabase: SupabaseClient,
  userId: string,
  todayStr: string
): Promise<{
  habitsWithStats: HabitWithStats[];
  archivedHabits: Habit[];
  goals: Goal[];
}> {
  const historyStart = addDays(todayStr, -180);

  const [{ data: habitsData }, { data: logsData }, { data: goalsData }] =
    await Promise.all([
      supabase
        .from('habits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('habit_logs')
        .select('*')
        .eq('user_id', userId)
        .gte('log_date', historyStart)
        .lte('log_date', todayStr),
      supabase
        .from('goals')
        .select('*')
        .eq('user_id', userId)
        .order('is_daily_priority', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);

  const allHabits = (habitsData ?? []) as Habit[];
  const allLogs = (logsData ?? []) as HabitLog[];
  const logsByHabit = new Map<string, HabitLog[]>();

  for (const log of allLogs) {
    const arr = logsByHabit.get(log.habit_id) ?? [];
    arr.push(log);
    logsByHabit.set(log.habit_id, arr);
  }

  const activeHabits = allHabits.filter((h) => !h.is_archived);
  const archivedHabits = allHabits.filter((h) => h.is_archived);

  const habitsWithStats: HabitWithStats[] = activeHabits.map((habit) => {
    const logs = logsByHabit.get(habit.id) ?? [];
    const todayLog = logs.find((l) => l.log_date === todayStr) ?? null;
    const stats = calculateHabitStats(habit, logs, todayStr);
    return { habit, logs, todayLog, stats };
  });

  return {
    habitsWithStats,
    archivedHabits,
    goals: (goalsData ?? []) as Goal[],
  };
}
