import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as AuthApi from "@/api/identity/auth";
import { registerFan } from "@/api/identity/auth";
import { ApiError } from "@/lib/http/errors";
import { dismissToast, useCurrentToast } from "@/store/toast";
import { RegisterView } from "./RegisterView";

vi.mock("@/api/identity/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof AuthApi>()),
  registerFan: vi.fn(),
}));

async function fillValidForm(user: UserEvent) {
  await user.type(screen.getByLabelText("Họ tên"), "Nguyễn Văn A");
  await user.type(screen.getByLabelText("Email"), "user@gmail.com");
  await user.type(screen.getByLabelText("Mật khẩu"), "12345678");
  await user.type(screen.getByLabelText("Nhập lại mật khẩu"), "12345678");
  await user.click(screen.getByRole("checkbox"));
}

// Thân hàm có ngoặc: hàm nào beforeEach trả về thì Vitest gọi lúc dọn test, mà mockReset() trả về chính mock.
beforeEach(() => {
  vi.mocked(registerFan).mockReset();
});
afterEach(() => act(() => dismissToast()));

describe("RegisterView (/dang-ky)", () => {
  it("marks the invalid fields, focuses the first and does not call the API", async () => {
    const user = userEvent.setup();
    render(<RegisterView />);

    await user.click(screen.getByRole("button", { name: "Đăng ký" }));

    expect(screen.getByText("Họ tên 1–100 ký tự.")).toBeInTheDocument();
    expect(screen.getByText("Email không hợp lệ.")).toBeInTheDocument();
    expect(screen.getByText("Cần đồng ý cho hệ thống xử lý dữ liệu cá nhân để đăng ký.")).toBeInTheDocument();
    const fullName = screen.getByRole("textbox", { name: /^Họ tên/ });
    expect(fullName).toHaveFocus();
    expect(fullName).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox", { name: /^Email/ })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-invalid", "true");
    expect(registerFan).not.toHaveBeenCalled();
  });

  it("sends the trimmed form and confirms the new account", async () => {
    const user = userEvent.setup();
    vi.mocked(registerFan).mockResolvedValue({ id: "u1", email: "user@gmail.com" });
    render(<RegisterView />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Đăng ký" }));

    expect(registerFan).toHaveBeenCalledWith({ email: "user@gmail.com", password: "12345678", full_name: "Nguyễn Văn A", phone: undefined });
    expect(await screen.findByText(/Đã tạo tài khoản/)).toBeInTheDocument();
  });

  it("tells the user when the email is already registered (409)", async () => {
    const user = userEvent.setup();
    vi.mocked(registerFan).mockImplementation(async () => {
      throw new ApiError("Email đã tồn tại", 409, "EMAIL_EXISTS");
    });
    const toast = renderHook(() => useCurrentToast());
    render(<RegisterView />);

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Đăng ký" }));

    await vi.waitFor(() => expect(toast.result.current).toMatchObject({ msg: "Email này đã được đăng ký.", kind: "err" }));
    expect(screen.getByRole("button", { name: "Đăng ký" })).toBeEnabled();
  });
});
