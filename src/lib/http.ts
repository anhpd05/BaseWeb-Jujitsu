/** Error returned by the API layer; `message` is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

/** Thin fetch wrapper for when the backend exists. Not used while data comes from lib/mock-db. */
export async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE_URL + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.message ?? `Lỗi máy chủ (${res.status})`, res.status);
  }
  return res.json() as Promise<T>;
}
