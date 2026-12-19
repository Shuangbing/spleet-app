"use client";

const RECENT_BILLS = "RECENT_BILLS";
const LIMIT = 8;
export type RecentBill = { id: string; name: string };

function isRecentBill(value: unknown): value is RecentBill {
  return !!value && typeof value === "object" && "id" in value && "name" in value &&
    typeof value.id === "string" && /^[a-f0-9]{32}$/i.test(value.id) && typeof value.name === "string";
}

export function getRecentBills(): RecentBill[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RECENT_BILLS) ?? "[]");
    return Array.isArray(value) ? value.filter(isRecentBill).slice(0, LIMIT) : [];
  } catch {
    return [];
  }
}

export function updateRecentBills(bill: RecentBill) {
  try {
    const updated = [bill, ...getRecentBills().filter(({ id }) => id !== bill.id)].slice(0, LIMIT);
    localStorage.setItem(RECENT_BILLS, JSON.stringify(updated));
  } catch {
    // History is optional and should not prevent opening or editing a group.
  }
}
