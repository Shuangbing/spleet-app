import assert from "node:assert/strict";
import { test } from "node:test";
import { currencySettingsInput, transactionInput } from "../lib/billInput";
import type { Bill, Transaction } from "../lib/redis";
import { generateSettlementGroups } from "../lib/settlement";

const participants = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
  { id: "c", name: "Carol" },
];

const bill = (transactions: Transaction[] = []): Bill => ({
  bill_name: "Trip",
  participants,
  transactions,
  currency_mode: "multi",
  currencies: ["USD", "JPY", "CNY"],
});

function expense(
  amount: number,
  payer_id: string,
  beneficiary_ids: string[],
  currency?: string
): Transaction {
  return {
    id: "expense",
    description: "Dinner",
    timestamp: 1,
    amount,
    payer_id,
    beneficiary_ids,
    ...(currency ? { currency } : {}),
  };
}

test("currency settings require the right number of distinct supported currencies", () => {
  assert.equal(currencySettingsInput.safeParse({}).success, true);
  assert.deepEqual(currencySettingsInput.parse({ currency_mode: "multi", currencies: ["usd", " JPY "] }), {
    currency_mode: "multi",
    currencies: ["USD", "JPY"],
  });
  for (const settings of [
    { currency_mode: "multi", currencies: ["USD"] },
    { currency_mode: "multi", currencies: ["USD", "usd"] },
    { currency_mode: "multi", currencies: ["USD", "XXX"] },
    { currency_mode: "single", currencies: ["USD", "JPY"] },
    { currencies: ["USD", "JPY"] },
  ]) {
    assert.equal(currencySettingsInput.safeParse(settings).success, false);
  }
});

test("transaction writes enforce the group's currency list and minor units", () => {
  const input = transactionInput(bill());
  const base = { payer: "a", beneficiaries: ["b"], description: "Dinner" };
  assert.equal(input.safeParse({ ...base, amount: 5 }).success, false);
  assert.equal(input.safeParse({ ...base, amount: 5, currency: "EUR" }).success, false);
  assert.equal(input.safeParse({ ...base, amount: 5.5, currency: "JPY" }).success, false);
  assert.equal(input.safeParse({ ...base, amount: 5.001, currency: "USD" }).success, false);
  assert.equal(input.parse({ ...base, amount: 5.5, currency: "usd" }).currency, "USD");
  // The same validation applies when moving an existing transaction to a different currency.
  assert.equal(input.parse({ ...base, amount: 6, currency: "JPY" }).currency, "JPY");
});

test("opposite debts never cancel across currencies, but do within the same currency", () => {
  const groups = generateSettlementGroups(bill([
    expense(20.75, "a", ["b"], "USD"),
    expense(10.5, "b", ["a"], "USD"),
    expense(10, "b", ["a"], "JPY"),
  ]));
  assert.deepEqual(groups, [
    { currency: "USD", suggestions: [{ from: "Bob", to: "Alice", amount: 10.25 }] },
    { currency: "JPY", suggestions: [{ from: "Alice", to: "Bob", amount: 10 }] },
    { currency: "CNY", suggestions: [] },
  ]);
});

test("indivisible expense shares retain the full amount without rounding each payment up", () => {
  const groups = generateSettlementGroups(bill([
    expense(100, "a", ["b", "c", "a"], "JPY"),
    expense(0.05, "a", ["b", "c"], "USD"),
  ]));
  assert.deepEqual(groups[0].suggestions, [
    { from: "Bob", to: "Alice", amount: 0.03 },
    { from: "Carol", to: "Alice", amount: 0.02 },
  ]);
  assert.deepEqual(groups[1].suggestions, [
    { from: "Bob", to: "Alice", amount: 34 },
    { from: "Carol", to: "Alice", amount: 33 },
  ]);
});

test("single-currency groups default to their configured code", () => {
  const singleBill: Bill = {
    ...bill([expense(12.5, "a", ["b"], "USD")]),
    currency_mode: "single",
    currencies: ["USD"],
  };
  assert.equal(transactionInput(singleBill).parse({
    payer: "a", beneficiaries: ["b"], description: "Dinner", amount: 12.5,
  }).currency, "USD");
  assert.deepEqual(generateSettlementGroups(singleBill), [
    { currency: "USD", suggestions: [{ from: "Bob", to: "Alice", amount: 12.5 }] },
  ]);
});

test("legacy groups accept and settle transactions without a currency field", () => {
  const legacyBill: Bill = { bill_name: "Existing trip", participants, transactions: [
    expense(5, "a", ["a", "b"]),
  ] };
  const input = transactionInput(legacyBill);
  const base = { payer: "a", beneficiaries: ["b"], description: "Dinner", amount: 5.5 };
  assert.equal(input.parse(base).currency, undefined);
  assert.equal(input.safeParse({ ...base, currency: "USD" }).success, false);
  assert.deepEqual(generateSettlementGroups(legacyBill), [
    { suggestions: [{ from: "Bob", to: "Alice", amount: 2.5 }] },
  ]);
});
