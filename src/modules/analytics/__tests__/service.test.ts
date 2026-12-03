import { describe, expect, it } from 'vitest';
import { aggregatePeriodMetrics, type AnalyticsRawDataset } from '../service';

describe('aggregatePeriodMetrics', () => {
  it('mengagregasi metrik secara tepat hanya dalam batas tanggal periode', () => {
    const raw: AnalyticsRawDataset = {
      activities: [
        { scheduled_date: '2026-12-01', status: 'completed' },
        { scheduled_date: '2026-12-03', status: 'planned' },
        { scheduled_date: '2026-11-28', status: 'completed' },
      ],
      studies: [
        { session_date: '2026-12-02', subject_id: 's1', duration_minutes: 45 },
        { session_date: '2026-11-30', subject_id: 's1', duration_minutes: 60 },
      ],
      readings: [{ session_date: '2026-12-02', pages_read: 25 }],
      booksCompleted: [{ completed_on: '2026-12-03' }],
      habitLogs: [
        { log_date: '2026-12-01' },
        { log_date: '2026-12-02' },
      ],
      runs: [{ session_date: '2026-12-03', distance_km: 5.5, duration_seconds: 1800 }],
      workouts: [{ session_date: '2026-12-01', duration_minutes: 40 }],
      journals: [{ entry_date: '2026-12-02' }],
    };

    const res = aggregatePeriodMetrics(raw, '2026-12-01', '2026-12-07');

    expect(res.activitiesTotal).toBe(2);
    expect(res.activitiesCompleted).toBe(1);
    expect(res.studyMinutes).toBe(45);
    expect(res.studySessions).toBe(1);
    expect(res.pagesRead).toBe(25);
    expect(res.booksCompleted).toBe(1);
    expect(res.habitLogsCompleted).toBe(2);
    expect(res.physicalSessions).toBe(2);
    expect(res.physicalMinutes).toBe(70);
    expect(res.runningKm).toBe(5.5);
    expect(res.journalEntries).toBe(1);
  });
});
