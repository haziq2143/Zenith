import { describe, expect, it } from 'vitest';
import { expandActivitiesForRange } from '../recurrence';
import type { Activity, RecurrenceRule } from '@/types/database';

const ruleId = '00000000-0000-0000-0000-000000000010';
const userId = '00000000-0000-0000-0000-000000000001';

const baseActivity: Activity = {
  id: '00000000-0000-0000-0000-000000000020',
  user_id: userId,
  category_id: null,
  recurrence_rule_id: ruleId,
  goal_id: null,
  title: 'Review Pagi',
  description: null,
  scheduled_date: '2026-12-01',
  start_time: '07:00:00',
  end_time: '07:30:00',
  timezone_snapshot: 'Asia/Jakarta',
  priority: 'medium',
  status: 'completed',
  is_daily_priority: false,
  linked_module: null,
  linked_entity_id: null,
  notes: null,
  completed_at: '2026-12-01T00:30:00Z',
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

describe('expandActivitiesForRange', () => {
  it('mengembangkan aktivitas berulang harian sesuai interval dan batas ends_on', () => {
    const rule: RecurrenceRule = {
      id: ruleId,
      user_id: userId,
      frequency: 'daily',
      interval_count: 1,
      days_of_week: [],
      ends_on: '2026-12-03',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    };

    const expanded = expandActivitiesForRange(
      [baseActivity],
      new Map([[ruleId, rule]]),
      '2026-12-01',
      '2026-12-05'
    );

    expect(expanded.map((e) => e.occurrence_date)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
    expect(expanded[0]?.is_recurring_projection).toBe(false);
    expect(expanded[1]?.is_recurring_projection).toBe(true);
    expect(expanded[1]?.status).toBe('planned');
  });

  it('tidak menduplikasi tanggal yang sudah dimaterialisasi di database', () => {
    const rule: RecurrenceRule = {
      id: ruleId,
      user_id: userId,
      frequency: 'daily',
      interval_count: 1,
      days_of_week: [],
      ends_on: null,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    };

    const dec2Actual: Activity = {
      ...baseActivity,
      id: '00000000-0000-0000-0000-000000000021',
      scheduled_date: '2026-12-02',
      status: 'completed',
    };

    const expanded = expandActivitiesForRange(
      [baseActivity, dec2Actual],
      new Map([[ruleId, rule]]),
      '2026-12-01',
      '2026-12-03'
    );

    expect(expanded).toHaveLength(3);
    expect(expanded[1]?.id).toBe(dec2Actual.id);
    expect(expanded[1]?.is_recurring_projection).toBe(false);
  });
});
