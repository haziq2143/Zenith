'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { formatDurationMinutes } from '@/lib/dates/timezone';
import type { BookStatus } from '@/types/database';
import { useStudyTimer } from '@/modules/learning/components/study-timer-context';
import type { BookWithCover } from '../service';
import { createBookAction } from '../actions';

interface LibraryClientProps {
  books: BookWithCover[];
  stats: {
    totalBooks: number;
    readingCount: number;
    completedCount: number;
    totalPagesRead: number;
    totalReadingMinutes: number;
  };
}

const BOOK_STATUS_LABEL: Record<BookStatus, string> = {
  want_to_read: 'Ingin Dibaca',
  reading: 'Sedang Dibaca',
  completed: 'Selesai',
  paused: 'Dijeda',
  abandoned: 'Dihentikan',
};

const BOOK_STATUS_TONE: Record<BookStatus, BadgeTone> = {
  want_to_read: 'neutral',
  reading: 'gold',
  completed: 'forest',
  paused: 'navy',
  abandoned: 'burgundy',
};

export function LibraryClient({ books, stats }: LibraryClientProps) {
  const router = useRouter();
  const { timer } = useStudyTimer();
  const [filter, setFilter] = React.useState<'all' | BookStatus>('all');
  const [modalOpen, setModalOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const filteredBooks = React.useMemo(
    () => (filter === 'all' ? books : books.filter((b) => b.status === filter)),
    [books, filter]
  );

  async function handleCreateBook(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const formData = new FormData(e.currentTarget);
    const res = await createBookAction(formData);
    setSubmitting(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Buku ditambahkan.' });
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

      {/* Statistik Membaca */}
      <div className="flex flex-col gap-4 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-6 sm:flex sm:flex-wrap sm:gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Koleksi Buku
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {stats.totalBooks}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Sedang Dibaca
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {stats.readingCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Buku Selesai
            </p>
            <p className="font-serif text-2xl font-semibold text-[var(--navy-900)] tabular-nums">
              {stats.completedCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
              Halaman & Durasi
            </p>
            <p className="font-serif text-xl font-semibold text-[var(--navy-900)] tabular-nums">
              {stats.totalPagesRead} hlm · {formatDurationMinutes(stats.totalReadingMinutes)}
            </p>
          </div>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Tambah Buku</span>
        </Button>
      </div>

      {/* Filter Status */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['all', 'Semua'],
            ['reading', 'Sedang Dibaca'],
            ['want_to_read', 'Ingin Dibaca'],
            ['completed', 'Selesai'],
            ['paused', 'Dijeda'],
            ['abandoned', 'Dihentikan'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-[2px] border px-3 py-1.5 text-xs font-medium cursor-pointer ${
              filter === key
                ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Rak Buku */}
      {filteredBooks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Rak buku masih kosong"
          description="Catat buku yang sedang Anda baca, daftar bacaan mendatang, kutipan penting, serta ulasan pribadi."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              Tambah Buku Pertama
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => {
            const pct =
              book.total_pages && book.total_pages > 0
                ? Math.min(100, Math.round((book.current_page / book.total_pages) * 100))
                : null;

            return (
              <Link
                key={book.id}
                href={`/library/${book.id}`}
                className="group flex gap-4 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 transition-colors hover:border-[var(--navy-900)]"
              >
                <div className="h-28 w-20 shrink-0 overflow-hidden rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                  {book.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={book.coverUrl}
                      alt={`Sampul ${book.title}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center">
                      <BookOpen className="h-5 w-5 text-[var(--ink-muted)]" strokeWidth={1.2} />
                      <span className="mt-1 line-clamp-2 font-serif text-[10px] text-[var(--ink-secondary)]">
                        {book.title}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={BOOK_STATUS_TONE[book.status]}>
                        {BOOK_STATUS_LABEL[book.status]}
                      </Badge>
                      {timer.status !== 'idle' &&
                      timer.kind === 'reading' &&
                      timer.bookId === book.id ? (
                        <Badge tone="navy">Timer Aktif</Badge>
                      ) : null}
                    </div>
                    <h2 className="mt-2 line-clamp-2 font-serif text-base font-semibold leading-snug text-[var(--navy-900)] group-hover:underline">
                      {book.title}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">
                      {book.author}
                    </p>
                  </div>

                  <div className="mt-3 space-y-1">
                    {pct !== null ? (
                      <>
                        <div className="flex justify-between font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                          <span>
                            {book.current_page}/{book.total_pages} hlm
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1 w-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full bg-[var(--navy-900)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <p className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                        Halaman {book.current_page}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Buku */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Buku ke Pustaka">
        <form onSubmit={handleCreateBook} className="space-y-4">
          <Field label="Judul Buku" htmlFor="book-title" required>
            <Input id="book-title" name="title" required placeholder="Contoh: Thinking, Fast and Slow" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Penulis" htmlFor="book-author" required>
              <Input id="book-author" name="author" required placeholder="Daniel Kahneman" />
            </Field>
            <Field label="Kategori / Genre" htmlFor="book-cat">
              <Input id="book-cat" name="category" placeholder="Psikologi, Sejarah, Filsafat" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Status" htmlFor="book-status">
              <Select id="book-status" name="status" defaultValue="want_to_read">
                <option value="want_to_read">Ingin Dibaca</option>
                <option value="reading">Sedang Dibaca</option>
                <option value="completed">Selesai</option>
                <option value="paused">Dijeda</option>
              </Select>
            </Field>
            <Field label="Total Halaman" htmlFor="book-total">
              <Input id="book-total" name="total_pages" type="number" min={1} />
            </Field>
            <Field label="Halaman Saat Ini" htmlFor="book-curr">
              <Input id="book-curr" name="current_page" type="number" min={0} defaultValue={0} />
            </Field>
          </div>
          <Field label="Deskripsi Singkat" htmlFor="book-desc">
            <Textarea id="book-desc" name="description" />
          </Field>
          <Field
            label="Sampul Buku (Opsional)"
            htmlFor="book-cover"
            hint="Format JPG, PNG, atau WEBP maksimal 3 MB. Disimpan secara privat di Supabase Storage."
          >
            <Input id="book-cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="py-1.5" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Buku
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
