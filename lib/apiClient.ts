export class ApiError extends Error {
  constructor(public readonly status: number) {
    super(`API request failed (${status})`);
    this.name = "ApiError";
  }
}

type Envelope<T> = { result?: string; data?: T };

async function request<T>(url: string, init?: RequestInit): Promise<Envelope<T>> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiError(0);
  }

  if (!response.ok) throw new ApiError(response.status);
  if (response.status === 204) return {};

  const payload: Envelope<T> | null = await response.json().catch(() => null);
  if (payload?.result !== "success") throw new ApiError(502);
  return payload;
}

export async function getData<T>(url: string): Promise<T> {
  const { data } = await request<T>(url);
  if (data == null) throw new ApiError(502);
  return data;
}

export async function sendData<T = void>(url: string, data?: unknown): Promise<T | undefined> {
  return (await request<T>(url, {
    method: data === undefined ? "DELETE" : "POST",
    ...(data === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }),
  })).data;
}

export function requestErrorKey(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0) return "offline";
    if (error.status === 404 || error.status === 410) return "missing";
    if (error.status === 400 || error.status === 422) return "invalid";
    if (error.status === 429) return "rateLimit";
    if (error.status >= 500) return "service";
  }
  return "unexpected";
}
