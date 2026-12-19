import "./globals.css";
import { ArrowLeftRight } from "lucide-react";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import Link from "next/link";
import { LanguageSelect } from "@/components/ui/languageSelect";

export const metadata: Metadata = { title: "Spleet!" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, messages, t] = await Promise.all([getLocale(), getMessages(), getTranslations("Common")]);

  return (
    <html lang={locale}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-lg focus:bg-white focus:p-3 focus:text-stone-950">
          {t("skip")}
        </a>
        <header className="border-b border-stone-200/80 bg-white/75 dark:border-stone-800 dark:bg-stone-950">
          <div className="shell flex min-h-16 items-center justify-between gap-4 py-2">
            <Link href="/" className="flex items-center gap-2.5 rounded-lg text-xl font-bold tracking-tight">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-800 text-white dark:bg-emerald-300 dark:text-emerald-950">
                <ArrowLeftRight className="size-4" aria-hidden="true" />
              </span>
              Spleet!
            </Link>
            <LanguageSelect locale={locale} label={t("language")} />
          </div>
        </header>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
