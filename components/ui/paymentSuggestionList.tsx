import { ArrowDownRight, Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatCurrencyAmount } from "@/lib/currency";
import type { SettlementGroup } from "@/lib/settlement";

export default function PaymentSuggestionList({ groups, multiple, hasExpenses }: {
  groups: SettlementGroup[];
  multiple: boolean;
  hasExpenses: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("Group");

  return (
    <section className="panel p-4 sm:p-5" aria-labelledby="settlement-title">
      <div className="flex items-center gap-2">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
          <ArrowDownRight className="size-4" aria-hidden="true" />
        </span>
        <h2 id="settlement-title" className="text-lg font-semibold">{t("settlement")}</h2>
      </div>
      <p className="mb-4 mt-2 text-sm leading-relaxed muted">{multiple ? t("multiSettlement") : t("settlementHint")}</p>
      {!hasExpenses ? (
        <p className="rounded-lg bg-stone-100 p-3 text-sm muted dark:bg-stone-800">{t("settlementEmpty")}</p>
      ) : (
        <div className="grid gap-2.5">
          {groups.map(({ currency, suggestions }) => (
            <div className="rounded-xl border border-stone-200 p-3 dark:border-stone-800" key={currency ?? "legacy"}>
              {multiple && <h3 className="mb-2 inline-block rounded-md bg-stone-100 px-2 py-1 text-xs font-semibold dark:bg-stone-800">{currency}</h3>}
              {suggestions.length ? <ul className="divide-y divide-stone-200 dark:divide-stone-800">
                {suggestions.map(({ from, to, amount }, index) => {
                  const formatted = currency
                    ? formatCurrencyAmount(amount, currency, locale)
                    : `￥${new Intl.NumberFormat(locale).format(Math.ceil(amount))}`;
                  return (
                    <li key={index} className="flex items-baseline justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0">
                      <span className="min-w-0 break-words">{t("paymentRoute", { from, to })}</span>
                      <strong className="min-w-0 max-w-[46%] break-all text-right font-semibold tabular-nums text-emerald-900 dark:text-emerald-200">{formatted}</strong>
                    </li>
                  );
                })}
              </ul> : <p className="flex items-center gap-2 text-sm muted">
                <Check className="size-4 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />{t("settled")}
              </p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
