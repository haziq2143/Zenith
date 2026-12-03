'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { getLocalDateString } from '@/lib/dates/timezone';
import { createStudySessionAction } from '../actions';
import { useStudyTimer } from './study-timer-context';

function formatClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudyTimerBar() {
  const router = useRouter();
  const {
    timer,
    elapsedSeconds,
    remainingSeconds,
    isFinishedCountdown,
    saveModalOpen,
    setSaveModalOpen,
    subjects,
    timezone,
    pauseTimer,
    resumeTimer,
    resetTimer,
  } = useStudyTimer();

  const [subjectId, setSubjectId] = React.useState(timer.subjectId);
  const [durationMinutes, setDurationMinutes] = React.useState('1');
  const [summary, setSummary] = React.useState('');
  const [takeaways, setTakeaways] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function handleOpenSave() {
    if (timer.status === 'running') {
      pauseTimer();
    }
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    setSubjectId(timer.subjectId || subjects[0]?.id || '');
    setDurationMinutes(String(mins));
    setSummary('');
    setTakeaways('');
    setError(null);
    setSaveModalOpen(true);
  }

  async function handleSaveSession(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const res = await createStudySessionAction({
      subject_id: subjectId,
      session_date: timer.startedDateStr || getLocalDateString(timezone),
      duration_minutes: Math.max(1, Number(durationMinutes) || 1),
      summary: summary || null,
      key_takeaways: takeaways || null,
    });

    setSubmitting(false);
    if (!res.success) {
      setError(res.error);
      return;
    }

    resetTimer();
    router.refresh();
  }

  if (timer.status === 'idle') return null;

  const displaySeconds =
    remainingSeconds !== null ? remainingSeconds : elapsedSeconds;

  return (
    <>
      {/* Widget Timer Persisten Lintas Halaman */}
      <aside
        aria-label="Timer Fokus Belajar"
        className="fixed bottom-16 right-4 z-40 flex items-center gap-3 rounded-[2px] border border-[var(--navy-900)] bg-[var(--bg-paper)] px-3.5 py-2.5 shadow-[0_6px_20px_rgba(20,33,61,0.12)] lg:bottom-6 lg:right-6"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${
              isFinishedCountdown
                ? 'bg-[var(--forest-700)]'
                : timer.status === 'running'
                ? 'bg-[var(--gold-600)] animate-pulse'
                : 'bg-[var(--ink-muted)]'
            }`}
          />
          <div className="min-w-0">
            <Link
              href={timer.subjectId ? `/learning/${timer.subjectId}` : '/learning'}
              className="block max-w-[140px] truncate text-[11px] font-medium uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--navy-900)]"
            >
              {timer.subjectName || 'Fokus Belajar'}
            </Link>
            <p className="font-mono text-base font-semibold leading-tight text-[var(--navy-900)] tabular-nums">
              {formatClock(displaySeconds)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 border-l border-[var(--border-hairline)] pl-2.5">
          {timer.status === 'running' ? (
            <button
              type="button"
              onClick={pauseTimer}
              title="Jeda timer"
              aria-label="Jeda timer"
              className="rounded-[2px] p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--navy-900)] cursor-pointer"
            >
              <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={resumeTimer}
              title="Lanjutkan timer"
              aria-label="Lanjutkan timer"
              className="rounded-[2px] p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--navy-900)] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenSave}
            title="Selesai & simpan sesi belajar"
            aria-label="Selesai dan simpan sesi belajar"
            className="inline-flex items-center gap-1 rounded-[2px] bg-[var(--navy-900)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--navy-800)] cursor-pointer"
          >
            <Check className="h-3 w-3" strokeWidth={2} />
            <span>Simpan</span>
          </button>

          <button
            type="button"
            onClick={resetTimer}
            title="Batalkan & reset timer"
            aria-label="Batalkan timer"
            className="rounded-[2px] p-1.5 text-[var(--ink-muted)] hover:bg-[var(--burgundy-100)] hover:text-[var(--burgundy-700)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </aside>

      {/* Modal Simpan Sesi dari Timer */}
      <Modal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title="Simpan Sesi Fokus Belajar"
        subtitle={`Total waktu terekam: ${formatClock(elapsedSeconds)}`}
      >
        <form onSubmit={handleSaveSession} className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-[2px] border border-[var(--burgundy-700)]/30 bg-[var(--burgundy-100)] px-3 py-2 text-xs text-[var(--burgundy-700)]"
            >
              {error}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bidang Belajar" htmlFor="tm-subj" required>
              <Select
                id="tm-subj"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                required
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Durasi Tercatat (Menit)" htmlFor="tm-dur" required>
              <Input
                id="tm-dur"
                type="number"
                min={1}
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </Field>
          </div>

          <Field label="Ringkasan Materi" htmlFor="tm-sum">
            <Input
              id="tm-sum"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Apa yang dipelajari pada sesi ini?"
            />
          </Field>

          <Field label="Intisari / Hasil Belajar" htmlFor="tm-take">
            <Textarea
              id="tm-take"
              value={takeaways}
              onChange={(e) => setTakeaways(e.target.value)}
              placeholder="Poin penting yang dipahami..."
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setSaveModalOpen(false);
                resumeTimer();
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--navy-900)] cursor-pointer"
            >
              <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Lanjutkan Belajar</span>
            </button>

            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setSaveModalOpen(false)}>
                Tutup
              </Button>
              <Button type="submit" loading={submitting}>
                Simpan Sesi
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
