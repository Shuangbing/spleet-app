export const CURRENCY_CODES =
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("currency")
    : ["AUD", "CAD", "CHF", "CNY", "EUR", "GBP", "HKD", "JPY", "KRW", "MYR", "NZD", "SGD", "THB", "TWD", "USD", "VND"];

export type CurrencyOption = { code: string; label: string };

export function getCurrencyOptions(currencies: string[], locale: string): CurrencyOption[] {
  const names = typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(locale, { type: "currency", fallback: "none" })
    : null;

  return currencies.map((code) => {
    const name = names?.of(code);
    return { code, label: name ? `${code} — ${name}` : code };
  });
}

export function getCurrencyDigits(currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency })
    .resolvedOptions().maximumFractionDigits ?? 2;
}

export function toMinorUnits(amount: number, currency: string) {
  const digits = getCurrencyDigits(currency);
  const units = Math.round(amount * 10 ** digits);
  return Number.isSafeInteger(units) && Number(amount.toFixed(digits)) === amount
    ? units
    : null;
}

export function formatCurrencyAmount(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(amount);
}
