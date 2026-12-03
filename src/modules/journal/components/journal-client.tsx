'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Edit3, Feather, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { formatShortDate } from '@/lib/dates/timezone';
import type {
  Book,
  JournalEntryType,
  LearningSubject,
  Tag,
} from '@/types/database';
import { EditorialMarkdown } from '../markdown';
import { LearningNotesSection } from './learning-notes-section';
import type { JournalEntryWithMeta, KnowledgeNoteWithMeta } from '../service';
import {
  createJournalEntryAction,
  deleteJournalEntryAction,
  toggleJournalArchiveAction,
  updateJournalEntryAction,
} from '../actions';

interface JournalClientProps {
  todayStr: string;
  entries: JournalEntryWithMeta[];
  knowledgeNotes: KnowledgeNoteWithMeta[];
  tags: Tag[];
  subjects: Pick<LearningSubject, 'id' | 'name'>[];
  books: Pick<Book, 'id' | 'title'>[];
}

const ENTRY_TYPE_LABEL: Record<JournalEntryType, string> = {
  daily_reflection: 'Refleksi Harian',
  knowledge_note: 'Catatan Pengetahuan',
  idea: 'Ide & Gagasan',
  learning_note: 'Catatan Belajar',
  free_writing: 'Menulis Bebas',
};

export function JournalClient({
  todayStr,
  entries,
  knowledgeNotes,
  tags,
  subjects,
  books,
}: JournalClientProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<'entries' | 'knowledge' | 'archived'>('entries');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<'all' | JournalEntryType>('all');
  const [tagFilter, setTagFilter] = React.useState<string>('all');

  const [entryModalOpen, setEntryModalOpen] = React.useState(false);
  const [editingEntry, setEditingEntry] = React.useState<JournalEntryWithMeta | null>(null);
  const [selectedEntry, setSelectedEntry] = React.useState<JournalEntryWithMeta | null>(
    entries.find((e) => !e.is_archived) ?? null
  );
  const [deleteTarget, setDeleteTarget] = React.useState<{
    kind: 'entry';
    id: string;
    title: string;
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Entry form
  const [editorMode, setEditorMode] = React.useState<'write' | 'preview'>('write');
  const [entryType, setEntryType] = React.useState<JournalEntryType>('daily_reflection');
  const [entryTitle, setEntryTitle] = React.useState('');
  const [entryDate, setEntryDate] = React.useState(todayStr);
  const [entryContent, setEntryContent] = React.useState('');
  const [entryTags, setEntryTags] = React.useState('');
  const [entrySubjectId, setEntrySubjectId] = React.useState('');
  const [entryBookId, setEntryBookId] = React.useState('');

  const filteredEntries = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (tab === 'archived' && !e.is_archived) return false;
      if (tab === 'entries' && e.is_archived) return false;
      if (typeFilter !== 'all' && e.entry_type !== typeFilter) return false;
      if (tagFilter !== 'all' && !e.tags.some((t) => t.id === tagFilter)) return false;
      if (q) {
        const hay = `${e.title} ${e.content_markdown} ${e.tags.map((t) => t.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, tab, typeFilter, tagFilter, searchQuery]);

  function openCreateEntry() {
    setEditingEntry(null);
    setEntryType('daily_reflection');
    setEntryTitle('');
    setEntryDate(todayStr);
    setEntryContent('');
    setEntryTags('');
    setEntrySubjectId('');
    setEntryBookId('');
    setEditorMode('write');
    setEntryModalOpen(true);
  }

  function openEditEntry(entry: JournalEntryWithMeta) {
    setEditingEntry(entry);
    setEntryType(entry.entry_type);
    setEntryTitle(entry.title);
    setEntryDate(entry.entry_date);
    setEntryContent(entry.content_markdown);
    setEntryTags(entry.tags.map((t) => t.name).join(', '));
    setEntrySubjectId(entry.subject_id ?? '');
    setEntryBookId(entry.book_id ?? '');
    setEditorMode('write');
    setEntryModalOpen(true);
  }

  async function handleSubmitEntry(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const parsedTags = entryTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      entry_type: entryType,
      title: entryTitle,
      content_markdown: entryContent,
      entry_date: entryDate,
      subject_id: entrySubjectId || null,
      book_id: entryBookId || null,
      tags: parsedTags,
    };

    const res = editingEntry
      ? await updateJournalEntryAction(editingEntry.id, payload)
      : await createJournalEntryAction(payload);

    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setEntryModalOpen(false);
    setFeedback({ type: 'success', text: res.message ?? 'Entri jurnal tersimpan.' });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res = await deleteJournalEntryAction(deleteTarget.id);
    setSubmitting(false);
    if (selectedEntry?.id === deleteTarget.id) {
      setSelectedEntry(null);
    }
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

      {/* Toolbar Pencarian & Filter */}
      <div className="flex flex-col gap-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-[2px] border border-[var(--border-strong)] p-0.5">
            {(
              [
                ['entries', 'Jurnal & Refleksi'],
                ['knowledge', `Catatan Pembelajaran (${knowledgeNotes.length})`],
                ['archived', 'Arsip'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1 text-xs font-medium cursor-pointer ${
                  tab === key
                    ? 'bg-[var(--navy-900)] text-white'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={openCreateEntry}>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Tulis Jurnal</span>
            </Button>
          </div>
        </div>

        {tab !== 'knowledge' ? (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--ink-muted)]"
                strokeWidth={1.5}
              />
              <Input
                aria-label="Cari kata kunci"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul, isi, atau tag..."
                className="pl-8 text-xs"
              />
            </div>

            <Select
              aria-label="Filter tipe tulisan"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | JournalEntryType)}
              className="text-xs"
            >
              <option value="all">Semua Tipe Tulisan</option>
              {Object.entries(ENTRY_TYPE_LABEL).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter tag"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="text-xs"
            >
              <option value="all">Semua Tag</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  #{t.name}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
      </div>

      {tab === 'knowledge' ? (
        <LearningNotesSection
          notes={knowledgeNotes}
          subjects={subjects}
          books={books}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Daftar Entri */}
          <div className="lg:col-span-5">
            <EditorialPanel eyebrow="Daftar Tulisan" title={`Entri (${filteredEntries.length})`}>
              {filteredEntries.length === 0 ? (
                <EmptyState
                  icon={Feather}
                  title="Belum ada entri jurnal"
                  description="Tulis refleksi harian, gagasan, atau catatan bebas dengan dukungan Markdown."
                  action={
                    <Button size="sm" onClick={openCreateEntry}>
                      Tulis Entri Pertama
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {filteredEntries.map((entry) => {
                    const active = selectedEntry?.id === entry.id;
                    return (
                      <li key={entry.id} className="py-3 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => setSelectedEntry(entry)}
                          className={`w-full rounded-[2px] p-2.5 text-left transition-colors cursor-pointer ${
                            active ? 'bg-[var(--bg-subtle)]' : 'hover:bg-[var(--bg-canvas)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge tone="navy">{ENTRY_TYPE_LABEL[entry.entry_type]}</Badge>
                            <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                              {formatShortDate(entry.entry_date)}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-serif text-base font-semibold text-[var(--navy-900)]">
                            {entry.title}
                          </h3>
                          {entry.tags.length > 0 ? (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {entry.tags.map((t) => (
                                <span
                                  key={t.id}
                                  className="text-[11px] text-[var(--gold-700)]"
                                >
                                  #{t.name}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </EditorialPanel>
          </div>

          {/* Pembaca Editorial */}
          <div className="lg:col-span-7">
            {selectedEntry ? (
              <EditorialPanel
                eyebrow={ENTRY_TYPE_LABEL[selectedEntry.entry_type]}
                title={selectedEntry.title}
                subtitle={`Ditulis ${formatShortDate(selectedEntry.entry_date)}${
                  selectedEntry.subjectName ? ` · ${selectedEntry.subjectName}` : ''
                }${selectedEntry.bookTitle ? ` · ${selectedEntry.bookTitle}` : ''}`}
                action={
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Edit entri"
                      onClick={() => openEditEntry(selectedEntry)}
                    >
                      <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={selectedEntry.is_archived ? 'Pulihkan dari arsip' : 'Arsipkan'}
                      onClick={async () => {
                        await toggleJournalArchiveAction(
                          selectedEntry.id,
                          !selectedEntry.is_archived
                        );
                        router.refresh();
                      }}
                    >
                      <Archive className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Hapus entri"
                      onClick={() =>
                        setDeleteTarget({
                          kind: 'entry',
                          id: selectedEntry.id,
                          title: selectedEntry.title,
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[var(--burgundy-700)]" strokeWidth={1.5} />
                    </Button>
                  </div>
                }
              >
                <div className="max-w-[65ch]">
                  <EditorialMarkdown content={selectedEntry.content_markdown} />
                </div>
                {selectedEntry.tags.length > 0 ? (
                  <div className="mt-6 flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)] pt-4">
                    {selectedEntry.tags.map((t) => (
                      <Badge key={t.id} tone="gold">
                        #{t.name}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </EditorialPanel>
            ) : (
              <EmptyState
                icon={Feather}
                title="Pilih entri untuk dibaca"
                description="Klik salah satu tulisan di sebelah kiri atau buat entri baru."
              />
            )}
          </div>
        </div>
      )}

      {/* Modal Tulis/Edit Entri Jurnal */}
      <Modal
        open={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title={editingEntry ? 'Edit Entri Jurnal' : 'Tulis Entri Jurnal'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmitEntry} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tipe Entri" htmlFor="j-type">
              <Select
                id="j-type"
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as JournalEntryType)}
              >
                {Object.entries(ENTRY_TYPE_LABEL).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tanggal" htmlFor="j-date" required>
              <Input
                id="j-date"
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Tag (pisahkan koma)" htmlFor="j-tags">
              <Input
                id="j-tags"
                value={entryTags}
                onChange={(e) => setEntryTags(e.target.value)}
                placeholder="refleksi, epistemologi"
              />
            </Field>
          </div>

          <Field label="Judul" htmlFor="j-title" required>
            <Input
              id="j-title"
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              placeholder="Judul tulisan atau gagasan..."
              required
            />
          </Field>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                Isi Tulisan (Markdown) *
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
                id="j-content"
                rows={10}
                value={entryContent}
                onChange={(e) => setEntryContent(e.target.value)}
                placeholder="Mendukung # Judul, **tebal**, *miring*, > kutipan, dan daftar - item..."
                required
              />
            ) : (
              <div className="min-h-[220px] rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                {entryContent.trim() ? (
                  <EditorialMarkdown content={entryContent} />
                ) : (
                  <p className="text-xs text-[var(--ink-muted)]">Belum ada teks untuk dipratinjau.</p>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tautkan Bidang Belajar (Opsional)" htmlFor="j-subj">
              <Select
                id="j-subj"
                value={entrySubjectId}
                onChange={(e) => setEntrySubjectId(e.target.value)}
              >
                <option value="">Tidak ditautkan</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tautkan Buku (Opsional)" htmlFor="j-book">
              <Select
                id="j-book"
                value={entryBookId}
                onChange={(e) => setEntryBookId(e.target.value)}
              >
                <option value="">Tidak ditautkan</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEntryModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan Tulisan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Tulisan?"
        description={`"${deleteTarget?.title ?? ''}" akan dihapus permanen.`}
        loading={submitting}
      />
    </div>
  );
}
