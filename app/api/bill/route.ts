
import { RedisClient, type Bill } from "@/lib/redis";
import { createFailedNextResponse, createSuccessNextResponse, generateUuid } from "@/lib/apiResponse";

import { z } from "zod";
import { currencySettingsInput } from "@/lib/billInput";

const redisClient = new RedisClient();

export async function POST(req: Request) {

  const schema = z.object({
    bill_name: z.string({ error: 'bill name is required' }).min(1, { error: 'bill name length min 1 char' }).max(50, { error: 'bill name length max 50 chars' }),
    participants: z.string({ error: 'participants name is required' }).min(1).max(50).array().nonempty({ error: 'participants must contain at least 1 person' }).max(50),
  }).and(currencySettingsInput);

  const response = schema.safeParse(await req.json().catch(() => null));

  if (!response.success) {
    const combinedMessages = response.error.issues.map(issue => issue.message).join(', ');
    return createFailedNextResponse({ message: combinedMessages })
  }

  const { bill_name: billName, participants, ...currencySettings } = response.data;

  const billId = generateUuid()
  const participantsWithId = participants.map((participant) => {
    return { name: participant, id: generateUuid() }
  })
  const value: Bill = { bill_name: billName, participants: participantsWithId, transactions: [], ...currencySettings }
  await redisClient.setBill<Bill>(billId, value)
  return createSuccessNextResponse({ data: { bill_id: billId } })
}
