import type { Activity, RecurrenceRule } from '@/types/database';
import { addDays, getDayOfWeek } from '@/lib/dates/timezone';

export interface ExpandedActivity extends Activity {
  occurrence_date: string;
  is_recurring_projection: boolean;
}

function matchesRecurrenceRule(
  baseDate: string,
  candidateDate: string,
  rule: RecurrenceRule
): boolean {
  if (candidateDate <= baseDate) return false;
  if (rule.ends_on && candidateDate > rule.ends_on) return false;

  const [by, bm, bd] = baseDate.split('-').map(Number);
  const [cy, cm, cd] = candidateDate.split('-').map(Number);
  const baseUtc = Date.UTC(by || 2026, (bm || 1) - 1, bd || 1);
  const candUtc = Date.UTC(cy || 2026, (cm || 1) - 1, cd || 1);
  const diffDays = Math.round((candUtc - baseUtc) / 86_400_000);

  if (diffDays <= 0) return false;

  if (rule.frequency === 'daily') {
    return diffDays % rule.interval_count === 0;
  }

  if (rule.frequency === 'weekly') {
    const diffWeeks = Math.floor(diffDays / 7);
    if (diffWeeks % rule.interval_count !== 0) return false;
    const targetDays =
      rule.days_of_week.length > 0 ? rule.days_of_week : [getDayOfWeek(baseDate)];
    return targetDays.includes(getDayOfWeek(candidateDate));
  }

  if (rule.frequency === 'monthly') {
    const monthsDiff = ((cy || 2026) - (by || 2026)) * 12 + ((cm || 1) - (bm || 1));
    return monthsDiff > 0 && monthsDiff % rule.interval_count === 0 && cd === bd;
  }

  return false;
}

/**
 * Mengembangkan aktivitas berulang ke rentang [rangeStart, rangeEnd] tanpa membuat baris duplikat.
 */
export function expandActivitiesForRange(
  activities: Activity[],
  rulesById: Map<string, RecurrenceRule>,
  rangeStart: string,
  rangeEnd: string
): ExpandedActivity[] {
  const result: ExpandedActivity[] = [];
  const materializedKeys = new Set<string>();

  for (const act of activities) {
    if (act.scheduled_date >= rangeStart && act.scheduled_date <= rangeEnd) {
      result.push({
        ...act,
        occurrence_date: act.scheduled_date,
        is_recurring_projection: false,
      });
      if (act.recurrence_rule_id) {
        materializedKeys.add(`${act.recurrence_rule_id}:${act.scheduled_date}`);
      }
    }
  }

  // Proyeksi hanya dari aktivitas induk (yang paling awal untuk sebuah recurrence_rule_id)
  const earliestByRule = new Map<string, Activity>();
  for (const act of activities) {
    if (!act.recurrence_rule_id) continue;
    const prev = earliestByRule.get(act.recurrence_rule_id);
    if (!prev || act.scheduled_date < prev.scheduled_date) {
      earliestByRule.set(act.recurrence_rule_id, act);
    }
  }

  for (const [ruleId, baseAct] of earliestByRule.entries()) {
    const rule = rulesById.get(ruleId);
    if (!rule) continue;

    let cursor = rangeStart;
    while (cursor <= rangeEnd) {
      const key = `${ruleId}:${cursor}`;
      if (!materializedKeys.has(key) && matchesRecurrenceRule(baseAct.scheduled_date, cursor, rule)) {
        result.push({
          ...baseAct,
          occurrence_date: cursor,
          scheduled_date: cursor,
          status: 'planned',
          completed_at: null,
          is_recurring_projection: true,
        });
      }
      cursor = addDays(cursor, 1);
    }
  }

  return result.sort((a, b) => {
    if (a.occurrence_date !== b.occurrence_date) {
      return a.occurrence_date.localeCompare(b.occurrence_date);
    }
    const ta = a.start_time ?? '99:99:99';
    const tb = b.start_time ?? '99:99:99';
    if (ta !== tb) return ta.localeCompare(tb);
    return a.created_at.localeCompare(b.created_at);
  });
}
