'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Clock, Layers, Plus, Timer, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { formatDurationMinutes, formatShortDate } from '@/lib/dates/timezone';
import type {
  Book,
  LearningPath,
  LearningSubject,
  LearningTopic,
  LearningTopicStatus,
  StudySession,
} from '@/types/database';
import type { KnowledgeNoteWithMeta } from '@/modules/journal/service';
import { LearningNotesSection } from '@/modules/journal/components/learning-notes-section';
import type { LearningJournalLinkWithSubject } from '../service';
import { JournalLinksSection } from './journal-links-section';
import { useStudyTimer } from './study-timer-context';
import {
  createLearningPathAction,
  createLearningTopicAction,
  createStudySessionAction,
  deleteLearningTopicAction,
  deleteStudySessionAction,
  updateTopicStatusAction,
} from '../actions';

interface SubjectDetailClientProps {
  todayStr: string;
  subject: LearningSubject;
  paths: LearningPath[];
  topics: LearningTopic[];
  sessions: StudySession[];
  notes: KnowledgeNoteWithMeta[];
  journalLinks: LearningJournalLinkWithSubject[];
  books: Pick<Book, 'id' | 'title'>[];
}

const TOPIC_STATUS_LABEL: Record<LearningTopicStatus, string> = {
  not_started: 'Belum Mulai',
  in_progress: 'Sedang Dipelajari',
  completed: 'Selesai',
};

const TOPIC_STATUS_TONE: Record<LearningTopicStatus, BadgeTone> = {
  not_started: 'neutral',
  in_progress: 'gold',
  completed: 'forest',
};

export function SubjectDetailClient({
  todayStr,
  subject,
  paths,
  topics,
  sessions,
  notes,
  journalLinks,
  books,
}: SubjectDetailClientProps) {
  const router = useRouter();
  const { startTimer } = useStudyTimer();
  const [pathModalOpen, setPathModalOpen] = React.useState(false);
  const [topicModalOpen, setTopicModalOpen] = React.useState(false);
  const [sessionModalOpen, setSessionModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<{
    kind: 'topic' | 'session';
    id: string;
    label: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Path form
  const [pathTitle, setPathTitle] = React.useState('');
  const [pathDesc, setPathDesc] = React.useState('');
  const [pathHours, setPathHours] = React.useState('');

  // Topic form
  const [topicTitle, setTopicTitle] = React.useState('');
  const [topicPathId, setTopicPathId] = React.useState('');
  const [parentTopicId, setParentTopicId] = React.useState('');
  const [topicNotes, setTopicNotes] = React.useState('');

  // Session form
  const [sessPathId, setSessPathId] = React.useState('');
  const [sessTopicId, setSessTopicId] = React.useState('');
  const [sessDate, setSessDate] = React.useState(todayStr);
  const [sessDuration, setSessDuration] = React.useState('60');
  const [sessSummary, setSessSummary] = React.useState('');
  const [sessTakeaways, setSessTakeaways] = React.useState('');
  const [sessNotes, setSessNotes] = React.useState('');

  const rootTopics = topics.filter((t) => !t.parent_topic_id);
  const subtopicsByParent = React.useMemo(() => {
    const map = new Map<string, LearningTopic[]>();
    for (const t of topics) {
      if (!t.parent_topic_id) continue;
      const arr = map.get(t.parent_topic_id) ?? [];
      arr.push(t);
      map.set(t.parent_topic_id, arr);
    }
    return map;
  }, [topics]);

  const totalMinutes = sessions.reduce((acc, s) => acc + s.duration_minutes, 0);
  const completedTopicsCount = topics.filter((t) => t.status === 'completed').length;

  async function handleCreatePath(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await createLearningPathAction({
      subject_id: subject.id,
      title: pathTitle,
      description: pathDesc || null,
      target_hours: pathHours ? Number(pathHours) : null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setPathTitle('');
    setPathDesc('');
    setPathHours('');
    setPathModalOpen(false);
    router.refresh();
  }

  async function handleCreateTopic(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await createLearningTopicAction({
      subject_id: subject.id,
      path_id: topicPathId || null,
      parent_topic_id: parentTopicId || null,
      title: topicTitle,
      status: 'not_started',
      notes: topicNotes || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setTopicTitle('');
    setTopicNotes('');
    setParentTopicId('');
    setTopicModalOpen(false);
    router.refresh();
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await createStudySessionAction({
      subject_id: subject.id,
      path_id: sessPathId || null,
      topic_id: sessTopicId || null,
      session_date: sessDate,
      duration_minutes: Number(sessDuration),
      summary: sessSummary || null,
      key_takeaways: sessTakeaways || null,
      notes: sessNotes || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setSessSummary('');
    setSessTakeaways('');
    setSessNotes('');
    setSessionModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Sesi belajar tercatat.' });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res =
      deleteTarget.kind === 'topic'
        ? await deleteLearningTopicAction(deleteTarget.id, subject.id)
        : await deleteStudySessionAction(deleteTarget.id, subject.id);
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/learning"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--navy-900)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Kembali ke Akademi Belajar</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPathModalOpen(true)}>
            <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Jalur Belajar</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setTopicModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Topik / Subtopik</span>
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() =>
              startTimer({
                subjectId: subject.id,
                subjectName: subject.name,
                mode: 'stopwatch',
              })
            }
          >
            <Timer className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Mulai Timer</span>
          </Button>
          <Button size="sm" onClick={() => setSessionModalOpen(true)}>
            <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Catat Sesi</span>
          </Button>
        </div>
      </div>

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

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">Jalur Belajar</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
            {paths.length}
          </p>
        </div>
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">Progres Topik</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
            {completedTopicsCount} / {topics.length}
          </p>
        </div>
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4">
          <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">Waktu Terkumpul</p>
          <p className="mt-1 font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
            {formatDurationMinutes(totalMinutes)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Jalur & Topik */}
        <div className="space-y-6 lg:col-span-7">
          {paths.length > 0 ? (
            <EditorialPanel eyebrow="Rencana Terstruktur" title="Jalur Belajar">
              <ul className="divide-y divide-[var(--border-hairline)]">
                {paths.map((p) => {
                  const pathTopics = topics.filter((t) => t.path_id === p.id);
                  const doneCount = pathTopics.filter((t) => t.status === 'completed').length;
                  return (
                    <li key={p.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-[var(--navy-900)]">{p.title}</h3>
                          {p.description ? (
                            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                              {p.description}
                            </p>
                          ) : null}
                        </div>
                        <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                          {doneCount}/{pathTopics.length} topik
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </EditorialPanel>
          ) : null}

          <EditorialPanel
            eyebrow="Peta Materi"
            title="Topik & Subtopik"
            subtitle="Perbarui status penguasaan materi seiring berjalannya sesi belajar."
          >
            {rootTopics.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Belum ada topik"
                description="Pecah bidang ini menjadi topik dan subtopik agar progres belajar lebih terarah."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setTopicModalOpen(true)}>
                    Tambah Topik
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {rootTopics.map((topic) => {
                  const subtopics = subtopicsByParent.get(topic.id) ?? [];
                  return (
                    <li key={topic.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-[var(--navy-900)]">
                              {topic.title}
                            </span>
                            <Badge tone={TOPIC_STATUS_TONE[topic.status]}>
                              {TOPIC_STATUS_LABEL[topic.status]}
                            </Badge>
                          </div>
                          {topic.notes ? (
                            <p className="text-xs text-[var(--ink-secondary)]">{topic.notes}</p>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-1">
                          <Select
                            aria-label={`Status topik ${topic.title}`}
                            value={topic.status}
                            onChange={async (e) => {
                              await updateTopicStatusAction({
                                topicId: topic.id,
                                subjectId: subject.id,
                                status: e.target.value as LearningTopicStatus,
                              });
                              router.refresh();
                            }}
                            className="h-7 w-auto px-2 py-0 text-xs"
                          >
                            <option value="not_started">Belum Mulai</option>
                            <option value="in_progress">Sedang Dipelajari</option>
                            <option value="completed">Selesai</option>
                          </Select>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Hapus topik ${topic.title}`}
                            onClick={() =>
                              setDeleteTarget({
                                kind: 'topic',
                                id: topic.id,
                                label: topic.title,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[var(--burgundy-700)]" strokeWidth={1.5} />
                          </Button>
                        </div>
                      </div>

                      {subtopics.length > 0 ? (
                        <ul className="ml-4 space-y-1.5 border-l border-[var(--border-hairline)] pl-3">
                          {subtopics.map((sub) => (
                            <li
                              key={sub.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-[var(--ink-primary)]">{sub.title}</span>
                                <Badge tone={TOPIC_STATUS_TONE[sub.status]}>
                                  {TOPIC_STATUS_LABEL[sub.status]}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-1">
                                <Select
                                  aria-label={`Status subtopik ${sub.title}`}
                                  value={sub.status}
                                  onChange={async (e) => {
                                    await updateTopicStatusAction({
                                      topicId: sub.id,
                                      subjectId: subject.id,
                                      status: e.target.value as LearningTopicStatus,
                                    });
                                    router.refresh();
                                  }}
                                  className="h-7 w-auto px-2 py-0 text-[11px]"
                                >
                                  <option value="not_started">Belum Mulai</option>
                                  <option value="in_progress">Sedang Dipelajari</option>
                                  <option value="completed">Selesai</option>
                                </Select>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Hapus subtopik ${sub.title}`}
                                  onClick={() =>
                                    setDeleteTarget({
                                      kind: 'topic',
                                      id: sub.id,
                                      label: sub.title,
                                    })
                                  }
                                >
                                  <Trash2 className="h-3 w-3 text-[var(--burgundy-700)]" strokeWidth={1.5} />
                                </Button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </EditorialPanel>
        </div>

        {/* Catatan Sesi Belajar */}
        <div className="lg:col-span-5">
          <EditorialPanel
            eyebrow="Riwayat Pembelajaran"
            title="Sesi Belajar"
            subtitle="Catatan dan intisari yang dapat dibuka kembali kapan saja."
          >
            {sessions.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="Belum ada sesi belajar"
                description="Catat sesi belajar pertama Anda untuk bidang ini."
                action={
                  <Button size="sm" onClick={() => setSessionModalOpen(true)}>
                    Catat Sesi
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {sessions.map((s) => (
                  <li key={s.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                          {formatShortDate(s.session_date)}
                        </span>
                        <Badge tone="gold">{formatDurationMinutes(s.duration_minutes)}</Badge>
                      </div>
                      <button
                        type="button"
                        aria-label="Hapus sesi belajar"
                        onClick={() =>
                          setDeleteTarget({
                            kind: 'session',
                            id: s.id,
                            label: s.summary || `Sesi ${s.session_date}`,
                          })
                        }
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--burgundy-700)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                    {s.summary ? (
                      <p className="text-sm font-medium text-[var(--navy-900)]">{s.summary}</p>
                    ) : null}
                    {s.key_takeaways ? (
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        <strong className="font-medium text-[var(--ink-primary)]">Intisari:</strong>{' '}
                        {s.key_takeaways}
                      </p>
                    ) : null}
                    {s.notes ? (
                      <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--ink-muted)]">
                        {s.notes}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </EditorialPanel>
        </div>
      </div>

      {/* Daftar Link Jurnal Bidang Ini */}
      <JournalLinksSection
        links={journalLinks}
        subjects={[{ id: subject.id, name: subject.name }]}
        lockedSubjectId={subject.id}
      />

      {/* Catatan Pembelajaran Bidang Ini */}
      <EditorialPanel
        eyebrow="Catatan Materi & Artikel"
        title={`Catatan Pembelajaran · ${subject.name}`}
        subtitle="Simpan ringkasan materi, artikel, atau catatan belajar khusus untuk bidang ini."
      >
        <LearningNotesSection
          notes={notes}
          subjects={[{ id: subject.id, name: subject.name }]}
          books={books}
          lockedSubjectId={subject.id}
          allowAddSubject={false}
        />
      </EditorialPanel>

      {/* Modal Jalur Belajar */}
      <Modal
        open={pathModalOpen}
        onClose={() => setPathModalOpen(false)}
        title="Tambah Jalur Belajar"
      >
        <form onSubmit={handleCreatePath} className="space-y-4">
          <Field label="Judul Jalur" htmlFor="path-title" required>
            <Input
              id="path-title"
              value={pathTitle}
              onChange={(e) => setPathTitle(e.target.value)}
              placeholder="Contoh: Fondasi Inferensi Bayesian"
              required
            />
          </Field>
          <Field label="Target Jam Belajar (Opsional)" htmlFor="path-hours">
            <Input
              id="path-hours"
              type="number"
              step="0.5"
              min="0"
              value={pathHours}
              onChange={(e) => setPathHours(e.target.value)}
            />
          </Field>
          <Field label="Deskripsi" htmlFor="path-desc">
            <Textarea
              id="path-desc"
              value={pathDesc}
              onChange={(e) => setPathDesc(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPathModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Jalur
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Topik / Subtopik */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title="Tambah Topik atau Subtopik"
      >
        <form onSubmit={handleCreateTopic} className="space-y-4">
          <Field label="Judul Topik" htmlFor="topic-title" required>
            <Input
              id="topic-title"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Contoh: Teorema Bayes & Distribusi Prior"
              required
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Jalur Belajar (Opsional)" htmlFor="topic-path">
              <Select
                id="topic-path"
                value={topicPathId}
                onChange={(e) => setTopicPathId(e.target.value)}
              >
                <option value="">Umum</option>
                {paths.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Induk Topik (Untuk Subtopik)" htmlFor="topic-parent">
              <Select
                id="topic-parent"
                value={parentTopicId}
                onChange={(e) => setParentTopicId(e.target.value)}
              >
                <option value="">Topik Utama</option>
                {rootTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Catatan Topik" htmlFor="topic-notes">
            <Textarea
              id="topic-notes"
              value={topicNotes}
              onChange={(e) => setTopicNotes(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTopicModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Topik
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Catat Sesi */}
      <Modal
        open={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title={`Catat Sesi · ${subject.name}`}
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tanggal" htmlFor="sub-sess-date" required>
              <Input
                id="sub-sess-date"
                type="date"
                value={sessDate}
                onChange={(e) => setSessDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Durasi (Menit)" htmlFor="sub-sess-dur" required>
              <Input
                id="sub-sess-dur"
                type="number"
                min={1}
                max={1440}
                value={sessDuration}
                onChange={(e) => setSessDuration(e.target.value)}
                required
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Jalur Belajar" htmlFor="sub-sess-path">
              <Select
                id="sub-sess-path"
                value={sessPathId}
                onChange={(e) => setSessPathId(e.target.value)}
              >
                <option value="">Opsional</option>
                {paths.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Topik" htmlFor="sub-sess-topic">
              <Select
                id="sub-sess-topic"
                value={sessTopicId}
                onChange={(e) => setSessTopicId(e.target.value)}
              >
                <option value="">Opsional</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Ringkasan" htmlFor="sub-sess-sum">
            <Input
              id="sub-sess-sum"
              value={sessSummary}
              onChange={(e) => setSessSummary(e.target.value)}
              placeholder="Apa yang dipelajari pada sesi ini?"
            />
          </Field>
          <Field label="Hasil Belajar / Intisari" htmlFor="sub-sess-take">
            <Textarea
              id="sub-sess-take"
              value={sessTakeaways}
              onChange={(e) => setSessTakeaways(e.target.value)}
            />
          </Field>
          <Field label="Catatan Tambahan" htmlFor="sub-sess-notes">
            <Textarea
              id="sub-sess-notes"
              value={sessNotes}
              onChange={(e) => setSessNotes(e.target.value)}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget?.kind === 'topic' ? 'Hapus Topik?' : 'Hapus Sesi Belajar?'}
        description={`"${deleteTarget?.label ?? ''}" akan dihapus permanen.`}
        loading={submitting}
      />
    </div>
  );
}
