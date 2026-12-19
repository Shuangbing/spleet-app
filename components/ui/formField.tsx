import type { ReactNode } from "react";

export function FormField({ id, label, hint, error, children }: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {hint && <p id={`${id}-hint`} className="muted text-sm">{hint}</p>}
      {children}
      {error && <p id={`${id}-error`} role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}

export function fieldErrorProps(id: string, error?: string, hint = false) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
  };
}
