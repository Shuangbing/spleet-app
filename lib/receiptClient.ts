import { MAX_RECEIPT_BYTES, MAX_SOURCE_BYTES, RECEIPT_TYPES, ReceiptError, receiptImageSize, receiptSchema } from "./receipt";

const RECEIPT_SOFT_TARGET_BYTES = 320 * 1024;

function encodeReceipt(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

export async function compressReceipt(file: File): Promise<Blob> {
  if (!RECEIPT_TYPES.includes(file.type as typeof RECEIPT_TYPES[number])) throw new ReceiptError("format");
  if (file.size > MAX_SOURCE_BYTES) throw new ReceiptError("tooLarge");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const dimensions = receiptImageSize(image.naturalWidth, image.naturalHeight);
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) throw new ReceiptError("format");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let blob = await encodeReceipt(canvas, 0.8);
    if (!blob) throw new ReceiptError("format");
    // Keep the same pixel dimensions so small print stays readable.
    if (blob.size > RECEIPT_SOFT_TARGET_BYTES) {
      const smaller = await encodeReceipt(canvas, 0.72);
      if (smaller && smaller.size < blob.size) blob = smaller;
    }
    if (blob.size > MAX_RECEIPT_BYTES) throw new ReceiptError("tooLarge");
    return blob;
  } catch (error) {
    if (error instanceof ReceiptError) throw error;
    throw new ReceiptError("format");
  } finally { URL.revokeObjectURL(url); }
}

export async function uploadReceipt(blob: Blob, signal: AbortSignal, locale: string) {
  let response;
  try {
    response = await fetch("/api/receipt/parse", {
      method: "POST", headers: { "Content-Type": blob.type, "X-Receipt-Locale": locale },
      body: blob, signal,
    });
  } catch {
    throw new ReceiptError(signal.aborted ? "timeout" : "service");
  }
  if (!response.ok) {
    const code = response.status === 429 ? "rateLimit" : response.status === 413 ? "tooLarge" :
      response.status === 422 ? "unreadable" : response.status === 504 ? "timeout" :
      response.status === 400 ? "format" : "service";
    throw new ReceiptError(code);
  }
  const body = await response.json();
  const result = receiptSchema.safeParse(body.data);
  if (body.result !== "success" || !result.success) throw new ReceiptError("service");
  return result.data;
}
