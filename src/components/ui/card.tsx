import * as React from 'react';

interface EditorialPanelProps extends React.HTMLAttributes<HTMLElement> {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  padded?: boolean;
}

export function EditorialPanel({
  title,
  subtitle,
  eyebrow,
  action,
  padded = true,
  className = '',
  children,
  ...props
}: EditorialPanelProps) {
  const hasHeader = Boolean(title || subtitle || eyebrow || action);

  return (
    <section
      className={`rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] shadow-[0_1px_2px_rgba(20,33,61,0.03)] ${className}`}
      {...props}
    >
      {hasHeader ? (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="space-y-0.5">
            {eyebrow ? (
              <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--gold-700)]">
                {eyebrow}
              </p>
            ) : null}
            {title ? (
              <h2 className="font-serif text-lg font-semibold tracking-tight text-[var(--navy-900)]">
                {title}
              </h2>
            ) : null}
            {subtitle ? (
              <p className="text-xs text-[var(--ink-secondary)]">{subtitle}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
  );
}
