import * as React from 'react';

export type BadgeTone = 'neutral' | 'navy' | 'gold' | 'forest' | 'burgundy';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]',
  navy: 'border-[var(--navy-900)]/20 bg-[var(--navy-900)]/5 text-[var(--navy-900)]',
  gold: 'border-[var(--gold-600)]/30 bg-[var(--gold-100)] text-[var(--gold-700)]',
  forest: 'border-[var(--forest-700)]/25 bg-[var(--forest-100)] text-[var(--forest-700)]',
  burgundy: 'border-[var(--burgundy-700)]/25 bg-[var(--burgundy-100)] text-[var(--burgundy-700)]',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[11px] font-medium tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
