import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_RECEIPT_BODY, MAX_RECEIPT_BYTES, ReceiptError, receiptFormPatch, receiptImageSize } from "../lib/receipt";
import { uploadReceipt } from "../lib/receiptClient";
import { parseReceiptResult, readReceiptBody, receiptFailure, recognizeReceipt, receiptResponseSchema } from "../lib/receiptServer";
import type { Bill } from "../lib/redis";

const base = { bill_name: "Trip", participants: [], transactions: [] };
const receipt = { description: "Cafe", amount: 123.45, currency: "USD" };
const image = { mimeType: "image/jpeg", data: Buffer.from([255, 216, 255, 224]).toString("base64") };
const request = (body: unknown) => new Request("http://localhost/api/receipt/parse", { method: "POST", body: JSON.stringify(body) });

test("receipt patch preserves fixed currencies and restricts multi groups", () => {
  const single: Bill = { ...base, currency_mode: "single", currencies: ["JPY"] };
  const multi: Bill = { ...base, currency_mode: "multi", currencies: ["JPY", "USD"] };
  assert.deepEqual(receiptFormPatch(receipt, single), { description: "Cafe", amount: "123.45" });
  assert.deepEqual(receiptFormPatch(receipt, base), { description: "Cafe", amount: "123.45" });
  assert.equal(receiptFormPatch(receipt, multi).currency, "USD");
  assert.equal(receiptFormPatch({ ...receipt, currency: "EUR" }, multi).currency, undefined);
  assert.deepEqual(receiptFormPatch({ description: null, amount: null, currency: null }, multi), {});
  assert.deepEqual(receiptFormPatch({ ...receipt, description: null }, multi), { amount: "123.45", currency: "USD" });
});

test("structured receipt output contains only real form fields and rejects fabricated shapes", () => {
  assert.deepEqual(Object.keys(receiptResponseSchema.properties ?? {}).sort(), ["amount", "currency", "description"]);
  assert.deepEqual(parseReceiptResult(JSON.stringify(receipt)), receipt);
  assert.equal(parseReceiptResult(JSON.stringify({ ...receipt, currency: null })).currency, null);
  for (const value of [undefined, "not json", "{}", JSON.stringify({ description: null, amount: null, currency: "JPY" }),
    JSON.stringify({ ...receipt, items: [] }), JSON.stringify({ ...receipt, amount: -1 }),
    JSON.stringify({ ...receipt, amount: "123" }), JSON.stringify({ ...receipt, description: "x".repeat(101) })]) {
    assert.throws(() => parseReceiptResult(value), (error: unknown) => error instanceof ReceiptError && error.code === "unreadable");
  }
});

test("image resizing caps the long edge without upscaling", () => {
  assert.deepEqual(receiptImageSize(4000, 3000), { width: 1280, height: 960 });
  assert.deepEqual(receiptImageSize(1000, 4000), { width: 320, height: 1280 });
  assert.deepEqual(receiptImageSize(320, 640), { width: 320, height: 640 });
});

test("upload validation enforces MIME, file signature and decoded size", async () => {
  assert.deepEqual(await readReceiptBody(request(image)), image);
  for (const body of [{ ...image, mimeType: "image/gif" }, { ...image, data: "not-base64" },
    { ...image, mimeType: "image/png" }, { data: image.data }, null]) {
    await assert.rejects(readReceiptBody(request(body)), (error: unknown) => error instanceof ReceiptError && error.code === "format");
  }
  const large = Buffer.alloc(MAX_RECEIPT_BYTES + 1).toString("base64");
  await assert.rejects(readReceiptBody(request({ ...image, data: large })), (error: unknown) => error instanceof ReceiptError && error.code === "tooLarge");
});

test("upload stream is bounded even without Content-Length", async () => {
  const oversized = new Request("http://localhost", { method: "POST", body: " ".repeat(MAX_RECEIPT_BODY + 1) });
  await assert.rejects(readReceiptBody(oversized), (error: unknown) => error instanceof ReceiptError && error.code === "tooLarge");
  const declared = request(image);
  declared.headers.set("content-length", String(MAX_RECEIPT_BODY + 1));
  await assert.rejects(readReceiptBody(declared), ReceiptError);
});

test("binary image uploads retain MIME and signature checks and have a raw byte limit", async () => {
  const binary = (body: Uint8Array<ArrayBuffer>, mimeType = "image/jpeg") => new Request("http://localhost", {
    method: "POST", headers: { "Content-Type": mimeType }, body,
  });
  const jpeg = Uint8Array.from(Buffer.from(image.data, "base64"));
  assert.deepEqual(await readReceiptBody(binary(jpeg)), image);
  for (const mimeType of ["image/png", "image/webp", "image/gif"]) {
    await assert.rejects(readReceiptBody(binary(jpeg, mimeType)), { code: "format" });
  }
  const big = new Uint8Array(MAX_RECEIPT_BYTES + 1);
  big.set(jpeg);
  await assert.rejects(readReceiptBody(binary(big)), { code: "tooLarge" });
  const declared = binary(jpeg);
  declared.headers.set("content-length", String(big.length));
  await assert.rejects(readReceiptBody(declared), { code: "tooLarge" });
});

test("browser uploads the image blob and reads the recognition result", async (t) => {
  const { POST } = await import("../app/api/receipt/parse/route");
  const jpeg = new Blob([Uint8Array.from(Buffer.from(image.data, "base64"))], { type: image.mimeType });
  const controller = new AbortController();
  const fetchMock = t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    if (input === "/api/receipt/parse") {
      assert.equal(init?.body, jpeg);
      assert.equal(init?.signal, controller.signal);
      return POST(new Request("http://localhost/api/receipt/parse", init));
    }
    const payload = JSON.parse(String(init?.body));
    assert.deepEqual(payload.contents[0].parts[0].inlineData, image);
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(receipt) }] } }] });
  });
  const oldKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-key";
  try {
    assert.deepEqual(await uploadReceipt(jpeg, controller.signal), receipt);
    assert.equal(fetchMock.mock.callCount(), 2);
  } finally {
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
  }
});

test("Gemini failures map to friendly codes without leaking provider errors", () => {
  assert.deepEqual(receiptFailure({ status: 429, message: "secret" }), { status: 429, code: "rateLimit" });
  assert.deepEqual(receiptFailure(new DOMException("aborted", "TimeoutError")), { status: 504, code: "timeout" });
  assert.deepEqual(receiptFailure(new ReceiptError("unreadable")), { status: 422, code: "unreadable" });
  assert.deepEqual(receiptFailure(new Error("API key secret")), { status: 503, code: "service" });
});

test("Gemini SDK sends only minimal schema and supports model override", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    assert.ok(url.includes("test-receipt-model"));
    const body = JSON.parse(String(init?.body));
    assert.equal(body.generationConfig.responseMimeType, "application/json");
    assert.deepEqual(Object.keys(body.generationConfig.responseSchema.properties).sort(), ["amount", "currency", "description"]);
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(receipt) }] } }] });
  });
  const oldKey = process.env.GEMINI_API_KEY;
  const oldModel = process.env.GEMINI_MODEL;
  process.env.GEMINI_API_KEY = "test-key";
  process.env.GEMINI_MODEL = "test-receipt-model";
  try { assert.deepEqual(await recognizeReceipt(image), receipt); }
  finally {
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = oldModel;
  }
});

test("receipt route returns a minimal success envelope and maps SDK failures", async (t) => {
  const { POST } = await import("../app/api/receipt/parse/route");
  const oldKey = process.env.GEMINI_API_KEY;
  const oldModel = process.env.GEMINI_MODEL;
  process.env.GEMINI_API_KEY = "test-key";
  delete process.env.GEMINI_MODEL;
  const outcomes = ["success", "rateLimit", "unreadable", "timeout"];
  const fetchMock = t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL) => {
    assert.ok(String(input).includes("gemini-3.5-flash-lite"));
    const outcome = outcomes.shift();
    if (outcome === "timeout") throw new DOMException("timed out", "TimeoutError");
    if (outcome === "rateLimit") return Response.json({ error: { code: 429, message: "provider private details", status: "RESOURCE_EXHAUSTED" } }, { status: 429 });
    const data = outcome === "unreadable" ? { description: null, amount: null, currency: null } : receipt;
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] });
  });
  try {
    const response = await POST(request(image));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("server-timing") ?? "", /^body;dur=[\d.]+, gemini;dur=[\d.]+$/);
    assert.deepEqual(await response.json(), { result: "success", data: receipt });
    for (const [status, code] of [[429, "rateLimit"], [422, "unreadable"], [504, "timeout"]]) {
      const failure = await POST(request(image));
      assert.equal(failure.status, status);
      assert.match(failure.headers.get("server-timing") ?? "", /gemini;dur=[\d.]+/);
      assert.deepEqual(await failure.json(), { result: "failed", code });
    }
    assert.equal(fetchMock.mock.callCount(), 4, "rate limit responses must not trigger retries");
    delete process.env.GEMINI_API_KEY;
    assert.equal((await POST(request(image))).status, 503);
    const invalid = await POST(request({ ...image, mimeType: "application/pdf" }));
    assert.equal(invalid.status, 400);
    assert.match(invalid.headers.get("server-timing") ?? "", /^body;dur=[\d.]+$/);
  } finally {
    if (oldKey === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.GEMINI_MODEL; else process.env.GEMINI_MODEL = oldModel;
  }
});
