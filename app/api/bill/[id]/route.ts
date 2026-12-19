
import { RedisClient, type Bill } from "@/lib/redis";
import { createFailedNextResponse, createSuccessNextResponse, generateUuid } from "@/lib/apiResponse";
import { transactionInput } from "@/lib/billInput";

const redisClient = new RedisClient();

export async function GET(_: Request,
  { params }: { params: { id: string } }) {
  const billId = params.id
  const result = await redisClient.getBill<Bill>(billId)

  if (!result) {
    return createFailedNextResponse({ message: 'not found bill', status: 404 })
  }
  return createSuccessNextResponse<Bill>({ data: result })
}

export async function POST(req: Request,
  { params }: { params: { id: string } }) {


  const billId = params.id
  const currentBill = await redisClient.getBill<Bill>(billId)


  if (!currentBill) {
    return createFailedNextResponse({ message: 'bill not found', status: 404 })
  }

  const response = transactionInput(currentBill).safeParse(await req.json().catch(() => null));

  if (!response.success) {
    const { errors } = response.error;
    const combinedMessages = errors.map(error => error.message).join(', ');
    return createFailedNextResponse({ message: combinedMessages })
  }

  const value = {
    id: generateUuid(),
    ...response.data,
    timestamp: Date.now(),
  }

  await redisClient.addTransaction(billId, value)

  return createSuccessNextResponse({ data: null })
}
