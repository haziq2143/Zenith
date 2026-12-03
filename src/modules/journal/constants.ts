import type { KnowledgeNoteCategory } from '@/types/database';
import type { BadgeTone } from '@/components/ui/badge';

export const KNOWLEDGE_CATEGORY_OPTIONS: Array<{
  value: KnowledgeNoteCategory;
  label: string;
  tone: BadgeTone;
}> = [
  { value: 'belajar', label: 'Belajar', tone: 'navy' },
  { value: 'artikel', label: 'Artikel', tone: 'gold' },
  { value: 'buku', label: 'Buku', tone: 'forest' },
  { value: 'video', label: 'Video / Kuliah', tone: 'burgundy' },
  { value: 'riset', label: 'Riset', tone: 'navy' },
  { value: 'praktik', label: 'Praktik', tone: 'forest' },
  { value: 'lainnya', label: 'Lainnya', tone: 'neutral' },
];

export const KNOWLEDGE_CATEGORY_MAP = new Map(
  KNOWLEDGE_CATEGORY_OPTIONS.map((opt) => [opt.value, opt])
);

export function getKnowledgeCategoryMeta(category: string | null | undefined) {
  return (
    KNOWLEDGE_CATEGORY_MAP.get((category as KnowledgeNoteCategory) ?? 'belajar') ?? {
      value: 'belajar' as KnowledgeNoteCategory,
      label: 'Belajar',
      tone: 'navy' as BadgeTone,
    }
  );
}
