import { describe, expect, it } from "vitest";
import { validateRegister, type IRegisterForm } from "./register";

const ok: IRegisterForm = { fullName: "Nguyễn Văn A", email: "a@gmail.com", phone: "0912345678", password: "12345678", again: "12345678", consent: true };

describe("validateRegister", () => {
  it("accepts a valid form, phone optional", () => {
    expect(validateRegister(ok)).toEqual({});
    expect(validateRegister({ ...ok, phone: "" })).toEqual({});
  });

  it("reports every broken field under its own key", () => {
    const errors = validateRegister({ fullName: " ", email: "x", phone: "12", password: "123", again: "456", consent: false });
    expect(Object.keys(errors).sort()).toEqual(["again", "consent", "email", "fullName", "password", "phone"]);
  });

  it("limits password by bytes, not characters", () => {
    expect(Object.keys(validateRegister({ ...ok, password: "á".repeat(37), again: "á".repeat(37) }))).toEqual(["password"]);
  });
});
