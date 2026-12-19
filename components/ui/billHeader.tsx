"use client";

import { Check, Link2, Plus, UsersRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Bill } from "@/lib/redis";
import { Button } from "./button";
import { Input } from "./input";

export default function BillHeader({ bill, onAdd }: { bill: Bill; onAdd: () => void }) {
  const t = useTranslations("Group");
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");

  async function copyLink() {
    const url = window.location.origin + window.location.pathname;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setManualLink("");
    } catch {
      setCopied(false);
      setManualLink(url);
    }
  }

  return (
    <header className="panel mb-5 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow mb-2">{t("eyebrow")}</p>
          <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">{bill.bill_name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <details className="relative">
              <summary className="cursor-pointer rounded text-sm font-medium muted">
                <UsersRound className="mr-1 inline size-4 align-text-bottom" aria-hidden="true" /> {t("memberCount", { count: bill.participants.length })}
              </summary>
              <ul className="panel absolute left-0 top-full z-10 mt-2 grid max-h-44 min-w-36 max-w-64 overflow-auto p-2 shadow-lg">
                {bill.participants.map(({ id, name }) => <li className="break-words px-2 py-1 text-sm" key={id}>{name}</li>)}
              </ul>
            </details>
            <ul className="flex flex-wrap items-center gap-1.5" aria-label={t("currencies")}>
              {(bill.currencies ?? ["JPY"]).map((code) => <li key={code} className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">{code}</li>)}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={copyLink}>
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
            {copied ? t("copied") : t("copyLink")}
          </Button>
          <Button onClick={onAdd}><Plus className="size-4" aria-hidden="true" />{t("addExpense")}</Button>
        </div>
      </div>
      <span className="sr-only" role="status">{copied ? t("copied") : ""}</span>
      {manualLink && <div className="mt-4 grid gap-2">
        <label htmlFor="group-link" className="text-sm muted">{t("copyManually")}</label>
        <Input id="group-link" value={manualLink} readOnly onFocus={(event) => event.target.select()} />
      </div>}
    </header>
  );
}
