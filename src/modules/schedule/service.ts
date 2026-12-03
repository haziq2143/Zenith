import type { SupabaseClient } from '@supabase/supabase-js';
import type { Activity, ActivityCategory, Goal, RecurrenceRule } from '@/types/database';
import { expandActivitiesForRange, type ExpandedActivity } from './recurrence';

export async function getScheduleDataForRange(
  supabase: SupabaseClient,
  userId: string,
  rangeStart: string,
  rangeEnd: string
): Promise<{
  activities: ExpandedActivity[];
  categories: ActivityCategory[];
  goals: Goal[];
  rules: RecurrenceRule[];
}> {
  const [
    { data: directActivities },
    { data: recurringTemplates },
    { data: categories },
    { data: rules },
    { data: goals },
  ] = await Promise.all([
    supabase
      .from('activities')
      .select('*')
      .eq('user_id', userId)
      .gte('scheduled_date', rangeStart)
      .lte('scheduled_date', rangeEnd)
      .order('scheduled_date', { ascending: true }),
    supabase
      .from('activities')
      .select('*')
      .eq('user_id', userId)
      .not('recurrence_rule_id', 'is', null)
      .lte('scheduled_date', rangeEnd)
      .order('scheduled_date', { ascending: true }),
    supabase
      .from('activity_categories')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true }),
    supabase.from('recurrence_rules').select('*').eq('user_id', userId),
    supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false }),
  ]);

  const mergedById = new Map<string, Activity>();
  for (const item of (directActivities ?? []) as Activity[]) {
    mergedById.set(item.id, item);
  }
  for (const item of (recurringTemplates ?? []) as Activity[]) {
    mergedById.set(item.id, item);
  }

  const ruleList = (rules ?? []) as RecurrenceRule[];
  const rulesById = new Map<string, RecurrenceRule>(ruleList.map((r) => [r.id, r]));

  const expanded = expandActivitiesForRange(
    Array.from(mergedById.values()),
    rulesById,
    rangeStart,
    rangeEnd
  );

  return {
    activities: expanded,
    categories: (categories ?? []) as ActivityCategory[],
    goals: (goals ?? []) as Goal[],
    rules: ruleList,
  };
}
