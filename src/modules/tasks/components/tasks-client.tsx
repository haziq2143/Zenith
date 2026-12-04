'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ClipboardList,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { formatShortDate } from '@/lib/dates/timezone';
import type {
  ActivityPriority,
  CompetitionStatus,
  LearningSubject,
  TaskStatus,
} from '@/types/database';
import { getDeadlineInfo } from '../deadline';
import type { CompetitionWithProgress, TaskWithMeta } from '../service';
import {
  createCompetitionAction,
  createTaskAction,
  deleteCompetitionAction,
  deleteTaskAction,
  updateCompetitionAction,
  updateTaskAction,
  updateTaskStatusAction,
} from '../actions';

interface TasksClientProps {
  initialTab?: 'tasks' | 'competitions';
  todayStr: string;
  competitions: CompetitionWithProgress[];
  tasks: TaskWithMeta[];
  subjects: Pick<LearningSubject, 'id' | 'name'>[];
}

const COMP_STATUS_LABEL: Record<CompetitionStatus, string> = {
  exploring: 'Persiapan / Riset',
  registered: 'Terdaftar',
  in_progress: 'Sedang Dikerjakan',
  submitted: 'Sudah Submit',
  finalist: 'Finalis',
  finished: 'Selesai',
  withdrawn: 'Batal',
};

const COMP_STATUS_TONE: Record<CompetitionStatus, BadgeTone> = {
  exploring: 'neutral',
  registered: 'navy',
  in_progress: 'gold',
  submitted: 'forest',
  finalist: 'gold',
  finished: 'forest',
  withdrawn: 'burgundy',
};

const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'Belum Mulai',
  in_progress: 'Dikerjakan',
  review: 'Review / Revisi',
  done: 'Selesai',
};

const TASK_STATUS_TONE: Record<TaskStatus, BadgeTone> = {
  todo: 'neutral',
  in_progress: 'gold',
  review: 'navy',
  done: 'forest',
};

const PRIORITY_LABEL: Record<ActivityPriority, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
  critical: 'Kritis',
};

const PRIORITY_TONE: Record<ActivityPriority, BadgeTone> = {
  low: 'neutral',
  medium: 'navy',
  high: 'gold',
  critical: 'burgundy',
};

export function TasksClient({
  initialTab = 'tasks',
  todayStr,
  competitions,
  tasks,
  subjects,
}: TasksClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<'tasks' | 'competitions'>(initialTab);
  const [taskStatusFilter, setTaskStatusFilter] = React.useState<'active' | 'all' | TaskStatus>('active');
  const [taskKindFilter, setTaskKindFilter] = React.useState<'all' | 'competition' | 'standalone'>('all');
  const [competitionFilter, setCompetitionFilter] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState('');

  const [taskModalOpen, setTaskModalOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<TaskWithMeta | null>(null);
  const [compModalOpen, setCompModalOpen] = React.useState(false);
  const [editingComp, setEditingComp] = React.useState<CompetitionWithProgress | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<{
    kind: 'task' | 'competition';
    id: string;
    title: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Optimistic status updates for tasks
  const [optimisticTasks, setOptimisticTaskStatus] = React.useOptimistic(
    tasks,
    (state, update: { id: string; status: TaskStatus }) =>
      state.map((t) => (t.id === update.id ? { ...t, status: update.status } : t))
  );

  // Form Task
  const [tTitle, setTTitle] = React.useState('');
  const [tDesc, setTDesc] = React.useState('');
  const [tCompId, setTCompId] = React.useState('');
  const [tSubjId, setTSubjId] = React.useState('');
  const [tContext, setTContext] = React.useState('');
  const [tDueDate, setTDueDate] = React.useState('');
  const [tDueTime, setTDueTime] = React.useState('');
  const [tPriority, setTPriority] = React.useState<ActivityPriority>('medium');
  const [tStatus, setTStatus] = React.useState<TaskStatus>('todo');
  const [tSubUrl, setTSubUrl] = React.useState('');

  // Form Competition
  const [cTitle, setCTitle] = React.useState('');
  const [cOrg, setCOrg] = React.useState('');
  const [cCat, setCCat] = React.useState('');
  const [cStatus, setCStatus] = React.useState<CompetitionStatus>('exploring');
  const [cRegDate, setCRegDate] = React.useState('');
  const [cSubDate, setCSubDate] = React.useState('');
  const [cEventDate, setCEventDate] = React.useState('');
  const [cTeam, setCTeam] = React.useState('');
  const [cUrl, setCUrl] = React.useState('');
  const [cResult, setCResult] = React.useState('');
  const [cNotes, setCNotes] = React.useState('');

  const filteredTasks = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return optimisticTasks.filter((t) => {
      if (taskStatusFilter === 'active' && t.status === 'done') return false;
      if (
        taskStatusFilter !== 'active' &&
        taskStatusFilter !== 'all' &&
        t.status !== taskStatusFilter
      ) {
        return false;
      }
      if (taskKindFilter === 'competition' && !t.competition_id) return false;
      if (taskKindFilter === 'standalone' && t.competition_id) return false;
      if (competitionFilter !== 'all' && t.competition_id !== competitionFilter) {
        return false;
      }
      if (q) {
        const hay = `${t.title} ${t.description ?? ''} ${t.context_label ?? ''} ${t.competitionTitle ?? ''} ${t.subjectName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [optimisticTasks, taskStatusFilter, taskKindFilter, competitionFilter, searchQuery]);

  const activeTasksCount = optimisticTasks.filter((t) => t.status !== 'done').length;
  const doneTasksCount = optimisticTasks.filter((t) => t.status === 'done').length;
  const urgentTasksCount = optimisticTasks.filter((t) => {
    if (t.status === 'done' || !t.due_date) return false;
    const info = getDeadlineInfo(t.due_date, todayStr);
    return info ? info.diffDays <= 7 : false;
  }).length;
  const activeCompetitionsCount = competitions.filter(
    (c) => c.status !== 'finished' && c.status !== 'withdrawn'
  ).length;

  function openCreateTask(prelinkedCompId?: string) {
    setEditingTask(null);
    setTTitle('');
    setTDesc('');
    setTCompId(prelinkedCompId ?? (competitionFilter !== 'all' ? competitionFilter : ''));
    setTSubjId('');
    setTContext('');
    setTDueDate('');
    setTDueTime('');
    setTPriority('medium');
    setTStatus('todo');
    setTSubUrl('');
    setTaskModalOpen(true);
  }

  function openEditTask(task: TaskWithMeta) {
    setEditingTask(task);
    setTTitle(task.title);
    setTDesc(task.description ?? '');
    setTCompId(task.competition_id ?? '');
    setTSubjId(task.subject_id ?? '');
    setTContext(task.context_label ?? '');
    setTDueDate(task.due_date ?? '');
    setTDueTime(task.due_time ? task.due_time.slice(0, 5) : '');
    setTPriority(task.priority);
    setTStatus(task.status);
    setTSubUrl(task.submission_url ?? '');
    setTaskModalOpen(true);
  }

  function openCreateComp() {
    setEditingComp(null);
    setCTitle('');
    setCOrg('');
    setCCat('');
    setCStatus('exploring');
    setCRegDate('');
    setCSubDate('');
    setCEventDate('');
    setCTeam('');
    setCUrl('');
    setCResult('');
    setCNotes('');
    setCompModalOpen(true);
  }

  function openEditComp(comp: CompetitionWithProgress) {
    setEditingComp(comp);
    setCTitle(comp.title);
    setCOrg(comp.organizer ?? '');
    setCCat(comp.category ?? '');
    setCStatus(comp.status);
    setCRegDate(comp.registration_deadline ?? '');
    setCSubDate(comp.submission_deadline ?? '');
    setCEventDate(comp.event_date ?? '');
    setCTeam(comp.team_info ?? '');
    setCUrl(comp.url ?? '');
    setCResult(comp.result_notes ?? '');
    setCNotes(comp.notes ?? '');
    setCompModalOpen(true);
  }

  async function handleSubmitTask(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const payload = {
      title: tTitle,
      description: tDesc || null,
      competition_id: tCompId || null,
      subject_id: tSubjId || null,
      context_label: tContext || null,
      due_date: tDueDate || null,
      due_time: tDueTime || null,
      priority: tPriority,
      status: tStatus,
      submission_url: tSubUrl || null,
    };

    const res = editingTask
      ? await updateTaskAction(editingTask.id, payload)
      : await createTaskAction(payload);

    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setTaskModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Tugas disimpan.' });
    router.refresh();
  }

  async function handleSubmitComp(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const payload = {
      title: cTitle,
      organizer: cOrg || null,
      category: cCat || null,
      status: cStatus,
      registration_deadline: cRegDate || null,
      submission_deadline: cSubDate || null,
      event_date: cEventDate || null,
      team_info: cTeam || null,
      url: cUrl || null,
      result_notes: cResult || null,
      notes: cNotes || null,
    };

    const res = editingComp
      ? await updateCompetitionAction(editingComp.id, payload)
      : await createCompetitionAction(payload);

    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setCompModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Lomba disimpan.' });
    router.refresh();
  }

  function handleTaskStatusChange(taskId: string, nextStatus: TaskStatus) {
    React.startTransition(async () => {
      setOptimisticTaskStatus({ id: taskId, status: nextStatus });
      const res = await updateTaskStatusAction({ taskId, status: nextStatus });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      router.refresh();
    });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res =
      deleteTarget.kind === 'task'
        ? await deleteTaskAction(deleteTarget.id)
        : await deleteCompetitionAction(deleteTarget.id);
    setSubmitting(false);
    if (deleteTarget.kind === 'competition' && competitionFilter === deleteTarget.id) {
      setCompetitionFilter('all');
    }
    setDeleteTarget(null);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-[2px] border px-4 py-2.5 text-xs ${
            feedback.type === 'success'
              ? 'border-[var(--forest-700)]/30 bg-[var(--forest-100)] text-[var(--forest-700)]'
              : 'border-[var(--burgundy-700)]/30 bg-[var(--burgundy-100)] text-[var(--burgundy-700)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Ringkasan & Navigasi Tab */}
      <div className="flex flex-col gap-4 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-2 gap-6 sm:flex sm:flex-wrap sm:gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Tugas Aktif
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {activeTasksCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Deadline ≤ 7 Hari
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {urgentTasksCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Lomba Aktif
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {activeCompetitionsCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Tugas Selesai
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {doneTasksCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[2px] border border-[var(--border-strong)] p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('tasks')}
              className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                activeTab === 'tasks'
                  ? 'bg-[var(--navy-900)] text-white'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Tugas &amp; Deliverable ({optimisticTasks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('competitions')}
              className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                activeTab === 'competitions'
                  ? 'bg-[var(--navy-900)] text-white'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Manajemen Lomba ({competitions.length})
            </button>
          </div>
          <Button variant="secondary" size="sm" onClick={openCreateComp}>
            <Trophy className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Tambah Lomba</span>
          </Button>
          <Button size="sm" onClick={() => openCreateTask()}>
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Tambah Tugas</span>
          </Button>
        </div>
      </div>

      {activeTab === 'tasks' ? (
        <div className="space-y-4">
          {/* Toolbar Filter Tugas */}
          <div className="grid gap-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 sm:grid-cols-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--ink-muted)]"
                strokeWidth={1.5}
              />
              <Input
                aria-label="Cari tugas"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tugas, lomba, konteks..."
                className="pl-8 text-xs"
              />
            </div>

            <Select
              aria-label="Filter status tugas"
              value={taskStatusFilter}
              onChange={(e) =>
                setTaskStatusFilter(e.target.value as 'active' | 'all' | TaskStatus)
              }
              className="text-xs"
            >
              <option value="active">Tugas Aktif (Belum Selesai)</option>
              <option value="all">Semua Status</option>
              <option value="todo">Belum Mulai</option>
              <option value="in_progress">Dikerjakan</option>
              <option value="review">Review / Revisi</option>
              <option value="done">Selesai</option>
            </Select>

            <Select
              aria-label="Filter jenis tugas"
              value={taskKindFilter}
              onChange={(e) =>
                setTaskKindFilter(e.target.value as 'all' | 'competition' | 'standalone')
              }
              className="text-xs"
            >
              <option value="all">Semua Sumber Tugas</option>
              <option value="competition">Khusus Lomba</option>
              <option value="standalone">Mandiri / Kuliah</option>
            </Select>

            <Select
              aria-label="Filter berdasarkan lomba"
              value={competitionFilter}
              onChange={(e) => setCompetitionFilter(e.target.value)}
              className="text-xs"
            >
              <option value="all">Semua Lomba</option>
              {competitions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </div>

          <EditorialPanel
            eyebrow="Eksekusi Deliverable"
            title={`Daftar Tugas (${filteredTasks.length})`}
            subtitle="Urutan otomatis memprioritaskan tenggat waktu terdekat."
          >
            {filteredTasks.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="Belum ada tugas di filter ini"
                description="Catat tugas kuliah, deliverable proyek, atau langkah pengerjaan lomba beserta tenggat waktunya."
                action={
                  <Button size="sm" onClick={() => openCreateTask()}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Tugas</span>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {filteredTasks.map((task) => {
                  const isDone = task.status === 'done';
                  const deadline = !isDone ? getDeadlineInfo(task.due_date, todayStr) : null;

                  return (
                    <li key={task.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            aria-label={isDone ? `Buka kembali ${task.title}` : `Selesaikan ${task.title}`}
                            onClick={() =>
                              handleTaskStatusChange(task.id, isDone ? 'todo' : 'done')
                            }
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer ${
                              isDone
                                ? 'border-[var(--forest-700)] bg-[var(--forest-700)] text-white'
                                : 'border-[var(--border-strong)] bg-[var(--bg-paper)] hover:border-[var(--navy-900)]'
                            }`}
                          >
                            {isDone ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                          </button>

                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3
                                className={`text-sm font-medium ${
                                  isDone
                                    ? 'line-through text-[var(--ink-muted)]'
                                    : 'text-[var(--navy-900)]'
                                }`}
                              >
                                {task.title}
                              </h3>
                              <Badge tone={PRIORITY_TONE[task.priority]}>
                                {PRIORITY_LABEL[task.priority]}
                              </Badge>
                              <Badge tone={TASK_STATUS_TONE[task.status]}>
                                {TASK_STATUS_LABEL[task.status]}
                              </Badge>
                              {deadline ? (
                                <Badge tone={deadline.tone}>{deadline.label}</Badge>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
                              {task.competitionTitle ? (
                                <Badge tone="gold">
                                  <Trophy className="h-3 w-3" strokeWidth={1.5} />
                                  {task.competitionTitle}
                                </Badge>
                              ) : null}
                              {task.subjectName ? (
                                <Badge tone="navy">{task.subjectName}</Badge>
                              ) : null}
                              {task.context_label ? (
                                <span className="text-[var(--ink-muted)]">
                                  {task.context_label}
                                </span>
                              ) : null}
                              {task.due_date ? (
                                <span className="font-mono tabular-nums text-[var(--ink-muted)]">
                                  Tenggat: {formatShortDate(task.due_date)}
                                  {task.due_time ? ` ${task.due_time.slice(0, 5)}` : ''}
                                </span>
                              ) : null}
                            </div>

                            {task.description ? (
                              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                                {task.description}
                              </p>
                            ) : null}

                            {task.submission_url ? (
                              <a
                                href={task.submission_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-[var(--navy-900)] underline"
                              >
                                <span>Tautan Kerja / Pengumpulan</span>
                                <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                              </a>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 self-end sm:self-start shrink-0">
                          <Select
                            aria-label={`Ubah status ${task.title}`}
                            value={task.status}
                            onChange={(e) =>
                              handleTaskStatusChange(task.id, e.target.value as TaskStatus)
                            }
                            className="h-7 w-auto px-2 py-0 text-xs"
                          >
                            <option value="todo">Belum Mulai</option>
                            <option value="in_progress">Dikerjakan</option>
                            <option value="review">Review / Revisi</option>
                            <option value="done">Selesai</option>
                          </Select>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${task.title}`}
                            onClick={() => openEditTask(task)}
                          >
                            <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Hapus ${task.title}`}
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'task',
                                id: task.id,
                                title: task.title,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[var(--burgundy-700)]" strokeWidth={1.5} />
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </EditorialPanel>
        </div>
      ) : (
        /* Manajemen Lomba */
        <div>
          {competitions.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Belum ada lomba terdaftar"
              description="Catat kompetisi, hackathon, atau lomba karya ilmiah beserta deadline pendaftaran, submit karya, dan daftar tugas tim."
              action={
                <Button size="sm" onClick={openCreateComp}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Lomba Pertama</span>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {competitions.map((comp) => {
                const subDeadline =
                  comp.status !== 'submitted' &&
                  comp.status !== 'finished' &&
                  comp.status !== 'withdrawn'
                    ? getDeadlineInfo(comp.submission_deadline, todayStr)
                    : null;
                const regDeadline =
                  comp.status === 'exploring'
                    ? getDeadlineInfo(comp.registration_deadline, todayStr)
                    : null;
                const progressPct =
                  comp.totalTasks > 0
                    ? Math.round((comp.doneTasks / comp.totalTasks) * 100)
                    : 0;

                return (
                  <article
                    key={comp.id}
                    className="flex flex-col justify-between rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 shadow-[0_1px_2px_rgba(20,33,61,0.03)] space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={COMP_STATUS_TONE[comp.status]}>
                            {COMP_STATUS_LABEL[comp.status]}
                          </Badge>
                          {comp.category ? <Badge tone="navy">{comp.category}</Badge> : null}
                          {subDeadline ? (
                            <Badge tone={subDeadline.tone}>Submit {subDeadline.label}</Badge>
                          ) : null}
                          {regDeadline ? (
                            <Badge tone={regDeadline.tone}>Daftar {regDeadline.label}</Badge>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Edit ${comp.title}`}
                            onClick={() => openEditComp(comp)}
                            className="p-1 text-[var(--ink-muted)] hover:text-[var(--navy-900)] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${comp.title}`}
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'competition',
                                id: comp.id,
                                title: comp.title,
                              })
                            }
                            className="p-1 text-[var(--ink-muted)] hover:text-[var(--burgundy-700)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[var(--navy-900)]">
                          {comp.title}
                        </h3>
                        {(comp.organizer || comp.team_info) ? (
                          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                            {comp.organizer ?? ''}
                            {comp.organizer && comp.team_info ? ' · ' : ''}
                            {comp.team_info ? `Tim: ${comp.team_info}` : ''}
                          </p>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-y border-[var(--border-hairline)] py-2.5 text-[11px]">
                        <div>
                          <p className="text-[var(--ink-muted)]">Batas Daftar</p>
                          <p className="font-mono text-[var(--ink-primary)] tabular-nums">
                            {comp.registration_deadline
                              ? formatShortDate(comp.registration_deadline)
                              : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--ink-muted)]">Batas Submit</p>
                          <p className="font-mono text-[var(--ink-primary)] tabular-nums">
                            {comp.submission_deadline
                              ? formatShortDate(comp.submission_deadline)
                              : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[var(--ink-muted)]">Hari Acara</p>
                          <p className="font-mono text-[var(--ink-primary)] tabular-nums">
                            {comp.event_date ? formatShortDate(comp.event_date) : '—'}
                          </p>
                        </div>
                      </div>

                      {comp.notes ? (
                        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {comp.notes}
                        </p>
                      ) : null}

                      {comp.result_notes ? (
                        <p className="rounded-[2px] border border-[var(--gold-600)]/30 bg-[var(--gold-100)]/40 px-3 py-2 text-xs text-[var(--navy-900)]">
                          Hasil: {comp.result_notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="space-y-3 pt-1">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                          <span>Deliverable &amp; Tugas</span>
                          <span className="font-mono tabular-nums">
                            {comp.doneTasks}/{comp.totalTasks} selesai
                          </span>
                        </div>
                        <div className="h-1 w-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full bg-[var(--navy-900)]"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openCreateTask(comp.id)}
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>Tugas Lomba</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setCompetitionFilter(comp.id);
                              setTaskKindFilter('all');
                              setTaskStatusFilter('all');
                              setActiveTab('tasks');
                            }}
                          >
                            Lihat Tugas
                          </Button>
                        </div>

                        {comp.url ? (
                          <a
                            href={comp.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--navy-900)] hover:underline"
                          >
                            <span>Guidebook</span>
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal Tambah/Edit Tugas */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? 'Edit Tugas' : 'Tambah Tugas Baru'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmitTask} className="space-y-4">
          <Field label="Judul Tugas / Deliverable" htmlFor="tk-title" required>
            <Input
              id="tk-title"
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder="Contoh: Finalisasi deck pitch lomba atau Tugas Statistika 3"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tautkan ke Lomba (Opsional)" htmlFor="tk-comp">
              <Select
                id="tk-comp"
                value={tCompId}
                onChange={(e) => setTCompId(e.target.value)}
              >
                <option value="">Tugas Mandiri / Bukan Lomba</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tautkan Bidang Belajar (Opsional)" htmlFor="tk-subj">
              <Select
                id="tk-subj"
                value={tSubjId}
                onChange={(e) => setTSubjId(e.target.value)}
              >
                <option value="">Opsional</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tanggal Tenggat" htmlFor="tk-date">
              <Input
                id="tk-date"
                type="date"
                value={tDueDate}
                onChange={(e) => setTDueDate(e.target.value)}
              />
            </Field>
            <Field label="Jam Tenggat" htmlFor="tk-time">
              <Input
                id="tk-time"
                type="time"
                value={tDueTime}
                onChange={(e) => setTDueTime(e.target.value)}
              />
            </Field>
            <Field label="Prioritas" htmlFor="tk-prio">
              <Select
                id="tk-prio"
                value={tPriority}
                onChange={(e) => setTPriority(e.target.value as ActivityPriority)}
              >
                <option value="low">Rendah</option>
                <option value="medium">Sedang</option>
                <option value="high">Tinggi</option>
                <option value="critical">Kritis</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mata Kuliah / Konteks (Opsional)" htmlFor="tk-ctx">
              <Input
                id="tk-ctx"
                value={tContext}
                onChange={(e) => setTContext(e.target.value)}
                placeholder="Kuliah, Riset, Proyek Pribadi"
              />
            </Field>
            <Field label="Status" htmlFor="tk-status">
              <Select
                id="tk-status"
                value={tStatus}
                onChange={(e) => setTStatus(e.target.value as TaskStatus)}
              >
                <option value="todo">Belum Mulai</option>
                <option value="in_progress">Dikerjakan</option>
                <option value="review">Review / Revisi</option>
                <option value="done">Selesai</option>
              </Select>
            </Field>
          </div>

          <Field label="Tautan Dokumen / Pengumpulan (Opsional)" htmlFor="tk-url">
            <Input
              id="tk-url"
              type="url"
              value={tSubUrl}
              onChange={(e) => setTSubUrl(e.target.value)}
              placeholder="https://docs.google.com/... atau GitHub repo"
            />
          </Field>

          <Field label="Rincian Tugas" htmlFor="tk-desc">
            <Textarea
              id="tk-desc"
              value={tDesc}
              onChange={(e) => setTDesc(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTaskModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Tugas
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tambah/Edit Lomba */}
      <Modal
        open={compModalOpen}
        onClose={() => setCompModalOpen(false)}
        title={editingComp ? 'Edit Lomba' : 'Tambah Lomba Baru'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmitComp} className="space-y-4">
          <Field label="Nama Lomba" htmlFor="cp-title" required>
            <Input
              id="cp-title"
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              placeholder="Contoh: GEMASTIK Data Mining 2026"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Penyelenggara" htmlFor="cp-org">
              <Input
                id="cp-org"
                value={cOrg}
                onChange={(e) => setCOrg(e.target.value)}
                placeholder="Kemendikbud / IEEE"
              />
            </Field>
            <Field label="Kategori" htmlFor="cp-cat">
              <Input
                id="cp-cat"
                value={cCat}
                onChange={(e) => setCCat(e.target.value)}
                placeholder="Data Science / Esai"
              />
            </Field>
            <Field label="Status" htmlFor="cp-status">
              <Select
                id="cp-status"
                value={cStatus}
                onChange={(e) => setCStatus(e.target.value as CompetitionStatus)}
              >
                {Object.entries(COMP_STATUS_LABEL).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Batas Daftar" htmlFor="cp-reg">
              <Input
                id="cp-reg"
                type="date"
                value={cRegDate}
                onChange={(e) => setCRegDate(e.target.value)}
              />
            </Field>
            <Field label="Batas Submit Karya" htmlFor="cp-sub">
              <Input
                id="cp-sub"
                type="date"
                value={cSubDate}
                onChange={(e) => setCSubDate(e.target.value)}
              />
            </Field>
            <Field label="Hari Acara / Final" htmlFor="cp-evt">
              <Input
                id="cp-evt"
                type="date"
                value={cEventDate}
                onChange={(e) => setCEventDate(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Info Tim / Individu" htmlFor="cp-team">
              <Input
                id="cp-team"
                value={cTeam}
                onChange={(e) => setCTeam(e.target.value)}
                placeholder="Individu atau nama anggota tim"
              />
            </Field>
            <Field label="URL Guidebook / Pendaftaran" htmlFor="cp-url">
              <Input
                id="cp-url"
                type="url"
                value={cUrl}
                onChange={(e) => setCUrl(e.target.value)}
                placeholder="https://..."
              />
            </Field>
          </div>

          <Field label="Catatan Strategi / Ketentuan" htmlFor="cp-notes">
            <Textarea
              id="cp-notes"
              value={cNotes}
              onChange={(e) => setCNotes(e.target.value)}
            />
          </Field>

          <Field label="Hasil / Evaluasi Lomba (Opsional)" htmlFor="cp-res">
            <Input
              id="cp-res"
              value={cResult}
              onChange={(e) => setCResult(e.target.value)}
              placeholder="Contoh: Juara 2 / Pelajaran yang didapat..."
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCompModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Lomba
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget?.kind === 'competition' ? 'Hapus Lomba?' : 'Hapus Tugas?'}
        description={`"${deleteTarget?.title ?? ''}" akan dihapus permanen.${
          deleteTarget?.kind === 'competition'
            ? ' Tugas yang tertaut ke lomba ini tetap tersimpan sebagai tugas mandiri.'
            : ''
        }`}
        loading={submitting}
      />
    </div>
  );
}
