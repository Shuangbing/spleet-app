import type { Locale } from "./locales";

export const receiptCategories = ["restaurant", "cafe", "groceries", "shopping", "transport", "lodging", "leisure", "health", "other"] as const;
export type ReceiptCategory = (typeof receiptCategories)[number];
type ReceiptLabel = ReceiptCategory | "breakfast" | "lunch" | "dinner";

const labels: Record<Locale, Record<ReceiptLabel, string>> = {
  zh: { restaurant: "餐饮", cafe: "咖啡", groceries: "食品杂货", shopping: "购物", transport: "交通", lodging: "住宿", leisure: "娱乐", health: "医疗", other: "消费", breakfast: "早餐", lunch: "午餐", dinner: "晚餐" },
  ja: { restaurant: "外食", cafe: "カフェ", groceries: "食料品", shopping: "買い物", transport: "交通", lodging: "宿泊", leisure: "娯楽", health: "医療", other: "支出", breakfast: "朝食", lunch: "昼食", dinner: "夕食" },
  en: { restaurant: "Dining", cafe: "Cafe", groceries: "Groceries", shopping: "Shopping", transport: "Transport", lodging: "Lodging", leisure: "Leisure", health: "Health", other: "Expense", breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" },
};

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const maxDescriptionLength = 15;

function categoryForTime(category: ReceiptCategory | null, time: string | null): ReceiptLabel {
  if (category !== "restaurant") return category ?? "other";
  const match = /^([01]\d|2[0-3]):[0-5]\d$/.exec(time ?? "");
  if (!match) return category;
  const hour = Number(match[1]);
  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 15) return "lunch";
  if (hour >= 17 && hour < 22) return "dinner";
  return category;
}

export function formatReceiptDescription(category: ReceiptCategory | null, merchant: string | null, time: string | null, locale: Locale) {
  const kind = categoryForTime(category, time);
  const label = labels[locale][kind];
  const name = merchant?.replace(/[()（）\s]+/g, " ").trim();
  if (!name) return kind === "other" ? null : label;

  const available = maxDescriptionLength - Array.from(segmenter.segment(label)).length - 2;
  const shortName = Array.from(segmenter.segment(name), ({ segment }) => segment).slice(0, available).join("").trimEnd();
  return `${label}(${shortName})`;
}
