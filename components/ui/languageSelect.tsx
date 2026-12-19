"use client";

import { Globe2, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { locales, type Locale } from "@/lib/locales";
import { NativeSelect } from "./nativeSelect";

const names: Record<Locale, string> = { en: "English", ja: "日本語", zh: "简体中文" };

export function LanguageSelect({ locale, label }: { locale: string; label: string }) {
  const router = useRouter();
  const [nextLocale, setNextLocale] = useState(locale);
  const [pending, startTransition] = useTransition();
  const Icon = pending ? LoaderCircle : Globe2;

  return (
    <NativeSelect
      compact
      leadingIcon={<Icon className={pending ? "size-4 motion-safe:animate-spin" : "size-4"} />}
      aria-label={label}
      value={pending ? nextLocale : locale}
      aria-busy={pending}
      disabled={pending}
      onChange={(event) => {
        const value = event.target.value;
        setNextLocale(value);
        document.cookie = `locale=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
        startTransition(() => router.refresh());
      }}
    >
      {locales.map((code) => <option key={code} value={code} lang={code}>{names[code]}</option>)}
    </NativeSelect>
  );
}
