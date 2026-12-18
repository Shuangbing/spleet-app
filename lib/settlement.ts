import { getCurrencyDigits, toMinorUnits } from "./currency";
import type { Bill, Participant, Transaction } from "./redis";

export type PaymentSuggestion = {
  from: string;
  to: string;
  amount: number;
};

export type SettlementGroup = {
  currency?: string;
  suggestions: PaymentSuggestion[];
};

function settle(participants: Participant[], transactions: Transaction[], currency?: string) {
  const balances = new Map(participants.map(({ id, name }) => [id, { name, paid: 0, owed: 0 }]));
  const scale = currency ? 10 ** getCurrencyDigits(currency) : 1;
  const suggestions: PaymentSuggestion[] = [];

  for (const transaction of transactions) {
    const payer = balances.get(transaction.payer_id);
    const beneficiaries = transaction.beneficiary_ids.map((id) => balances.get(id));
    if (!payer || !beneficiaries.length || beneficiaries.some((beneficiary) => !beneficiary)) continue;

    const amount = currency ? toMinorUnits(transaction.amount, currency) : transaction.amount;
    if (amount === null) continue;
    payer.paid += amount;

    // For configured currencies, share any indivisible minor units in beneficiary order.
    const share = currency ? Math.floor(amount / beneficiaries.length) : amount / beneficiaries.length;
    const remainder = currency ? amount % beneficiaries.length : 0;
    beneficiaries.forEach((beneficiary, index) => {
      if (beneficiary) beneficiary.owed += share + (index < remainder ? 1 : 0);
    });
  }

  const net = Array.from(balances.values(), ({ name, paid, owed }) => ({ name, amount: paid - owed }));
  const minimum = currency ? 1 : 1e-6;
  const debtors = net.filter(({ amount }) => amount <= -minimum);
  const creditors = net.filter(({ amount }) => amount >= minimum);

  let from = 0;
  let to = 0;
  while (from < debtors.length && to < creditors.length) {
    const debtor = debtors[from];
    const creditor = creditors[to];
    const amount = Math.min(-debtor.amount, creditor.amount);
    suggestions.push({ from: debtor.name, to: creditor.name, amount: amount / scale });

    debtor.amount += amount;
    creditor.amount -= amount;
    if (-debtor.amount < minimum) from++;
    if (creditor.amount < minimum) to++;
  }
  return suggestions;
}

export function generateSettlementGroups(bill: Bill): SettlementGroup[] {
  if (!bill.currency_mode) {
    return [{ suggestions: settle(bill.participants, bill.transactions) }];
  }

  const transactionsByCurrency = new Map(bill.currencies.map((currency) => [currency, [] as Transaction[]]));
  for (const transaction of bill.transactions) {
    if (transaction.currency) transactionsByCurrency.get(transaction.currency)?.push(transaction);
  }

  return Array.from(transactionsByCurrency, ([currency, transactions]) => ({
    currency,
    suggestions: settle(bill.participants, transactions, currency),
  }));
}
