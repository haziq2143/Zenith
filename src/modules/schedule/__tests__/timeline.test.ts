import { describe, expect, it } from 'vitest';
import { buildUnifiedDailyTimeline } from '../timeline';
import type { ExpandedActivity } from '../recurrence';

function makeExpandedActivity(
  id: string,
  title: string,
  startTime: string | null
): ExpandedActivity {
  return {
    id,
    user_id: '11111111-1111-4111-8111-111111111111',
    category_id: null,
    recurrence_rule_id: null,
    goal_id: null,
    title,
    description: null,
    scheduled_date: '2026-12-03',
    start_time: startTime,
    end_time: null,
    timezone_snapshot: 'Asia/Jakarta',
    priority: 'medium',
    status: 'planned',
    is_daily_priority: false,
    linked_module: null,
    linked_entity_id: null,
    notes: null,
    completed_at: null,
    created_at: '2026-12-03T00:00:00Z',
    updated_at: '2026-12-03T00:00:00Z',
    occurrence_date: '2026-12-03',
    is_recurring_projection: false,
  };
}

describe('buildUnifiedDailyTimeline', () => {
  it('mengurutkan waktu salat dan aktivitas berwaktu secara kronologis serta memisahkan aktivitas sepanjang hari', () => {
    const result = buildUnifiedDailyTimeline({
      activities: [
        makeExpandedActivity('a1', 'Review Mingguan', null),
        makeExpandedActivity('a2', 'Deep Work Coding', '13:00:00'),
        makeExpandedActivity('a3', 'Lari Pagi', '05:30:00'),
      ],
      prayerItems: [
        { name: 'Subuh', time: '04:08' },
        { name: 'Zuhur', time: '11:47' },
      ],
      nextPrayerName: 'Zuhur',
    });

    expect(result.allDayActivities.map((a) => a.title)).toEqual(['Review Mingguan']);
    expect(
      result.timedEntries.map((e) =>
        e.kind === 'prayer' ? `Salat:${e.prayer.name}` : e.activity.title
      )
    ).toEqual(['Salat:Subuh', 'Lari Pagi', 'Salat:Zuhur', 'Deep Work Coding']);
  });
});
