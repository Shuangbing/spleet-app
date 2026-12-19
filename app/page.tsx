import { ArrowRight, ArrowUpRight, Coffee, ReceiptText, TrainFront } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import RecentBills from "@/components/ui/recentBills";

export default function Home() {
  const t = useTranslations("Home");
  const examples = [
    { name: t("exampleTrain"), amount: "JPY 3,200", Icon: TrainFront },
    { name: t("exampleCoffee"), amount: "USD 18.50", Icon: Coffee },
  ];

  return (
    <main id="main" className="shell pb-14 pt-10 sm:pb-20 sm:pt-16">
      <section className="grid items-center gap-8 lg:grid-cols-[1.18fr_1fr] lg:gap-16">
        <div>
          <p className="eyebrow mb-4 inline-flex items-center gap-2 rounded-full bg-emerald-100/70 px-3 py-1.5 dark:bg-emerald-950">
            <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-300" aria-hidden="true" />
            {t("eyebrow")}
          </p>
          <h1 className="max-w-xl text-balance text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-[1.08] tracking-[-0.045em]">{t("headline")}</h1>
          <p className="muted mt-5 max-w-md text-base leading-relaxed sm:text-lg">{t("intro")}</p>
          <Button asChild size="lg" className="mt-7">
            <Link href="/bill/create">{t("createGroup")} <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </Button>
        </div>
        <div className="rounded-3xl bg-emerald-100/70 p-4 sm:p-7 dark:bg-emerald-950/65">
          <div className="panel p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4 dark:border-stone-800">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                  <ReceiptText className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-semibold">{t("exampleTitle")}</h2>
                  <p className="muted text-xs">{t("exampleMembers")}</p>
                </div>
              </div>
              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium muted dark:bg-stone-800">{t("example")}</span>
            </div>
            <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {examples.map(({ name, amount, Icon }) => (
                <li key={amount} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="flex items-center gap-2"><Icon className="size-4 shrink-0 muted" aria-hidden="true" />{name}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{amount}</span>
                </li>
              ))}
            </ul>
            <div className="mt-1 flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 text-xs font-medium muted dark:bg-stone-800">
              <ArrowUpRight className="size-4 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
              {t("exampleNote")}
            </div>
          </div>
        </div>
      </section>
      <RecentBills />
    </main>
  );
}
