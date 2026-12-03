import type { Habit, HabitLog } from '@/types/database';
import { addDays, getDayOfWeek, getWeekBounds } from '@/lib/dates/timezone';

export interface HabitStats {
  currentStreak: number;
  longestStreak: number;
  completionRate30d: number;
  completedCount30d: number;
  scheduledCount30d: number;
  isScheduledToday: boolean;
}

export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (habit.frequency_type === 'daily') return true;
  if (habit.frequency_type === 'specific_days') {
    const dow = getDayOfWeek(dateStr);
    return habit.target_days.includes(dow);
  }
  // Untuk weekly_target, semua hari bisa dicatat hingga memenuhi target pekan
  return true;
}

/**
 * Menghitung streak dan tingkat konsistensi sesuai aturan frekuensi masing-masing habit
 * (bukan mengasumsikan semua habit wajib setiap hari).
 */
export function calculateHabitStats(
  habit: Habit,
  logs: HabitLog[],
  todayStr: string
): HabitStats {
  const completedDates = new Set(
    logs.filter((l) => l.status === 'completed').map((l) => l.log_date)
  );

  // Evaluasi 30 hari terakhir (termasuk hari ini)
  let completedCount30d = 0;
  let scheduledCount30d = 0;

  if (habit.frequency_type === 'weekly_target') {
    const targetPerWeek = Math.max(1, habit.weekly_target_count ?? 3);
    for (let i = 0; i < 30; i++) {
      const d = addDays(todayStr, -i);
      if (completedDates.has(d)) completedCount30d++;
    }
    scheduledCount30d = Math.round((targetPerWeek / 7) * 30);
  } else {
    for (let i = 0; i < 30; i++) {
      const d = addDays(todayStr, -i);
      if (isHabitScheduledOnDate(habit, d)) {
        scheduledCount30d++;
        if (completedDates.has(d)) {
          completedCount30d++;
        }
      }
    }
  }

  const completionRate30d =
    scheduledCount30d > 0
      ? Math.min(100, Math.round((completedCount30d / scheduledCount30d) * 100))
      : 0;

  // Hitung currentStreak & longestStreak
  if (habit.frequency_type === 'weekly_target') {
    const targetPerWeek = Math.max(1, habit.weekly_target_count ?? 3);
    // Evaluasi per pekan dari pekan ini ke belakang (maksimal 26 pekan)
    let currentStreak = 0;
    let longestStreak = 0;
    let running = 0;
    let brokenCurrent = false;

    for (let w = 0; w < 26; w++) {
      const refDate = addDays(todayStr, -w * 7);
      const { days } = getWeekBounds(refDate, 1);
      const weekDone = days.filter((d) => completedDates.has(d)).length;
      if (weekDone >= targetPerWeek) {
        running++;
        if (!brokenCurrent) currentStreak++;
        if (running > longestStreak) longestStreak = running;
      } else if (w === 0) {
        // Pekan berjalan belum selesai; jangan memutus streak pekan lalu
        continue;
      } else {
        brokenCurrent = true;
        running = 0;
      }
    }

    return {
      currentStreak,
      longestStreak,
      completionRate30d,
      completedCount30d,
      scheduledCount30d,
      isScheduledToday: true,
    };
  }

  // Untuk daily & specific_days: evaluasi mundur 180 hari
  let currentStreak = 0;
  let longestStreak = 0;
  let running = 0;
  let countingCurrent = true;

  for (let i = 0; i < 180; i++) {
    const d = addDays(todayStr, -i);
    if (!isHabitScheduledOnDate(habit, d)) {
      continue;
    }
    if (completedDates.has(d)) {
      running++;
      if (countingCurrent) currentStreak++;
      if (running > longestStreak) longestStreak = running;
    } else {
      // Jika hari ini (i === 0) belum selesai, jangan memutus streak kemarin
      if (i === 0) {
        continue;
      }
      countingCurrent = false;
      running = 0;
    }
  }

  return {
    currentStreak,
    longestStreak,
    completionRate30d,
    completedCount30d,
    scheduledCount30d,
    isScheduledToday: isHabitScheduledOnDate(habit, todayStr),
  };
}
