import * as React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[2px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/60 px-6 py-10 text-center">
      {Icon ? (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--navy-900)]">
          <Icon className="h-4 w-4" strokeWidth={1.5} />
        </div>
      ) : null}
      <h3 className="font-serif text-base font-semibold text-[var(--navy-900)]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
