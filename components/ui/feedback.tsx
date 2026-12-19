import { AlertCircle, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button, type ButtonProps } from "./button";

export function PendingButton({ pending, pendingLabel, disabled, children, ...props }: ButtonProps & {
  pending: boolean;
  pendingLabel: string;
}) {
  return (
    <Button disabled={disabled || pending} {...props}>
      {pending && <LoaderCircle aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-spin" />}
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function InlineError({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-950 dark:border-red-900 dark:bg-red-950/60 dark:text-red-100">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <div>{children}</div>
      </div>
      {action}
    </div>
  );
}

export function StatePanel({ icon, title, description, actions }: {
  icon: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="panel grid justify-items-center gap-3 px-5 py-10 text-center sm:p-12">
      <div aria-hidden="true" className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
        {icon}
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="muted max-w-sm text-sm leading-relaxed">{description}</p>
      {actions && <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>}
    </div>
  );
}

export function GroupSkeleton() {
  const t = useTranslations("Common");
  return (
    <main id="main" className="shell py-8 sm:py-12">
      <p role="status" className="mb-5 flex items-center gap-2 text-sm font-medium muted">
        <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
        {t("loading")}
      </p>
      <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse md:grid-cols-[1.55fr_1fr]">
        {["md:col-span-2 h-32", "h-52", "h-44"].map((className) => (
          <div key={className} className={`panel p-6 ${className}`}>
            <div className="h-5 w-1/3 rounded bg-stone-200 dark:bg-stone-800" />
            <div className="mt-4 h-3 w-1/2 rounded bg-stone-100 dark:bg-stone-800" />
          </div>
        ))}
      </div>
    </main>
  );
}
