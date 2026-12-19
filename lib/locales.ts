export const locales = ["en", "ja", "zh"] as const;
export type Locale = (typeof locales)[number];

export function resolveLocale(value: string | undefined): Locale {
  return locales.find((locale) => locale === value) ?? "ja";
}
