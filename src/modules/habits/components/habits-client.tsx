'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Check, CheckSquare, Flame, Plus, Target, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { addDays, formatShortDate } from '@/lib/dates/timezone';
import type { Goal, GoalDomain, Habit, HabitLogStatus } from '@/types/database';
import type { HabitWithStats } from '../service';
import {
  createGoalAction,
  createHabitAction,
  deleteGoalAction,
  deleteHabitAction,
  updateGoalProgressAction,
  updateHabitArchiveAction,
  upsertHabitLogAction,
} from '../actions';

interface HabitsClientProps {
  todayStr: string;
  selectedDate: string;
  habitsWithStats: HabitWithStats[];
  archivedHabits: Habit[];
  goals: Goal[];
}

const DAY_LABELS = [
  { val: 1, label: 'Sen' },
  { val: 2, label: 'Sel' },
  { val: 3, label: 'Rab' },
  { val: 4, label: 'Kam' },
  { val: 5, label: 'Jum' },
  { val: 6, label: 'Sab' },
  { val: 0, label: 'Min' },
];

const DOMAIN_LABEL: Record<GoalDomain, string> = {
  general: 'Umum',
  learning: 'Akademi Belajar',
  library: 'Perpustakaan',
  habits: 'Kebiasaan',
  physical: 'Fisik',
  journal: 'Jurnal',
};

export function HabitsClient({
  todayStr,
  selectedDate,
  habitsWithStats,
  archivedHabits,
  goals,
}: HabitsClientProps) {
  const router = useRouter();
  const [habitModalOpen, setHabitModalOpen] = React.useState(false);
  const [goalModalOpen, setGoalModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<{
    kind: 'habit' | 'goal';
    id: string;
    title: string;
  } | null>(null);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // Numeric quick inputs per habit id
  const [numericInputs, setNumericInputs] = React.useState<Record<string, string>>({});

  // Form Habit Baru
  const [habitTitle, setHabitTitle] = React.useState('');
  const [habitDesc, setHabitDesc] = React.useState('');
  const [habitType, setHabitType] = React.useState<'boolean' | 'numeric'>('boolean');
  const [freqType, setFreqType] = React.useState<'daily' | 'specific_days' | 'weekly_target'>('daily');
  const [targetDays, setTargetDays] = React.useState<number[]>([1, 2, 3, 4, 5, 6, 0]);
  const [weeklyTargetCount, setWeeklyTargetCount] = React.useState('3');
  const [targetValue, setTargetValue] = React.useState('');
  const [unit, setUnit] = React.useState('');
  const [habitGoalId, setHabitGoalId] = React.useState('');

  // Form Goal Baru
  const [goalTitle, setGoalTitle] = React.useState('');
  const [goalDesc, setGoalDesc] = React.useState('');
  const [goalDomain, setGoalDomain] = React.useState<GoalDomain>('general');
  const [goalTargetVal, setGoalTargetVal] = React.useState('');
  const [goalUnit, setGoalUnit] = React.useState('');
  const [goalDate, setGoalDate] = React.useState('');
  const [goalPriority, setGoalPriority] = React.useState(false);

  const last30Days = React.useMemo(
    () => Array.from({ length: 30 }, (_, idx) => addDays(selectedDate, idx - 29)),
    [selectedDate]
  );

  async function handleLogHabit(
    item: HabitWithStats,
    status: HabitLogStatus,
    numericVal?: number | null
  ) {
    setFeedback(null);
    const res = await upsertHabitLogAction({
      habit_id: item.habit.id,
      log_date: selectedDate,
      status,
      numeric_value: numericVal ?? null,
    });
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    router.refresh();
  }

  async function handleCreateHabit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const res = await createHabitAction({
      title: habitTitle,
      description: habitDesc || null,
      goal_id: habitGoalId || null,
      habit_type: habitType,
      frequency_type: freqType,
      target_days: freqType === 'specific_days' ? targetDays : [1, 2, 3, 4, 5, 6, 0],
      weekly_target_count: freqType === 'weekly_target' ? Number(weeklyTargetCount) : null,
      target_value: habitType === 'numeric' && targetValue ? Number(targetValue) : null,
      unit: habitType === 'numeric' ? unit || null : null,
    });

    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setHabitTitle('');
    setHabitDesc('');
    setTargetValue('');
    setUnit('');
    setHabitModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Kebiasaan ditambahkan.' });
    router.refresh();
  }

  async function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const res = await createGoalAction({
      title: goalTitle,
      description: goalDesc || null,
      domain: goalDomain,
      target_value: goalTargetVal ? Number(goalTargetVal) : null,
      current_value: 0,
      unit: goalUnit || null,
      target_date: goalDate || null,
      status: 'active',
      is_daily_priority: goalPriority,
    });

    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setGoalTitle('');
    setGoalDesc('');
    setGoalTargetVal('');
    setGoalUnit('');
    setGoalDate('');
    setGoalPriority(false);
    setGoalModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Target disimpan.' });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res =
      deleteTarget.kind === 'habit'
        ? await deleteHabitAction(deleteTarget.id)
        : await deleteGoalAction(deleteTarget.id);
    setSubmitting(false);
    setDeleteTarget(null);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    router.refresh();
  }

  function toggleTargetDay(val: number) {
    setTargetDays((prev) =>
      prev.includes(val) ? prev.filter((d) => d !== val) : [...prev, val]
    );
  }

  const activeGoals = goals.filter((g) => g.status === 'active');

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

      {/* Toolbar tanggal pencatatan & aksi */}
      <div className="flex flex-col gap-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="habit-log-date" className="text-xs font-medium text-[var(--ink-secondary)]">
            Tanggal Pencatatan:
          </label>
          <Input
            id="habit-log-date"
            type="date"
            max={todayStr}
            value={selectedDate}
            onChange={(e) => e.target.value && router.push(`/habits?date=${e.target.value}`)}
            className="h-8 w-auto font-mono text-xs"
          />
          {selectedDate !== todayStr ? (
            <Button variant="ghost" size="sm" onClick={() => router.push('/habits')}>
              Kembali ke Hari Ini
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setGoalModalOpen(true)}>
            <Target className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Target Baru</span>
          </Button>
          <Button size="sm" onClick={() => setHabitModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Kebiasaan Baru</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Daftar Habit & Kalender Konsistensi */}
        <div className="space-y-6 lg:col-span-8">
          <EditorialPanel
            eyebrow="Pencatatan Disiplin"
            title={`Kebiasaan · ${formatShortDate(selectedDate)}`}
            subtitle="Streak dihitung berdasarkan aturan frekuensi masing-masing kebiasaan."
          >
            {habitsWithStats.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="Belum ada kebiasaan aktif"
                description="Mulai dari kebiasaan sederhana yang dapat diukur dan dijaga konsistensinya."
                action={
                  <Button size="sm" onClick={() => setHabitModalOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Buat Kebiasaan Pertama</span>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {habitsWithStats.map((item) => {
                  const { habit, logs, todayLog, stats } = item;
                  const logForSelectedDate =
                    logs.find((l) => l.log_date === selectedDate) ?? todayLog;
                  const isDone = logForSelectedDate?.status === 'completed';
                  const logByDate = new Map(logs.map((l) => [l.log_date, l]));

                  const numericCurrent =
                    numericInputs[habit.id] ??
                    (logForSelectedDate?.numeric_value !== null &&
                    logForSelectedDate?.numeric_value !== undefined
                      ? String(logForSelectedDate.numeric_value)
                      : '');

                  return (
                    <li key={habit.id} className="py-5 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                          {habit.habit_type === 'boolean' ? (
                            <button
                              type="button"
                              aria-label={isDone ? `Batalkan ${habit.title}` : `Catat ${habit.title} selesai`}
                              onClick={() =>
                                handleLogHabit(item, isDone ? 'skipped' : 'completed')
                              }
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer ${
                                isDone
                                  ? 'border-[var(--forest-700)] bg-[var(--forest-700)] text-white'
                                  : 'border-[var(--border-strong)] bg-[var(--bg-paper)] hover:border-[var(--navy-900)]'
                              }`}
                            >
                              {isDone ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                            </button>
                          ) : null}

                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-[var(--navy-900)]">
                                {habit.title}
                              </h3>
                              <Badge tone="navy">
                                {habit.frequency_type === 'daily'
                                  ? 'Harian'
                                  : habit.frequency_type === 'weekly_target'
                                  ? `${habit.weekly_target_count ?? 3}x / Pekan`
                                  : 'Hari Tertentu'}
                              </Badge>
                              {!stats.isScheduledToday ? (
                                <Badge tone="neutral">Tidak terjadwal hari ini</Badge>
                              ) : null}
                            </div>

                            {habit.description ? (
                              <p className="text-xs text-[var(--ink-secondary)]">
                                {habit.description}
                              </p>
                            ) : null}

                            {habit.habit_type === 'numeric' ? (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <Input
                                  type="number"
                                  step="any"
                                  aria-label={`Nilai ${habit.title}`}
                                  value={numericCurrent}
                                  onChange={(e) =>
                                    setNumericInputs((prev) => ({
                                      ...prev,
                                      [habit.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={`Target: ${habit.target_value ?? '-'}`}
                                  className="h-8 w-28 font-mono text-xs"
                                />
                                <span className="text-xs text-[var(--ink-muted)]">
                                  {habit.unit ?? 'unit'}
                                </span>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => {
                                    const val = Number(numericCurrent || 0);
                                    const metTarget =
                                      habit.target_value !== null ? val >= habit.target_value : val > 0;
                                    handleLogHabit(
                                      item,
                                      metTarget ? 'completed' : 'partial',
                                      val
                                    );
                                  }}
                                >
                                  Simpan Nilai
                                </Button>
                              </div>
                            ) : null}

                            {/* Kalender konsistensi 30 hari (klik tanggal untuk koreksi) */}
                            <div className="pt-2 space-y-1.5">
                              <div
                                className="grid grid-cols-10 gap-1 sm:grid-cols-15 max-w-fit"
                                aria-label="Riwayat 30 hari terakhir"
                              >
                                {last30Days.map((day) => {
                                  const log = logByDate.get(day);
                                  const isSelectedDay = day === selectedDate;
                                  const statusColor =
                                    log?.status === 'completed'
                                      ? 'bg-[var(--forest-700)] border-[var(--forest-700)]'
                                      : log?.status === 'partial'
                                      ? 'bg-[var(--gold-600)] border-[var(--gold-600)]'
                                      : log?.status === 'skipped'
                                      ? 'bg-[var(--burgundy-100)] border-[var(--burgundy-700)]/40'
                                      : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)]';

                                  return (
                                    <button
                                      key={day}
                                      type="button"
                                      onClick={() => router.push(`/habits?date=${day}`)}
                                      title={`${day}: ${
                                        log?.status === 'completed'
                                          ? 'Selesai'
                                          : log?.status === 'partial'
                                          ? 'Sebagian'
                                          : log?.status === 'skipped'
                                          ? 'Dilewati'
                                          : 'Belum dicatat'
                                      }`}
                                      aria-label={`Tanggal ${day}`}
                                      className={`h-3.5 w-3.5 rounded-[1px] border cursor-pointer transition-transform hover:scale-110 ${statusColor} ${
                                        isSelectedDay ? 'ring-1 ring-[var(--navy-900)] ring-offset-1' : ''
                                      }`}
                                    />
                                  );
                                })}
                              </div>
                              <p className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums">
                                30 hari terakhir: {stats.completedCount30d}/{stats.scheduledCount30d} tuntas · Rekor terbaik: {stats.longestStreak}{' '}
                                {habit.frequency_type === 'weekly_target' ? 'pekan' : 'hari'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                          <div className="flex items-center gap-3 text-xs">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[var(--navy-900)]">
                              <Flame className="h-3.5 w-3.5 text-[var(--gold-600)]" strokeWidth={1.5} />
                              {stats.currentStreak}
                              <span className="font-sans text-[11px] text-[var(--ink-muted)]">
                                {habit.frequency_type === 'weekly_target' ? 'pekan' : 'hari'}
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[var(--ink-secondary)]">
                              {stats.completionRate30d}% (30h)
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Arsipkan kebiasaan"
                              aria-label={`Arsipkan ${habit.title}`}
                              onClick={async () => {
                                await updateHabitArchiveAction(habit.id, true);
                                router.refresh();
                              }}
                            >
                              <Archive className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Hapus kebiasaan"
                              aria-label={`Hapus ${habit.title}`}
                              onClick={() =>
                                setDeleteTarget({
                                  kind: 'habit',
                                  id: habit.id,
                                  title: habit.title,
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5 text-[var(--burgundy-700)]" strokeWidth={1.5} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </EditorialPanel>

          {archivedHabits.length > 0 ? (
            <EditorialPanel
              eyebrow="Arsip"
              title="Kebiasaan Diarsipkan"
              subtitle="Histori tetap tersimpan untuk menjaga integritas laporan masa lalu."
            >
              <ul className="divide-y divide-[var(--border-hairline)]">
                {archivedHabits.map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="text-[var(--ink-secondary)]">{h.title}</span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await updateHabitArchiveAction(h.id, false);
                        router.refresh();
                      }}
                    >
                      Aktifkan Kembali
                    </Button>
                  </li>
                ))}
              </ul>
            </EditorialPanel>
          ) : null}
        </div>

        {/* Target Pribadi (Goals) */}
        <div className="lg:col-span-4">
          <EditorialPanel
            eyebrow="Arah Jangka Panjang"
            title="Target Pribadi"
            subtitle="Menghubungkan tujuan dengan aktivitas harian."
          >
            {goals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="Belum ada target"
                description="Tetapkan target yang terukur untuk membimbing prioritas harian."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setGoalModalOpen(true)}>
                    Buat Target
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-4">
                {goals.map((goal) => {
                  const pct =
                    goal.target_value && goal.target_value > 0
                      ? Math.min(100, Math.round((goal.current_value / goal.target_value) * 100))
                      : null;

                  return (
                    <li
                      key={goal.id}
                      className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="navy">{DOMAIN_LABEL[goal.domain]}</Badge>
                            {goal.is_daily_priority ? <Badge tone="gold">Prioritas</Badge> : null}
                            {goal.status === 'completed' ? (
                              <Badge tone="forest">Tercapai</Badge>
                            ) : null}
                          </div>
                          <h4 className="mt-1.5 text-sm font-semibold text-[var(--navy-900)]">
                            {goal.title}
                          </h4>
                        </div>
                        <button
                          type="button"
                          aria-label={`Hapus target ${goal.title}`}
                          onClick={() =>
                            setDeleteTarget({
                              kind: 'goal',
                              id: goal.id,
                              title: goal.title,
                            })
                          }
                          className="p-1 text-[var(--ink-muted)] hover:text-[var(--burgundy-700)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>

                      {goal.target_value ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[var(--ink-secondary)]">
                            <span>
                              {goal.current_value} / {goal.target_value} {goal.unit ?? ''}
                            </span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-[var(--border-hairline)]">
                            <div
                              className="h-full bg-[var(--navy-900)]"
                              style={{ width: `${pct ?? 0}%` }}
                            />
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={async () => {
                                const nextVal = goal.current_value + 1;
                                const isNowDone =
                                  goal.target_value !== null && nextVal >= goal.target_value;
                                await updateGoalProgressAction({
                                  goalId: goal.id,
                                  current_value: nextVal,
                                  status: isNowDone ? 'completed' : 'active',
                                });
                                router.refresh();
                              }}
                            >
                              +1 {goal.unit ?? 'Progres'}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-1">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              await updateGoalProgressAction({
                                goalId: goal.id,
                                current_value: goal.current_value,
                                status: goal.status === 'completed' ? 'active' : 'completed',
                              });
                              router.refresh();
                            }}
                          >
                            {goal.status === 'completed' ? 'Aktifkan Kembali' : 'Tandai Tercapai'}
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </EditorialPanel>
        </div>
      </div>

      {/* Modal Kebiasaan Baru */}
      <Modal
        open={habitModalOpen}
        onClose={() => setHabitModalOpen(false)}
        title="Tambah Kebiasaan Baru"
      >
        <form onSubmit={handleCreateHabit} className="space-y-4">
          <Field label="Nama Kebiasaan" htmlFor="hab-title" required>
            <Input
              id="hab-title"
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              placeholder="Contoh: Membaca buku minimal 20 halaman"
              required
            />
          </Field>

          <Field label="Deskripsi Singkat" htmlFor="hab-desc">
            <Textarea
              id="hab-desc"
              value={habitDesc}
              onChange={(e) => setHabitDesc(e.target.value)}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tipe Pencatatan" htmlFor="hab-type">
              <Select
                id="hab-type"
                value={habitType}
                onChange={(e) => setHabitType(e.target.value as 'boolean' | 'numeric')}
              >
                <option value="boolean">Selesai / Tidak (Checklist)</option>
                <option value="numeric">Terukur (Angka / Unit)</option>
              </Select>
            </Field>
            <Field label="Aturan Frekuensi" htmlFor="hab-freq">
              <Select
                id="hab-freq"
                value={freqType}
                onChange={(e) =>
                  setFreqType(e.target.value as 'daily' | 'specific_days' | 'weekly_target')
                }
              >
                <option value="daily">Setiap Hari</option>
                <option value="specific_days">Hari Tertentu</option>
                <option value="weekly_target">Target Per Pekan</option>
              </Select>
            </Field>
          </div>

          {freqType === 'specific_days' ? (
            <div className="space-y-1.5">
              <p className="text-xs text-[var(--ink-secondary)]">Pilih hari wajib:</p>
              <div className="flex flex-wrap gap-1.5">
                {DAY_LABELS.map((d) => (
                  <button
                    key={d.val}
                    type="button"
                    onClick={() => toggleTargetDay(d.val)}
                    className={`rounded-[2px] border px-2.5 py-1 text-xs cursor-pointer ${
                      targetDays.includes(d.val)
                        ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-white'
                        : 'border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {freqType === 'weekly_target' ? (
            <Field label="Jumlah Hari Per Pekan" htmlFor="hab-weekly">
              <Input
                id="hab-weekly"
                type="number"
                min={1}
                max={7}
                value={weeklyTargetCount}
                onChange={(e) => setWeeklyTargetCount(e.target.value)}
              />
            </Field>
          ) : null}

          {habitType === 'numeric' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nilai Target" htmlFor="hab-target-val" required>
                <Input
                  id="hab-target-val"
                  type="number"
                  step="any"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  required
                />
              </Field>
              <Field label="Satuan" htmlFor="hab-unit" required>
                <Input
                  id="hab-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="halaman, liter, menit"
                  required
                />
              </Field>
            </div>
          ) : null}

          <Field label="Tautan Target (Opsional)" htmlFor="hab-goal">
            <Select
              id="hab-goal"
              value={habitGoalId}
              onChange={(e) => setHabitGoalId(e.target.value)}
            >
              <option value="">Tidak ditautkan</option>
              {activeGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setHabitModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Kebiasaan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Target Baru */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="Tambah Target Pribadi"
      >
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <Field label="Judul Target" htmlFor="goal-title" required>
            <Input
              id="goal-title"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="Contoh: Selesaikan 24 buku tahun ini"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Domain" htmlFor="goal-domain">
              <Select
                id="goal-domain"
                value={goalDomain}
                onChange={(e) => setGoalDomain(e.target.value as GoalDomain)}
              >
                {Object.entries(DOMAIN_LABEL).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Batas Waktu (Opsional)" htmlFor="goal-date">
              <Input
                id="goal-date"
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Target Angka (Opsional)" htmlFor="goal-target">
              <Input
                id="goal-target"
                type="number"
                step="any"
                value={goalTargetVal}
                onChange={(e) => setGoalTargetVal(e.target.value)}
                placeholder="24"
              />
            </Field>
            <Field label="Satuan (Opsional)" htmlFor="goal-unit">
              <Input
                id="goal-unit"
                value={goalUnit}
                onChange={(e) => setGoalUnit(e.target.value)}
                placeholder="buku, jam, km"
              />
            </Field>
          </div>

          <Field label="Deskripsi" htmlFor="goal-desc">
            <Textarea
              id="goal-desc"
              value={goalDesc}
              onChange={(e) => setGoalDesc(e.target.value)}
            />
          </Field>

          <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={goalPriority}
              onChange={(e) => setGoalPriority(e.target.checked)}
              className="h-4 w-4 accent-[var(--navy-900)]"
            />
            <span>Tampilkan di Prioritas Pusat Kendali</span>
          </label>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setGoalModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Target
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget?.kind === 'habit' ? 'Hapus Kebiasaan?' : 'Hapus Target?'}
        description={`"${deleteTarget?.title ?? ''}" beserta datanya akan dihapus permanen.`}
        loading={submitting}
      />
    </div>
  );
}
