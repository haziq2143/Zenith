'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Check, Pause, Play, Quote, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { formatDurationMinutes, formatShortDate } from '@/lib/dates/timezone';
import type { BookNote, BookNoteType, BookStatus, ReadingSession } from '@/types/database';
import { formatTimerClock } from '@/modules/learning/components/study-timer-bar';
import { useStudyTimer, type TimerMode } from '@/modules/learning/components/study-timer-context';
import type { BookWithCover } from '../service';
import {
  createBookNoteAction,
  deleteBookAction,
  deleteBookNoteAction,
  updateBookAction,
} from '../actions';

interface BookDetailClientProps {
  todayStr: string;
  book: BookWithCover;
  sessions: ReadingSession[];
  notes: BookNote[];
}

interface BookMetadataFormProps {
  book: BookWithCover;
  onFeedback: (fb: { type: 'success' | 'error'; text: string } | null) => void;
  onSaved: () => void;
}

function BookMetadataForm({ book, onFeedback, onSaved }: BookMetadataFormProps) {
  const [status, setStatus] = React.useState<BookStatus>(book.status);
  const [currentPage, setCurrentPage] = React.useState(String(book.current_page));
  const [rating, setRating] = React.useState(book.rating ? String(book.rating) : '');
  const [review, setReview] = React.useState(book.review ?? '');
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSaveBookReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    onFeedback(null);
    const res = await updateBookAction(book.id, {
      title: book.title,
      author: book.author,
      category: book.category,
      description: book.description,
      total_pages: book.total_pages,
      current_page: Number(currentPage) || 0,
      status,
      rating: rating ? Number(rating) : null,
      review: review || null,
    });
    setSubmitting(false);
    onFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success ? res.message ?? 'Buku diperbarui.' : res.error,
    });
    onSaved();
  }

  return (
    <form onSubmit={handleSaveBookReview} className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Status Bacaan" htmlFor="det-status">
          <Select
            id="det-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as BookStatus)}
          >
            <option value="want_to_read">Ingin Dibaca</option>
            <option value="reading">Sedang Dibaca</option>
            <option value="completed">Selesai</option>
            <option value="paused">Dijeda</option>
            <option value="abandoned">Dihentikan</option>
          </Select>
        </Field>
        <Field label="Halaman Saat Ini" htmlFor="det-page">
          <Input
            id="det-page"
            type="number"
            min={0}
            max={book.total_pages ?? 20000}
            value={currentPage}
            onChange={(e) => setCurrentPage(e.target.value)}
          />
        </Field>
        <Field label="Penilaian (1–5)" htmlFor="det-rating">
          <Select
            id="det-rating"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          >
            <option value="">Belum dinilai</option>
            <option value="5">5 · Sangat Bermakna</option>
            <option value="4">4 · Bagus</option>
            <option value="3">3 · Cukup</option>
            <option value="2">2 · Kurang</option>
            <option value="1">1 · Tidak Cocok</option>
          </Select>
        </Field>
      </div>

      <Field label="Ulasan & Sintesis Pribadi" htmlFor="det-review">
        <Textarea
          id="det-review"
          value={review}
          onChange={(e) => setReview(e.target.value)}
          placeholder="Apa gagasan terpenting dari buku ini?"
        />
      </Field>

      <Button type="submit" size="sm" loading={submitting}>
        Simpan Status &amp; Ulasan
      </Button>
    </form>
  );
}

export function BookDetailClient({
  book,
  sessions,
  notes,
}: BookDetailClientProps) {
  const router = useRouter();
  const {
    timer,
    elapsedSeconds,
    remainingSeconds,
    startReadingTimer,
    pauseTimer,
    resumeTimer,
    openSaveModal,
  } = useStudyTimer();
  const [timerMode, setTimerMode] = React.useState<TimerMode>('stopwatch');
  const [noteModalOpen, setNoteModalOpen] = React.useState(false);
  const [deleteBookOpen, setDeleteBookOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Book note form
  const [noteType, setNoteType] = React.useState<BookNoteType>('quote');
  const [notePage, setNotePage] = React.useState('');
  const [noteChapter, setNoteChapter] = React.useState('');
  const [noteContent, setNoteContent] = React.useState('');

  const isThisBookTiming =
    timer.status !== 'idle' && timer.kind === 'reading' && timer.bookId === book.id;
  const displayTimerSeconds =
    remainingSeconds !== null ? remainingSeconds : elapsedSeconds;

  const pct =
    book.total_pages && book.total_pages > 0
      ? Math.min(100, Math.round((book.current_page / book.total_pages) * 100))
      : null;

  function handleStartReading() {
    startReadingTimer({
      bookId: book.id,
      bookTitle: book.title,
      currentPage: book.current_page,
      totalPages: book.total_pages,
      mode: timerMode,
    });
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await createBookNoteAction({
      book_id: book.id,
      note_type: noteType,
      page_number: notePage ? Number(notePage) : null,
      chapter: noteChapter || null,
      content: noteContent,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setNotePage('');
    setNoteChapter('');
    setNoteContent('');
    setNoteModalOpen(false);
    router.refresh();
  }

  async function handleDeleteBook() {
    setSubmitting(true);
    const res = await deleteBookAction(book.id);
    setSubmitting(false);
    if (res.success) {
      router.push('/library');
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/library"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--navy-900)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Kembali ke Perpustakaan</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setNoteModalOpen(true)}>
            <Quote className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Tambah Kutipan / Catatan</span>
          </Button>
          {isThisBookTiming ? (
            <div className="inline-flex items-center gap-2 rounded-[2px] border border-[var(--navy-900)] bg-[var(--bg-paper)] px-2.5 py-1">
              <span className="font-mono text-xs font-semibold text-[var(--navy-900)] tabular-nums">
                {formatTimerClock(displayTimerSeconds)}
              </span>
              {timer.status === 'running' ? (
                <button
                  type="button"
                  onClick={pauseTimer}
                  title="Jeda sesi baca"
                  aria-label="Jeda sesi baca"
                  className="rounded-[2px] p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--navy-900)] cursor-pointer"
                >
                  <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={resumeTimer}
                  title="Lanjutkan sesi baca"
                  aria-label="Lanjutkan sesi baca"
                  className="rounded-[2px] p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--navy-900)] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
              <Button size="sm" onClick={openSaveModal}>
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Selesai Baca</span>
              </Button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <select
                aria-label="Mode timer membaca"
                value={timerMode}
                onChange={(e) => setTimerMode(e.target.value as TimerMode)}
                className="h-8 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-2 text-xs text-[var(--ink-secondary)] focus:border-[var(--navy-900)] focus:outline-none"
              >
                <option value="stopwatch">Stopwatch</option>
                <option value="pomodoro_25">25 menit</option>
                <option value="pomodoro_50">50 menit</option>
              </select>
              <Button size="sm" onClick={handleStartReading}>
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Mulai Baca</span>
              </Button>
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={() => setDeleteBookOpen(true)}>
            <Trash2 className="h-3.5 w-3.5 text-[var(--burgundy-700)]" strokeWidth={1.5} />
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Info Buku & Ulasan */}
        <div className="space-y-6 lg:col-span-5">
          <EditorialPanel eyebrow="Detail Buku" title={book.title} subtitle={`Oleh ${book.author}`}>
            <div className="space-y-4">
              {book.coverUrl ? (
                <div className="h-52 w-36 overflow-hidden rounded-[2px] border border-[var(--border-hairline)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={book.coverUrl}
                    alt={`Sampul ${book.title}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}

              {book.description ? (
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {book.description}
                </p>
              ) : null}

              <div className="space-y-1.5 border-t border-[var(--border-hairline)] pt-3">
                <div className="flex justify-between text-xs font-mono tabular-nums">
                  <span>Halaman {book.current_page}{book.total_pages ? ` / ${book.total_pages}` : ''}</span>
                  {pct !== null ? <span>{pct}%</span> : null}
                </div>
                {pct !== null ? (
                  <div className="h-1.5 w-full bg-[var(--bg-subtle)]">
                    <div className="h-full bg-[var(--navy-900)]" style={{ width: `${pct}%` }} />
                  </div>
                ) : null}
              </div>

              <BookMetadataForm
                key={`${book.status}-${book.current_page}-${book.rating ?? ''}-${book.review ?? ''}`}
                book={book}
                onFeedback={setFeedback}
                onSaved={() => router.refresh()}
              />
            </div>
          </EditorialPanel>
        </div>

        {/* Kutipan, Catatan & Riwayat Sesi */}
        <div className="space-y-6 lg:col-span-7">
          <EditorialPanel eyebrow="Marginalia" title="Kutipan, Sorotan & Catatan">
            {notes.length === 0 ? (
              <EmptyState
                icon={Quote}
                title="Belum ada kutipan atau catatan"
                description="Simpan kalimat berkesan, sorotan argumen, atau catatan refleksi selama membaca buku ini."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setNoteModalOpen(true)}>
                    Tambah Catatan
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {notes.map((n) => (
                  <li key={n.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            n.note_type === 'quote'
                              ? 'gold'
                              : n.note_type === 'highlight'
                              ? 'navy'
                              : 'neutral'
                          }
                        >
                          {n.note_type === 'quote'
                            ? 'Kutipan'
                            : n.note_type === 'highlight'
                            ? 'Sorotan'
                            : 'Catatan'}
                        </Badge>
                        {n.page_number !== null ? (
                          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                            hlm. {n.page_number}
                          </span>
                        ) : null}
                        {n.chapter ? (
                          <span className="text-xs text-[var(--ink-muted)]">{n.chapter}</span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        aria-label="Hapus catatan buku"
                        onClick={async () => {
                          await deleteBookNoteAction(n.id, book.id);
                          router.refresh();
                        }}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--burgundy-700)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                    <p
                      className={`text-sm leading-relaxed ${
                        n.note_type === 'quote'
                          ? 'border-l-2 border-[var(--gold-600)] pl-3 font-serif italic text-[var(--navy-900)]'
                          : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {n.content}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </EditorialPanel>

          <EditorialPanel
            eyebrow="Histori"
            title="Sesi Membaca"
            subtitle="Nyalakan timer saat mulai membaca lalu tekan Selesai agar durasi otomatis tercatat."
          >
            {sessions.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Belum ada sesi membaca tercatat"
                description="Tekan Mulai Baca untuk menyalakan timer membaca. Saat selesai, durasi masuk otomatis sebagai sesi membaca."
                action={
                  isThisBookTiming ? (
                    <Button size="sm" onClick={openSaveModal}>
                      Selesai &amp; Simpan Sesi
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={handleStartReading}>
                      Mulai Baca Sekarang
                    </Button>
                  )
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {sessions.map((s) => (
                  <li key={s.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-medium text-[var(--navy-900)]">
                        +{s.pages_read} halaman{' '}
                        {s.end_page !== null ? `(sampai hlm. ${s.end_page})` : ''}
                      </p>
                      {s.notes ? <p className="text-[var(--ink-secondary)]">{s.notes}</p> : null}
                    </div>
                    <div className="text-right font-mono text-[var(--ink-muted)] tabular-nums shrink-0">
                      <p>{formatShortDate(s.session_date)}</p>
                      {s.duration_minutes ? <p>{formatDurationMinutes(s.duration_minutes)}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </EditorialPanel>
        </div>
      </div>

      {/* Modal Tambah Kutipan / Catatan */}
      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title="Tambah Kutipan atau Catatan Buku"
      >
        <form onSubmit={handleAddNote} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tipe" htmlFor="bn-type">
              <Select
                id="bn-type"
                value={noteType}
                onChange={(e) => setNoteType(e.target.value as BookNoteType)}
              >
                <option value="quote">Kutipan</option>
                <option value="highlight">Sorotan</option>
                <option value="note">Catatan Pribadi</option>
              </Select>
            </Field>
            <Field label="Halaman" htmlFor="bn-page">
              <Input
                id="bn-page"
                type="number"
                min={0}
                value={notePage}
                onChange={(e) => setNotePage(e.target.value)}
              />
            </Field>
            <Field label="Bab (Opsional)" htmlFor="bn-chap">
              <Input
                id="bn-chap"
                value={noteChapter}
                onChange={(e) => setNoteChapter(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Isi" htmlFor="bn-content" required>
            <Textarea
              id="bn-content"
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              required
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNoteModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Catatan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteBookOpen}
        onClose={() => setDeleteBookOpen(false)}
        onConfirm={handleDeleteBook}
        title="Hapus Buku?"
        description={`"${book.title}" beserta seluruh riwayat sesi baca dan kutipannya akan dihapus permanen.`}
        loading={submitting}
      />
    </div>
  );
}
