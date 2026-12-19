"use client";

import { ArrowLeft, CircleAlert, FileQuestion, Plus, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { use, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import BillHeader from "@/components/ui/billHeader";
import { Button } from "@/components/ui/button";
import { GroupSkeleton, InlineError, PendingButton, StatePanel } from "@/components/ui/feedback";
import PaymentSuggestionList from "@/components/ui/paymentSuggestionList";
import TransactionEditor from "@/components/ui/transactionEditor";
import TransactionItem from "@/components/ui/transactionItem";
import { getData, requestErrorKey } from "@/lib/apiClient";
import { updateRecentBills } from "@/lib/clientUtils";
import type { Bill, Transaction } from "@/lib/redis";
import { generateSettlementGroups } from "@/lib/settlement";

export default function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const t = useTranslations("Group");
  const common = useTranslations("Common");
  const { id } = use(params);
  const { data, error, isValidating, mutate } = useSWR<Bill>(
    `/api/bill/${encodeURIComponent(id)}`, getData<Bill>, { shouldRetryOnError: false }
  );
  const [editor, setEditor] = useState<Transaction | "new" | null>(null);
  const [notice, setNotice] = useState<"added" | "saved" | "deleted" | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const focusAfterClose = useRef(false);
  const overview = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => data ? generateSettlementGroups(data) : [], [data]);
  const groupName = data?.bill_name;

  useEffect(() => {
    if (groupName) updateRecentBills({ id, name: groupName });
  }, [id, groupName]);

  useEffect(() => {
    if (editor !== null || !focusAfterClose.current) return;
    (returnFocus.current?.isConnected ? returnFocus.current : overview.current)?.focus();
    focusAfterClose.current = false;
  }, [editor]);

  function refresh() {
    void mutate().catch(() => {});
  }

  function openEditor(value: Transaction | "new") {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setNotice(null);
    setEditor(value);
  }

  function closeEditor() {
    focusAfterClose.current = true;
    setEditor(null);
  }

  function onSaved(result: "added" | "saved" | "deleted") {
    setNotice(result);
    closeEditor();
    refresh();
  }

  if (!data) {
    if (!error) return <GroupSkeleton />;
    const key = requestErrorKey(error);
    return (
      <main id="main" className="shell py-10">
        <StatePanel
          icon={key === "missing" ? <FileQuestion className="size-5" /> : <CircleAlert className="size-5" />}
          title={key === "missing" ? t("notFound") : t("loadFailed")}
          description={key === "missing" ? t("checkLink") : common(key)}
          actions={<>
            {key !== "missing" && <PendingButton onClick={refresh} pending={isValidating} pendingLabel={common("loading")}>{common("retry")}</PendingButton>}
            <Button asChild variant="outline"><Link href="/">{common("home")}</Link></Button>
          </>}
        />
      </main>
    );
  }

  return (
    <main id="main" className="shell py-7 sm:py-10">
      {editor !== null ? (
        <TransactionEditor bill={data} billId={id} transaction={editor === "new" ? null : editor} onCancel={closeEditor} onSaved={onSaved} />
      ) : (
        <div ref={overview} tabIndex={-1} className="outline-none">
          <Link href="/" className="mb-4 inline-flex items-center gap-2 rounded text-sm font-medium muted hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" />{common("home")}
          </Link>
          <BillHeader bill={data} onAdd={() => openEditor("new")} />
          {notice && <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100" role="status">{t(notice)}</p>}
          {error && <div className="mb-4"><InlineError action={
            <PendingButton variant="outline" size="sm" onClick={refresh} pending={isValidating} pendingLabel={common("loading")}>{common("retry")}</PendingButton>
          }>{t("refreshFailed")}</InlineError></div>}
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <section aria-labelledby="expenses-title" className="min-w-0">
              <div className="mb-3 flex items-center gap-2">
                <h2 id="expenses-title" className="text-lg font-semibold">{t("expenses")}</h2>
                <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-semibold dark:bg-stone-800">{data.transactions.length}</span>
              </div>
              {data.transactions.length ? (
                <ul className="panel divide-y divide-stone-200 overflow-hidden dark:divide-stone-800">
                  {data.transactions.slice().reverse().map((transaction) => (
                    <TransactionItem key={transaction.id} transaction={transaction} participants={data.participants} onClick={() => openEditor(transaction)} />
                  ))}
                </ul>
              ) : (
                <StatePanel icon={<ReceiptText className="size-5" />} title={t("noExpenses")} description={t("noExpensesHint")}
                  actions={<Button variant="outline" onClick={() => openEditor("new")}><Plus className="size-4" aria-hidden="true" />{t("firstExpense")}</Button>} />
              )}
            </section>
            <PaymentSuggestionList groups={groups} multiple={data.currency_mode === "multi"} hasExpenses={data.transactions.length > 0} />
          </div>
        </div>
      )}
    </main>
  );
}
