'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatZodError, type ActionResult } from '@/lib/validation/common';
import type { MonthlyReview, WeeklyReview } from '@/types/database';
import { monthlyReviewSchema, weeklyReviewSchema } from './schemas';

export async function saveWeeklyReviewAction(
  rawInput: unknown
): Promise<ActionResult<WeeklyReview>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = weeklyReviewSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('weekly_reviews')
    .upsert(
      {
        user_id: user.id,
        week_start_date: parsed.data.week_start_date,
        week_end_date: parsed.data.week_end_date,
        wins: parsed.data.wins || null,
        challenges: parsed.data.challenges || null,
        reflection: parsed.data.reflection,
        next_week_focus: parsed.data.next_week_focus || null,
        metrics_snapshot: parsed.data.metrics_snapshot,
      },
      { onConflict: 'user_id,week_start_date' }
    )
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menyimpan evaluasi mingguan.' };

  revalidatePath('/analytics');
  return {
    success: true,
    data: data as WeeklyReview,
    message: 'Evaluasi mingguan tersimpan.',
  };
}

export async function saveMonthlyReviewAction(
  rawInput: unknown
): Promise<ActionResult<MonthlyReview>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = monthlyReviewSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('monthly_reviews')
    .upsert(
      {
        user_id: user.id,
        month_start_date: parsed.data.month_start_date,
        highlights: parsed.data.highlights || null,
        lessons_learned: parsed.data.lessons_learned || null,
        reflection: parsed.data.reflection,
        next_month_focus: parsed.data.next_month_focus || null,
        metrics_snapshot: parsed.data.metrics_snapshot,
      },
      { onConflict: 'user_id,month_start_date' }
    )
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menyimpan evaluasi bulanan.' };

  revalidatePath('/analytics');
  return {
    success: true,
    data: data as MonthlyReview,
    message: 'Evaluasi bulanan tersimpan.',
  };
}
