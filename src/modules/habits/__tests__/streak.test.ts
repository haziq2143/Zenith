import { describe, expect, it } from 'vitest';
import { calculateHabitStats } from '../streak';
import type { Habit, HabitLog } from '@/types/database';

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    user_id: '00000000-0000-0000-0000-000000000002',
    goal_id: null,
    title: 'Test Habit',
    description: null,
    habit_type: 'boolean',
    frequency_type: 'daily',
    target_days: [1, 2, 3, 4, 5, 6, 0],
    weekly_target_count: null,
    target_value: null,
    unit: null,
    allow_multiple_logs: false,
    is_archived: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeLog(date: string, status: HabitLog['status'] = 'completed'): HabitLog {
  return {
    id: `log-${date}`,
    user_id: '00000000-0000-0000-0000-000000000002',
    habit_id: '00000000-0000-0000-0000-000000000001',
    log_date: date,
    status,
    numeric_value: null,
    is_primary: true,
    notes: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };
}

describe('calculateHabitStats', () => {
  it('menghitung streak harian dengan benar dan tidak memutus streak jika hari ini belum dicatat', () => {
    const habit = makeHabit({ frequency_type: 'daily' });
    const logs = [makeLog('2026-12-01'), makeLog('2026-11-30'), makeLog('2026-11-29')];
    const stats = calculateHabitStats(habit, logs, '2026-12-02');
    expect(stats.currentStreak).toBe(3);
    expect(stats.longestStreak).toBe(3);
  });

  it('tidak mengasumsikan semua habit wajib setiap hari untuk tipe specific_days', () => {
    // Hanya Senin (1) dan Rabu (3). 2026-12-02 adalah Rabu, 2026-11-30 adalah Senin, 2026-11-25 adalah Rabu
    const habit = makeHabit({ frequency_type: 'specific_days', target_days: [1, 3] });
    const logs = [makeLog('2026-12-02'), makeLog('2026-11-30'), makeLog('2026-11-25')];
    const stats = calculateHabitStats(habit, logs, '2026-12-02');
    expect(stats.currentStreak).toBe(3);
    expect(stats.isScheduledToday).toBe(true);
  });

  it('menghitung streak mingguan untuk tipe weekly_target', () => {
    const habit = makeHabit({ frequency_type: 'weekly_target', weekly_target_count: 2 });
    // Pekan lalu (Sen 23 Nov - Min 29 Nov) ada 2x, pekan sebelumnya (Sen 16 Nov - Min 22 Nov) ada 2x
    const logs = [
      makeLog('2026-11-24'),
      makeLog('2026-11-27'),
      makeLog('2026-11-18'),
      makeLog('2026-11-20'),
    ];
    const stats = calculateHabitStats(habit, logs, '2026-12-02');
    expect(stats.currentStreak).toBe(2);
  });
});
