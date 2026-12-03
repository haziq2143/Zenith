import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Book,
  JournalEntry,
  KnowledgeNote,
  LearningSubject,
  Tag,
} from '@/types/database';

export interface JournalEntryWithMeta extends JournalEntry {
  tags: Tag[];
  subjectName: string | null;
  bookTitle: string | null;
}

export interface KnowledgeNoteWithMeta extends KnowledgeNote {
  subjectName: string | null;
  bookTitle: string | null;
}

export async function getJournalOverview(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  entries: JournalEntryWithMeta[];
  knowledgeNotes: KnowledgeNoteWithMeta[];
  tags: Tag[];
  subjects: Pick<LearningSubject, 'id' | 'name'>[];
  books: Pick<Book, 'id' | 'title'>[];
}> {
  const [
    { data: entriesData },
    { data: knowledgeData },
    { data: tagsData },
    { data: relationsData },
    { data: subjectsData },
    { data: booksData },
  ] = await Promise.all([
    supabase
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('knowledge_notes')
      .select('*')
      .eq('user_id', userId)
      .eq('is_archived', false)
      .order('updated_at', { ascending: false }),
    supabase
      .from('tags')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true }),
    supabase
      .from('journal_entry_tags')
      .select('journal_entry_id, tag_id')
      .eq('user_id', userId),
    supabase
      .from('learning_subjects')
      .select('id, name')
      .eq('user_id', userId)
      .eq('is_archived', false)
      .order('name', { ascending: true }),
    supabase
      .from('books')
      .select('id, title')
      .eq('user_id', userId)
      .order('title', { ascending: true }),
  ]);

  const tags = (tagsData ?? []) as Tag[];
  const tagById = new Map(tags.map((t) => [t.id, t]));
  const subjects = (subjectsData ?? []) as Pick<LearningSubject, 'id' | 'name'>[];
  const subjectNameById = new Map(subjects.map((s) => [s.id, s.name]));
  const books = (booksData ?? []) as Pick<Book, 'id' | 'title'>[];
  const bookTitleById = new Map(books.map((b) => [b.id, b.title]));

  const tagsByEntryId = new Map<string, Tag[]>();
  for (const rel of (relationsData ?? []) as Array<{
    journal_entry_id: string;
    tag_id: string;
  }>) {
    const tag = tagById.get(rel.tag_id);
    if (!tag) continue;
    const arr = tagsByEntryId.get(rel.journal_entry_id) ?? [];
    arr.push(tag);
    tagsByEntryId.set(rel.journal_entry_id, arr);
  }

  const entries: JournalEntryWithMeta[] = ((entriesData ?? []) as JournalEntry[]).map(
    (entry) => ({
      ...entry,
      tags: tagsByEntryId.get(entry.id) ?? [],
      subjectName: entry.subject_id ? subjectNameById.get(entry.subject_id) ?? null : null,
      bookTitle: entry.book_id ? bookTitleById.get(entry.book_id) ?? null : null,
    })
  );

  const knowledgeNotes: KnowledgeNoteWithMeta[] = (
    (knowledgeData ?? []) as KnowledgeNote[]
  ).map((kn) => ({
    ...kn,
    subjectName: kn.subject_id ? subjectNameById.get(kn.subject_id) ?? null : null,
    bookTitle: kn.book_id ? bookTitleById.get(kn.book_id) ?? null : null,
  }));

  return {
    entries,
    knowledgeNotes,
    tags,
    subjects,
    books,
  };
}
