'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import {
  formatZodError,
  slugify,
  uuidSchema,
  type ActionResult,
} from '@/lib/validation/common';
import type { JournalEntry, KnowledgeNote } from '@/types/database';
import { journalEntrySchema, knowledgeNoteSchema } from './schemas';

async function syncEntryTags(
  supabase: NonNullable<Awaited<ReturnType<typeof requireAuthenticatedUser>>['supabase']>,
  userId: string,
  entryId: string,
  tagNames: string[]
) {
  await supabase
    .from('journal_entry_tags')
    .delete()
    .eq('journal_entry_id', entryId)
    .eq('user_id', userId);

  const uniqueNames = Array.from(
    new Set(tagNames.map((t) => t.trim()).filter((t) => t.length > 0))
  );

  for (const name of uniqueNames) {
    const slug = slugify(name);
    if (!slug) continue;

    const { data: existing } = await supabase
      .from('tags')
      .select('id')
      .eq('user_id', userId)
      .eq('slug', slug)
      .maybeSingle();

    let tagId = existing?.id as string | undefined;
    if (!tagId) {
      const { data: created } = await supabase
        .from('tags')
        .insert({ user_id: userId, name, slug })
        .select('id')
        .single();
      tagId = created?.id;
    }

    if (tagId) {
      await supabase.from('journal_entry_tags').insert({
        journal_entry_id: entryId,
        tag_id: tagId,
        user_id: userId,
      });
    }
  }
}

export async function createJournalEntryAction(
  rawInput: unknown
): Promise<ActionResult<JournalEntry>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = journalEntrySchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('journal_entries')
    .insert({
      user_id: user.id,
      entry_type: parsed.data.entry_type,
      title: parsed.data.title,
      content_markdown: parsed.data.content_markdown,
      entry_date: parsed.data.entry_date,
      subject_id: parsed.data.subject_id || null,
      book_id: parsed.data.book_id || null,
    })
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal menyimpan entri jurnal.' };

  if (parsed.data.tags.length > 0) {
    await syncEntryTags(supabase, user.id, data.id, parsed.data.tags);
  }

  revalidatePath('/');
  revalidatePath('/journal');
  revalidatePath('/analytics');
  return { success: true, data: data as JournalEntry, message: 'Entri jurnal tersimpan.' };
}

export async function updateJournalEntryAction(
  entryId: string,
  rawInput: unknown
): Promise<ActionResult<JournalEntry>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(entryId).success) {
    return { success: false, error: 'ID entri tidak valid.' };
  }

  const parsed = journalEntrySchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('journal_entries')
    .update({
      entry_type: parsed.data.entry_type,
      title: parsed.data.title,
      content_markdown: parsed.data.content_markdown,
      entry_date: parsed.data.entry_date,
      subject_id: parsed.data.subject_id || null,
      book_id: parsed.data.book_id || null,
    })
    .eq('id', entryId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal memperbarui entri.' };

  await syncEntryTags(supabase, user.id, entryId, parsed.data.tags);

  revalidatePath('/journal');
  revalidatePath('/analytics');
  return { success: true, data: data as JournalEntry, message: 'Entri diperbarui.' };
}

export async function toggleJournalArchiveAction(
  entryId: string,
  isArchived: boolean
): Promise<ActionResult<JournalEntry>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(entryId).success) {
    return { success: false, error: 'ID tidak valid.' };
  }

  const { data, error } = await supabase
    .from('journal_entries')
    .update({ is_archived: isArchived })
    .eq('id', entryId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) return { success: false, error: 'Gagal memperbarui arsip.' };

  revalidatePath('/journal');
  return { success: true, data: data as JournalEntry };
}

export async function deleteJournalEntryAction(
  entryId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(entryId).success) {
    return { success: false, error: 'ID tidak valid.' };
  }

  const { error } = await supabase
    .from('journal_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus entri.' };

  revalidatePath('/journal');
  revalidatePath('/analytics');
  return { success: true, data: { id: entryId }, message: 'Entri dihapus.' };
}

export async function createKnowledgeNoteAction(
  rawInput: unknown
): Promise<ActionResult<KnowledgeNote>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };

  const parsed = knowledgeNoteSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('knowledge_notes')
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      content_markdown: parsed.data.content_markdown,
      category: parsed.data.category,
      source_reference: parsed.data.source_reference || null,
      source_url: parsed.data.source_url || null,
      subject_id: parsed.data.subject_id || null,
      book_id: parsed.data.book_id || null,
      study_session_id: parsed.data.study_session_id || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal menyimpan catatan pembelajaran${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/journal');
  revalidatePath('/learning');
  if (parsed.data.subject_id) {
    revalidatePath(`/learning/${parsed.data.subject_id}`);
  }
  return { success: true, data: data as KnowledgeNote, message: 'Catatan pembelajaran tersimpan.' };
}

export async function updateKnowledgeNoteAction(
  noteId: string,
  rawInput: unknown
): Promise<ActionResult<KnowledgeNote>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(noteId).success) {
    return { success: false, error: 'ID catatan tidak valid.' };
  }

  const parsed = knowledgeNoteSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, ...formatZodError(parsed.error) };

  const { data, error } = await supabase
    .from('knowledge_notes')
    .update({
      title: parsed.data.title,
      content_markdown: parsed.data.content_markdown,
      category: parsed.data.category,
      source_reference: parsed.data.source_reference || null,
      source_url: parsed.data.source_url || null,
      subject_id: parsed.data.subject_id || null,
      book_id: parsed.data.book_id || null,
      study_session_id: parsed.data.study_session_id || null,
    })
    .eq('id', noteId)
    .eq('user_id', user.id)
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal memperbarui catatan pembelajaran${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/journal');
  revalidatePath('/learning');
  if (parsed.data.subject_id) {
    revalidatePath(`/learning/${parsed.data.subject_id}`);
  }
  return { success: true, data: data as KnowledgeNote, message: 'Catatan pembelajaran diperbarui.' };
}

export async function deleteKnowledgeNoteAction(
  noteId: string
): Promise<ActionResult<{ id: string }>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) return { success: false, error: 'Sesi tidak valid.' };
  if (!uuidSchema.safeParse(noteId).success) {
    return { success: false, error: 'ID tidak valid.' };
  }

  const { error } = await supabase
    .from('knowledge_notes')
    .delete()
    .eq('id', noteId)
    .eq('user_id', user.id);

  if (error) return { success: false, error: 'Gagal menghapus catatan.' };

  revalidatePath('/journal');
  revalidatePath('/learning');
  return { success: true, data: { id: noteId } };
}
