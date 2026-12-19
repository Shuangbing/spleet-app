import { z } from "zod";
import { CURRENCY_CODES, toMinorUnits } from "./currency";
import type { Bill } from "./redis";

const currencyCode = z.string().trim().toUpperCase().refine(
  (code) => CURRENCY_CODES.includes(code),
  "unsupported currency"
);

export const currencySettingsInput = z.discriminatedUnion("currency_mode", [
  z.object({ currency_mode: z.undefined().optional(), currencies: z.undefined().optional() }),
  z.object({ currency_mode: z.literal("single"), currencies: currencyCode.array().length(1) }),
  z.object({ currency_mode: z.literal("multi"), currencies: currencyCode.array().min(2) }),
]).refine(
  ({ currencies }) => !currencies || new Set(currencies).size === currencies.length,
  { message: "currencies must be unique", path: ["currencies"] }
);

export function transactionInput(bill: Bill) {
  const participantIds = new Set(bill.participants.map(({ id }) => id));
  const participantId = z.string().refine((id) => participantIds.has(id), "participant not found");

  return z.object({
    payer: participantId,
    beneficiaries: participantId.array().nonempty()
      .refine((ids) => new Set(ids).size === ids.length, "beneficiaries must be unique"),
    amount: z.number().finite().min(0),
    description: z.string().max(100),
    currency: currencyCode.optional(),
  }).transform(({ payer, beneficiaries, amount, description, currency }, ctx) => {
    const selectedCurrency = currency ?? (bill.currency_mode === "single" ? bill.currencies[0] : undefined);

    if (bill.currency_mode && (!selectedCurrency || !bill.currencies.includes(selectedCurrency))) {
      ctx.addIssue({ code: "custom", path: ["currency"], message: "select a currency supported by this group" });
      return z.NEVER;
    }
    if (!bill.currency_mode && selectedCurrency && selectedCurrency !== "JPY") {
      ctx.addIssue({ code: "custom", path: ["currency"], message: "this group only supports JPY" });
      return z.NEVER;
    }
    if (bill.currency_mode && selectedCurrency && toMinorUnits(amount, selectedCurrency) === null) {
      ctx.addIssue({ code: "custom", path: ["amount"], message: "invalid amount for the selected currency" });
      return z.NEVER;
    }

    return {
      payer_id: payer,
      beneficiary_ids: beneficiaries,
      amount,
      description,
      ...(bill.currency_mode && selectedCurrency ? { currency: selectedCurrency } : {}),
    };
  });
}
