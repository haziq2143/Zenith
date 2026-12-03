'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, FileText, Lightbulb, Link2, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EditorialPanel } from '@/components/ui/card';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import type {
  KnowledgeNoteCategory,
  LearningJournalLinkStatus,
  LearningSubject,
} from '@/types/database';
import { KNOWLEDGE_CATEGORY_OPTIONS } from '@/modules/journal/constants';
import { createKnowledgeNoteAction } from '@/modules/journal/actions';
import type { LearningJournalLinkWithSubject } from '../service';
import {
  createLearningJournalLinkAction,
  deleteLearningJournalLinkAction,
  updateLearningJournalLinkStatusAction,
} from '../actions';

interface JournalLinksSectionProps {
  links: LearningJournalLinkWithSubject[];
  subjects: Pick<LearningSubject, 'id' | 'name'>[];
  lockedSubjectId?: string;
}

const LINK_STATUS_LABEL: Record<LearningJournalLinkStatus, string> = {
  to_study: 'Belum Dipelajari',
  studying: 'Sedang Dipelajari',
  completed: 'Selesai',
};

const LINK_STATUS_TONE: Record<LearningJournalLinkStatus, BadgeTone> = {
  to_study: 'neutral',
  studying: 'gold',
  completed: 'forest',
};

function extractDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function JournalLinksSection({
  links,
  subjects,
  lockedSubjectId,
}: JournalLinksSectionProps) {
  const router = useRouter();
  const [subjectFilter, setSubjectFilter] = React.useState<string>(
    lockedSubjectId ?? 'all'
  );
  const [statusFilter, setStatusFilter] = React.useState<
    'all' | LearningJournalLinkStatus
  >('all');

  // Inline quick-add form
  const [formSubjectId, setFormSubjectId] = React.useState<string>(
    lockedSubjectId ?? subjects[0]?.id ?? ''
  );
  const [urlInput, setUrlInput] = React.useState('');
  const [titleInput, setTitleInput] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [deleteTarget, setDeleteTarget] =
    React.useState<LearningJournalLinkWithSubject | null>(null);
  const [noteTarget, setNoteTarget] =
    React.useState<LearningJournalLinkWithSubject | null>(null);
  const [noteTitle, setNoteTitle] = React.useState('');
  const [noteCategory, setNoteCategory] = React.useState<KnowledgeNoteCategory>('artikel');
  const [noteContent, setNoteContent] = React.useState('');
  const [markDoneOnSave, setMarkDoneOnSave] = React.useState(true);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const effectiveSubjectFilter = lockedSubjectId ?? subjectFilter;

  const subjectCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const l of links) {
      map.set(l.subject_id, (map.get(l.subject_id) ?? 0) + 1);
    }
    return map;
  }, [links]);

  const filteredLinks = React.useMemo(() => {
    return links.filter((l) => {
      if (effectiveSubjectFilter !== 'all' && l.subject_id !== effectiveSubjectFilter) {
        return false;
      }
      if (statusFilter !== 'all' && l.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [links, effectiveSubjectFilter, statusFilter]);

  async function handleAddLink(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const targetSubjectId =
      lockedSubjectId ??
      (effectiveSubjectFilter !== 'all' ? effectiveSubjectFilter : formSubjectId);

    const res = await createLearningJournalLinkAction({
      subject_id: targetSubjectId,
      url: urlInput,
      title: titleInput || null,
      status: 'to_study',
    });

    setSubmitting(false);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setUrlInput('');
    setTitleInput('');
    setFeedback({
      type: 'success',
      text: res.message ?? 'Link jurnal ditambahkan.',
    });
    router.refresh();
  }

  async function handleStatusChange(
    link: LearningJournalLinkWithSubject,
    nextStatus: LearningJournalLinkStatus
  ) {
    const res = await updateLearningJournalLinkStatusAction({
      linkId: link.id,
      subjectId: link.subject_id,
      status: nextStatus,
    });
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setSubmitting(true);
    const res = await deleteLearningJournalLinkAction(
      deleteTarget.id,
      deleteTarget.subject_id
    );
    setSubmitting(false);
    setDeleteTarget(null);
    if (!res.success) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }
    router.refresh();
  }

  function openSynthesizeModal(link: LearningJournalLinkWithSubject) {
    setNoteTarget(link);
    setNoteTitle(link.title?.trim() || `Ringkasan · ${extractDomain(link.url)}`);
    setNoteCategory('artikel');
    setNoteContent('');
    setMarkDoneOnSave(link.status !== 'completed');
  }

  async function handleSaveSynthesizedNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTarget) return;
    setSubmitting(true);
    setFeedback(null);

    const res = await createKnowledgeNoteAction({
      title: noteTitle,
      category: noteCategory,
      subject_id: noteTarget.subject_id,
      source_reference: extractDomain(noteTarget.url),
      source_url: noteTarget.url,
      content_markdown: noteContent,
    });

    if (!res.success) {
      setSubmitting(false);
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    if (markDoneOnSave && noteTarget.status !== 'completed') {
      await updateLearningJournalLinkStatusAction({
        linkId: noteTarget.id,
        subjectId: noteTarget.subject_id,
        status: 'completed',
      });
    }

    setSubmitting(false);
    setNoteTarget(null);
    setFeedback({
      type: 'success',
      text: 'Intisari berhasil disimpan ke Catatan Pembelajaran.',
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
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

      {/* Form Tambah Cepat Link Jurnal */}
      <EditorialPanel
        eyebrow="Antrean Bacaan Akademik"
        title="Tambah Link Jurnal / Paper"
        subtitle="Tempel tautan jurnal atau makalah ilmiah yang ingin dipelajari sesuai bidangnya."
      >
        <form onSubmit={handleAddLink} className="grid gap-3 sm:grid-cols-12">
          {!lockedSubjectId ? (
            <div className="sm:col-span-3">
              <label htmlFor="jl-subj" className="sr-only">
                Bidang
              </label>
              <Select
                id="jl-subj"
                value={
                  effectiveSubjectFilter !== 'all'
                    ? effectiveSubjectFilter
                    : formSubjectId
                }
                onChange={(e) => {
                  setFormSubjectId(e.target.value);
                  if (subjectFilter !== 'all') {
                    setSubjectFilter(e.target.value);
                  }
                }}
                required
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className={lockedSubjectId ? 'sm:col-span-6' : 'sm:col-span-5'}>
            <label htmlFor="jl-url" className="sr-only">
              Link Jurnal
            </label>
            <Input
              id="jl-url"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://arxiv.org/abs/... atau link DOI/jurnal"
              required
            />
          </div>

          <div className={lockedSubjectId ? 'sm:col-span-4' : 'sm:col-span-2'}>
            <label htmlFor="jl-title" className="sr-only">
              Judul Singkat (Opsional)
            </label>
            <Input
              id="jl-title"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Judul (opsional)"
            />
          </div>

          <div className="sm:col-span-2">
            <Button
              type="submit"
              loading={submitting}
              className="w-full"
              disabled={subjects.length === 0}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Simpan</span>
            </Button>
          </div>
        </form>
      </EditorialPanel>

      {/* Filter Bidang & Status */}
      <div className="space-y-3 border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4">
        {!lockedSubjectId ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                subjectFilter === 'all'
                  ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
              }`}
            >
              Semua Bidang ({links.length})
            </button>
            {subjects.map((s) => {
              const count = subjectCounts.get(s.id) ?? 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubjectFilter(s.id)}
                  className={`rounded-[2px] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    subjectFilter === s.id
                      ? 'border-[var(--navy-900)] bg-[var(--navy-900)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {s.name}
                  {count > 0 ? (
                    <span className="ml-1 font-mono text-[11px] opacity-80">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'Semua Status'],
              ['to_study', 'Belum Dipelajari'],
              ['studying', 'Sedang Dipelajari'],
              ['completed', 'Selesai'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`rounded-[2px] border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                statusFilter === val
                  ? 'border-[var(--gold-600)] bg-[var(--gold-100)] text-[var(--gold-700)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Link Jurnal */}
      <EditorialPanel
        eyebrow="Daftar Jurnal"
        title={`Tautan Jurnal (${filteredLinks.length})`}
      >
        {filteredLinks.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Belum ada link jurnal di daftar ini"
            description="Tempel link paper atau jurnal ilmiah di formulir atas untuk menyusun antrean belajar per bidang."
          />
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)]">
            {filteredLinks.map((link) => {
              const isDone = link.status === 'completed';
              return (
                <li
                  key={link.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      aria-label={isDone ? 'Tandai belum dipelajari' : 'Tandai selesai dipelajari'}
                      onClick={() =>
                        handleStatusChange(link, isDone ? 'to_study' : 'completed')
                      }
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer ${
                        isDone
                          ? 'border-[var(--forest-700)] bg-[var(--forest-700)] text-white'
                          : 'border-[var(--border-strong)] bg-[var(--bg-paper)] hover:border-[var(--navy-900)]'
                      }`}
                    >
                      {isDone ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                    </button>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!lockedSubjectId ? (
                          <Badge tone="navy">{link.subjectName}</Badge>
                        ) : null}
                        <Badge tone={LINK_STATUS_TONE[link.status]}>
                          {LINK_STATUS_LABEL[link.status]}
                        </Badge>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]">
                          <Link2 className="h-3 w-3" strokeWidth={1.5} />
                          {extractDomain(link.url)}
                        </span>
                      </div>

                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex max-w-full items-center gap-1.5 text-sm font-medium hover:underline ${
                          isDone
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--navy-900)]'
                        }`}
                      >
                        <span className="truncate">
                          {link.title?.trim() || link.url}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                      </a>

                      {link.title ? (
                        <p className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                          {link.url}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-center shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openSynthesizeModal(link)}
                      title="Buat Catatan Pembelajaran dari jurnal ini"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--gold-700)]" strokeWidth={1.5} />
                      <span>Catat Intisari</span>
                    </Button>
                    <Select
                      aria-label="Ubah status jurnal"
                      value={link.status}
                      onChange={(e) =>
                        handleStatusChange(
                          link,
                          e.target.value as LearningJournalLinkStatus
                        )
                      }
                      className="h-7 w-auto px-2 py-0 text-xs"
                    >
                      <option value="to_study">Belum Dipelajari</option>
                      <option value="studying">Sedang Dipelajari</option>
                      <option value="completed">Selesai</option>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Hapus link jurnal"
                      onClick={() => setDeleteTarget(link)}
                    >
                      <Trash2
                        className="h-3.5 w-3.5 text-[var(--burgundy-700)]"
                        strokeWidth={1.5}
                      />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </EditorialPanel>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Link Jurnal?"
        description={`Tautan "${deleteTarget?.title || deleteTarget?.url || ''}" akan dihapus dari daftar bacaan Anda.`}
        loading={submitting}
      />

      {/* Modal 1-Klik Link Jurnal -> Catatan Pembelajaran */}
      <Modal
        open={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        title="Catat Intisari Jurnal"
        subtitle={
          noteTarget
            ? `Bidang: ${noteTarget.subjectName} · Sumber: ${extractDomain(noteTarget.url)}`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveSynthesizedNote} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Field label="Judul Catatan" htmlFor="syn-title" required>
                <Input
                  id="syn-title"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  required
                />
              </Field>
            </div>
            <Field label="Kategori" htmlFor="syn-cat">
              <Select
                id="syn-cat"
                value={noteCategory}
                onChange={(e) =>
                  setNoteCategory(e.target.value as KnowledgeNoteCategory)
                }
              >
                {KNOWLEDGE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Intisari & Poin Penting (Markdown)" htmlFor="syn-body" required>
            <Textarea
              id="syn-body"
              rows={7}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Tuliskan temuan utama, metode, atau gagasan kunci dari jurnal ini..."
              required
            />
          </Field>

          <label className="flex items-center gap-2 text-xs text-[var(--ink-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={markDoneOnSave}
              onChange={(e) => setMarkDoneOnSave(e.target.checked)}
              className="h-4 w-4 accent-[var(--navy-900)]"
            />
            <span>Sekaligus tandai link jurnal ini sebagai Selesai dipelajari</span>
          </label>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNoteTarget(null)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Simpan ke Catatan Pembelajaran
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
