"use client";

import { ArrowLeft, ArrowRight, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import CurrencySelect from "@/components/ui/currencySelect";
import { InlineError, PendingButton } from "@/components/ui/feedback";
import { fieldErrorProps, FormField } from "@/components/ui/formField";
import { Input } from "@/components/ui/input";
import { requestErrorKey, sendData } from "@/lib/apiClient";
import type { CurrencyOption } from "@/lib/currency";

export default function CreateBillForm({ currencyOptions }: { currencyOptions: CurrencyOption[] }) {
  const t = useTranslations("Create");
  const common = useTranslations("Common");
  const router = useRouter();
  const submitting = useRef(false);
  const [name, setName] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [newMember, setNewMember] = useState("");
  const [mode, setMode] = useState<"single" | "multi">("single");
  const [single, setSingle] = useState("JPY");
  const [currencies, setCurrencies] = useState<string[]>([]);
  const [newCurrency, setNewCurrency] = useState("");
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [createdId, setCreatedId] = useState<string>();
  const [error, setError] = useState<ReturnType<typeof requestErrorKey>>();

  const pendingMember = newMember.trim();
  const selectedCurrencies = mode === "single" ? [single] : [...currencies, ...(newCurrency ? [newCurrency] : [])];
  const nameError = checked && !name.trim() ? t("nameRequired") : undefined;
  const memberError = checked && !members.length && !pendingMember ? t("memberRequired") : undefined;
  const currencyError = checked && mode === "multi" && selectedCurrencies.length < 2 ? t("twoCurrencies") : undefined;

  function addMember() {
    if (!pendingMember || members.length >= 50) return;
    setMembers([...members, pendingMember]);
    setNewMember("");
    document.getElementById("member-name")?.focus();
  }

  function addCurrency() {
    if (!newCurrency) return;
    setCurrencies([...currencies, newCurrency]);
    setNewCurrency("");
    document.getElementById("group-currencies")?.focus();
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || createdId) return;
    setChecked(true);
    const people = [...members, ...(pendingMember ? [pendingMember] : [])];
    if (!name.trim() || !people.length || (mode === "multi" && selectedCurrencies.length < 2)) {
      const id = !name.trim() ? "group-name" : !people.length ? "member-name" : "group-currencies";
      document.getElementById(id)?.focus();
      return;
    }

    submitting.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const result = await sendData<{ bill_id: string }>("/api/bill", {
        bill_name: name.trim(),
        participants: people,
        currency_mode: mode,
        currencies: selectedCurrencies,
      });
      if (!result?.bill_id) throw new Error("Missing group id");
      setCreatedId(result.bill_id);
      router.push(`/bill/${result.bill_id}`);
    } catch (failure) {
      setError(requestErrorKey(failure));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <main id="main" className="shell max-w-5xl py-8 sm:py-12">
      <Link href="/" className="mb-6 inline-flex items-center gap-2 rounded text-sm font-medium muted hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />{common("home")}
      </Link>
      <header className="mb-7">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="muted mt-2 text-sm sm:text-base">{t("intro")}</p>
      </header>

      <form noValidate onSubmit={create} aria-busy={busy}>
        <fieldset disabled={busy || !!createdId} className="grid min-w-0 items-start gap-4 md:grid-cols-2">
          <legend className="sr-only">{t("title")}</legend>
          <section className="panel grid gap-5 p-5 sm:p-6">
            <h2 className="text-base font-semibold">{t("details")}</h2>
            <FormField id="group-name" label={t("name")} error={nameError}>
              <Input id="group-name" maxLength={50} value={name} placeholder={t("nameExample")}
                onChange={(event) => setName(event.target.value)} {...fieldErrorProps("group-name", nameError)} />
            </FormField>
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-semibold">{t("currencyMode")}</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["single", "multi"] as const).map((value) => (
                  <label key={value} className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 px-3 py-2.5 text-sm font-medium has-[:checked]:border-emerald-700 has-[:checked]:bg-emerald-50 dark:border-stone-700 dark:has-[:checked]:border-emerald-400 dark:has-[:checked]:bg-emerald-950">
                    <input type="radio" name="currency-mode" className="size-4 shrink-0 accent-emerald-700 dark:accent-emerald-300"
                      checked={mode === value} onChange={() => setMode(value)} />
                    {t(value)}
                  </label>
                ))}
              </div>
            </fieldset>
            {mode === "single" ? (
              <FormField id="group-currency" label={t("currency")}>
                <CurrencySelect id="group-currency" value={single} options={currencyOptions} onChange={(event) => setSingle(event.target.value)} />
              </FormField>
            ) : (
              <FormField id="group-currencies" label={t("currencies")} hint={t("currencyHint")} error={currencyError}>
                <div className="flex gap-2">
                  <CurrencySelect id="group-currencies" value={newCurrency} options={currencyOptions.filter(({ code }) => !currencies.includes(code))}
                    onChange={(event) => setNewCurrency(event.target.value)} placeholder={common("chooseCurrency")} {...fieldErrorProps("group-currencies", currencyError, true)} />
                  <Button type="button" size="icon" variant="outline" onClick={addCurrency} disabled={!newCurrency} aria-label={t("addCurrency")}>
                    <Plus className="size-4" aria-hidden="true" />
                  </Button>
                </div>
                {currencies.length > 0 && <ul className="flex flex-wrap gap-2">
                  {currencies.map((code) => (
                    <li key={code} className="flex items-center gap-1 rounded-full bg-emerald-50 py-0.5 pl-3 pr-1 text-sm font-semibold text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
                      {code}
                      <Button type="button" size="icon" variant="ghost" className="size-8 rounded-full" aria-label={t("remove", { name: code })}
                        onClick={() => setCurrencies(currencies.filter((item) => item !== code))}>
                        <X className="size-3.5" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>}
              </FormField>
            )}
          </section>

          <section className="panel grid gap-4 p-5 sm:p-6">
            <div>
              <h2 className="text-base font-semibold">{t("members")}</h2>
              <p className="muted mt-1 text-sm">{t("membersHint")}</p>
            </div>
            <FormField id="member-name" label={t("memberName")} error={memberError}>
              <div className="flex gap-2">
                <Input id="member-name" value={newMember} maxLength={50} disabled={members.length >= 50} placeholder={t("memberExample")}
                  {...fieldErrorProps("member-name", memberError)}
                  onChange={(event) => setNewMember(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                      event.preventDefault();
                      addMember();
                    }
                  }} />
                <Button type="button" size="icon" variant="outline" disabled={!pendingMember || members.length >= 50}
                  aria-label={t("addMember")} onClick={addMember}><Plus className="size-4" aria-hidden="true" /></Button>
              </div>
            </FormField>
            {members.length >= 50 && <p className="text-sm muted">{t("memberLimit")}</p>}
            {members.length > 0 && <ul className="divide-y divide-stone-200 dark:divide-stone-800">
              {members.map((member, index) => (
                <li key={`${member}-${index}`} className="flex min-h-11 items-center justify-between gap-2 py-1">
                  <span className="min-w-0 break-words text-sm font-medium">{member}</span>
                  <Button type="button" size="icon" variant="ghost" className="size-9" aria-label={t("remove", { name: member })}
                    onClick={() => setMembers(members.filter((_, i) => i !== index))}>
                    <X className="size-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>}
          </section>
        </fieldset>
        <div className="mt-5 grid gap-3">
          {error && <InlineError><strong>{t("createFailed")}</strong> {common(error)}</InlineError>}
          {createdId ? (
            <Button asChild size="lg" className="sm:justify-self-end"><Link href={`/bill/${createdId}`}>{t("openGroup")}</Link></Button>
          ) : (
            <PendingButton type="submit" size="lg" pending={busy} pendingLabel={t("creating")} className="sm:justify-self-end">
              {t("submit")}<ArrowRight className="size-4" aria-hidden="true" />
            </PendingButton>
          )}
        </div>
      </form>
    </main>
  );
}
