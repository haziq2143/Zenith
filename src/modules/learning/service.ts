import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Book,
  KnowledgeNote,
  LearningJournalLink,
  LearningPath,
  LearningSubject,
  LearningTopic,
  StudySession,
} from '@/types/database';
import type { KnowledgeNoteWithMeta } from '@/modules/journal/service';

export interface LearningJournalLinkWithSubject extends LearningJournalLink {
  subjectName: string;
}

export interface SubjectSummary {
  subject: LearningSubject;
  totalMinutes: number;
  sessionCount: number;
  totalTopics: number;
  completedTopics: number;
  pathCount: number;
  noteCount: number;
  journalLinkCount: number;
}

export async function getLearningOverview(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  subjects: SubjectSummary[];
  recentSessions: Array<StudySession & { subject_name: string }>;
  learningNotes: KnowledgeNoteWithMeta[];
  journalLinks: LearningJournalLinkWithSubject[];
  books: Pick<Book, 'id' | 'title'>[];
}> {
  const [
    { data: subjectsData },
    { data: pathsData },
    { data: topicsData },
    { data: sessionsData },
    { data: notesData },
    { data: linksData },
    { data: booksData },
  ] = await Promise.all([
    supabase
      .from('learning_subjects')
      .select('*')
      .eq('user_id', userId)
      .eq('is_archived', false)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true }),
    supabase.from('learning_paths').select('id, subject_id').eq('user_id', userId),
    supabase.from('learning_topics').select('id, subject_id, status').eq('user_id', userId),
    supabase
      .from('study_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('knowledge_notes')
      .select('*')
      .eq('user_id', userId)
      .eq('is_archived', false)
      .order('updated_at', { ascending: false }),
    supabase
      .from('learning_journal_links')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('books')
      .select('id, title')
      .eq('user_id', userId)
      .order('title', { ascending: true }),
  ]);

  const subjectList = (subjectsData ?? []) as LearningSubject[];
  const pathList = (pathsData ?? []) as Array<{ id: string; subject_id: string }>;
  const topicList = (topicsData ?? []) as Array<{
    id: string;
    subject_id: string;
    status: string;
  }>;
  const sessionList = (sessionsData ?? []) as StudySession[];
  const rawNotes = (notesData ?? []) as KnowledgeNote[];
  const rawLinks = (linksData ?? []) as LearningJournalLink[];
  const books = (booksData ?? []) as Pick<Book, 'id' | 'title'>[];

  const subjectNameById = new Map(subjectList.map((s) => [s.id, s.name]));
  const bookTitleById = new Map(books.map((b) => [b.id, b.title]));

  const summaries: SubjectSummary[] = subjectList.map((subject) => {
    const subjSessions = sessionList.filter((s) => s.subject_id === subject.id);
    const subjTopics = topicList.filter((t) => t.subject_id === subject.id);
    const subjPaths = pathList.filter((p) => p.subject_id === subject.id);
    const subjNotes = rawNotes.filter((n) => n.subject_id === subject.id);
    const subjLinks = rawLinks.filter((l) => l.subject_id === subject.id);

    return {
      subject,
      totalMinutes: subjSessions.reduce((acc, s) => acc + s.duration_minutes, 0),
      sessionCount: subjSessions.length,
      totalTopics: subjTopics.length,
      completedTopics: subjTopics.filter((t) => t.status === 'completed').length,
      pathCount: subjPaths.length,
      noteCount: subjNotes.length,
      journalLinkCount: subjLinks.length,
    };
  });

  const recentSessions = sessionList.slice(0, 10).map((s) => ({
    ...s,
    subject_name: subjectNameById.get(s.subject_id) ?? 'Bidang Belajar',
  }));

  const learningNotes: KnowledgeNoteWithMeta[] = rawNotes.map((n) => ({
    ...n,
    subjectName: n.subject_id ? subjectNameById.get(n.subject_id) ?? null : null,
    bookTitle: n.book_id ? bookTitleById.get(n.book_id) ?? null : null,
  }));

  const journalLinks: LearningJournalLinkWithSubject[] = rawLinks.map((l) => ({
    ...l,
    subjectName: subjectNameById.get(l.subject_id) ?? 'Bidang Belajar',
  }));

  return {
    subjects: summaries,
    recentSessions,
    learningNotes,
    journalLinks,
    books,
  };
}

export async function getLearningSubjectDetail(
  supabase: SupabaseClient,
  userId: string,
  subjectId: string
): Promise<{
  subject: LearningSubject | null;
  paths: LearningPath[];
  topics: LearningTopic[];
  sessions: StudySession[];
  notes: KnowledgeNoteWithMeta[];
  journalLinks: LearningJournalLinkWithSubject[];
  books: Pick<Book, 'id' | 'title'>[];
}> {
  const [
    { data: subject },
    { data: paths },
    { data: topics },
    { data: sessions },
    { data: notesData },
    { data: linksData },
    { data: booksData },
  ] = await Promise.all([
    supabase
      .from('learning_subjects')
      .select('*')
      .eq('id', subjectId)
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('learning_paths')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('learning_topics')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('study_sessions')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('user_id', userId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('knowledge_notes')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('user_id', userId)
      .eq('is_archived', false)
      .order('updated_at', { ascending: false }),
    supabase
      .from('learning_journal_links')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('books')
      .select('id, title')
      .eq('user_id', userId)
      .order('title', { ascending: true }),
  ]);

  const subjectRow = (subject as LearningSubject | null) ?? null;
  const books = (booksData ?? []) as Pick<Book, 'id' | 'title'>[];
  const bookTitleById = new Map(books.map((b) => [b.id, b.title]));
  const notes: KnowledgeNoteWithMeta[] = ((notesData ?? []) as KnowledgeNote[]).map((n) => ({
    ...n,
    subjectName: subjectRow?.name ?? null,
    bookTitle: n.book_id ? bookTitleById.get(n.book_id) ?? null : null,
  }));
  const journalLinks: LearningJournalLinkWithSubject[] = (
    (linksData ?? []) as LearningJournalLink[]
  ).map((l) => ({
    ...l,
    subjectName: subjectRow?.name ?? 'Bidang Belajar',
  }));

  return {
    subject: subjectRow,
    paths: (paths ?? []) as LearningPath[],
    topics: (topics ?? []) as LearningTopic[],
    sessions: (sessions ?? []) as StudySession[],
    notes,
    journalLinks,
    books,
  };
}
