
import { RedisClient, type Bill } from "@/lib/redis";
import { createFailedNextResponse, createSuccessNextResponse } from "@/lib/apiResponse";
import { transactionInput } from "@/lib/billInput";

const redisClient = new RedisClient();

export async function POST(req: Request,
  { params }: { params: { id: string, tid: string } }) {


  const billId = params.id
  const transactionId = params.tid
  const currentBill = await redisClient.getBill<Bill>(billId)

  if (!currentBill) {
    return createFailedNextResponse({ message: 'bill not found', status: 404 })
  }

  const currentTransaction = currentBill.transactions.find(transaction => transaction.id === transactionId)

  if (!currentTransaction) {
    return createFailedNextResponse({ message: 'transaction not found', status: 404 })
  }

  const response = transactionInput(currentBill).safeParse(await req.json().catch(() => null));

  if (!response.success) {
    const { errors } = response.error;
    const combinedMessages = errors.map(error => error.message).join(', ');
    return createFailedNextResponse({ message: combinedMessages })
  }

  const value = {
    id: currentTransaction.id,
    ...response.data,
    timestamp: Date.now(),
  }

  const updatedTransactions = currentBill.transactions.map(transaction =>
    transaction.id === currentTransaction.id
      ? { ...transaction, ...value }
      : transaction
  );

  await redisClient.editTransaction(billId, updatedTransactions)

  return createSuccessNextResponse({ data: null })
}


export async function DELETE(req: Request,
  { params }: { params: { id: string, tid: string } }) {


  const billId = params.id
  const transactionId = params.tid
  const currentBill = await redisClient.getBill<Bill>(billId)

  if (!currentBill) {
    return createFailedNextResponse({ message: 'bill not found', status: 404 })
  }

  const currentTransaction = currentBill.transactions.find(transaction => transaction.id === transactionId)

  if (!currentTransaction) {
    return createFailedNextResponse({ message: 'transaction not found', status: 404 })
  }


  const updatedTransactions = currentBill.transactions.filter(transaction => transaction.id !== currentTransaction.id)

  await redisClient.editTransaction(billId, updatedTransactions)

  return createSuccessNextResponse({ data: null })
}
