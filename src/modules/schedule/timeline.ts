import type { PrayerScheduleItem } from '@/lib/prayer/provider';
import type { ExpandedActivity } from './recurrence';

export type DailyTimelineEntry =
  | {
      kind: 'activity';
      sortKey: string;
      activity: ExpandedActivity;
    }
  | {
      kind: 'prayer';
      sortKey: string;
      prayer: PrayerScheduleItem;
      isNext: boolean;
    };

/**
 * Menggabungkan aktivitas berwaktu dan jadwal salat ke dalam satu urutan kronologis.
 * Aktivitas tanpa jam mulai ditempatkan di daftar terpisah "Sepanjang Hari".
 */
export function buildUnifiedDailyTimeline(params: {
  activities: ExpandedActivity[];
  prayerItems: PrayerScheduleItem[];
  nextPrayerName: string | null;
}): {
  allDayActivities: ExpandedActivity[];
  timedEntries: DailyTimelineEntry[];
} {
  const allDayActivities: ExpandedActivity[] = [];
  const timedEntries: DailyTimelineEntry[] = [];

  for (const act of params.activities) {
    if (!act.start_time) {
      allDayActivities.push(act);
    } else {
      timedEntries.push({
        kind: 'activity',
        sortKey: `${act.start_time.slice(0, 5)}-1-${act.created_at}`,
        activity: act,
      });
    }
  }

  for (const prayer of params.prayerItems) {
    timedEntries.push({
      kind: 'prayer',
      sortKey: `${prayer.time}-0-${prayer.name}`,
      prayer,
      isNext: params.nextPrayerName === prayer.name,
    });
  }

  timedEntries.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  return {
    allDayActivities,
    timedEntries,
  };
}
