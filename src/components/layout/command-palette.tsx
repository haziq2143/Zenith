'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  ExternalLink,
  Feather,
  FileText,
  GraduationCap,
  Lightbulb,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { PRIMARY_NAV_ITEMS, SETTINGS_NAV_ITEM } from './nav-items';
import type { GlobalSearchResultItem } from '@/app/api/search/route';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  learningSubjects: Array<{ id: string; name: string }>;
}

interface PaletteItem {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  external?: boolean;
  group: 'Navigasi' | 'Bidang Belajar' | 'Hasil Pencarian';
  iconKind:
    | 'nav'
    | 'subject'
    | 'book'
    | 'note'
    | 'journal'
    | 'link'
    | 'competition'
    | 'task';
}

export function CommandPalette({
  open,
  onClose,
  learningSubjects,
}: CommandPaletteProps) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState('');
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [remoteResults, setRemoteResults] = React.useState<GlobalSearchResultItem[]>([]);
  const [searching, setSearching] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const json = (await res.json()) as { results?: GlobalSearchResultItem[] };
          setRemoteResults(json.results ?? []);
        }
      } catch {
        // Abaikan jika request dibatalkan
      } finally {
        setSearching(false);
      }
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [query, open]);

  const items = React.useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const navList: PaletteItem[] = [...PRIMARY_NAV_ITEMS, SETTINGS_NAV_ITEM]
      .filter((n) => !q || `${n.label} ${n.eyebrow}`.toLowerCase().includes(q))
      .map((n) => ({
        id: `nav-${n.href}`,
        label: n.label,
        sublabel: n.eyebrow,
        href: n.href,
        group: 'Navigasi',
        iconKind: 'nav',
      }));

    const subjList: PaletteItem[] = learningSubjects
      .filter((s) => !q || s.name.toLowerCase().includes(q))
      .slice(0, q ? 10 : 5)
      .map((s) => ({
        id: `subj-${s.id}`,
        label: s.name,
        sublabel: 'Akademi Belajar · Bidang',
        href: `/learning/${s.id}`,
        group: 'Bidang Belajar',
        iconKind: 'subject',
      }));

    const remoteList: PaletteItem[] = remoteResults.map((r) => ({
      id: r.id,
      label: r.title,
      sublabel: r.subtitle,
      href: r.href,
      external: r.external,
      group: 'Hasil Pencarian',
      iconKind:
        r.kind === 'book'
          ? 'book'
          : r.kind === 'note'
          ? 'note'
          : r.kind === 'journal'
          ? 'journal'
          : r.kind === 'competition'
          ? 'competition'
          : r.kind === 'task'
          ? 'task'
          : 'link',
    }));

    return [...navList, ...subjList, ...remoteList];
  }, [query, learningSubjects, remoteResults]);

  function selectItem(item: PaletteItem) {
    onClose();
    setQuery('');
    if (item.external) {
      window.open(item.href, '_blank', 'noopener,noreferrer');
    } else {
      router.push(item.href);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        items.length === 0 ? 0 : (prev - 1 + items.length) % items.length
      );
      return;
    }
    if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      selectItem(items[activeIndex]);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--navy-950)]/45 px-4 pt-[12vh] backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Navigasi dan pencarian cepat"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl overflow-hidden rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-paper)] shadow-xl"
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border-hairline)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" strokeWidth={1.5} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              setActiveIndex(0);
              if (val.trim().length < 2) {
                setRemoteResults([]);
                setSearching(false);
              }
            }}
            placeholder="Ketik nama modul, bidang belajar, buku, catatan, atau link..."
            className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          {searching ? (
            <span className="text-[11px] text-[var(--ink-muted)]">Mencari...</span>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian cepat"
            className="rounded-[2px] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-[var(--ink-muted)]">
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {items.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded-[2px] px-3 py-2 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--bg-subtle)] text-[var(--navy-900)]'
                          : 'text-[var(--ink-primary)] hover:bg-[var(--bg-canvas)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-[var(--ink-muted)] shrink-0">
                          {item.iconKind === 'subject' ? (
                            <GraduationCap className="h-4 w-4" strokeWidth={1.5} />
                          ) : item.iconKind === 'book' ? (
                            <BookOpen className="h-4 w-4" strokeWidth={1.5} />
                          ) : item.iconKind === 'note' ? (
                            <Lightbulb className="h-4 w-4" strokeWidth={1.5} />
                          ) : item.iconKind === 'journal' ? (
                            <Feather className="h-4 w-4" strokeWidth={1.5} />
                          ) : item.iconKind === 'link' ? (
                            <FileText className="h-4 w-4" strokeWidth={1.5} />
                          ) : item.iconKind === 'competition' ? (
                            <Trophy className="h-4 w-4" strokeWidth={1.5} />
                          ) : item.iconKind === 'task' ? (
                            <ClipboardList className="h-4 w-4" strokeWidth={1.5} />
                          ) : (
                            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{item.label}</p>
                          <p className="truncate text-[11px] text-[var(--ink-muted)]">
                            {item.sublabel}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] uppercase tracking-wider text-[var(--gold-700)]">
                        {item.external ? (
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                        ) : (
                          item.group
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-[11px] text-[var(--ink-muted)]">
          <span>Gunakan ↑ ↓ untuk memilih, Enter untuk membuka</span>
          <span className="font-mono">Esc</span>
        </div>
      </div>
    </div>
  );
}
