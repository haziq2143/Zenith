'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Edit3,
  ExternalLink,
  FolderPlus,
  Lightbulb,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { formatShortDate } from '@/lib/dates/timezone';
import type {
  Book,
  KnowledgeNoteCategory,
  LearningSubject,
} from '@/types/database';
import {
  KNOWLEDGE_CATEGORY_OPTIONS,
  getKnowledgeCategoryMeta,
} from '../constants';
import { EditorialMarkdown } from '../markdown';
import type { KnowledgeNoteWithMeta } from '../service';
import {
  createKnowledgeNoteAction,
  deleteKnowledgeNoteAction,
  updateKnowledgeNoteAction,
} from '../actions';
import { createLearningSubjectAction } from '@/modules/learning/actions';

interface LearningNotesSectionProps {
  notes: KnowledgeNoteWithMeta[];
  subjects: Pick<LearningSubject, 'id' | 'name'>[];
  books?: Pick<Book, 'id' | 'title'>[];
  lockedSubjectId?: string;
  allowAddSubject?: boolean;
}

export function LearningNotesSection({
  notes,
  subjects,
  books = [],
  lockedSubjectId,
  allowAddSubject = true,
}: LearningNotesSectionProps) {
  const router = useRouter();
  const [subjectFilter, setSubjectFilter] = React.useState<string>(
    lockedSubjectId ?? 'all'
  );
  const [categoryFilter, setCategoryFilter] = React.useState<
    'all' | KnowledgeNoteCategory
  >('all');
  const [searchQuery, setSearchQuery] = React.useState('');

  const [noteModalOpen, setNoteModalOpen] = React.useState(false);
  const [editingNote, setEditingNote] =
    React.useState<KnowledgeNoteWithMeta | null>(null);
  const [subjectModalOpen, setSubjectModalOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] =
    React.useState<KnowledgeNoteWithMeta | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Form catatan pembelajaran
  const [editorMode, setEditorMode] = React.useState<'write' | 'preview'>(
    'write'
  );
  const [title, setTitle] = React.useState('');
  const [category, setCategory] =
    React.useState<KnowledgeNoteCategory>('belajar');
  const [subjectId, setSubjectId] = React.useState(
    lockedSubjectId ?? ''
  );
  const [bookId, setBookId] = React.useState('');
  const [sourceRef, setSourceRef] = React.useState('');
  const [sourceUrl, setSourceUrl] = React.useState('');
  const [content, setContent] = React.useState('');

  // Form tambah bidang baru (misal: Hukum)
  const [newSubjName, setNewSubjName] = React.useState('');
  const [newSubjDesc, setNewSubjDesc] = React.useState('');

  const effectiveSubjectFilter = lockedSubjectId ?? subjectFilter;

  const subjectCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const n of notes) {
      if (!n.subject_id) continue;
      map.set(n.subject_id, (map.get(n.subject_id) ?? 0) + 1);
    }
    return map;
  }, [notes]);

  const categoryCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const n of notes) {
      if (effectiveSubjectFilter !== 'all' && n.subject_id !== effectiveSubjectFilter) {
        continue;
      }
      const cat = n.category || 'belajar';
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return map;
  }, [notes, effectiveSubjectFilter]);

  const filteredNotes = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (effectiveSubjectFilter === 'none' && n.subject_id !== null) return false;
      if (
        effectiveSubjectFilter !== 'all' &&
        effectiveSubjectFilter !== 'none' &&
        n.subject_id !== effectiveSubjectFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'all' && (n.category || 'belajar') !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${n.title} ${n.content_markdown} ${n.source_reference ?? ''} ${n.subjectName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notes, effectiveSubjectFilter, categoryFilter, searchQuery]);

  function openCreateModal() {
    setEditingNote(null);
    setTitle('');
    setCategory(categoryFilter === 'all' ? 'belajar' : categoryFilter);
    setSubjectId(
      lockedSubjectId ??
        (effectiveSubjectFilter !== 'all' && effectiveSubjectFilter !== 'none'
          ? effectiveSubjectFilter
          : '')
    );
    setBookId('');
    setSourceRef('');
    setSourceUrl('');
    setContent('');
    setEditorMode('write');
    setNoteModalOpen(true);
  }

  function openEditModal(note: KnowledgeNoteWithMeta) {
    setEditingNote(note);
    setTitle(note.title);
    setCategory(note.category || 'belajar');
    setSubjectId(note.subject_id ?? '');
    setBookId(note.book_id ?? '');
    setSourceRef(note.source_reference ?? '');
    setSourceUrl(note.source_url ?? '');
    setContent(note.content_markdown);
    setEditorMode('write');
    setNoteModalOpen(true);
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const payload = {
      title,
      category,
      subject_id: subjectId || null,
      book_id: bookId || null,
      source_reference: sourceRef || null,
      source_url: sourceUrl || null,
      content_markdown: content,
    };

    const res = editingNote
      ? await updateKnowledgeNoteAction(editingNote.id, payload)
      : await createKnowledgeNoteAction(payload);

    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setNoteModalOpen(false);
    setFeedback({
      type: 'success',
      text: res.message ?? 'Catatan pembelajaran tersimpan.',
    });
    router.refresh();
  }

  async function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await createLearningSubjectAction({
      name: newSubjName,
      description: newSubjDesc || null,
    });
    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    setNewSubjName('');
    setNewSubjDesc('');
    setSubjectModalOpen(false);
    setSubjectFilter(res.data.id);
    setFeedback({
      type: 'success',
      text: `Bidang "${res.data.name}" ditambahkan.`,
    });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res = await deleteKnowledgeNoteAction(deleteTarget.id);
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

      {/* Section Bidang Ilmu (Sesuai PRD + Bidang Tambahan) */}
      {!lockedSubjectId ? (
        <EditorialPanel
          eyebrow="Taksonomi Pengetahuan"
          title="Bidang Pembelajaran"
          subtitle="Pilih bidang untuk memfokuskan catatan (Teknologi, Ekonomi, Filsafat, Hukum, dll.)."
          action={
            <div className="flex flex-wrap items-center gap-2">
              {allowAddSubject ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSubjectModalOpen(true)}
                >
                  <FolderPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Bidang Baru</span>
                </Button>
              ) : null}
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Catatan Pembelajaran</span>
              </Button>
            </div>
          }
        >
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`rounded-[2px] border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                subjectFilter === 'all'
                  ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Semua Bidang ({notes.length})
            </button>
            {subjects.map((subj) => {
              const count = subjectCounts.get(subj.id) ?? 0;
              const active = subjectFilter === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setSubjectFilter(subj.id)}
                  className={`rounded-[2px] border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    active
                      ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {subj.name}
                  {count > 0 ? (
                    <span className="ml-1.5 font-mono text-[11px] opacity-80">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </EditorialPanel>
      ) : null}

      {/* Filter Kategori & Pencarian */}
      <div className="flex flex-col gap-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
              categoryFilter === 'all'
                ? 'border-[var(--gold-600)] bg-[var(--gold-100)] text-[var(--gold-700)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
            }`}
          >
            Semua Kategori
          </button>
          {KNOWLEDGE_CATEGORY_OPTIONS.map((opt) => {
            const count = categoryCounts.get(opt.value) ?? 0;
            const active = categoryFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategoryFilter(opt.value)}
                className={`rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  active
                    ? 'border-[var(--gold-600)] bg-[var(--gold-100)] text-[var(--gold-700)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
                }`}
              >
                {opt.label}
                {count > 0 ? (
                  <span className="ml-1 font-mono text-[10px] opacity-80">
                    ({count})
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--ink-muted)]"
              strokeWidth={1.5}
            />
            <Input
              aria-label="Cari catatan pembelajaran"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau isi..."
              className="h-8 pl-8 text-xs"
            />
          </div>
          {lockedSubjectId ? (
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Catat</span>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Daftar Catatan Pembelajaran */}
      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="Belum ada catatan pembelajaran di filter ini"
          description="Simpan intisari saat belajar, rangkuman artikel, catatan buku, atau konsep penting berdasarkan bidang dan kategori."
          action={
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Tambah Catatan Pembelajaran</span>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredNotes.map((note) => {
            const catMeta = getKnowledgeCategoryMeta(note.category);
            return (
              <article
                key={note.id}
                className="flex flex-col justify-between rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-5 shadow-[0_1px_2px_rgba(20,33,61,0.03)] space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={catMeta.tone}>{catMeta.label}</Badge>
                      {note.subjectName ? (
                        <Badge tone="navy">{note.subjectName}</Badge>
                      ) : null}
                      {note.bookTitle ? (
                        <Badge tone="neutral">
                          <BookOpen className="h-3 w-3" strokeWidth={1.5} />
                          {note.bookTitle}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${note.title}`}
                        onClick={() => openEditModal(note)}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--navy-900)] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${note.title}`}
                        onClick={() => setDeleteTarget(note)}
                        className="p-1 text-[var(--ink-muted)] hover:text-[var(--burgundy-700)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-serif text-lg font-semibold leading-snug text-[var(--navy-900)]">
                    {note.title}
                  </h3>

                  {(note.source_reference || note.source_url) ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--gold-700)]">
                      {note.source_reference ? (
                        <span>Sumber: {note.source_reference}</span>
                      ) : null}
                      {note.source_url ? (
                        <a
                          href={note.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 underline hover:text-[var(--navy-900)]"
                        >
                          <span>Buka Tautan</span>
                          <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="border-t border-[var(--border-hairline)] pt-2.5">
                    <EditorialMarkdown content={note.content_markdown} />
                  </div>
                </div>

                <footer className="border-t border-[var(--border-hairline)] pt-2.5 text-[11px] font-mono text-[var(--ink-muted)] tabular-nums">
                  Diperbarui {formatShortDate(note.updated_at.slice(0, 10))}
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah/Edit Catatan Pembelajaran */}
      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title={
          editingNote
            ? 'Edit Catatan Pembelajaran'
            : 'Tambah Catatan Pembelajaran'
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveNote} className="space-y-4">
          <Field label="Judul Catatan" htmlFor="ln-title" required>
            <Input
              id="ln-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Arsitektur Transformer & Attention Mechanism"
              required
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kategori" htmlFor="ln-cat" required>
              <Select
                id="ln-cat"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as KnowledgeNoteCategory)
                }
              >
                {KNOWLEDGE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Bidang Ilmu" htmlFor="ln-subj">
              <Select
                id="ln-subj"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                disabled={Boolean(lockedSubjectId)}
              >
                <option value="">Umum / Lintas Bidang</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sumber / Referensi (Opsional)" htmlFor="ln-src">
              <Input
                id="ln-src"
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                placeholder="Nama artikel, kuliah, atau penulis"
              />
            </Field>
            <Field label="URL Tautan (Opsional)" htmlFor="ln-url">
              <Input
                id="ln-url"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
              />
            </Field>
          </div>

          {books.length > 0 ? (
            <Field label="Tautkan Buku (Opsional)" htmlFor="ln-book">
              <Select
                id="ln-book"
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
              >
                <option value="">Tidak ditautkan</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                Isi Catatan Pembelajaran (Markdown) *
              </span>
              <div className="inline-flex rounded-[2px] border border-[var(--border-hairline)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setEditorMode('write')}
                  className={`px-2 py-0.5 cursor-pointer ${
                    editorMode === 'write'
                      ? 'bg-[var(--navy-900)] text-white'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  Tulis
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode('preview')}
                  className={`px-2 py-0.5 cursor-pointer ${
                    editorMode === 'preview'
                      ? 'bg-[var(--navy-900)] text-white'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  Pratinjau
                </button>
              </div>
            </div>

            {editorMode === 'write' ? (
              <Textarea
                id="ln-body"
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis inti materi, ringkasan artikel, poin penting, atau pertanyaan lanjutan..."
                required
              />
            ) : (
              <div className="min-h-[180px] rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                {content.trim() ? (
                  <EditorialMarkdown content={content} />
                ) : (
                  <p className="text-xs text-[var(--ink-muted)]">
                    Belum ada teks untuk dipratinjau.
                  </p>
                )}
              </div>
            )}
          </div>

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

      {/* Modal Bidang Baru */}
      <Modal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        title="Tambah Bidang Pembelajaran"
      >
        <form onSubmit={handleCreateSubject} className="space-y-4">
          <Field label="Nama Bidang" htmlFor="ln-new-subj" required>
            <Input
              id="ln-new-subj"
              value={newSubjName}
              onChange={(e) => setNewSubjName(e.target.value)}
              placeholder="Contoh: Hukum, Arsitektur, Keuangan"
              required
            />
          </Field>
          <Field label="Deskripsi Singkat" htmlFor="ln-new-subj-desc">
            <Textarea
              id="ln-new-subj-desc"
              value={newSubjDesc}
              onChange={(e) => setNewSubjDesc(e.target.value)}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Catatan Pembelajaran?"
        description={`"${deleteTarget?.title ?? ''}" akan dihapus permanen.`}
        loading={submitting}
      />
    </div>
  );
}
