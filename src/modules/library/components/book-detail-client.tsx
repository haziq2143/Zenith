'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, BookOpen, Quote, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { formatDurationMinutes, formatShortDate } from '@/lib/dates/timezone';
import type { BookNote, BookNoteType, BookStatus, ReadingSession } from '@/types/database';
import type { BookWithCover } from '../service';
import {
  createBookNoteAction,
  deleteBookAction,
  deleteBookNoteAction,
  logReadingSessionAction,
  updateBookAction,
} from '../actions';

interface BookDetailClientProps {
  todayStr: string;
  book: BookWithCover;
  sessions: ReadingSession[];
  notes: BookNote[];
}

export function BookDetailClient({
  todayStr,
  book,
  sessions,
  notes,
}: BookDetailClientProps) {
  const router = useRouter();
  const [sessionModalOpen, setSessionModalOpen] = React.useState(false);
  const [noteModalOpen, setNoteModalOpen] = React.useState(false);
  const [deleteBookOpen, setDeleteBookOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Update metadata / review form
  const [status, setStatus] = React.useState<BookStatus>(book.status);
  const [rating, setRating] = React.useState(book.rating ? String(book.rating) : '');
  const [review, setReview] = React.useState(book.review ?? '');

  // Reading session form
  const [sessDate, setSessDate] = React.useState(todayStr);
  const [endPage, setEndPage] = React.useState(String(book.current_page));
  const [sessDur, setSessDur] = React.useState('30');
  const [sessNotes, setSessNotes] = React.useState('');

  // Book note form
  const [noteType, setNoteType] = React.useState<BookNoteType>('quote');
  const [notePage, setNotePage] = React.useState('');
  const [noteChapter, setNoteChapter] = React.useState('');
  const [noteContent, setNoteContent] = React.useState('');

  const pct =
    book.total_pages && book.total_pages > 0
      ? Math.min(100, Math.round((book.current_page / book.total_pages) * 100))
      : null;

  async function handleSaveBookReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await updateBookAction(book.id, {
      title: book.title,
      author: book.author,
      category: book.category,
      description: book.description,
      total_pages: book.total_pages,
      current_page: book.current_page,
      status,
      rating: rating ? Number(rating) : null,
      review: review || null,
    });
    setSubmitting(false);
    setFeedback({
      type: res.success ? 'success' : 'error',
      text: res.success ? res.message ?? 'Buku diperbarui.' : res.error,
    });
    router.refresh();
  }

  async function handleLogSession(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await logReadingSessionAction({
      book_id: book.id,
      session_date: sessDate,
      end_page: Number(endPage),
      duration_minutes: sessDur ? Number(sessDur) : null,
      notes: sessNotes || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setSessNotes('');
    setSessionModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Progres dicatat.' });
    router.refresh();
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
          <Button size="sm" onClick={() => setSessionModalOpen(true)}>
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Catat Sesi Baca</span>
          </Button>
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

              <form onSubmit={handleSaveBookReview} className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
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
                  Simpan Status & Ulasan
                </Button>
              </form>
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

          <EditorialPanel eyebrow="Histori" title="Sesi Membaca">
            {sessions.length === 0 ? (
              <p className="text-xs text-[var(--ink-muted)]">Belum ada sesi membaca dicatat.</p>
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

      {/* Modal Sesi Membaca */}
      <Modal
        open={sessionModalOpen}
        onClose={() => setSessionModalOpen(false)}
        title="Catat Sesi Membaca"
      >
        <form onSubmit={handleLogSession} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tanggal" htmlFor="rs-date" required>
              <Input
                id="rs-date"
                type="date"
                value={sessDate}
                onChange={(e) => setSessDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Halaman Terakhir" htmlFor="rs-end" required>
              <Input
                id="rs-end"
                type="number"
                min={0}
                max={book.total_pages ?? 20000}
                value={endPage}
                onChange={(e) => setEndPage(e.target.value)}
                required
              />
            </Field>
            <Field label="Durasi (Menit)" htmlFor="rs-dur">
              <Input
                id="rs-dur"
                type="number"
                min={1}
                value={sessDur}
                onChange={(e) => setSessDur(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Catatan Singkat" htmlFor="rs-notes">
            <Textarea
              id="rs-notes"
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
