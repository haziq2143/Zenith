import * as React from 'react';

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function Field({ label, htmlFor, hint, error, required, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium uppercase tracking-[0.06em] text-[var(--ink-secondary)]"
      >
        {label}
        {required ? <span className="ml-1 text-[var(--burgundy-700)]">*</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p className="text-xs text-[var(--ink-muted)]">{hint}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-[var(--burgundy-700)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const baseInputClass =
  'w-full rounded-[2px] border border-[var(--border-strong)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--navy-900)] focus:outline-none disabled:bg-[var(--bg-subtle)] disabled:text-[var(--ink-muted)]';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = '', ...props }, ref) => (
  <input ref={ref} className={`${baseInputClass} h-9 ${className}`} {...props} />
));
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className = '', children, ...props }, ref) => (
  <select ref={ref} className={`${baseInputClass} h-9 ${className}`} {...props}>
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = '', ...props }, ref) => (
  <textarea ref={ref} className={`${baseInputClass} min-h-[88px] leading-relaxed ${className}`} {...props} />
));
Textarea.displayName = 'Textarea';
