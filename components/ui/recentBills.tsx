"use client";

import { ChevronRight, Clock3 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getRecentBills, type RecentBill } from "@/lib/clientUtils";

export default function RecentBills() {
  const t = useTranslations("Home");
  const [recent, setRecent] = useState<RecentBill[] | null>(null);

  useEffect(() => {
    const sync = () => setRecent(getRecentBills());
    sync();
    window.addEventListener("pageshow", sync);
    return () => window.removeEventListener("pageshow", sync);
  }, []);

  return (
    <section aria-labelledby="recent-title" className="mt-11 border-t border-stone-200 pt-6 dark:border-stone-800 sm:mt-16">
      <h2 id="recent-title" className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Clock3 className="size-4 muted" aria-hidden="true" />{t("recentGroups")}
      </h2>
      {recent === null ? (
        <div className="panel h-14 motion-safe:animate-pulse" role="status"><span className="sr-only">{t("recentLoading")}</span></div>
      ) : recent.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {recent.map(({ id, name }) => (
            <li key={id}>
              <Link href={`/bill/${id}`} className="panel flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm font-semibold transition-colors hover:border-emerald-600 dark:hover:border-emerald-400">
                <span className="min-w-0 break-words">{name}</span><ChevronRight className="size-4 shrink-0 muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm muted">{t("recentEmpty")}</p>}
    </section>
  );
}
