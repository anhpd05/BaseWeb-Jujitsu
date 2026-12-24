import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status = 0,
    ) {
      super(message);
    }
    get kind() {
      return this.status === 401 ? "unauthorized" : "unavailable";
    }
  }
  return {
    ApiError,
    identity: { get: vi.fn(), post: vi.fn() },
    saveAccessToken: vi.fn(),
    endLocalSession: vi.fn(),
    setPermissionDeniedHandler: vi.fn(),
  };
});
vi.mock("@/lib/http", () => http);

import { getSession, setSession } from "@/store/session";
import { changePassword, login, logout, registerFan, restoreSession } from "./auth";

// auth.ts đăng ký hàm này lúc nạp module; lấy trước khi beforeEach xóa lịch sử gọi mock.
const onDenied = http.setPermissionDeniedHandler.mock.calls[0][0] as () => void;

const profile = { id: "7", email: "btc@vimma.vn", full_name: "Ban tổ chức", role: "BTC", permissions: [{ code: "EVENTS_LIST" }, { code: "MATCHES_LIST" }] };
const session = { user: { id: "7", email: "btc@vimma.vn", fullName: "Ban tổ chức", roles: ["BTC"], permissions: ["EVENTS_LIST", "MATCHES_LIST"] } };

beforeEach(() => {
  vi.clearAllMocks();
  setSession(undefined);
});

describe("login", () => {
  it("lưu access token rồi tải hồ sơ thành phiên (role đơn → mảng, quyền → mã)", async () => {
    http.identity.post.mockResolvedValueOnce({ access_token: "tok", expires_in: 900 });
    http.identity.get.mockResolvedValueOnce(profile);
    expect(await login("btc@vimma.vn", "secret")).toEqual(session);
    expect(http.identity.post).toHaveBeenCalledWith("/admin/auth/login", { email: "btc@vimma.vn", password: "secret" }, { anonymous: true });
    expect(http.saveAccessToken).toHaveBeenCalledWith("tok", 900);
    expect(getSession()).toEqual(session);
  });

  it("sai thông tin thì ném lỗi và không ghi phiên", async () => {
    http.identity.post.mockRejectedValueOnce(new http.ApiError("Sai mật khẩu", 401));
    await expect(login("btc@vimma.vn", "x")).rejects.toThrow("Sai mật khẩu");
    expect(getSession()).toBeUndefined();
  });
});

describe("restoreSession", () => {
  it("đã biết phiên thì không gọi mạng", async () => {
    setSession(null);
    expect(await restoreSession()).toBeNull();
    expect(http.identity.get).not.toHaveBeenCalled();
  });

  it("gộp các lần gọi cùng lúc thành một request", async () => {
    http.identity.get.mockResolvedValueOnce(profile);
    const [a, b] = await Promise.all([restoreSession(), restoreSession()]);
    expect([a, b]).toEqual([null, null]);
    expect(http.identity.get).toHaveBeenCalledTimes(1);
    expect(getSession()).toEqual(session);
  });

  it("401 thì xóa phiên local; lỗi hạ tầng thì trả lỗi để màn cho thử lại", async () => {
    http.identity.get.mockRejectedValueOnce(new http.ApiError("hết hạn", 401));
    expect(await restoreSession()).toBeNull();
    expect(http.endLocalSession).toHaveBeenCalledTimes(1);

    const down = new http.ApiError("503", 503);
    http.identity.get.mockRejectedValueOnce(down);
    expect(await restoreSession()).toBe(down);

    http.identity.get.mockRejectedValueOnce(new TypeError("boom"));
    expect((await restoreSession())?.message).toBe("Không khôi phục được phiên đăng nhập.");
  });
});

describe("logout", () => {
  it("luôn xóa phiên, kể cả khi không gọi được identity", async () => {
    setSession(session);
    http.identity.post.mockRejectedValueOnce(new Error("offline"));
    await expect(logout()).resolves.toBeUndefined();
    expect(http.endLocalSession).toHaveBeenCalled();
    expect(getSession()).toBeNull();
  });
});

describe("tài khoản", () => {
  it("đổi mật khẩu và đăng ký fan gọi đúng route", async () => {
    await changePassword("old", "new");
    await registerFan({ email: "fan@gmail.com", password: "12345678", full_name: "Fan" });
    expect(http.identity.post.mock.calls).toEqual([
      ["/admin/auth/change-password", { current: "old", next: "new" }],
      ["/auth/register", { email: "fan@gmail.com", password: "12345678", full_name: "Fan" }, { anonymous: true }],
    ]);
  });
});

describe("thiếu quyền", () => {
  it("tải lại hồ sơ của đúng tài khoản đang đăng nhập", async () => {
    setSession(session);
    http.identity.get.mockResolvedValueOnce({ ...profile, permissions: [{ code: "EVENTS_LIST" }] });
    onDenied();
    await vi.waitFor(() => expect(getSession()?.user.permissions).toEqual(["EVENTS_LIST"]));
  });
});
