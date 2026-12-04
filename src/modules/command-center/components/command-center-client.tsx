'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckSquare,
  Feather,
  Footprints,
  GraduationCap,
  Lightbulb,
  Plus,
  Timer,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { formatDurationMinutes } from '@/lib/dates/timezone';
import type { KnowledgeNoteCategory } from '@/types/database';
import { KNOWLEDGE_CATEGORY_OPTIONS } from '@/modules/journal/constants';
import type { CommandCenterData } from '../service';
import { createActivityAction, updateActivityStatusAction } from '@/modules/schedule/actions';
import { upsertHabitLogAction } from '@/modules/habits/actions';
import { createStudySessionAction } from '@/modules/learning/actions';
import { createRunningSessionAction } from '@/modules/physical/actions';
import {
  createJournalEntryAction,
  createKnowledgeNoteAction,
} from '@/modules/journal/actions';
import { useStudyTimer, type TimerMode } from '@/modules/learning/components/study-timer-context';
import type { ExpandedActivity } from '@/modules/schedule/recurrence';
import { getDeadlineInfo } from '@/modules/tasks/deadline';
import { updateTaskStatusAction } from '@/modules/tasks/actions';

interface CommandCenterClientProps {
  data: CommandCenterData;
  greeting: string;
  formattedDate: string;
}

type QuickActionKind =
  | 'activity'
  | 'study'
  | 'timer'
  | 'learning_note'
  | 'exercise'
  | 'journal'
  | null;

export function CommandCenterClient({
  data,
  greeting,
  formattedDate,
}: CommandCenterClientProps) {
  const router = useRouter();
  const { startTimer, startReadingTimer } = useStudyTimer();
  const [quickModal, setQuickModal] = React.useState<QuickActionKind>(null);
  const [timerMode, setTimerMode] = React.useState<TimerMode>('stopwatch');
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quick Activity
  const [actTitle, setActTitle] = React.useState('');
  const [actStart, setActStart] = React.useState('');
  const [actPriority, setActPriority] = React.useState<'medium' | 'high' | 'critical'>('high');
  const [actIsDaily, setActIsDaily] = React.useState(true);

  // Quick Study
  const [studySubjectId, setStudySubjectId] = React.useState(
    data.learningSummary.subjects[0]?.id ?? ''
  );
  const [studyDuration, setStudyDuration] = React.useState('45');
  const [studySummary, setStudySummary] = React.useState('');

  // Quick Exercise (Run)
  const [runDist, setRunDist] = React.useState('');
  const [runMinutes, setRunMinutes] = React.useState('30');
  const [runTitle, setRunTitle] = React.useState('Lari Harian');

  // Quick Journal
  const [journalTitle, setJournalTitle] = React.useState('');
  const [journalBody, setJournalBody] = React.useState('');

  // Quick Learning Note
  const [lnTitle, setLnTitle] = React.useState('');
  const [lnCategory, setLnCategory] = React.useState<KnowledgeNoteCategory>('belajar');
  const [lnSubjectId, setLnSubjectId] = React.useState(
    data.learningSummary.subjects[0]?.id ?? ''
  );
  const [lnSourceUrl, setLnSourceUrl] = React.useState('');
  const [lnContent, setLnContent] = React.useState('');

  const [optimisticActivities, setOptimisticActivity] = React.useOptimistic(
    data.todayActivities,
    (
      state,
      update: { id: string; occurrenceDate: string; status: 'planned' | 'completed' }
    ) =>
      state.map((act) =>
        act.id === update.id && act.occurrence_date === update.occurrenceDate
          ? { ...act, status: update.status }
          : act
      )
  );

  const [optimisticHabits, setOptimisticHabit] = React.useOptimistic(
    data.habitsToday,
    (state, update: { habitId: string; completed: boolean }) =>
      state.map((item) =>
        item.habit.id === update.habitId
          ? {
              ...item,
              todayLog: item.todayLog
                ? {
                    ...item.todayLog,
                    status: update.completed ? 'completed' : 'skipped',
                  }
                : {
                    id: 'optimistic',
                    user_id: item.habit.user_id,
                    habit_id: item.habit.id,
                    log_date: data.todayStr,
                    status: update.completed ? 'completed' : 'skipped',
                    numeric_value: null,
                    is_primary: true,
                    notes: null,
                    created_at: '',
                    updated_at: '',
                  },
            }
          : item
      )
  );

  const [optimisticTasks, setOptimisticTaskDone] = React.useOptimistic(
    data.upcomingTasks,
    (state, taskId: string) => state.filter((t) => t.id !== taskId)
  );

  function toggleTaskDone(taskId: string) {
    React.startTransition(async () => {
      setOptimisticTaskDone(taskId);
      const res = await updateTaskStatusAction({ taskId, status: 'done' });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      router.refresh();
    });
  }

  const optimisticPriorityActivities = optimisticActivities.filter(
    (a) => a.is_daily_priority
  );

  const completedActivitiesCount = optimisticActivities.filter(
    (a) => a.status === 'completed'
  ).length;
  const totalActivitiesCount = optimisticActivities.length;
  const dailyCompletionPct =
    totalActivitiesCount > 0
      ? Math.round((completedActivitiesCount / totalActivitiesCount) * 100)
      : 0;

  const completedHabitsCount = optimisticHabits.filter(
    (h) => h.todayLog?.status === 'completed'
  ).length;

  function toggleActivity(act: ExpandedActivity) {
    const nextStatus = act.status === 'completed' ? 'planned' : 'completed';
    React.startTransition(async () => {
      setOptimisticActivity({
        id: act.id,
        occurrenceDate: act.occurrence_date,
        status: nextStatus,
      });
      const res = await updateActivityStatusAction({
        activityId: act.id,
        status: nextStatus,
        occurrenceDate: act.occurrence_date,
        isRecurringProjection: act.is_recurring_projection,
      });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      router.refresh();
    });
  }

  function toggleHabit(habitId: string, currentlyCompleted: boolean) {
    React.startTransition(async () => {
      setOptimisticHabit({ habitId, completed: !currentlyCompleted });
      const res = await upsertHabitLogAction({
        habit_id: habitId,
        log_date: data.todayStr,
        status: currentlyCompleted ? 'skipped' : 'completed',
      });
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      router.refresh();
    });
  }

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    if (quickModal === 'activity') {
      const res = await createActivityAction({
        title: actTitle,
        scheduled_date: data.todayStr,
        start_time: actStart || null,
        priority: actPriority,
        status: 'planned',
        is_daily_priority: actIsDaily,
      });
      setSubmitting(false);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setActTitle('');
      setActStart('');
      setQuickModal(null);
      setFeedback({ type: 'success', text: 'Aktivitas ditambahkan ke agenda hari ini.' });
      router.refresh();
      return;
    }

    if (quickModal === 'study') {
      const res = await createStudySessionAction({
        subject_id: studySubjectId,
        session_date: data.todayStr,
        duration_minutes: Number(studyDuration),
        summary: studySummary || null,
      });
      setSubmitting(false);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setStudySummary('');
      setQuickModal(null);
      setFeedback({ type: 'success', text: 'Sesi belajar tercatat.' });
      router.refresh();
      return;
    }

    if (quickModal === 'exercise') {
      const res = await createRunningSessionAction({
        session_date: data.todayStr,
        title: runTitle || null,
        distance_km: runDist ? Number(runDist) : null,
        duration_minutes: Number(runMinutes),
        duration_seconds_extra: 0,
      });
      setSubmitting(false);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setRunDist('');
      setQuickModal(null);
      setFeedback({ type: 'success', text: 'Aktivitas fisik tercatat.' });
      router.refresh();
      return;
    }

    if (quickModal === 'journal') {
      const res = await createJournalEntryAction({
        entry_type: 'daily_reflection',
        title: journalTitle,
        content_markdown: journalBody,
        entry_date: data.todayStr,
        tags: [],
      });
      setSubmitting(false);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setJournalTitle('');
      setJournalBody('');
      setQuickModal(null);
      setFeedback({ type: 'success', text: 'Refleksi jurnal tersimpan.' });
      router.refresh();
      return;
    }

    if (quickModal === 'learning_note') {
      const res = await createKnowledgeNoteAction({
        title: lnTitle,
        category: lnCategory,
        subject_id: lnSubjectId || null,
        source_url: lnSourceUrl || null,
        content_markdown: lnContent,
      });
      setSubmitting(false);
      if (!res.success) {
        setFeedback({ type: 'error', text: res.error });
        return;
      }
      setLnTitle('');
      setLnSourceUrl('');
      setLnContent('');
      setQuickModal(null);
      setFeedback({ type: 'success', text: 'Catatan pembelajaran tersimpan.' });
      router.refresh();
      return;
    }

    if (quickModal === 'timer') {
      const chosen = data.learningSummary.subjects.find(
        (s) => s.id === studySubjectId
      );
      if (chosen) {
        startTimer({
          subjectId: chosen.id,
          subjectName: chosen.name,
          mode: timerMode,
        });
      }
      setSubmitting(false);
      setQuickModal(null);
    }
  }

  return (
    <div className="space-y-7">
      {/* Masthead Sapaan Editorial */}
      <header className="border-b border-[var(--border-hairline)] pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--gold-700)]">
              01 · Pusat Kendali · {formattedDate}
            </p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[var(--navy-900)] sm:text-4xl">
              {greeting}, {data.displayName}.
            </h1>
            <p className="text-sm text-[var(--ink-secondary)]">
              {data.nextActivity
                ? `Agenda berikutnya: ${data.nextActivity.title}${
                    data.nextActivity.start_time
                      ? ` pada ${data.nextActivity.start_time.slice(0, 5)}`
                      : ''
                  }.`
                : 'Belum ada agenda berikutnya yang tertunda hari ini.'}
            </p>
          </div>

          {/* Aksi Cepat */}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => setQuickModal('activity')}>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Aktivitas</span>
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => setQuickModal('timer')}
              disabled={data.learningSummary.subjects.length === 0}
            >
              <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Timer</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setQuickModal('study')}
              disabled={data.learningSummary.subjects.length === 0}
            >
              <GraduationCap className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Sesi Belajar</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setQuickModal('learning_note')}
            >
              <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Catatan Belajar</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setQuickModal('exercise')}>
              <Footprints className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Olahraga</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setQuickModal('journal')}>
              <Feather className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Jurnal</span>
            </Button>
          </div>
        </div>
      </header>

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

      {/* Ringkasan Kondisi Hari Ini */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Progres Agenda Hari Ini
          </p>
          <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
            {totalActivitiesCount > 0 ? `${dailyCompletionPct}%` : '—'}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            {completedActivitiesCount} dari {totalActivitiesCount} selesai (target {data.dailyPlanTargetPct}%)
          </p>
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Disiplin Kebiasaan
          </p>
          <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
            {completedHabitsCount} / {data.habitsToday.length}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">Kebiasaan terjaga hari ini</p>
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Belajar Pekan Ini
          </p>
          <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
            {formatDurationMinutes(data.learningSummary.weekStudyMinutes)}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            {data.learningSummary.completedTopics}/{data.learningSummary.totalTopics} topik dikuasai
          </p>
        </div>

        <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 space-y-1">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Waktu Salat Berikutnya
          </p>
          <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
            {data.prayerResult.nextPrayer
              ? `${data.prayerResult.nextPrayer.name} · ${data.prayerResult.nextPrayer.time}`
              : 'Belum Diatur'}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            {data.prayerResult.configured
              ? data.prayerResult.schedule?.timezone ?? data.timezone
              : 'Atur lokasi di Pengaturan'}
          </p>
        </div>
      </div>

      {/* Komposisi Asimetris Editorial (8 / 4) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Kolom Kiri (8): Prioritas & Agenda Hari Ini */}
        <div className="space-y-6 lg:col-span-8">
          {(optimisticPriorityActivities.length > 0 || data.priorityGoals.length > 0) ? (
            <EditorialPanel
              eyebrow="Fokus Utama"
              title="Prioritas Hari Ini"
              subtitle="Hal-hal paling menentukan yang patut diselesaikan lebih dahulu."
            >
              <div className="space-y-3">
                {optimisticPriorityActivities.map((act) => (
                  <div
                    key={`prio-${act.id}-${act.occurrence_date}`}
                    className="flex items-center justify-between gap-3 rounded-[2px] border border-[var(--gold-600)]/30 bg-[var(--gold-100)]/40 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleActivity(act)}
                        aria-label={`Tandai ${act.title}`}
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer ${
                          act.status === 'completed'
                            ? 'border-[var(--forest-700)] bg-[var(--forest-700)] text-white'
                            : 'border-[var(--navy-900)] bg-white'
                        }`}
                      >
                        {act.status === 'completed' ? <Check className="h-3 w-3" /> : null}
                      </button>
                      <span
                        className={`text-sm font-medium ${
                          act.status === 'completed'
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--navy-900)]'
                        }`}
                      >
                        {act.title}
                      </span>
                    </div>
                    {act.start_time ? (
                      <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                        {act.start_time.slice(0, 5)}
                      </span>
                    ) : null}
                  </div>
                ))}

                {data.priorityGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="flex items-center justify-between gap-3 border-l-2 border-[var(--navy-900)] pl-3 text-xs"
                  >
                    <span className="font-medium text-[var(--navy-900)]">
                      Target: {goal.title}
                    </span>
                    {goal.target_value ? (
                      <span className="font-mono text-[var(--ink-secondary)] tabular-nums">
                        {goal.current_value}/{goal.target_value} {goal.unit ?? ''}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </EditorialPanel>
          ) : null}

          <EditorialPanel
            eyebrow="Agenda Harian"
            title="Rencana Aktivitas Hari Ini"
            action={
              <Link
                href="/schedule"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--navy-900)] hover:underline"
              >
                <span>Buka Jadwal</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            }
          >
            {optimisticActivities.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Agenda hari ini masih terbuka"
                description="Tambahkan blok waktu atau prioritas agar hari Anda berjalan terarah."
                action={
                  <Button size="sm" onClick={() => setQuickModal('activity')}>
                    Jadwalkan Aktivitas
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {optimisticActivities.map((act) => {
                  const done = act.status === 'completed';
                  return (
                    <li
                      key={`${act.id}-${act.occurrence_date}`}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleActivity(act)}
                          aria-label={`Ubah status ${act.title}`}
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer ${
                            done
                              ? 'border-[var(--forest-700)] bg-[var(--forest-700)] text-white'
                              : 'border-[var(--border-strong)] hover:border-[var(--navy-900)]'
                          }`}
                        >
                          {done ? <Check className="h-3 w-3" /> : null}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`truncate text-sm font-medium ${
                              done
                                ? 'line-through text-[var(--ink-muted)]'
                                : 'text-[var(--navy-900)]'
                            }`}
                          >
                            {act.title}
                          </p>
                          {act.start_time ? (
                            <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                              {act.start_time.slice(0, 5)}
                              {act.end_time ? `–${act.end_time.slice(0, 5)}` : ''}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <Badge tone={done ? 'forest' : 'neutral'}>
                        {done ? 'Selesai' : 'Terjadwal'}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </EditorialPanel>

          <EditorialPanel
            eyebrow="Disiplin Harian"
            title="Kebiasaan Hari Ini"
            action={
              <Link
                href="/habits"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--navy-900)] hover:underline"
              >
                <span>Kelola Habit</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            }
          >
            {optimisticHabits.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="Belum ada kebiasaan terjadwal hari ini"
                description="Buat kebiasaan harian atau mingguan di modul Kebiasaan & Target."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {optimisticHabits.map(({ habit, todayLog, stats }) => {
                  const done = todayLog?.status === 'completed';
                  return (
                    <li
                      key={habit.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleHabit(habit.id, done)}
                          aria-label={`Catat ${habit.title}`}
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer ${
                            done
                              ? 'border-[var(--forest-700)] bg-[var(--forest-700)] text-white'
                              : 'border-[var(--border-strong)] hover:border-[var(--navy-900)]'
                          }`}
                        >
                          {done ? <Check className="h-3 w-3" /> : null}
                        </button>
                        <span
                          className={`text-sm ${
                            done
                              ? 'line-through text-[var(--ink-muted)]'
                              : 'text-[var(--ink-primary)]'
                          }`}
                        >
                          {habit.title}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                        {stats.currentStreak}{' '}
                        {habit.frequency_type === 'weekly_target' ? 'pekan' : 'hari'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </EditorialPanel>
        </div>

        {/* Kolom Kanan (4): Waktu Salat, Bacaan Saat Ini, & Progres Belajar */}
        <div className="space-y-6 lg:col-span-4">
          <EditorialPanel
            eyebrow="Acuan Waktu Ibadah"
            title="Jadwal Salat Hari Ini"
            action={
              <Link
                href="/settings"
                className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--navy-900)]"
              >
                Atur
              </Link>
            }
          >
            {data.prayerResult.configured && data.prayerResult.schedule ? (
              <div className="space-y-2">
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {data.prayerResult.schedule.items.map((item) => {
                    const isNext = data.prayerResult.nextPrayer?.name === item.name;
                    return (
                      <li
                        key={item.name}
                        className={`flex items-center justify-between py-2 text-sm ${
                          isNext
                            ? 'font-semibold text-[var(--navy-900)]'
                            : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {item.name}
                          {isNext ? <Badge tone="gold">Berikutnya</Badge> : null}
                        </span>
                        <span className="font-mono tabular-nums">{item.time}</span>
                      </li>
                    );
                  })}
                </ul>
                {data.prayerResult.statusNote ? (
                  <p className="pt-2 text-[11px] text-[var(--gold-700)]">
                    {data.prayerResult.statusNote}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <p>Lokasi waktu salat belum diatur.</p>
                <Link href="/settings">
                  <Button variant="secondary" size="sm">
                    Konfigurasi Lokasi
                  </Button>
                </Link>
              </div>
            )}
          </EditorialPanel>

          <EditorialPanel
            eyebrow="Lomba & Deliverable"
            title="Tenggat Terdekat"
            action={
              <Link
                href="/tasks"
                className="text-xs font-medium text-[var(--navy-900)] hover:underline"
              >
                Kelola
              </Link>
            }
          >
            {optimisticTasks.length === 0 && data.activeCompetitions.length === 0 ? (
              <p className="text-xs text-[var(--ink-secondary)]">
                Belum ada tugas aktif atau lomba terdekat.
              </p>
            ) : (
              <div className="space-y-4">
                {data.activeCompetitions.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--gold-700)]">
                      Lomba Aktif
                    </p>
                    <ul className="space-y-1.5">
                      {data.activeCompetitions.map((comp) => {
                        const dl = getDeadlineInfo(
                          comp.submission_deadline ?? comp.registration_deadline,
                          data.todayStr
                        );
                        return (
                          <li
                            key={comp.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <Link
                              href="/tasks"
                              className="truncate font-medium text-[var(--navy-900)] hover:underline"
                            >
                              {comp.title}
                            </Link>
                            {dl ? <Badge tone={dl.tone}>{dl.label}</Badge> : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}

                {optimisticTasks.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                      Tugas Berikutnya
                    </p>
                    <ul className="divide-y divide-[var(--border-hairline)]">
                      {optimisticTasks.map((t) => {
                        const dl = getDeadlineInfo(t.due_date, data.todayStr);
                        return (
                          <li
                            key={t.id}
                            className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() => toggleTaskDone(t.id)}
                                aria-label={`Selesaikan ${t.title}`}
                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border border-[var(--border-strong)] hover:border-[var(--navy-900)] cursor-pointer"
                              />
                              <span className="truncate text-xs text-[var(--ink-primary)]">
                                {t.title}
                              </span>
                            </div>
                            {dl ? <Badge tone={dl.tone}>{dl.label}</Badge> : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}
          </EditorialPanel>

          <EditorialPanel
            eyebrow="Perpustakaan"
            title="Sedang Dibaca"
            action={
              <Link
                href="/library"
                className="text-xs font-medium text-[var(--navy-900)] hover:underline"
              >
                Semua
              </Link>
            }
          >
            {data.currentBooks.length === 0 ? (
              <p className="text-xs text-[var(--ink-secondary)]">
                Belum ada buku berstatus sedang dibaca.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.currentBooks.map((book) => {
                  const pct =
                    book.total_pages && book.total_pages > 0
                      ? Math.min(100, Math.round((book.current_page / book.total_pages) * 100))
                      : null;
                  return (
                    <li key={book.id} className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/library/${book.id}`}
                            className="block font-serif text-sm font-semibold text-[var(--navy-900)] hover:underline"
                          >
                            {book.title}
                          </Link>
                          <p className="text-xs text-[var(--ink-secondary)]">{book.author}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            startReadingTimer({
                              bookId: book.id,
                              bookTitle: book.title,
                              currentPage: book.current_page,
                              totalPages: book.total_pages,
                              mode: 'stopwatch',
                            })
                          }
                          title="Nyalakan timer membaca"
                          className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--navy-900)] hover:border-[var(--navy-900)] cursor-pointer"
                        >
                          <BookOpen className="h-3 w-3" strokeWidth={1.5} />
                          <span>Baca</span>
                        </button>
                      </div>
                      {pct !== null ? (
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                            <span>
                              {book.current_page}/{book.total_pages} hlm
                            </span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-1 w-full bg-[var(--bg-subtle)]">
                            <div className="h-full bg-[var(--navy-900)]" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </EditorialPanel>

          <EditorialPanel
            eyebrow="Akademi Belajar"
            title="Progres Bulan Ini"
            action={
              <Link
                href="/learning"
                className="text-xs font-medium text-[var(--navy-900)] hover:underline"
              >
                Buka Akademi
              </Link>
            }
          >
            <div className="space-y-2 text-xs text-[var(--ink-secondary)]">
              <div className="flex items-center justify-between">
                <span>Sesi belajar bulan ini</span>
                <span className="font-mono font-medium text-[var(--navy-900)] tabular-nums">
                  {data.learningSummary.monthStudySessions} sesi
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Topik selesai</span>
                <span className="font-mono font-medium text-[var(--navy-900)] tabular-nums">
                  {data.learningSummary.completedTopics} / {data.learningSummary.totalTopics}
                </span>
              </div>
            </div>
          </EditorialPanel>
        </div>
      </div>

      {/* Modal Aksi Cepat */}
      <Modal
        open={quickModal !== null}
        onClose={() => setQuickModal(null)}
        title={
          quickModal === 'activity'
            ? 'Tambah Aktivitas Hari Ini'
            : quickModal === 'study'
            ? 'Catat Sesi Belajar Cepat'
            : quickModal === 'timer'
            ? 'Mulai Timer Fokus Belajar'
            : quickModal === 'learning_note'
            ? 'Simpan Catatan Pembelajaran'
            : quickModal === 'exercise'
            ? 'Catat Aktivitas Lari Cepat'
            : 'Tulis Refleksi Cepat'
        }
      >
        <form onSubmit={handleQuickSubmit} className="space-y-4">
          {quickModal === 'activity' ? (
            <>
              <Field label="Judul Aktivitas" htmlFor="qa-title" required>
                <Input
                  id="qa-title"
                  value={actTitle}
                  onChange={(e) => setActTitle(e.target.value)}
                  required
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Jam Mulai (Opsional)" htmlFor="qa-time">
                  <Input
                    id="qa-time"
                    type="time"
                    value={actStart}
                    onChange={(e) => setActStart(e.target.value)}
                  />
                </Field>
                <Field label="Prioritas" htmlFor="qa-prio">
                  <Select
                    id="qa-prio"
                    value={actPriority}
                    onChange={(e) =>
                      setActPriority(e.target.value as 'medium' | 'high' | 'critical')
                    }
                  >
                    <option value="medium">Sedang</option>
                    <option value="high">Tinggi</option>
                    <option value="critical">Kritis</option>
                  </Select>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--ink-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={actIsDaily}
                  onChange={(e) => setActIsDaily(e.target.checked)}
                  className="h-4 w-4 accent-[var(--navy-900)]"
                />
                <span>Masukkan sebagai Prioritas Utama hari ini</span>
              </label>
            </>
          ) : null}

          {quickModal === 'timer' ? (
            <>
              <Field label="Bidang Belajar" htmlFor="qt-subj" required>
                <Select
                  id="qt-subj"
                  value={studySubjectId}
                  onChange={(e) => setStudySubjectId(e.target.value)}
                  required
                >
                  {data.learningSummary.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Mode Timer" htmlFor="qt-mode">
                <Select
                  id="qt-mode"
                  value={timerMode}
                  onChange={(e) => setTimerMode(e.target.value as TimerMode)}
                >
                  <option value="stopwatch">Stopwatch (Hitung Maju Bebas)</option>
                  <option value="pomodoro_25">Sesi Fokus 25 Menit</option>
                  <option value="pomodoro_50">Deep Work 50 Menit</option>
                </Select>
              </Field>
            </>
          ) : null}

          {quickModal === 'study' ? (
            <>
              <Field label="Bidang Belajar" htmlFor="qs-subj" required>
                <Select
                  id="qs-subj"
                  value={studySubjectId}
                  onChange={(e) => setStudySubjectId(e.target.value)}
                  required
                >
                  {data.learningSummary.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Durasi (Menit)" htmlFor="qs-dur" required>
                <Input
                  id="qs-dur"
                  type="number"
                  min={1}
                  value={studyDuration}
                  onChange={(e) => setStudyDuration(e.target.value)}
                  required
                />
              </Field>
              <Field label="Ringkasan" htmlFor="qs-sum">
                <Input
                  id="qs-sum"
                  value={studySummary}
                  onChange={(e) => setStudySummary(e.target.value)}
                />
              </Field>
            </>
          ) : null}

          {quickModal === 'exercise' ? (
            <>
              <Field label="Judul" htmlFor="qe-title">
                <Input
                  id="qe-title"
                  value={runTitle}
                  onChange={(e) => setRunTitle(e.target.value)}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Jarak (km, opsional)" htmlFor="qe-dist">
                  <Input
                    id="qe-dist"
                    type="number"
                    step="0.01"
                    value={runDist}
                    onChange={(e) => setRunDist(e.target.value)}
                  />
                </Field>
                <Field label="Durasi (Menit)" htmlFor="qe-min" required>
                  <Input
                    id="qe-min"
                    type="number"
                    min={1}
                    value={runMinutes}
                    onChange={(e) => setRunMinutes(e.target.value)}
                    required
                  />
                </Field>
              </div>
            </>
          ) : null}

          {quickModal === 'journal' ? (
            <>
              <Field label="Judul Refleksi" htmlFor="qj-title" required>
                <Input
                  id="qj-title"
                  value={journalTitle}
                  onChange={(e) => setJournalTitle(e.target.value)}
                  required
                />
              </Field>
              <Field label="Isi Refleksi (Markdown)" htmlFor="qj-body" required>
                <Textarea
                  id="qj-body"
                  rows={5}
                  value={journalBody}
                  onChange={(e) => setJournalBody(e.target.value)}
                  required
                />
              </Field>
            </>
          ) : null}

          {quickModal === 'learning_note' ? (
            <>
              <Field label="Judul Catatan" htmlFor="qln-title" required>
                <Input
                  id="qln-title"
                  value={lnTitle}
                  onChange={(e) => setLnTitle(e.target.value)}
                  placeholder="Apa yang baru Anda pelajari atau baca?"
                  required
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Kategori" htmlFor="qln-cat">
                  <Select
                    id="qln-cat"
                    value={lnCategory}
                    onChange={(e) =>
                      setLnCategory(e.target.value as KnowledgeNoteCategory)
                    }
                  >
                    {KNOWLEDGE_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Bidang" htmlFor="qln-subj">
                  <Select
                    id="qln-subj"
                    value={lnSubjectId}
                    onChange={(e) => setLnSubjectId(e.target.value)}
                  >
                    <option value="">Umum / Lintas Bidang</option>
                    {data.learningSummary.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="URL Artikel / Sumber (Opsional)" htmlFor="qln-url">
                <Input
                  id="qln-url"
                  type="url"
                  value={lnSourceUrl}
                  onChange={(e) => setLnSourceUrl(e.target.value)}
                  placeholder="https://..."
                />
              </Field>
              <Field label="Isi Catatan (Markdown)" htmlFor="qln-body" required>
                <Textarea
                  id="qln-body"
                  rows={5}
                  value={lnContent}
                  onChange={(e) => setLnContent(e.target.value)}
                  required
                />
              </Field>
            </>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setQuickModal(null)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
