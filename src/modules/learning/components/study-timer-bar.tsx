'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Check, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { getLocalDateString } from '@/lib/dates/timezone';
import { logReadingSessionAction } from '@/modules/library/actions';
import { createStudySessionAction } from '../actions';
import { useStudyTimer, type StoredTimerState } from './study-timer-context';

export function formatTimerClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface StudySaveFormProps {
  timer: StoredTimerState;
  elapsedSeconds: number;
  subjects: Array<{ id: string; name: string }>;
  timezone: string;
  onClose: () => void;
  onResume: () => void;
  onSaved: () => void;
}

function StudySaveForm({
  timer,
  elapsedSeconds,
  subjects,
  timezone,
  onClose,
  onResume,
  onSaved,
}: StudySaveFormProps) {
  const [subjectId, setSubjectId] = React.useState(timer.subjectId || subjects[0]?.id || '');
  const [durationMinutes, setDurationMinutes] = React.useState(() =>
    String(Math.min(1440, Math.max(1, Math.round(elapsedSeconds / 60))))
  );
  const [summary, setSummary] = React.useState('');
  const [takeaways, setTakeaways] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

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

    onSaved();
  }

  return (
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
          onClick={onResume}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--navy-900)] cursor-pointer"
        >
          <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Lanjutkan Belajar</span>
        </button>

        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button type="submit" loading={submitting}>
            Simpan Sesi
          </Button>
        </div>
      </div>
    </form>
  );
}

interface ReadingSaveFormProps {
  timer: StoredTimerState;
  elapsedSeconds: number;
  timezone: string;
  onClose: () => void;
  onResume: () => void;
  onSaved: () => void;
}

function ReadingSaveForm({
  timer,
  elapsedSeconds,
  timezone,
  onClose,
  onResume,
  onSaved,
}: ReadingSaveFormProps) {
  const autoDurationMinutes = Math.min(1440, Math.max(1, Math.round(elapsedSeconds / 60)));
  const [endPage, setEndPage] = React.useState(String(timer.bookStartPage));
  const [notes, setNotes] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSaveReading(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const res = await logReadingSessionAction({
      book_id: timer.bookId,
      session_date: timer.startedDateStr || getLocalDateString(timezone),
      end_page: Number(endPage),
      duration_minutes: autoDurationMinutes,
      notes: notes || null,
    });

    setSubmitting(false);
    if (!res.success) {
      setError(res.error);
      return;
    }

    onSaved();
  }

  return (
    <form onSubmit={handleSaveReading} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-[2px] border border-[var(--burgundy-700)]/30 bg-[var(--burgundy-100)] px-3 py-2 text-xs text-[var(--burgundy-700)]"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
        <div>
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            Durasi Otomatis dari Timer
          </p>
          <p className="mt-0.5 font-medium text-[var(--navy-900)]">
            {autoDurationMinutes} menit tercatat otomatis
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-[var(--navy-900)] tabular-nums">
          {formatTimerClock(elapsedSeconds)}
        </span>
      </div>

      <Field
        label="Halaman Terakhir Dibaca"
        htmlFor="tm-end-page"
        hint={
          timer.bookTotalPages
            ? `Mulai dari hlm. ${timer.bookStartPage} dari total ${timer.bookTotalPages} hlm.`
            : `Mulai dari halaman ${timer.bookStartPage}.`
        }
        required
      >
        <Input
          id="tm-end-page"
          type="number"
          min={0}
          max={timer.bookTotalPages ?? 20000}
          value={endPage}
          onChange={(e) => setEndPage(e.target.value)}
          required
        />
      </Field>

      <Field label="Catatan Singkat (Opsional)" htmlFor="tm-reading-notes">
        <Textarea
          id="tm-reading-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ringkasan bab atau refleksi bacaan..."
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <button
          type="button"
          onClick={onResume}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] hover:text-[var(--navy-900)] cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Lanjutkan Baca</span>
        </button>

        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button type="submit" loading={submitting}>
            Simpan Sesi Baca
          </Button>
        </div>
      </div>
    </form>
  );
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
    openSaveModal,
    pendingSwitch,
    confirmPendingSwitch,
    cancelPendingSwitch,
    subjects,
    timezone,
    pauseTimer,
    resumeTimer,
    resetTimer,
  } = useStudyTimer();

  if (timer.status === 'idle') return null;

  const isReading = timer.kind === 'reading';
  const displaySeconds =
    remainingSeconds !== null ? remainingSeconds : elapsedSeconds;
  const labelText = isReading
    ? timer.bookTitle || 'Sesi Membaca'
    : timer.subjectName || 'Fokus Belajar';
  const targetHref = isReading
    ? timer.bookId
      ? `/library/${timer.bookId}`
      : '/library'
    : timer.subjectId
    ? `/learning/${timer.subjectId}`
    : '/learning';

  function handleSaved() {
    resetTimer();
    router.refresh();
  }

  return (
    <>
      {/* Widget Timer Persisten Lintas Halaman */}
      <aside
        aria-label={isReading ? 'Timer Sesi Membaca' : 'Timer Fokus Belajar'}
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
              href={targetHref}
              className="flex max-w-[160px] items-center gap-1 truncate text-[11px] font-medium uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--navy-900)]"
            >
              {isReading ? <BookOpen className="h-3 w-3 shrink-0" strokeWidth={1.75} /> : null}
              <span className="truncate">{labelText}</span>
            </Link>
            <p className="font-mono text-base font-semibold leading-tight text-[var(--navy-900)] tabular-nums">
              {formatTimerClock(displaySeconds)}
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
            onClick={openSaveModal}
            title={isReading ? 'Selesai baca & simpan sesi' : 'Selesai & simpan sesi belajar'}
            aria-label={isReading ? 'Selesai baca dan simpan sesi' : 'Selesai dan simpan sesi belajar'}
            className="inline-flex items-center gap-1 rounded-[2px] bg-[var(--navy-900)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--navy-800)] cursor-pointer"
          >
            <Check className="h-3 w-3" strokeWidth={2} />
            <span>{isReading ? 'Selesai' : 'Simpan'}</span>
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
        title={isReading ? 'Selesai Membaca & Simpan Sesi' : 'Simpan Sesi Fokus Belajar'}
        subtitle={
          isReading
            ? timer.bookTitle
            : `Total waktu terekam: ${formatTimerClock(elapsedSeconds)}`
        }
      >
        {saveModalOpen ? (
          isReading ? (
            <ReadingSaveForm
              timer={timer}
              elapsedSeconds={elapsedSeconds}
              timezone={timezone}
              onClose={() => setSaveModalOpen(false)}
              onResume={() => {
                setSaveModalOpen(false);
                resumeTimer();
              }}
              onSaved={handleSaved}
            />
          ) : (
            <StudySaveForm
              timer={timer}
              elapsedSeconds={elapsedSeconds}
              subjects={subjects}
              timezone={timezone}
              onClose={() => setSaveModalOpen(false)}
              onResume={() => {
                setSaveModalOpen(false);
                resumeTimer();
              }}
              onSaved={handleSaved}
            />
          )
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingSwitch)}
        onClose={cancelPendingSwitch}
        onConfirm={confirmPendingSwitch}
        title="Ganti Timer yang Sedang Aktif?"
        description={`Timer untuk "${labelText}" (${formatTimerClock(elapsedSeconds)}) masih aktif. Memulai sesi baru untuk "${
          pendingSwitch?.kind === 'reading'
            ? pendingSwitch.bookTitle
            : pendingSwitch?.subjectName ?? ''
        }" akan mereset waktu yang belum disimpan.`}
        confirmLabel="Ganti Timer"
      />
    </>
  );
}
