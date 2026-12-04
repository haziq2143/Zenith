'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatZodError, uuidSchema, type ActionResult } from '@/lib/validation/common';
import type { Competition, Task, TaskStatus } from '@/types/database';
import { competitionInputSchema, taskInputSchema } from './schemas';

export async function createCompetitionAction(
  rawInput: unknown
): Promise<ActionResult<Competition>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = competitionInputSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('competitions')
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      organizer: parsed.data.organizer || null,
      category: parsed.data.category || null,
      status: parsed.data.status,
      registration_deadline: parsed.data.registration_deadline || null,
      submission_deadline: parsed.data.submission_deadline || null,
      event_date: parsed.data.event_date || null,
      team_info: parsed.data.team_info || null,
      url: parsed.data.url || null,
      result_notes: parsed.data.result_notes || null,
      notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal menyimpan data lomba${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/tasks');
  return { success: true, data: data as Competition, message: 'Lomba ditambahkan.' };
}

export async function updateCompetitionAction(
  competitionId: string,
  rawInput: unknown
): Promise<ActionResult<Competition>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(competitionId).success) {
    return { success: false, error: 'ID lomba tidak valid.' };
  }

  const parsed = competitionInputSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('competitions')
    .update({
      title: parsed.data.title,
      organizer: parsed.data.organizer || null,
      category: parsed.data.category || null,
      status: parsed.data.status,
      registration_deadline: parsed.data.registration_deadline || null,
      submission_deadline: parsed.data.submission_deadline || null,
      event_date: parsed.data.event_date || null,
      team_info: parsed.data.team_info || null,
      url: parsed.data.url || null,
      result_notes: parsed.data.result_notes || null,
      notes: parsed.data.notes || null,
    })
    .eq('id', competitionId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal memperbarui lomba${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/tasks');
  return { success: true, data: data as Competition, message: 'Data lomba diperbarui.' };
}

export async function deleteCompetitionAction(
  competitionId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(competitionId).success) {
    return { success: false, error: 'ID lomba tidak valid.' };
  }

  const { error } = await supabase
    .from('competitions')
    .delete()
    .eq('id', competitionId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus lomba.' };

  revalidatePath('/');
  revalidatePath('/tasks');
  return { success: true, data: { id: competitionId }, message: 'Lomba dihapus.' };
}

export async function createTaskAction(rawInput: unknown): Promise<ActionResult<Task>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = taskInputSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: user.id,
      competition_id: parsed.data.competition_id || null,
      subject_id: parsed.data.subject_id || null,
      title: parsed.data.title,
      description: parsed.data.description || null,
      context_label: parsed.data.context_label || null,
      due_date: parsed.data.due_date || null,
      due_time: parsed.data.due_time || null,
      priority: parsed.data.priority,
      status: parsed.data.status,
      submission_url: parsed.data.submission_url || null,
      completed_at:
        parsed.data.status === 'done' ? new Date().toISOString() : null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal menambahkan tugas${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/tasks');
  return { success: true, data: data as Task, message: 'Tugas ditambahkan.' };
}

export async function updateTaskAction(
  taskId: string,
  rawInput: unknown
): Promise<ActionResult<Task>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(taskId).success) {
    return { success: false, error: 'ID tugas tidak valid.' };
  }

  const parsed = taskInputSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('tasks')
    .update({
      competition_id: parsed.data.competition_id || null,
      subject_id: parsed.data.subject_id || null,
      title: parsed.data.title,
      description: parsed.data.description || null,
      context_label: parsed.data.context_label || null,
      due_date: parsed.data.due_date || null,
      due_time: parsed.data.due_time || null,
      priority: parsed.data.priority,
      status: parsed.data.status,
      submission_url: parsed.data.submission_url || null,
      completed_at:
        parsed.data.status === 'done' ? new Date().toISOString() : null,
    })
    .eq('id', taskId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal memperbarui tugas${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/tasks');
  return { success: true, data: data as Task, message: 'Tugas diperbarui.' };
}

export async function updateTaskStatusAction(params: {
  taskId: string;
  status: TaskStatus;
}): Promise<ActionResult<Task>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(params.taskId).success) {
    return { success: false, error: 'ID tugas tidak valid.' };
  }

  const { data, error } = await supabase
    .from('tasks')
    .update({
      status: params.status,
      completed_at: params.status === 'done' ? new Date().toISOString() : null,
    })
    .eq('id', params.taskId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    return { success: false, error: 'Gagal memperbarui status tugas.' };
  }

  revalidatePath('/');
  revalidatePath('/tasks');
  return { success: true, data: data as Task };
}

export async function deleteTaskAction(
  taskId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(taskId).success) {
    return { success: false, error: 'ID tugas tidak valid.' };
  }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus tugas.' };

  revalidatePath('/');
  revalidatePath('/tasks');
  return { success: true, data: { id: taskId }, message: 'Tugas dihapus.' };
}
