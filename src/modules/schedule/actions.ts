'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import {
  formatZodError,
  slugify,
  uuidSchema,
  type ActionResult,
} from '@/lib/validation/common';
import type { Activity, ActivityCategory, ActivityStatus } from '@/types/database';
import { activityCategorySchema, activityInputSchema } from './schemas';
import { getUserIdentityContext } from '@/modules/identity/service';

export async function createActivityAction(
  rawInput: unknown
): Promise<ActionResult<Activity>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid.' };
  }

  const parsed = activityInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, ...formatZodError(parsed.error) };
  }

  const { settings } = await getUserIdentityContext(supabase, user.id);

  let recurrenceRuleId: string | null = null;
  if (parsed.data.recurrence?.enabled) {
    const { data: rule, error: ruleErr } = await supabase
      .from('recurrence_rules')
      .insert({
        user_id: user.id,
        frequency: parsed.data.recurrence.frequency,
        interval_count: parsed.data.recurrence.interval_count,
        days_of_week: parsed.data.recurrence.days_of_week,
        ends_on: parsed.data.recurrence.ends_on || null,
      })
      .select('id')
      .single();

    if (ruleErr || !rule) {
      return { success: false, error: 'Gagal menyimpan aturan pengulangan.' };
    }
    recurrenceRuleId = rule.id;
  }

  const { data, error } = await supabase
    .from('activities')
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      scheduled_date: parsed.data.scheduled_date,
      start_time: parsed.data.start_time || null,
      end_time: parsed.data.end_time || null,
      timezone_snapshot: settings.timezone,
      category_id: parsed.data.category_id || null,
      goal_id: parsed.data.goal_id || null,
      recurrence_rule_id: recurrenceRuleId,
      priority: parsed.data.priority,
      status: parsed.data.status,
      is_daily_priority: parsed.data.is_daily_priority,
      linked_module: parsed.data.linked_module || null,
      notes: parsed.data.notes || null,
      completed_at:
        parsed.data.status === 'completed' ? new Date().toISOString() : null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { success: false, error: 'Gagal membuat aktivitas.' };
  }

  revalidatePath('/');
  revalidatePath('/schedule');
  revalidatePath('/analytics');

  return {
    success: true,
    data: data as Activity,
    message: 'Aktivitas ditambahkan ke jadwal.',
  };
}

export async function updateActivityAction(
  activityId: string,
  rawInput: unknown
): Promise<ActionResult<Activity>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid.' };
  }

  const idCheck = uuidSchema.safeParse(activityId);
  if (!idCheck.success) {
    return { success: false, error: 'ID aktivitas tidak valid.' };
  }

  const parsed = activityInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, ...formatZodError(parsed.error) };
  }

  const { data, error } = await supabase
    .from('activities')
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      scheduled_date: parsed.data.scheduled_date,
      start_time: parsed.data.start_time || null,
      end_time: parsed.data.end_time || null,
      category_id: parsed.data.category_id || null,
      goal_id: parsed.data.goal_id || null,
      priority: parsed.data.priority,
      status: parsed.data.status,
      is_daily_priority: parsed.data.is_daily_priority,
      linked_module: parsed.data.linked_module || null,
      notes: parsed.data.notes || null,
      completed_at:
        parsed.data.status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', activityId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    return { success: false, error: 'Gagal memperbarui aktivitas.' };
  }

  revalidatePath('/');
  revalidatePath('/schedule');
  revalidatePath('/analytics');

  return {
    success: true,
    data: data as Activity,
    message: 'Aktivitas diperbarui.',
  };
}

export async function updateActivityStatusAction(params: {
  activityId: string;
  status: ActivityStatus;
  occurrenceDate?: string;
  isRecurringProjection?: boolean;
}): Promise<ActionResult<Activity>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid.' };
  }

  const idCheck = uuidSchema.safeParse(params.activityId);
  if (!idCheck.success) {
    return { success: false, error: 'ID aktivitas tidak valid.' };
  }

  if (params.isRecurringProjection && params.occurrenceDate) {
    // Materialisasikan entri tanggal tertentu dari aktivitas berulang tanpa menduplikasi aturan
    const { data: template } = await supabase
      .from('activities')
      .select('*')
      .eq('id', params.activityId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (!template) {
      return { success: false, error: 'Aktivitas induk tidak ditemukan.' };
    }

    const { data: created, error } = await supabase
      .from('activities')
      .insert({
        user_id: user.id,
        category_id: template.category_id,
        recurrence_rule_id: template.recurrence_rule_id,
        goal_id: template.goal_id,
        title: template.title,
        description: template.description,
        scheduled_date: params.occurrenceDate,
        start_time: template.start_time,
        end_time: template.end_time,
        timezone_snapshot: template.timezone_snapshot,
        priority: template.priority,
        status: params.status,
        is_daily_priority: template.is_daily_priority,
        linked_module: template.linked_module,
        linked_entity_id: template.linked_entity_id,
        notes: template.notes,
        completed_at: params.status === 'completed' ? new Date().toISOString() : null,
      })
      .select('*')
      .single();

    if (error || !created) {
      return { success: false, error: 'Gagal mencatat status pengulangan.' };
    }

    revalidatePath('/');
    revalidatePath('/schedule');
    revalidatePath('/analytics');
    return { success: true, data: created as Activity };
  }

  const { data, error } = await supabase
    .from('activities')
    .update({
      status: params.status,
      completed_at: params.status === 'completed' ? new Date().toISOString() : null,
    })
    .eq('id', params.activityId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    return { success: false, error: 'Gagal memperbarui status aktivitas.' };
  }

  revalidatePath('/');
  revalidatePath('/schedule');
  revalidatePath('/analytics');
  return { success: true, data: data as Activity };
}

export async function deleteActivityAction(
  activityId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid.' };
  }

  const idCheck = uuidSchema.safeParse(activityId);
  if (!idCheck.success) {
    return { success: false, error: 'ID tidak valid.' };
  }

  const { error } = await supabase
    .from('activities')
    .delete()
    .eq('id', activityId)
    .eq('user_id', user.id);

  if (error) {
    return { success: false, error: 'Gagal menghapus aktivitas.' };
  }

  revalidatePath('/');
  revalidatePath('/schedule');
  revalidatePath('/analytics');
  return { success: true, data: { id: activityId }, message: 'Aktivitas dihapus.' };
}

export async function createActivityCategoryAction(
  rawInput: unknown
): Promise<ActionResult<ActivityCategory>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid.' };
  }

  const parsed = activityCategorySchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, ...formatZodError(parsed.error) };
  }

  const slug = slugify(parsed.data.name) || `kategori-${Date.now()}`;

  const { data, error } = await supabase
    .from('activity_categories')
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      slug,
      color_token: parsed.data.color_token,
      is_default: false,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { success: false, error: 'Gagal menambahkan kategori.' };
  }

  revalidatePath('/schedule');
  return { success: true, data: data as ActivityCategory };
}
