'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatZodError, uuidSchema, type ActionResult } from '@/lib/validation/common';
import type { RunningSession, WorkoutSession } from '@/types/database';
import { calculatePaceSecondsPerKm } from './pace';
import { runningSessionSchema, workoutSessionSchema } from './schemas';

export async function createRunningSessionAction(
  rawInput: unknown
): Promise<ActionResult<RunningSession>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = runningSessionSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const durationSeconds =
    parsed.data.duration_minutes * 60 + parsed.data.duration_seconds_extra;
  const pace = calculatePaceSecondsPerKm(parsed.data.distance_km, durationSeconds);

  const { data, error } = await supabase
    .from('running_sessions')
    .insert({
      user_id: user.id,
      session_date: parsed.data.session_date,
      title: parsed.data.title || null,
      distance_km: parsed.data.distance_km ?? null,
      duration_seconds: durationSeconds,
      pace_sec_per_km: pace,
      elevation_gain_m: parsed.data.elevation_gain_m ?? null,
      notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal mencatat sesi lari.' };

  revalidatePath('/');
  revalidatePath('/physical');
  revalidatePath('/analytics');
  return { success: true, data: data as RunningSession, message: 'Sesi lari tersimpan.' };
}

export async function deleteRunningSessionAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(id).success) return { success: false, error: 'ID tidak valid.' };

  const { error } = await supabase
    .from('running_sessions')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus sesi lari.' };

  revalidatePath('/');
  revalidatePath('/physical');
  revalidatePath('/analytics');
  return { success: true, data: { id } };
}

export async function createWorkoutSessionAction(
  rawInput: unknown
): Promise<ActionResult<WorkoutSession>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = workoutSessionSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: user.id,
      session_date: parsed.data.session_date,
      workout_type: parsed.data.workout_type,
      duration_minutes: parsed.data.duration_minutes,
      exercises_json: parsed.data.exercises_json,
      perceived_effort: parsed.data.perceived_effort ?? null,
      notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal mencatat sesi latihan.' };

  revalidatePath('/');
  revalidatePath('/physical');
  revalidatePath('/analytics');
  return { success: true, data: data as WorkoutSession, message: 'Sesi latihan tersimpan.' };
}

export async function deleteWorkoutSessionAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(id).success) return { success: false, error: 'ID tidak valid.' };

  const { error } = await supabase
    .from('workout_sessions')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus sesi latihan.' };

  revalidatePath('/');
  revalidatePath('/physical');
  revalidatePath('/analytics');
  return { success: true, data: { id } };
}
