'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import {
  formatZodError,
  slugify,
  uuidSchema,
  type ActionResult,
} from '@/lib/validation/common';
import type {
  LearningJournalLink,
  LearningJournalLinkStatus,
  LearningPath,
  LearningSubject,
  LearningTopic,
  LearningTopicStatus,
  StudySession,
} from '@/types/database';
import {
  learningJournalLinkSchema,
  learningPathSchema,
  learningSubjectSchema,
  learningTopicSchema,
  studySessionSchema,
} from './schemas';

export async function createLearningSubjectAction(
  rawInput: unknown
): Promise<ActionResult<LearningSubject>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = learningSubjectSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const slug = slugify(parsed.data.name) || `subject-${Date.now()}`;
  const { data, error } = await supabase
    .from('learning_subjects')
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      slug,
      description: parsed.data.description || null,
      sort_order: 100,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menambahkan bidang belajar.' };

  revalidatePath('/learning');
  return { success: true, data: data as LearningSubject, message: 'Bidang belajar ditambahkan.' };
}

export async function createLearningPathAction(
  rawInput: unknown
): Promise<ActionResult<LearningPath>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = learningPathSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('learning_paths')
    .insert({
      user_id: user.id,
      subject_id: parsed.data.subject_id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      target_hours: parsed.data.target_hours ?? null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menambahkan jalur belajar.' };

  revalidatePath(`/learning/${parsed.data.subject_id}`);
  revalidatePath('/learning');
  return { success: true, data: data as LearningPath, message: 'Jalur belajar dibuat.' };
}

export async function createLearningTopicAction(
  rawInput: unknown
): Promise<ActionResult<LearningTopic>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = learningTopicSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('learning_topics')
    .insert({
      user_id: user.id,
      subject_id: parsed.data.subject_id,
      path_id: parsed.data.path_id || null,
      parent_topic_id: parsed.data.parent_topic_id || null,
      title: parsed.data.title,
      status: parsed.data.status,
      notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menambahkan topik.' };

  revalidatePath(`/learning/${parsed.data.subject_id}`);
  revalidatePath('/learning');
  return { success: true, data: data as LearningTopic, message: 'Topik ditambahkan.' };
}

export async function updateTopicStatusAction(params: {
  topicId: string;
  subjectId: string;
  status: LearningTopicStatus;
}): Promise<ActionResult<LearningTopic>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  if (!uuidSchema.safeParse(params.topicId).success) {
    return { success: false, error: 'ID topik tidak valid.' };
  }

  const { data, error } = await supabase
    .from('learning_topics')
    .update({ status: params.status })
    .eq('id', params.topicId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal memperbarui status topik.' };

  revalidatePath(`/learning/${params.subjectId}`);
  revalidatePath('/learning');
  revalidatePath('/');
  return { success: true, data: data as LearningTopic };
}

export async function deleteLearningTopicAction(
  topicId: string,
  subjectId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(topicId).success) {
    return { success: false, error: 'ID topik tidak valid.' };
  }

  const { error } = await supabase
    .from('learning_topics')
    .delete()
    .eq('id', topicId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus topik.' };

  revalidatePath(`/learning/${subjectId}`);
  revalidatePath('/learning');
  return { success: true, data: { id: topicId } };
}

export async function createStudySessionAction(
  rawInput: unknown
): Promise<ActionResult<StudySession>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = studySessionSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('study_sessions')
    .insert({
      user_id: user.id,
      subject_id: parsed.data.subject_id,
      path_id: parsed.data.path_id || null,
      topic_id: parsed.data.topic_id || null,
      session_date: parsed.data.session_date,
      duration_minutes: parsed.data.duration_minutes,
      summary: parsed.data.summary || null,
      key_takeaways: parsed.data.key_takeaways || null,
      notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal mencatat sesi belajar.' };

  revalidatePath('/');
  revalidatePath('/learning');
  revalidatePath(`/learning/${parsed.data.subject_id}`);
  revalidatePath('/analytics');
  return { success: true, data: data as StudySession, message: 'Sesi belajar tercatat.' };
}

export async function deleteStudySessionAction(
  sessionId: string,
  subjectId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(sessionId).success) {
    return { success: false, error: 'ID sesi tidak valid.' };
  }

  const { error } = await supabase
    .from('study_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus sesi belajar.' };

  revalidatePath('/');
  revalidatePath('/learning');
  revalidatePath(`/learning/${subjectId}`);
  revalidatePath('/analytics');
  return { success: true, data: { id: sessionId } };
}

export async function createLearningJournalLinkAction(
  rawInput: unknown
): Promise<ActionResult<LearningJournalLink>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = learningJournalLinkSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('learning_journal_links')
    .insert({
      user_id: user.id,
      subject_id: parsed.data.subject_id,
      url: parsed.data.url,
      title: parsed.data.title || null,
      status: parsed.data.status,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal menyimpan link jurnal${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/learning');
  revalidatePath(`/learning/${parsed.data.subject_id}`);
  return {
    success: true,
    data: data as LearningJournalLink,
    message: 'Link jurnal ditambahkan ke daftar.',
  };
}

export async function updateLearningJournalLinkStatusAction(params: {
  linkId: string;
  subjectId: string;
  status: LearningJournalLinkStatus;
}): Promise<ActionResult<LearningJournalLink>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(params.linkId).success) {
    return { success: false, error: 'ID link tidak valid.' };
  }

  const { data, error } = await supabase
    .from('learning_journal_links')
    .update({ status: params.status })
    .eq('id', params.linkId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    return { success: false, error: 'Gagal memperbarui status link jurnal.' };
  }

  revalidatePath('/learning');
  revalidatePath(`/learning/${params.subjectId}`);
  return { success: true, data: data as LearningJournalLink };
}

export async function deleteLearningJournalLinkAction(
  linkId: string,
  subjectId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(linkId).success) {
    return { success: false, error: 'ID link tidak valid.' };
  }

  const { error } = await supabase
    .from('learning_journal_links')
    .delete()
    .eq('id', linkId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus link jurnal.' };

  revalidatePath('/learning');
  revalidatePath(`/learning/${subjectId}`);
  return { success: true, data: { id: linkId } };
}
