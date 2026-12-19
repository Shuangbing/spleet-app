import { ChevronRight, ReceiptText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { Participant, Transaction } from "@/lib/redis";
import { formatCurrencyAmount } from "@/lib/currency";

export default function TransactionItem({ transaction, participants, onClick }: {
  transaction: Transaction; participants: Participant[]; onClick: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations("Group");
  const payer = participants.find(({ id }) => id === transaction.payer_id)?.name ?? t("unknownMember");
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(transaction.timestamp);
  const amount = transaction.currency
    ? formatCurrencyAmount(transaction.amount, transaction.currency, locale)
    : `￥${new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(transaction.amount)}`;

  return (
    <li>
      <button type="button" onClick={onClick} className="flex min-h-[4.5rem] w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-stone-50 focus-visible:relative focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700 dark:hover:bg-stone-800/75 sm:px-4">
        <span className="hidden size-9 shrink-0 place-items-center rounded-xl bg-stone-100 muted dark:bg-stone-800 min-[400px]:grid">
          <ReceiptText className="size-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-semibold">{transaction.description || t("unnamedExpense")}</span>
          <span className="muted mt-0.5 block break-words text-xs">{t("paidBy", { name: payer })} · {date}</span>
        </span>
        <span className="min-w-0 max-w-[42%] break-all text-right text-sm font-semibold tabular-nums">{amount}</span>
        <ChevronRight className="size-4 shrink-0 muted" aria-hidden="true" />
      </button>
    </li>
  );
}
