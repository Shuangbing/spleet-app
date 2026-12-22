import { readReceiptBody, recognizeReceipt, receiptFailure } from "@/lib/receiptServer";
import { resolveLocale } from "@/lib/locales";

export const runtime = "nodejs";
export const maxDuration = 40;

export async function POST(request: Request) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const start = performance.now();
  const endPhase = (phase: string, since: number) => {
    const now = performance.now();
    headers.append("Server-Timing", `${phase};dur=${(now - since).toFixed(1)}`);
    return now;
  };
  let geminiStart: number | undefined;
  try {
    const image = await readReceiptBody(request);
    geminiStart = endPhase("body", start);
    const data = await recognizeReceipt(image, resolveLocale(request.headers.get("x-receipt-locale") ?? undefined));
    endPhase("gemini", geminiStart);
    return Response.json({ result: "success", data }, { headers });
  } catch (error) {
    const { code, status } = receiptFailure(error);
    if (geminiStart === undefined) endPhase("body", start);
    else endPhase("gemini", geminiStart);
    return Response.json({ result: "failed", code }, { status, headers });
  }
}
