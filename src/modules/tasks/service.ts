import type { SupabaseClient } from '@supabase/supabase-js';
import type { Competition, LearningSubject, Task } from '@/types/database';

export interface TaskWithMeta extends Task {
  competitionTitle: string | null;
  subjectName: string | null;
}

export interface CompetitionWithProgress extends Competition {
  totalTasks: number;
  doneTasks: number;
}

export async function getTasksAndCompetitionsOverview(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  competitions: CompetitionWithProgress[];
  tasks: TaskWithMeta[];
  subjects: Pick<LearningSubject, 'id' | 'name'>[];
}> {
  const [{ data: compData }, { data: taskData }, { data: subjData }] =
    await Promise.all([
      supabase
        .from('competitions')
        .select('*')
        .eq('user_id', userId)
        .order('submission_deadline', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('due_date', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('learning_subjects')
        .select('id, name')
        .eq('user_id', userId)
        .eq('is_archived', false)
        .order('sort_order', { ascending: true }),
    ]);

  const rawComps = (compData ?? []) as Competition[];
  const rawTasks = (taskData ?? []) as Task[];
  const subjects = (subjData ?? []) as Pick<LearningSubject, 'id' | 'name'>[];

  const compTitleById = new Map(rawComps.map((c) => [c.id, c.title]));
  const subjNameById = new Map(subjects.map((s) => [s.id, s.name]));

  const competitions: CompetitionWithProgress[] = rawComps.map((c) => {
    const compTasks = rawTasks.filter((t) => t.competition_id === c.id);
    return {
      ...c,
      totalTasks: compTasks.length,
      doneTasks: compTasks.filter((t) => t.status === 'done').length,
    };
  });

  const tasks: TaskWithMeta[] = rawTasks.map((t) => ({
    ...t,
    competitionTitle: t.competition_id
      ? compTitleById.get(t.competition_id) ?? null
      : null,
    subjectName: t.subject_id ? subjNameById.get(t.subject_id) ?? null : null,
  }));

  return {
    competitions,
    tasks,
    subjects,
  };
}
