import assert from "node:assert/strict";
import { test } from "node:test";
import { createTranslator } from "next-intl";
import { ApiError, getData, requestErrorKey, sendData } from "../lib/apiClient";
import { resolveLocale } from "../lib/locales";
import en from "../messages/en.json";
import ja from "../messages/ja.json";
import zh from "../messages/zh.json";

test("group reads distinguish missing, service and network errors", async (t) => {
  const responses = [
    () => new Response(null, { status: 404 }),
    () => new Response("<html>Server error</html>", { status: 503 }),
    () => { throw new TypeError("Network error"); },
    () => Response.json({ result: "success" }),
  ];
  t.mock.method(globalThis, "fetch", async () => responses.shift()?.());

  for (const key of ["missing", "service", "offline", "service"]) {
    await assert.rejects(getData("/api/bill/a"), (error: unknown) => requestErrorKey(error) === key);
  }
});

test("failed mutations are not treated as if an expense was saved or deleted", async (t) => {
  const responses = [
    () => Response.json({ result: "failed" }, { status: 400 }),
    () => new Response(null, { status: 502 }),
    () => Response.json({ result: "success", data: null }),
  ];
  const fetch = t.mock.method(globalThis, "fetch", async () => responses.shift()?.());
  await assert.rejects(sendData("/api/bill/a", { amount: 10 }), (error: unknown) => requestErrorKey(error) === "invalid");
  await assert.rejects(sendData("/api/bill/a/transaction/b"), ApiError);
  await sendData("/api/bill/a/transaction/b");
  assert.equal((fetch.mock.calls[0].arguments[1] as RequestInit).method, "POST");
  assert.equal((fetch.mock.calls[1].arguments[1] as RequestInit).method, "DELETE");
});

test("all locales have the same message keys and their ICU messages render", () => {
  const keys = (messages: typeof en) => Object.entries(messages).flatMap(
    ([namespace, values]) => Object.keys(values).map((key) => `${namespace}.${key}`)
  ).sort();
  for (const [locale, messages] of Object.entries({ en, ja, zh })) {
    const messageKeys = keys(messages);
    assert.deepEqual(messageKeys, keys(en));
    const t = createTranslator({ locale, messages, onError: (error) => { throw error; } });
    for (const key of messageKeys) {
      const message = t(key as Parameters<typeof t>[0], { name: "Sam", count: 2, from: "Alex", to: "Sam", currency: "USD", digits: 2 });
      assert.ok(message.trim());
    }
    assert.match(t("Expense.amountPrecision", { digits: 0, currency: "JPY" }), /JPY/);
  }
});

test("unexpected locale cookies fall back to a supported language", () => {
  assert.equal(resolveLocale("zh"), "zh");
  assert.equal(resolveLocale("en"), "en");
  assert.equal(resolveLocale("not-a-locale"), "ja");
});
