import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { ApiError, messageForCode, shouldRetry, toApiError } from "./errors";

// Lỗi axios có response, như khi gateway/service trả status không phải 2xx.
const httpError = (status: number, data: unknown) => {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: "", headers: {}, config } as AxiosResponse;
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", config, {}, response);
};

describe("toApiError", () => {
  it("maps HTTP status to the error kind the screens branch on", () => {
    expect(toApiError(httpError(401, {})).kind).toBe("unauthorized");
    expect(toApiError(httpError(403, {})).kind).toBe("forbidden");
    expect(toApiError(httpError(404, {})).kind).toBe("notFound");
    expect(toApiError(httpError(409, {})).kind).toBe("business");
    expect(toApiError(httpError(429, {})).kind).toBe("rateLimited");
    expect(toApiError(httpError(500, {})).kind).toBe("unavailable");
  });

  it("turns a known error code into its Vietnamese sentence and keeps the code", () => {
    const e = toApiError(httpError(401, { statusCode: 401, message: "INVALID_CREDENTIALS" }));
    expect(e.message).toBe("Sai email hoặc mật khẩu.");
    expect(e.code).toBe("INVALID_CREDENTIALS");
    expect(e.status).toBe(401);
  });

  it("keeps a readable server message but hides Nest's internal English default body", () => {
    expect(toApiError(httpError(409, { code: "RULE_X", message: "Hạng mục đã khóa." })).message).toBe("Hạng mục đã khóa.");
    expect(toApiError(httpError(404, { statusCode: 404, message: "Cannot POST /api/x", error: "Not Found" })).message).toBe("Không tìm thấy dữ liệu.");
  });

  it("uses the generic sentence when validation returns a message array", () => {
    expect(toApiError(httpError(400, { message: ["full_name must be a string"] })).message).toBe("Yêu cầu không hợp lệ.");
  });

  it("separates a timeout from other failures without a response", () => {
    const timeout = new AxiosError("timeout", AxiosError.ETIMEDOUT);
    expect(toApiError(timeout).kind).toBe("timeout");
    expect(toApiError(new AxiosError("aborted", AxiosError.ECONNABORTED)).kind).toBe("network");
    expect(toApiError(new TypeError("Failed to fetch")).kind).toBe("network");
  });

  it("returns an ApiError unchanged", () => {
    const original = new ApiError("x", 409, "CODE");
    expect(toApiError(original)).toBe(original);
  });
});

describe("shouldRetry", () => {
  it("retries infrastructure errors at most twice", () => {
    const unavailable = new ApiError("", 503);
    expect(shouldRetry(0, unavailable)).toBe(true);
    expect(shouldRetry(1, unavailable)).toBe(true);
    expect(shouldRetry(2, unavailable)).toBe(false);
    expect(shouldRetry(0, new ApiError("", 0))).toBe(true);
  });

  it("never retries business, auth or unknown errors", () => {
    for (const status of [400, 401, 403, 404, 409]) expect(shouldRetry(0, new ApiError("", status))).toBe(false);
    expect(shouldRetry(0, new Error("boom"))).toBe(false);
  });
});

describe("messageForCode", () => {
  it("falls back to the generic sentence for an unknown code", () => {
    expect(messageForCode("PIN_INVALID")).toMatch(/PIN không đúng/);
    expect(messageForCode("SOMETHING_NEW")).toBe("Yêu cầu không hợp lệ.");
  });
});
