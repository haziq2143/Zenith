'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookMarked, Clock, GraduationCap, Plus, Timer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { formatDurationMinutes, formatShortDate } from '@/lib/dates/timezone';
import type { Book, StudySession } from '@/types/database';
import type { KnowledgeNoteWithMeta } from '@/modules/journal/service';
import { LearningNotesSection } from '@/modules/journal/components/learning-notes-section';
import type { LearningJournalLinkWithSubject, SubjectSummary } from '../service';
import { JournalLinksSection } from './journal-links-section';
import { createLearningSubjectAction, createStudySessionAction } from '../actions';
import { useStudyTimer, type TimerMode } from './study-timer-context';

interface LearningOverviewClientProps {
  todayStr: string;
  subjects: SubjectSummary[];
  recentSessions: Array<StudySession & { subject_name: string }>;
  learningNotes: KnowledgeNoteWithMeta[];
  journalLinks: LearningJournalLinkWithSubject[];
  books: Pick<Book, 'id' | 'title'>[];
}

export function LearningOverviewClient({
  todayStr,
  subjects,
  recentSessions,
  learningNotes,
  journalLinks,
  books,
}: LearningOverviewClientProps) {
  const router = useRouter();
  const { startTimer } = useStudyTimer();
  const [activeTab, setActiveTab] = React.useState<'subjects' | 'notes' | 'journals'>('subjects');
  const [subjectModalOpen, setSubjectModalOpen] = React.useState(false);
  const [sessionModalOpen, setSessionModalOpen] = React.useState(false);
  const [timerModalOpen, setTimerModalOpen] = React.useState(false);
  const [timerSubjectId, setTimerSubjectId] = React.useState(subjects[0]?.subject.id ?? '');
  const [timerMode, setTimerMode] = React.useState<TimerMode>('stopwatch');
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // Subject form
  const [subjName, setSubjName] = React.useState('');
  const [subjDesc, setSubjDesc] = React.useState('');

  // Quick study session form
  const [sessionSubjectId, setSessionSubjectId] = React.useState(subjects[0]?.subject.id ?? '');
  const [sessionDate, setSessionDate] = React.useState(todayStr);
  const [durationMinutes, setDurationMinutes] = React.useState('45');
  const [summary, setSummary] = React.useState('');
  const [takeaways, setTakeaways] = React.useState('');

  const totalMinutes = subjects.reduce((acc, s) => acc + s.totalMinutes, 0);
  const totalSessions = subjects.reduce((acc, s) => acc + s.sessionCount, 0);

  async function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await createLearningSubjectAction({
      name: subjName,
      description: subjDesc || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setSubjName('');
    setSubjDesc('');
    setSubjectModalOpen(false);
    router.refresh();
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await createStudySessionAction({
      subject_id: sessionSubjectId,
      session_date: sessionDate,
      duration_minutes: Number(durationMinutes),
      summary: summary || null,
      key_takeaways: takeaways || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setSummary('');
    setTakeaways('');
    setSessionModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Sesi belajar tercatat.' });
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

      {/* Ringkasan & Aksi Cepat */}
      <div className="flex flex-col gap-4 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Bidang Aktif
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {subjects.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Total Sesi Tercatat
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {totalSessions}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Akumulasi Waktu Belajar
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {formatDurationMinutes(totalMinutes)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[2px] border border-[var(--border-strong)] p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('subjects')}
              className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                activeTab === 'subjects'
                  ? 'bg-[var(--navy-900)] text-white'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Bidang & Sesi
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                activeTab === 'notes'
                  ? 'bg-[var(--navy-900)] text-white'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Catatan Pembelajaran ({learningNotes.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('journals')}
              className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                activeTab === 'journals'
                  ? 'bg-[var(--navy-900)] text-white'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Daftar Jurnal ({journalLinks.length})
            </button>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setSubjectModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Bidang Baru</span>
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() => setTimerModalOpen(true)}
            disabled={subjects.length === 0}
          >
            <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Mulai Timer</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setSessionModalOpen(true)}
            disabled={subjects.length === 0}
          >
            <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Catat Manual</span>
          </Button>
        </div>
      </div>

      {activeTab === 'notes' ? (
        <LearningNotesSection
          notes={learningNotes}
          subjects={subjects.map((s) => ({ id: s.subject.id, name: s.subject.name }))}
          books={books}
        />
      ) : activeTab === 'journals' ? (
        <JournalLinksSection
          links={journalLinks}
          subjects={subjects.map((s) => ({ id: s.subject.id, name: s.subject.name }))}
        />
      ) : (
        <>
          {/* Grid Bidang Belajar */}
          {subjects.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="Belum ada bidang pembelajaran"
          description="Tambahkan bidang studi untuk mulai menyusun jalur belajar, topik, dan catatan sesi."
          action={
            <Button size="sm" onClick={() => setSubjectModalOpen(true)}>
              Tambah Bidang Belajar
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((item) => {
            const topicPct =
              item.totalTopics > 0
                ? Math.round((item.completedTopics / item.totalTopics) * 100)
                : 0;
            return (
              <Link
                key={item.subject.id}
                href={`/learning/${item.subject.id}`}
                className="group flex flex-col justify-between rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 transition-colors hover:border-[var(--navy-900)]"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-lg font-semibold text-[var(--navy-900)] group-hover:underline">
                      {item.subject.name}
                    </h2>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--navy-900)]"
                      strokeWidth={1.5}
                    />
                  </div>
                  {item.subject.description ? (
                    <p className="line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {item.subject.description}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5 space-y-2 border-t border-[var(--border-hairline)] pt-3">
                  <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                    <span>{item.pathCount} jalur · {item.totalTopics} topik · {item.journalLinkCount} jurnal · {item.noteCount} catatan</span>
                    <span className="font-mono tabular-nums text-[var(--navy-900)]">
                      {formatDurationMinutes(item.totalMinutes)}
                    </span>
                  </div>
                  <div className="h-1 w-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full bg-[var(--gold-600)]"
                      style={{ width: `${topicPct}%` }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Riwayat Sesi Terbaru */}
      <EditorialPanel
        eyebrow="Log Terbaru"
        title="Sesi Belajar Terkini"
        subtitle="Klik bidang belajar di atas untuk membuka topik, jalur belajar, dan catatan sesi lengkap."
      >
        {recentSessions.length === 0 ? (
          <EmptyState
            icon={BookMarked}
            title="Belum ada sesi belajar tercatat"
            description="Catat durasi dan inti pembelajaran setiap kali selesai mempelajari suatu topik."
          />
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            {recentSessions.map((s) => (
              <li key={s.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/learning/${s.subject_id}`}
                      className="text-sm font-medium text-[var(--navy-900)] hover:underline"
                    >
                      {s.subject_name}
                    </Link>
                    <Badge tone="gold">{formatDurationMinutes(s.duration_minutes)}</Badge>
                  </div>
                  {s.summary ? (
                    <p className="text-xs text-[var(--ink-secondary)]">{s.summary}</p>
                  ) : null}
                </div>
                <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                  {formatShortDate(s.session_date)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </EditorialPanel>
        </>
      )}

      {/* Modal Tambah Bidang */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title="Tambah Bidang Belajar"
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <Field label="Nama Bidang" htmlFor="subj-name" required>
            <Input
              id="subj-name"
              value={subjName}
              onChange={(e) => setSubjName(e.target.value)}
              placeholder="Contoh: Applied Linguistics"
              required
            />
          </Field>
          <Field label="Deskripsi" htmlFor="subj-desc">
            <Textarea
              id="subj-desc"
              value={subjDesc}
              onChange={(e) => setSubjDesc(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSubjectModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Bidang
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Catat Sesi Belajar */}
      <Modal
        open={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title="Catat Sesi Belajar"
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          <Field label="Bidang Belajar" htmlFor="sess-subj" required>
            <Select
              id="sess-subj"
              value={sessionSubjectId}
              onChange={(e) => setSessionSubjectId(e.target.value)}
              required
            >
              {subjects.map((s) => (
                <option key={s.subject.id} value={s.subject.id}>
                  {s.subject.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tanggal" htmlFor="sess-date" required>
              <Input
                id="sess-date"
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Durasi (Menit)" htmlFor="sess-dur" required>
              <Input
                id="sess-dur"
                type="number"
                min={1}
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </Field>
          </div>
          <Field label="Ringkasan Materi" htmlFor="sess-sum">
            <Input
              id="sess-sum"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Topik atau bab yang dipelajari"
            />
          </Field>
          <Field label="Intisari & Catatan Hasil Belajar" htmlFor="sess-takeaways">
            <Textarea
              id="sess-takeaways"
              value={takeaways}
              onChange={(e) => setTakeaways(e.target.value)}
              placeholder="Poin utama yang dipahami atau pertanyaan lanjutan..."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSessionModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Sesi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Mulai Timer Fokus */}
      <Modal
        open={timerModalOpen}
        onClose={() => setTimerModalOpen(false)}
        title="Mulai Timer Fokus Belajar"
        subtitle="Timer tetap berjalan di pojok layar meski Anda berpindah halaman."
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const chosen = subjects.find((s) => s.subject.id === timerSubjectId);
            if (!chosen) return;
            startTimer({
              subjectId: chosen.subject.id,
              subjectName: chosen.subject.name,
              mode: timerMode,
            });
            setTimerModalOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="Bidang yang Dipelajari" htmlFor="tm-pick-subj" required>
            <Select
              id="tm-pick-subj"
              value={timerSubjectId}
              onChange={(e) => setTimerSubjectId(e.target.value)}
              required
            >
              {subjects.map((s) => (
                <option key={s.subject.id} value={s.subject.id}>
                  {s.subject.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Mode Timer" htmlFor="tm-pick-mode">
            <Select
              id="tm-pick-mode"
              value={timerMode}
              onChange={(e) => setTimerMode(e.target.value as TimerMode)}
            >
              <option value="stopwatch">Stopwatch (Hitung Maju Bebas)</option>
              <option value="pomodoro_25">Sesi Fokus 25 Menit</option>
              <option value="pomodoro_50">Deep Work 50 Menit</option>
            </Select>
          </Field>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTimerModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">
              <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Mulai Sekarang</span>
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
