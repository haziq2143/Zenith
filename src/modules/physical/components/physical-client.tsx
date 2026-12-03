'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Activity, Dumbbell, Footprints, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { formatDurationMinutes, formatShortDate } from '@/lib/dates/timezone';
import type { RunningSession, WorkoutExercise, WorkoutSession } from '@/types/database';
import { formatPace, formatSecondsAsClock } from '../pace';
import {
  createRunningSessionAction,
  createWorkoutSessionAction,
  deleteRunningSessionAction,
  deleteWorkoutSessionAction,
} from '../actions';

interface PhysicalClientProps {
  todayStr: string;
  runningSessions: RunningSession[];
  workoutSessions: WorkoutSession[];
  stats: {
    totalRuns: number;
    totalDistanceKm: number;
    totalRunMinutes: number;
    totalWorkouts: number;
    totalWorkoutMinutes: number;
  };
}

export function PhysicalClient({
  todayStr,
  runningSessions,
  workoutSessions,
  stats,
}: PhysicalClientProps) {
  const router = useRouter();
  const [runModalOpen, setRunModalOpen] = React.useState(false);
  const [workoutModalOpen, setWorkoutModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<{
    kind: 'run' | 'workout';
    id: string;
    label: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Run form
  const [runDate, setRunDate] = React.useState(todayStr);
  const [runTitle, setRunTitle] = React.useState('');
  const [runDist, setRunDist] = React.useState('');
  const [runMin, setRunMin] = React.useState('30');
  const [runSec, setRunSec] = React.useState('0');
  const [runElev, setRunElev] = React.useState('');
  const [runNotes, setRunNotes] = React.useState('');

  // Workout form
  const [woDate, setWoDate] = React.useState(todayStr);
  const [woType, setWoType] = React.useState('');
  const [woDur, setWoDur] = React.useState('45');
  const [woEffort, setWoEffort] = React.useState('');
  const [woNotes, setWoNotes] = React.useState('');
  const [exercises, setExercises] = React.useState<WorkoutExercise[]>([
    { name: '', sets: 3, reps: '10', weight_kg: null },
  ]);

  async function handleCreateRun(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await createRunningSessionAction({
      session_date: runDate,
      title: runTitle || null,
      distance_km: runDist ? Number(runDist) : null,
      duration_minutes: Number(runMin),
      duration_seconds_extra: Number(runSec),
      elevation_gain_m: runElev ? Number(runElev) : null,
      notes: runNotes || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setRunTitle('');
    setRunDist('');
    setRunElev('');
    setRunNotes('');
    setRunModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Sesi lari tersimpan.' });
    router.refresh();
  }

  async function handleCreateWorkout(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const validExercises = exercises.filter((ex) => ex.name.trim().length > 0);
    const res = await createWorkoutSessionAction({
      session_date: woDate,
      workout_type: woType,
      duration_minutes: Number(woDur),
      exercises_json: validExercises,
      perceived_effort: woEffort ? Number(woEffort) : null,
      notes: woNotes || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setWoType('');
    setWoEffort('');
    setWoNotes('');
    setExercises([{ name: '', sets: 3, reps: '10', weight_kg: null }]);
    setWorkoutModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Sesi latihan tersimpan.' });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res =
      deleteTarget.kind === 'run'
        ? await deleteRunningSessionAction(deleteTarget.id)
        : await deleteWorkoutSessionAction(deleteTarget.id);
    setSubmitting(false);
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

      {/* Ringkasan Statistik Fisik */}
      <div className="flex flex-col gap-4 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-6 sm:flex sm:flex-wrap sm:gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Total Sesi Lari
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {stats.totalRuns}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Akumulasi Jarak
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {stats.totalDistanceKm} km
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Sesi Workout
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {stats.totalWorkouts}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Total Waktu Latihan
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {formatDurationMinutes(stats.totalRunMinutes + stats.totalWorkoutMinutes)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setWorkoutModalOpen(true)}>
            <Dumbbell className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Catat Workout</span>
          </Button>
          <Button size="sm" onClick={() => setRunModalOpen(true)}>
            <Footprints className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Catat Lari</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Riwayat Lari */}
        <EditorialPanel
          eyebrow="Ketahanan"
          title="Riwayat Lari"
          subtitle="Pace dihitung otomatis bila jarak dan durasi diisi."
        >
          {runningSessions.length === 0 ? (
            <EmptyState
              icon={Footprints}
              title="Belum ada catatan lari"
              description="Catat sesi lari Anda — jarak dan elevasi bersifat opsional."
              action={
                <Button size="sm" onClick={() => setRunModalOpen(true)}>
                  Catat Lari Pertama
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {runningSessions.map((r) => (
                <li key={r.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[var(--navy-900)]">
                          {r.title || 'Sesi Lari'}
                        </h3>
                        <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                          {formatShortDate(r.session_date)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[var(--ink-secondary)]">
                        {r.distance_km ? <Badge tone="navy">{r.distance_km} km</Badge> : null}
                        <Badge tone="neutral">{formatSecondsAsClock(r.duration_seconds)}</Badge>
                        {r.pace_sec_per_km ? (
                          <Badge tone="gold">{formatPace(r.pace_sec_per_km)}</Badge>
                        ) : null}
                        {r.elevation_gain_m ? <span>+{r.elevation_gain_m}m elev</span> : null}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Hapus sesi lari"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'run',
                          id: r.id,
                          label: r.title || `Lari ${r.session_date}`,
                        })
                      }
                      className="p-1 text-[var(--ink-muted)] hover:text-[var(--burgundy-700)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                  {r.notes ? (
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">{r.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </EditorialPanel>

        {/* Riwayat Workout */}
        <EditorialPanel
          eyebrow="Kekuatan & Mobilitas"
          title="Riwayat Workout"
          subtitle="Dokumentasi latihan kekuatan, kalistenik, atau mobilitas."
        >
          {workoutSessions.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="Belum ada catatan workout"
              description="Catat jenis latihan, durasi, serta detail set dan repetisi bila diperlukan."
              action={
                <Button size="sm" variant="secondary" onClick={() => setWorkoutModalOpen(true)}>
                  Catat Workout Pertama
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {workoutSessions.map((w) => (
                <li key={w.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[var(--navy-900)]">
                          {w.workout_type}
                        </h3>
                        <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                          {formatShortDate(w.session_date)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge tone="navy">{formatDurationMinutes(w.duration_minutes)}</Badge>
                        {w.perceived_effort ? (
                          <Badge tone="gold">RPE {w.perceived_effort}/10</Badge>
                        ) : null}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Hapus sesi workout"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'workout',
                          id: w.id,
                          label: w.workout_type,
                        })
                      }
                      className="p-1 text-[var(--ink-muted)] hover:text-[var(--burgundy-700)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>

                  {Array.isArray(w.exercises_json) && w.exercises_json.length > 0 ? (
                    <ul className="space-y-1 border-l border-[var(--border-hairline)] pl-3 text-xs text-[var(--ink-secondary)]">
                      {w.exercises_json.map((ex, idx) => (
                        <li key={idx} className="font-mono text-[11px]">
                          {ex.name}
                          {ex.sets ? ` · ${ex.sets} set` : ''}
                          {ex.reps ? ` × ${ex.reps}` : ''}
                          {ex.weight_kg ? ` @ ${ex.weight_kg} kg` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {w.notes ? (
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">{w.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </EditorialPanel>
      </div>

      {/* Modal Lari */}
      <Modal open={runModalOpen} onClose={() => setRunModalOpen(false)} title="Catat Sesi Lari">
        <form onSubmit={handleCreateRun} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tanggal" htmlFor="run-date" required>
              <Input
                id="run-date"
                type="date"
                value={runDate}
                onChange={(e) => setRunDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Judul / Rute (Opsional)" htmlFor="run-title">
              <Input
                id="run-title"
                value={runTitle}
                onChange={(e) => setRunTitle(e.target.value)}
                placeholder="Lari pagi santai"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Jarak (km, opsional)" htmlFor="run-dist">
              <Input
                id="run-dist"
                type="number"
                step="0.01"
                min="0"
                value={runDist}
                onChange={(e) => setRunDist(e.target.value)}
                placeholder="5.0"
              />
            </Field>
            <Field label="Durasi (Menit)" htmlFor="run-min" required>
              <Input
                id="run-min"
                type="number"
                min="0"
                value={runMin}
                onChange={(e) => setRunMin(e.target.value)}
                required
              />
            </Field>
            <Field label="Detik Tambahan" htmlFor="run-sec">
              <Input
                id="run-sec"
                type="number"
                min="0"
                max="59"
                value={runSec}
                onChange={(e) => setRunSec(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Elevasi (meter, opsional)" htmlFor="run-elev">
            <Input
              id="run-elev"
              type="number"
              min="0"
              value={runElev}
              onChange={(e) => setRunElev(e.target.value)}
            />
          </Field>
          <Field label="Catatan" htmlFor="run-notes">
            <Textarea
              id="run-notes"
              value={runNotes}
              onChange={(e) => setRunNotes(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRunModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Sesi Lari
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Workout */}
      <Modal
        open={workoutModalOpen}
        onClose={() => setWorkoutModalOpen(false)}
        title="Catat Sesi Workout"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreateWorkout} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tanggal" htmlFor="wo-date" required>
              <Input
                id="wo-date"
                type="date"
                value={woDate}
                onChange={(e) => setWoDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Jenis Latihan" htmlFor="wo-type" required>
              <Input
                id="wo-type"
                value={woType}
                onChange={(e) => setWoType(e.target.value)}
                placeholder="Upper Body / Kalistenik"
                required
              />
            </Field>
            <Field label="Durasi (Menit)" htmlFor="wo-dur" required>
              <Input
                id="wo-dur"
                type="number"
                min="1"
                value={woDur}
                onChange={(e) => setWoDur(e.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="RPE / Tingkat Usaha (1–10, opsional)" htmlFor="wo-rpe">
            <Input
              id="wo-rpe"
              type="number"
              min="1"
              max="10"
              value={woEffort}
              onChange={(e) => setWoEffort(e.target.value)}
            />
          </Field>

          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
                Rincian Gerakan (Opsional)
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setExercises((prev) => [
                    ...prev,
                    { name: '', sets: 3, reps: '10', weight_kg: null },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Baris Gerakan</span>
              </Button>
            </div>
            {exercises.map((ex, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <Input
                  className="col-span-5"
                  placeholder="Nama gerakan"
                  value={ex.name}
                  onChange={(e) => {
                    const next = [...exercises];
                    next[idx] = { ...ex, name: e.target.value };
                    setExercises(next);
                  }}
                />
                <Input
                  className="col-span-2"
                  type="number"
                  placeholder="Set"
                  value={ex.sets ?? ''}
                  onChange={(e) => {
                    const next = [...exercises];
                    next[idx] = { ...ex, sets: e.target.value ? Number(e.target.value) : null };
                    setExercises(next);
                  }}
                />
                <Input
                  className="col-span-2"
                  placeholder="Rep"
                  value={ex.reps ?? ''}
                  onChange={(e) => {
                    const next = [...exercises];
                    next[idx] = { ...ex, reps: e.target.value };
                    setExercises(next);
                  }}
                />
                <Input
                  className="col-span-3"
                  type="number"
                  step="0.5"
                  placeholder="kg"
                  value={ex.weight_kg ?? ''}
                  onChange={(e) => {
                    const next = [...exercises];
                    next[idx] = {
                      ...ex,
                      weight_kg: e.target.value ? Number(e.target.value) : null,
                    };
                    setExercises(next);
                  }}
                />
              </div>
            ))}
          </div>

          <Field label="Catatan Latihan" htmlFor="wo-notes">
            <Textarea
              id="wo-notes"
              value={woNotes}
              onChange={(e) => setWoNotes(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setWorkoutModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Workout
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Catatan Latihan?"
        description={`"${deleteTarget?.label ?? ''}" akan dihapus permanen.`}
        loading={submitting}
      />
    </div>
  );
}
