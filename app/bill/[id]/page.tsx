"use client";
import { useTranslations } from "next-intl";
import type { Bill, Transaction } from "@/lib/redis";
import { Button } from "@/components/ui/button";
import { fetchData } from "@/lib/utils";
import { generateSettlementGroups } from "@/lib/settlement";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useSWRConfig } from "swr";
import { updateRecentBills } from "@/lib/clientUtils";
import PaymentSuggestionList from "@/components/ui/paymentSuggestionList";
import TransactionItem from "@/components/ui/transactionItem";
import TransactionEditor from "@/components/ui/transactionEditor";
import BillHeader from "@/components/ui/billHeader";

export default function BillPage({ params }: { params: { id: string } }) {
  const billId = params.id;
  const t = useTranslations("BillPage");
  const { data } = useSWR<Bill>(`/api/bill/${params.id}`, fetchData);
  const [isOpenTransactionEditor, setOpenTransactionEditor] = useState(false);
  const { mutate } = useSWRConfig();
  const [editorType, setEditorType] = useState<"new" | "edit">("new");
  const [currentTransaction, setCurrentTransaction] =
    useState<Transaction | null>(null);

  const handleAddTransactionButtonClick = () => {
    setOpenTransactionEditor(false);
    mutate(`/api/bill/${billId}`);
  };

  const handleTransactionItemClick = (transaction: Transaction) => {
    setCurrentTransaction(transaction);
    setEditorType("edit");
    setOpenTransactionEditor(true);
  };

  useEffect(() => {
    if (data && data.transactions.length === 0) {
      setOpenTransactionEditor(true);
    }
  }, [data]);

  const settlementGroups = useMemo(() => data ? generateSettlementGroups(data) : [], [data]);

  useEffect(() => {
    if (!data) {
      return;
    }
    updateRecentBills({ id: billId, name: data.bill_name });
  }, [billId, data]);

  if (!data) {
    return null;
  }

  return (
    <main className="flex-1 overflow-auto p-4 sm:p-6">
      <div className="mx-auto max-w-md">
        <BillHeader
          billName={data.bill_name}
          participants={data.participants}
          currencies={data.currencies}
        />
        {!isOpenTransactionEditor ? (
          <>
            <Button
              className="w-full"
              variant="outline"
              onClick={() => {
                setEditorType("new");
                setCurrentTransaction(null);
                setOpenTransactionEditor(true);
              }}
            >
              {t("addTransactionTitle")}
            </Button>

            <div className="grid gap-4 mt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">
                  {t("recentTransactionsTitle")}
                </h2>
              </div>
              <div className="grid gap-2">
                {data.transactions
                  .slice()
                  .reverse()
                  .map((transaction) => (
                    <TransactionItem
                      onClick={() => handleTransactionItemClick(transaction)}
                      key={`transaction_${transaction.id}`}
                      transaction={transaction}
                      participants={data.participants}
                    />
                  ))}
              </div>

              {data.transactions.length > 0 && (data.currency_mode === "multi" ||
                settlementGroups.some(({ suggestions }) => suggestions.length > 0)) ? (
                <section className="grid gap-3">
                  <h2 className="text-xl font-semibold">{t("paymentSuggestionsTitle")}</h2>
                  {settlementGroups.map(({ currency, suggestions }) => (
                    <div key={currency ?? "legacy-jpy"}>
                      {data.currency_mode === "multi" && (
                        <h3 className="mb-2 font-semibold">{currency}</h3>
                      )}
                      {suggestions.length ? (
                        <PaymentSuggestionList currency={currency} suggestions={suggestions} />
                      ) : (
                        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">{t("noPaymentsNeeded")}</p>
                      )}
                    </div>
                  ))}
                </section>
              ) : null}
            </div>
          </>
        ) : null}

        {isOpenTransactionEditor ? (
          <TransactionEditor
            editorType={editorType}
            billId={billId}
            participants={data.participants}
            currencies={data.currencies}
            transaction={currentTransaction}
            handleAddTransactionButtonClick={handleAddTransactionButtonClick}
            handleBackButtonClick={() => setOpenTransactionEditor(false)}
          />
        ) : null}
      </div>
    </main>
  );
}
