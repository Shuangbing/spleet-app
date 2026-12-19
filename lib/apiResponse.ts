import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export function generateUuid() {
  return randomUUID().replaceAll("-", "");
}

export function createSuccessNextResponse<T>({ message, data }: { message?: string; data?: T }) {
  return NextResponse.json({ result: "success", message, data });
}

export function createFailedNextResponse({ message, status = 400 }: { message?: string; status?: number }) {
  return NextResponse.json({ result: "failed", message }, { status });
}
