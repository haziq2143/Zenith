'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Plus,
  Repeat,
  Tag,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { addDays, formatIndonesianDate, formatShortDate } from '@/lib/dates/timezone';
import type { PrayerScheduleResult } from '@/lib/prayer/provider';
import type {
  ActivityCategory,
  ActivityPriority,
  ActivityStatus,
  Goal,
  LinkedModule,
} from '@/types/database';
import type { ExpandedActivity } from '../recurrence';
import { buildUnifiedDailyTimeline } from '../timeline';
import {
  createActivityAction,
  createActivityCategoryAction,
  deleteActivityAction,
  updateActivityAction,
  updateActivityStatusAction,
} from '../actions';

interface ScheduleClientProps {
  selectedDate: string;
  weekDays: string[];
  activities: ExpandedActivity[];
  categories: ActivityCategory[];
  goals: Goal[];
  prayerResult: PrayerScheduleResult;
}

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

const STATUS_LABEL: Record<ActivityStatus, string> = {
  planned: 'Terjadwal',
  completed: 'Selesai',
  skipped: 'Dilewati',
  rescheduled: 'Dijadwalkan Ulang',
};

const STATUS_TONE: Record<ActivityStatus, BadgeTone> = {
  planned: 'neutral',
  completed: 'forest',
  skipped: 'burgundy',
  rescheduled: 'gold',
};

const DAY_NAMES_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function ScheduleClient({
  selectedDate,
  weekDays,
  activities,
  categories,
  goals,
  prayerResult,
}: ScheduleClientProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = React.useState<'daily' | 'weekly'>('daily');
  const [modalOpen, setModalOpen] = React.useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = React.useState(false);
  const [editingActivity, setEditingActivity] = React.useState<ExpandedActivity | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<ExpandedActivity | null>(null);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form aktivitas
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [scheduledDate, setScheduledDate] = React.useState(selectedDate);
  const [startTime, setStartTime] = React.useState('');
  const [endTime, setEndTime] = React.useState('');
  const [categoryId, setCategoryId] = React.useState('');
  const [goalId, setGoalId] = React.useState('');
  const [priority, setPriority] = React.useState<ActivityPriority>('medium');
  const [status, setStatus] = React.useState<ActivityStatus>('planned');
  const [isDailyPriority, setIsDailyPriority] = React.useState(false);
  const [linkedModule, setLinkedModule] = React.useState<string>('');
  const [notes, setNotes] = React.useState('');
  const [recurEnabled, setRecurEnabled] = React.useState(false);
  const [recurFreq, setRecurFreq] = React.useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [recurInterval, setRecurInterval] = React.useState('1');
  const [recurDays, setRecurDays] = React.useState<number[]>([]);
  const [recurEndsOn, setRecurEndsOn] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  // Form kategori
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [newCategoryColor, setNewCategoryColor] = React.useState<'navy' | 'gold' | 'burgundy' | 'forest' | 'slate' | 'stone'>('navy');
  const [savingCategory, setSavingCategory] = React.useState(false);

  const categoryById = React.useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const dailyActivities = React.useMemo(
    () => activities.filter((a) => a.occurrence_date === selectedDate),
    [activities, selectedDate]
  );

  const unifiedTimeline = React.useMemo(
    () =>
      buildUnifiedDailyTimeline({
        activities: dailyActivities,
        prayerItems:
          prayerResult.configured && prayerResult.schedule
            ? prayerResult.schedule.items
            : [],
        nextPrayerName: prayerResult.nextPrayer?.name ?? null,
      }),
    [dailyActivities, prayerResult]
  );

  function navigateDate(dateStr: string) {
    router.push(`/schedule?date=${dateStr}`);
  }

  function openCreateModal(dateOverride?: string) {
    setEditingActivity(null);
    setTitle('');
    setDescription('');
    setScheduledDate(dateOverride ?? selectedDate);
    setStartTime('');
    setEndTime('');
    setCategoryId('');
    setGoalId('');
    setPriority('medium');
    setStatus('planned');
    setIsDailyPriority(false);
    setLinkedModule('');
    setNotes('');
    setRecurEnabled(false);
    setRecurFreq('weekly');
    setRecurInterval('1');
    setRecurDays([]);
    setRecurEndsOn('');
    setModalOpen(true);
  }

  function openEditModal(act: ExpandedActivity) {
    setEditingActivity(act);
    setTitle(act.title);
    setDescription(act.description ?? '');
    setScheduledDate(act.occurrence_date);
    setStartTime(act.start_time ? act.start_time.slice(0, 5) : '');
    setEndTime(act.end_time ? act.end_time.slice(0, 5) : '');
    setCategoryId(act.category_id ?? '');
    setGoalId(act.goal_id ?? '');
    setPriority(act.priority);
    setStatus(act.status);
    setIsDailyPriority(act.is_daily_priority);
    setLinkedModule(act.linked_module ?? '');
    setNotes(act.notes ?? '');
    setRecurEnabled(false);
    setModalOpen(true);
  }

  async function handleSubmitActivity(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const payload = {
      title,
      description: description || null,
      scheduled_date: scheduledDate,
      start_time: startTime || null,
      end_time: endTime || null,
      category_id: categoryId || null,
      goal_id: goalId || null,
      priority,
      status,
      is_daily_priority: isDailyPriority,
      linked_module: (linkedModule as LinkedModule) || null,
      notes: notes || null,
      recurrence: !editingActivity && recurEnabled
        ? {
            enabled: true,
            frequency: recurFreq,
            interval_count: Number(recurInterval) || 1,
            days_of_week: recurDays,
            ends_on: recurEndsOn || null,
          }
        : undefined,
    };

    const res =
      editingActivity && !editingActivity.is_recurring_projection
        ? await updateActivityAction(editingActivity.id, payload)
        : await createActivityAction(payload);

    setSubmitting(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Aktivitas disimpan.' });
    router.refresh();
  }

  async function handleStatusChange(act: ExpandedActivity, nextStatus: ActivityStatus) {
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
  }

  async function handleDeleteConfirmed() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res = await deleteActivityAction(deleteTarget.id);
    setSubmitting(false);
    setDeleteTarget(null);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setFeedback({ type: 'success', text: res.message ?? 'Aktivitas dihapus.' });
    router.refresh();
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setSavingCategory(true);
    const res = await createActivityCategoryAction({
      name: newCategoryName,
      color_token: newCategoryColor,
    });
    setSavingCategory(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setNewCategoryName('');
    setCategoryModalOpen(false);
    router.refresh();
  }

  function toggleDay(day: number) {
    setRecurDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  function renderActivityRow(act: ExpandedActivity) {
    const cat = act.category_id ? categoryById.get(act.category_id) : null;
    const isCompleted = act.status === 'completed';
    return (
      <li key={`${act.id}-${act.occurrence_date}`} className="py-4 first:pt-0 last:pb-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <button
              type="button"
              aria-label={isCompleted ? 'Tandai belum selesai' : 'Tandai selesai'}
              onClick={() =>
                handleStatusChange(act, isCompleted ? 'planned' : 'completed')
              }
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer ${
                isCompleted
                  ? 'border-[var(--forest-700)] bg-[var(--forest-700)] text-white'
                  : 'border-[var(--border-strong)] bg-[var(--bg-paper)] hover:border-[var(--navy-900)]'
              }`}
            >
              {isCompleted ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
            </button>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={`text-sm font-medium ${
                    isCompleted
                      ? 'line-through text-[var(--ink-muted)]'
                      : 'text-[var(--navy-900)]'
                  }`}
                >
                  {act.title}
                </h3>
                {act.is_daily_priority ? (
                  <Badge tone="gold">Prioritas Utama</Badge>
                ) : null}
                {act.recurrence_rule_id ? (
                  <span
                    title="Aktivitas berulang"
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]"
                  >
                    <Repeat className="h-3 w-3" strokeWidth={1.5} />
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
                {act.start_time ? (
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Clock className="h-3 w-3" strokeWidth={1.5} />
                    {act.start_time.slice(0, 5)}
                    {act.end_time ? `–${act.end_time.slice(0, 5)}` : ''}
                  </span>
                ) : (
                  <span className="text-[var(--ink-muted)]">Sepanjang hari</span>
                )}
                {cat ? <Badge tone="navy">{cat.name}</Badge> : null}
                <Badge tone={PRIORITY_TONE[act.priority]}>
                  {PRIORITY_LABEL[act.priority]}
                </Badge>
                <Badge tone={STATUS_TONE[act.status]}>
                  {STATUS_LABEL[act.status]}
                </Badge>
              </div>

              {act.description ? (
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {act.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1 self-end sm:self-start">
            <Select
              aria-label={`Ubah status ${act.title}`}
              value={act.status}
              onChange={(e) =>
                handleStatusChange(act, e.target.value as ActivityStatus)
              }
              className="h-7 w-auto px-2 py-0 text-xs"
            >
              <option value="planned">Terjadwal</option>
              <option value="completed">Selesai</option>
              <option value="skipped">Dilewati</option>
              <option value="rescheduled">Dijadwalkan Ulang</option>
            </Select>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Edit ${act.title}`}
              onClick={() => openEditModal(act)}
            >
              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
            {!act.is_recurring_projection ? (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Hapus ${act.title}`}
                onClick={() => setDeleteTarget(act)}
              >
                <Trash2 className="h-3.5 w-3.5 text-[var(--burgundy-700)]" strokeWidth={1.5} />
              </Button>
            ) : null}
          </div>
        </div>
      </li>
    );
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

      {/* Toolbar */}
      <div className="flex flex-col gap-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[2px] border border-[var(--border-strong)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('daily')}
              className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                viewMode === 'daily'
                  ? 'bg-[var(--navy-900)] text-white'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Harian
            </button>
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                viewMode === 'weekly'
                  ? 'bg-[var(--navy-900)] text-white'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Mingguan
            </button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Sebelumnya"
              onClick={() => navigateDate(addDays(selectedDate, viewMode === 'daily' ? -1 : -7))}
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
            <Input
              type="date"
              aria-label="Pilih tanggal"
              value={selectedDate}
              onChange={(e) => e.target.value && navigateDate(e.target.value)}
              className="h-8 w-auto text-xs font-mono"
            />
            <Button
              variant="secondary"
              size="sm"
              aria-label="Berikutnya"
              onClick={() => navigateDate(addDays(selectedDate, viewMode === 'daily' ? 1 : 7))}
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setCategoryModalOpen(true)}>
            <Tag className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Kategori</span>
          </Button>
          <Button size="sm" onClick={() => openCreateModal()}>
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Tambah Aktivitas</span>
          </Button>
        </div>
      </div>

      {viewMode === 'daily' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <EditorialPanel
              eyebrow="Agenda Harian"
              title={formatIndonesianDate(selectedDate)}
              subtitle={`${dailyActivities.filter((a) => a.status === 'completed').length} dari ${dailyActivities.length} aktivitas selesai`}
            >
              {unifiedTimeline.allDayActivities.length === 0 &&
              unifiedTimeline.timedEntries.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="Belum ada aktivitas terjadwal"
                  description="Susun blok waktu untuk pekerjaan mendalam, sesi belajar, atau agenda pribadi pada tanggal ini."
                  action={
                    <Button size="sm" onClick={() => openCreateModal()}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Jadwalkan Aktivitas</span>
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-6">
                  {unifiedTimeline.allDayActivities.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--ink-muted)]">
                        Agenda Sepanjang Hari
                      </p>
                      <ul className="divide-y divide-[var(--border-hairline)]">
                        {unifiedTimeline.allDayActivities.map((act) =>
                          renderActivityRow(act)
                        )}
                      </ul>
                    </div>
                  ) : null}

                  {unifiedTimeline.timedEntries.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--ink-muted)]">
                        Linimasa Kronologis &amp; Waktu Salat
                      </p>
                      <ul className="divide-y divide-[var(--border-hairline)]">
                        {unifiedTimeline.timedEntries.map((entry) => {
                          if (entry.kind === 'activity') {
                            return renderActivityRow(entry.activity);
                          }
                          return (
                            <li
                              key={`prayer-${entry.prayer.name}`}
                              className="py-2.5"
                            >
                              <div className="flex items-center justify-between gap-3 border-l-2 border-[var(--gold-600)] bg-[var(--gold-100)]/45 px-3 py-2">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="font-mono text-xs font-semibold text-[var(--navy-900)] tabular-nums">
                                    {entry.prayer.time}
                                  </span>
                                  <span className="text-xs font-medium text-[var(--navy-900)]">
                                    Salat {entry.prayer.name}
                                  </span>
                                  <Badge tone="gold">Acuan Ibadah</Badge>
                                  {entry.isNext ? (
                                    <Badge tone="navy">Berikutnya</Badge>
                                  ) : null}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}
                </div>
              )}
            </EditorialPanel>
          </div>

          {/* Waktu Salat Terintegrasi */}
          <div className="lg:col-span-4">
            <EditorialPanel
              eyebrow="Acuan Waktu Ibadah"
              title="Jadwal Salat"
              subtitle="Acuan waktu harian — tidak dihitung otomatis sebagai aktivitas selesai."
            >
              {prayerResult.configured && prayerResult.schedule ? (
                <div className="space-y-3">
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {prayerResult.schedule.items.map((item) => {
                      const isNext = prayerResult.nextPrayer?.name === item.name;
                      return (
                        <li
                          key={item.name}
                          className={`flex items-center justify-between py-2.5 text-sm ${
                            isNext ? 'font-semibold text-[var(--navy-900)]' : 'text-[var(--ink-secondary)]'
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
                  <div className="border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--ink-muted)]">
                    <p>Zona waktu: {prayerResult.schedule.timezone}</p>
                    {prayerResult.statusNote ? (
                      <p className="mt-1 text-[var(--gold-700)]">{prayerResult.statusNote}</p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <p>
                    Lokasi waktu salat belum dikonfigurasi. Atur lokasi dan metode perhitungan secara manual untuk menampilkan jadwal salat di sini.
                  </p>
                  <Link href="/settings">
                    <Button variant="secondary" size="sm">
                      Atur di Pengaturan
                    </Button>
                  </Link>
                </div>
              )}
            </EditorialPanel>
          </div>
        </div>
      ) : (
        /* Tampilan Mingguan */
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {weekDays.map((day) => {
            const dayActs = activities.filter((a) => a.occurrence_date === day);
            const isSelected = day === selectedDate;
            return (
              <section
                key={day}
                className={`flex flex-col rounded-[2px] border bg-[var(--bg-paper)] p-3 ${
                  isSelected
                    ? 'border-[var(--navy-900)]'
                    : 'border-[var(--border-hairline)]'
                }`}
              >
                <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigateDate(day);
                      setViewMode('daily');
                    }}
                    className="text-left cursor-pointer"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-[var(--gold-700)]">
                      {formatShortDate(day)}
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label={`Tambah aktivitas ${day}`}
                    onClick={() => openCreateModal(day)}
                    className="p-1 text-[var(--ink-muted)] hover:text-[var(--navy-900)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                {dayActs.length === 0 ? (
                  <p className="py-4 text-center text-[11px] text-[var(--ink-muted)]">Kosong</p>
                ) : (
                  <ul className="space-y-2">
                    {dayActs.map((act) => (
                      <li
                        key={`${act.id}-${act.occurrence_date}`}
                        className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2"
                      >
                        <button
                          type="button"
                          onClick={() => openEditModal(act)}
                          className="w-full text-left cursor-pointer"
                        >
                          {act.start_time ? (
                            <p className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                              {act.start_time.slice(0, 5)}
                            </p>
                          ) : null}
                          <p
                            className={`text-xs font-medium leading-snug ${
                              act.status === 'completed'
                                ? 'line-through text-[var(--ink-muted)]'
                                : 'text-[var(--navy-900)]'
                            }`}
                          >
                            {act.title}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Modal Tambah/Edit Aktivitas */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingActivity && !editingActivity.is_recurring_projection
            ? 'Edit Aktivitas'
            : 'Jadwalkan Aktivitas'
        }
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmitActivity} className="space-y-4">
          <Field label="Judul Aktivitas" htmlFor="act-title" required>
            <Input
              id="act-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Blok fokus analisis statistik"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tanggal" htmlFor="act-date" required>
              <Input
                id="act-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Mulai" htmlFor="act-start">
              <Input
                id="act-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </Field>
            <Field label="Selesai" htmlFor="act-end">
              <Input
                id="act-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kategori" htmlFor="act-cat">
              <Select
                id="act-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Tanpa kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Prioritas" htmlFor="act-priority">
              <Select
                id="act-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ActivityPriority)}
              >
                <option value="low">Rendah</option>
                <option value="medium">Sedang</option>
                <option value="high">Tinggi</option>
                <option value="critical">Kritis</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Status" htmlFor="act-status">
              <Select
                id="act-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ActivityStatus)}
              >
                <option value="planned">Terjadwal</option>
                <option value="completed">Selesai</option>
                <option value="skipped">Dilewati</option>
                <option value="rescheduled">Dijadwalkan Ulang</option>
              </Select>
            </Field>
            <Field label="Tautan Target (Goals)" htmlFor="act-goal">
              <Select
                id="act-goal"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
              >
                <option value="">Tidak ditautkan</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Tautan Modul Terkait (Opsional)" htmlFor="act-module">
            <Select
              id="act-module"
              value={linkedModule}
              onChange={(e) => setLinkedModule(e.target.value)}
            >
              <option value="">Tidak ada</option>
              <option value="learning">Akademi Belajar</option>
              <option value="library">Perpustakaan</option>
              <option value="habits">Kebiasaan & Disiplin</option>
              <option value="physical">Fisik & Kebugaran</option>
              <option value="journal">Jurnal Pengetahuan</option>
            </Select>
          </Field>

          <Field label="Deskripsi / Catatan" htmlFor="act-desc">
            <Textarea
              id="act-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Konteks singkat atau hasil yang diharapkan..."
            />
          </Field>

          <label className="flex items-center gap-2 text-sm text-[var(--ink-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={isDailyPriority}
              onChange={(e) => setIsDailyPriority(e.target.checked)}
              className="h-4 w-4 accent-[var(--navy-900)]"
            />
            <span>Tandai sebagai Prioritas Utama hari ini (tampil di Pusat Kendali)</span>
          </label>

          {!editingActivity ? (
            <div className="border-t border-[var(--border-hairline)] pt-4 space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-[var(--navy-900)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recurEnabled}
                  onChange={(e) => setRecurEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--navy-900)]"
                />
                <span>Aktivitas berulang</span>
              </label>

              {recurEnabled ? (
                <div className="space-y-3 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Frekuensi" htmlFor="rec-freq">
                      <Select
                        id="rec-freq"
                        value={recurFreq}
                        onChange={(e) =>
                          setRecurFreq(e.target.value as 'daily' | 'weekly' | 'monthly')
                        }
                      >
                        <option value="daily">Harian</option>
                        <option value="weekly">Mingguan</option>
                        <option value="monthly">Bulanan</option>
                      </Select>
                    </Field>
                    <Field label="Interval" htmlFor="rec-int">
                      <Input
                        id="rec-int"
                        type="number"
                        min={1}
                        max={30}
                        value={recurInterval}
                        onChange={(e) => setRecurInterval(e.target.value)}
                      />
                    </Field>
                    <Field label="Berakhir Pada" htmlFor="rec-end">
                      <Input
                        id="rec-end"
                        type="date"
                        value={recurEndsOn}
                        onChange={(e) => setRecurEndsOn(e.target.value)}
                      />
                    </Field>
                  </div>
                  {recurFreq === 'weekly' ? (
                    <div className="space-y-1.5">
                      <p className="text-xs text-[var(--ink-secondary)]">Hari pengulangan:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {DAY_NAMES_SHORT.map((label, idx) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => toggleDay(idx)}
                            className={`rounded-[2px] border px-2.5 py-1 text-xs cursor-pointer ${
                              recurDays.includes(idx)
                                ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-white'
                                : 'border-[var(--border-strong)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Aktivitas
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Kategori Baru */}
      <Modal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Tambah Kategori Aktivitas"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <Field label="Nama Kategori" htmlFor="cat-name" required>
            <Input
              id="cat-name"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Contoh: Riset Mendalam"
              required
            />
          </Field>
          <Field label="Aksen Warna" htmlFor="cat-color">
            <Select
              id="cat-color"
              value={newCategoryColor}
              onChange={(e) =>
                setNewCategoryColor(
                  e.target.value as 'navy' | 'gold' | 'burgundy' | 'forest' | 'slate' | 'stone'
                )
              }
            >
              <option value="navy">Deep Navy</option>
              <option value="gold">Muted Gold</option>
              <option value="burgundy">Burgundy</option>
              <option value="forest">Forest</option>
              <option value="slate">Slate</option>
              <option value="stone">Stone</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCategoryModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={savingCategory}>
              Tambah Kategori
            </Button>
          </div>
        </form>
      </Modal>

      {/* Konfirmasi Hapus */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirmed}
        title="Hapus Aktivitas?"
        description={`Aktivitas "${deleteTarget?.title ?? ''}" akan dihapus permanen dari jadwal Anda.`}
        loading={submitting}
      />
    </div>
  );
}
