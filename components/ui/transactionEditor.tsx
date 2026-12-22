"use client";

import { ArrowLeft, ReceiptText, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { requestErrorKey, sendData } from "@/lib/apiClient";
import { getCurrencyDigits, getCurrencyOptions, toMinorUnits } from "@/lib/currency";
import type { Bill, Transaction } from "@/lib/redis";
import { ReceiptError, receiptFormPatch, type ReceiptErrorCode } from "@/lib/receipt";
import { compressReceipt, uploadReceipt } from "@/lib/receiptClient";
import { Button } from "./button";
import CurrencySelect from "./currencySelect";
import { InlineError, PendingButton } from "./feedback";
import { fieldErrorProps, FormField } from "./formField";
import { Input } from "./input";
import { NativeSelect } from "./nativeSelect";

type EditorProps = {
  bill: Bill;
  billId: string;
  transaction: Transaction | null;
  onCancel: () => void;
  onSaved: (result: "added" | "saved" | "deleted") => void;
};

export default function TransactionEditor({ bill, billId, transaction, onCancel, onSaved }: EditorProps) {
  const t = useTranslations("Expense");
  const common = useTranslations("Common");
  const receiptText = useTranslations("Receipt");
  const receiptInput = useRef<HTMLInputElement>(null);
  const receiptController = useRef<AbortController | null>(null);
  const [receiptError, setReceiptError] = useState<ReceiptErrorCode>();
  const [receiptNotice, setReceiptNotice] = useState(false);
  const locale = useLocale();
  const title = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelDelete = useRef<HTMLButtonElement>(null);
  const running = useRef(false);
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : "");
  const [currency, setCurrency] = useState(transaction?.currency ?? (bill.currency_mode === "single" ? bill.currencies[0] : ""));
  const [payer, setPayer] = useState(transaction?.payer_id ?? (bill.participants.length === 1 ? bill.participants[0].id : ""));
  const [beneficiaries, setBeneficiaries] = useState(transaction?.beneficiary_ids ?? bill.participants.map(({ id }) => id));
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState<"save" | "delete" | "receipt" | null>(null);
  const [saveError, setSaveError] = useState<ReturnType<typeof requestErrorKey>>();
  const [deleteError, setDeleteError] = useState<ReturnType<typeof requestErrorKey>>();
  const currencies = useMemo(() => getCurrencyOptions(bill.currencies ?? [], locale), [bill.currencies, locale]);
  const endpoint = transaction ? `/api/bill/${billId}/transaction/${transaction.id}` : `/api/bill/${billId}`;
  const number = Number(amount);
  const validAmount = Number.isFinite(number) && number > 0;
  const validPrecision = !currency || (validAmount && toMinorUnits(number, currency) !== null);
  const descriptionError = checked && !description.trim() ? t("descriptionRequired") : undefined;
  const amountError = !checked ? undefined : !validAmount ? t("amountRequired") :
    !validPrecision ? t("amountPrecision", { currency, digits: getCurrencyDigits(currency) }) : undefined;
  const currencyError = checked && bill.currency_mode === "multi" && !currency ? t("currencyRequired") : undefined;
  const payerError = checked && !payer ? t("payerRequired") : undefined;
  const splitError = checked && !beneficiaries.length ? t("splitRequired") : undefined;

  useEffect(() => {
    title.current?.focus();
    return () => receiptController.current?.abort();
  }, []);

  async function scanReceipt(file: File) {
    if (running.current) return;
    running.current = true;
    setBusy("receipt");
    setReceiptError(undefined);
    setReceiptNotice(false);
    const controller = new AbortController();
    receiptController.current = controller;
    const timeout = setTimeout(() => controller.abort(), 40_000);
    try {
      const image = await compressReceipt(file);
      const receipt = await uploadReceipt(image, controller.signal, locale);
      if (controller.signal.aborted) throw new ReceiptError("timeout");
      const patch = receiptFormPatch(receipt, bill);
      if (patch.description !== undefined) setDescription(patch.description);
      if (patch.amount !== undefined) setAmount(patch.amount);
      if (patch.currency !== undefined) setCurrency(patch.currency);
      setReceiptNotice(true);
    } catch (error) {
      setReceiptError(error instanceof ReceiptError ? error.code : "service");
    } finally {
      clearTimeout(timeout);
      running.current = false;
      setBusy(null);
      receiptController.current = null;
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running.current) return;
    setChecked(true);
    const invalidField = !description.trim() ? "expense-name" : !validAmount || !validPrecision ? "expense-amount" :
      bill.currency_mode === "multi" && !currency ? "expense-currency" : !payer ? "expense-payer" :
      !beneficiaries.length ? "split-all" : null;
    if (invalidField) {
      document.getElementById(invalidField)?.focus();
      return;
    }

    running.current = true;
    setBusy("save");
    setSaveError(undefined);
    try {
      await sendData(endpoint, { description: description.trim(), amount: number, payer, beneficiaries, ...(currency ? { currency } : {}) });
      onSaved(transaction ? "saved" : "added");
    } catch (error) {
      setSaveError(requestErrorKey(error));
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  async function remove() {
    if (!transaction || running.current) return;
    running.current = true;
    setBusy("delete");
    setDeleteError(undefined);
    try {
      await sendData(endpoint);
      dialog.current?.close();
      onSaved("deleted");
    } catch (error) {
      setDeleteError(requestErrorKey(error));
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <button type="button" disabled={!!busy} onClick={onCancel} className="mb-4 inline-flex items-center gap-2 rounded text-sm font-medium muted hover:underline disabled:opacity-50">
        <ArrowLeft className="size-4" aria-hidden="true" />{t("backToGroup")}
      </button>
      <form noValidate onSubmit={save} aria-busy={!!busy} className="panel p-5 sm:p-7">
        <header className="mb-6">
          <p className="eyebrow mb-1.5 break-words">{bill.bill_name}</p>
          <h1 ref={title} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none sm:text-3xl">{t(transaction ? "edit" : "new")}</h1>
        </header>
        <fieldset disabled={!!busy} className="grid min-w-0 gap-4">
          <legend className="sr-only">{t("details")}</legend>
          <div className="grid justify-items-start gap-2">
            <input ref={receiptInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
              aria-label={receiptText("scan")} onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void scanReceipt(file);
              }} />
            <PendingButton type="button" variant="outline" pending={busy === "receipt"} pendingLabel={receiptText("scanning")}
              onClick={() => receiptInput.current?.click()}>
              <ReceiptText className="size-4" aria-hidden="true" />{receiptText("scan")}
            </PendingButton>
            <p className="muted text-sm">{receiptText("hint")}</p>
          </div>
          <FormField id="expense-name" label={t("description")} error={descriptionError}>
            <Input id="expense-name" value={description} placeholder={t("descriptionExample")}
              maxLength={100} aria-required="true" onChange={(event) => setDescription(event.target.value)} {...fieldErrorProps("expense-name", descriptionError)} />
          </FormField>
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormField id="expense-amount" label={bill.currency_mode === "multi" ? t("amount") : t("amountIn", { currency: currency || "JPY" })} error={amountError}>
              <Input id="expense-amount" value={amount} type="number" inputMode="decimal" min="0" step="any" placeholder="0" aria-required="true"
                onChange={(event) => setAmount(event.target.value)} {...fieldErrorProps("expense-amount", amountError)} />
            </FormField>
            {bill.currency_mode === "multi" && <FormField id="expense-currency" label={t("currency")} error={currencyError}>
              <CurrencySelect id="expense-currency" options={currencies} value={currency} placeholder={common("chooseCurrency")} aria-required="true"
                onChange={(event) => setCurrency(event.target.value)} {...fieldErrorProps("expense-currency", currencyError)} />
            </FormField>}
          </div>
          <FormField id="expense-payer" label={t("payer")} error={payerError}>
            <NativeSelect id="expense-payer" aria-required="true" value={payer} onChange={(event) => setPayer(event.target.value)} {...fieldErrorProps("expense-payer", payerError)}>
              <option value="" disabled>{t("choosePayer")}</option>
              {bill.participants.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </NativeSelect>
          </FormField>
          <fieldset className="min-w-0" aria-describedby={splitError ? "split-error" : "split-hint"}>
            <legend className="mb-1 text-sm font-semibold">{t("split")}</legend>
            <p className="muted mb-2 text-sm" id="split-hint">{t("splitHint")}</p>
            <label className="mb-2 flex min-h-10 cursor-pointer items-center gap-2.5 text-sm font-medium">
              <input type="checkbox" id="split-all" checked={beneficiaries.length === bill.participants.length}
                className="size-4 accent-emerald-700 dark:accent-emerald-300"
                onChange={(event) => setBeneficiaries(event.target.checked ? bill.participants.map(({ id }) => id) : [])} />
              {t("everyone")}
            </label>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              {bill.participants.map(({ id, name }) => (
                <label key={id} className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border border-stone-300 px-3 py-2.5 text-sm text-stone-800 has-[:checked]:border-emerald-700 has-[:checked]:bg-emerald-50 dark:border-stone-700 dark:text-stone-100 dark:has-[:checked]:border-emerald-500 dark:has-[:checked]:bg-emerald-950">
                  <input type="checkbox" checked={beneficiaries.includes(id)} className="size-4 shrink-0 accent-emerald-700 dark:accent-emerald-300"
                    onChange={() => setBeneficiaries(beneficiaries.includes(id) ? beneficiaries.filter((item) => item !== id) : [...beneficiaries, id])} />
                  <span className="min-w-0 break-words">{name}</span>
                </label>
              ))}
            </div>
            {splitError && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300" id="split-error">{splitError}</p>}
          </fieldset>
        </fieldset>
        {busy === "receipt" && <p role="status" className="mt-3 text-sm muted">{receiptText("scanning")}</p>}
        {receiptError && <div className="mt-4"><InlineError>{receiptText(receiptError)}</InlineError></div>}
        {receiptNotice && <p role="status" className="mt-3 text-sm muted">{receiptText("review")}</p>}
        {saveError && <div className="mt-4"><InlineError><strong>{t("saveFailed")}</strong> {common(saveError)}</InlineError></div>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={!!busy}>{common("cancel")}</Button>
          <PendingButton type="submit" pending={busy === "save"} pendingLabel={t("saving")} disabled={!!busy}>{t(transaction ? "save" : "add")}</PendingButton>
        </div>
      </form>
      {transaction && <>
        <Button type="button" variant="ghost" className="mt-3 text-red-700 dark:text-red-300" disabled={!!busy} onClick={() => {
          setDeleteError(undefined);
          dialog.current?.showModal();
          cancelDelete.current?.focus();
        }}>
          <Trash2 className="size-4" aria-hidden="true" />{t("delete")}
        </Button>
        <dialog ref={dialog} aria-labelledby="delete-title" aria-describedby="delete-description"
          className="panel w-[calc(100%-2rem)] max-w-sm p-5 text-stone-950 shadow-xl backdrop:bg-stone-950/55 dark:text-stone-50 sm:p-6"
          onCancel={(event) => { if (running.current) event.preventDefault(); }}>
          <h2 id="delete-title" className="text-lg font-semibold">{t("deleteTitle")}</h2>
          <p id="delete-description" className="muted mb-4 mt-2 text-sm">{t("deleteHint")}</p>
          {deleteError && <InlineError><strong>{t("deleteFailed")}</strong> {common(deleteError)}</InlineError>}
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button ref={cancelDelete} type="button" variant="outline" disabled={!!busy} onClick={() => dialog.current?.close()}>{common("cancel")}</Button>
            <PendingButton type="button" variant="destructive" onClick={remove} pending={busy === "delete"} pendingLabel={t("deleting")}>{t("delete")}</PendingButton>
          </div>
        </dialog>
      </>}
    </div>
  );
}
