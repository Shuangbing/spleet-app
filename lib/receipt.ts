import { z } from "zod";
import type { Bill } from "./redis";

export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
export const MAX_RECEIPT_BODY = Math.ceil(MAX_RECEIPT_BYTES / 3) * 4 + 1024;

export const receiptSchema = z.object({
  description: z.string().trim().min(1).max(100).nullable(),
  amount: z.number().finite().positive().max(Number.MAX_SAFE_INTEGER).nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/).nullable(),
}).strict();
export type Receipt = z.infer<typeof receiptSchema>;
export type ReceiptErrorCode = "format" | "tooLarge" | "unreadable" | "rateLimit" | "timeout" | "service";
export class ReceiptError extends Error {
  constructor(public readonly code: ReceiptErrorCode) { super(code); }
}

export function receiptFormPatch(receipt: Receipt, bill: Bill) {
  return {
    ...(receipt.description !== null ? { description: receipt.description } : {}),
    ...(receipt.amount !== null ? { amount: String(receipt.amount) } : {}),
    ...(bill.currency_mode === "multi" && receipt.currency !== null && bill.currencies.includes(receipt.currency)
      ? { currency: receipt.currency } : {}),
  };
}

export function receiptImageSize(width: number, height: number) {
  const scale = Math.min(1, 1280 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
