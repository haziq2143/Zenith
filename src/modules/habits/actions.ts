'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatZodError, uuidSchema, type ActionResult } from '@/lib/validation/common';
import type { Goal, Habit, HabitLog } from '@/types/database';
import { goalInputSchema, habitInputSchema, habitLogSchema } from './schemas';

export async function createHabitAction(rawInput: unknown): Promise<ActionResult<Habit>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = habitInputSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('habits')
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      goal_id: parsed.data.goal_id || null,
      habit_type: parsed.data.habit_type,
      frequency_type: parsed.data.frequency_type,
      target_days: parsed.data.target_days,
      weekly_target_count: parsed.data.weekly_target_count ?? null,
      target_value: parsed.data.target_value ?? null,
      unit: parsed.data.unit || null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal membuat habit.' };

  revalidatePath('/');
  revalidatePath('/habits');
  revalidatePath('/analytics');
  return { success: true, data: data as Habit, message: 'Kebiasaan baru ditambahkan.' };
}

export async function updateHabitArchiveAction(
  habitId: string,
  isArchived: boolean
): Promise<ActionResult<Habit>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(habitId).success) {
    return { success: false, error: 'ID habit tidak valid.' };
  }

  const { data, error } = await supabase
    .from('habits')
    .update({ is_archived: isArchived })
    .eq('id', habitId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal memperbarui status arsip.' };

  revalidatePath('/');
  revalidatePath('/habits');
  return { success: true, data: data as Habit };
}

export async function deleteHabitAction(habitId: string): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(habitId).success) {
    return { success: false, error: 'ID habit tidak valid.' };
  }

  const { error } = await supabase
    .from('habits')
    .delete()
    .eq('id', habitId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus habit.' };

  revalidatePath('/');
  revalidatePath('/habits');
  revalidatePath('/analytics');
  return { success: true, data: { id: habitId }, message: 'Kebiasaan dihapus.' };
}

export async function upsertHabitLogAction(
  rawInput: unknown
): Promise<ActionResult<HabitLog>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = habitLogSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  // Cek apakah sudah ada catatan utama di tanggal tersebut
  const { data: existing } = await supabase
    .from('habit_logs')
    .select('id')
    .eq('user_id', user.id)
    .eq('habit_id', parsed.data.habit_id)
    .eq('log_date', parsed.data.log_date)
    .eq('is_primary', true)
    .maybeSingle();

  if (existing) {
    const { data, error } = await supabase
      .from('habit_logs')
      .update({
        status: parsed.data.status,
        numeric_value: parsed.data.numeric_value ?? null,
        notes: parsed.data.notes || null,
      })
      .eq('id', existing.id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error || !data) return { success: false, error: 'Gagal memperbarui catatan habit.' };
    revalidatePath('/');
    revalidatePath('/habits');
    revalidatePath('/analytics');
    return { success: true, data: data as HabitLog };
  }

  const { data, error } = await supabase
    .from('habit_logs')
    .insert({
      user_id: user.id,
      habit_id: parsed.data.habit_id,
      log_date: parsed.data.log_date,
      status: parsed.data.status,
      numeric_value: parsed.data.numeric_value ?? null,
      is_primary: true,
      notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal mencatat habit.' };

  revalidatePath('/');
  revalidatePath('/habits');
  revalidatePath('/analytics');
  return { success: true, data: data as HabitLog };
}

export async function createGoalAction(rawInput: unknown): Promise<ActionResult<Goal>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = goalInputSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      domain: parsed.data.domain,
      target_value: parsed.data.target_value ?? null,
      current_value: parsed.data.current_value,
      unit: parsed.data.unit || null,
      target_date: parsed.data.target_date || null,
      status: parsed.data.status,
      is_daily_priority: parsed.data.is_daily_priority,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal membuat target.' };

  revalidatePath('/');
  revalidatePath('/habits');
  revalidatePath('/schedule');
  return { success: true, data: data as Goal, message: 'Target baru disimpan.' };
}

export async function updateGoalProgressAction(params: {
  goalId: string;
  current_value: number;
  status?: Goal['status'];
}): Promise<ActionResult<Goal>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(params.goalId).success) {
    return { success: false, error: 'ID target tidak valid.' };
  }

  const updatePayload: Record<string, unknown> = {
    current_value: Math.max(0, params.current_value),
  };
  if (params.status) updatePayload.status = params.status;

  const { data, error } = await supabase
    .from('goals')
    .update(updatePayload)
    .eq('id', params.goalId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal memperbarui target.' };

  revalidatePath('/');
  revalidatePath('/habits');
  return { success: true, data: data as Goal };
}

export async function deleteGoalAction(goalId: string): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(goalId).success) {
    return { success: false, error: 'ID target tidak valid.' };
  }

  const { error } = await supabase
    .from('goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus target.' };

  revalidatePath('/');
  revalidatePath('/habits');
  revalidatePath('/schedule');
  return { success: true, data: { id: goalId }, message: 'Target dihapus.' };
}
