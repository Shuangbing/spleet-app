import { getLocale } from "next-intl/server";
import { CURRENCY_CODES, getCurrencyOptions } from "@/lib/currency";
import CreateBillForm from "./createBillForm";

export default async function CreateBill() {
  const locale = await getLocale();
  // Keep the currency catalog and labels identical for SSR and hydration.
  return <CreateBillForm currencyOptions={getCurrencyOptions(CURRENCY_CODES, locale)} />;
}
