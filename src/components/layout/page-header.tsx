import * as React from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <header className="mb-7 border-b border-[var(--border-hairline)] pb-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1.5">
          {eyebrow ? (
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--gold-700)]">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[var(--navy-900)] sm:text-[2.15rem] sm:leading-[1.15]">
            {title}
          </h1>
          {description ? (
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div> : null}
      </div>
    </header>
  );
}
