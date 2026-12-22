import { readReceiptBody, recognizeReceipt, receiptFailure } from "@/lib/receiptServer";

export const runtime = "nodejs";
export const maxDuration = 40;

export async function POST(request: Request) {
  try {
    const image = await readReceiptBody(request);
    const data = await recognizeReceipt(image);
    return Response.json({ result: "success", data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const { code, status } = receiptFailure(error);
    return Response.json({ result: "failed", code }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
