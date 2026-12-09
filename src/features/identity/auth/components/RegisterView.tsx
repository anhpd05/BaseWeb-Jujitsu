"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert, Button } from "@/components/ui";
import { DaiHoiRibbons } from "@/components/patterns";
import { useToast } from "@/store/toast";
import { ApiError } from "@/lib/http";
import { registerFan } from "@/api/identity/auth";
import { validateRegister, type IRegisterForm } from "../register";

const EMPTY: IRegisterForm = { fullName: "", email: "", phone: "", password: "", again: "", consent: false };

// /dang-ky: fan tự tạo tài khoản (POST /auth/register). Lỗi hiện gộp sau lần bấm đầu; email trùng thì BE trả 409.
export function RegisterView() {
  const toast = useToast();
  const [form, setForm] = useState<IRegisterForm>(EMPTY);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const errors = validateRegister(form);
  const set = <K extends keyof IRegisterForm>(key: K, value: IRegisterForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    if (errors.length) return setTried(true);
    setBusy(true);
    try {
      await registerFan({ email: form.email.trim(), password: form.password, full_name: form.fullName.trim(), phone: form.phone.trim() || undefined });
      setDone(true);
    } catch (e) {
      toast(e instanceof ApiError && e.status === 409 ? "Email này đã được đăng ký." : e instanceof Error ? e.message : "Không đăng ký được.", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app theme-dai-hoi">
      <main className="login" aria-labelledby="register-title">
        <section className="login-form">
          <DaiHoiRibbons className="login-ribbons" />
          <div className="login-card">
            <h1 className="login-h1" id="register-title">
              Đăng ký tài khoản
            </h1>
            <p className="sub">Tài khoản người hâm mộ: theo dõi giải, VĐV và nhận Xu nhiệm vụ trên ứng dụng.</p>
            {done ? (
              <div className="login-stack">
                <Alert tone="ok" icon={null}>
                  Đã tạo tài khoản. Đăng nhập trên ứng dụng bằng email vừa đăng ký.
                </Alert>
                <Button variant="ghost" href="/">
                  Về trang chủ
                </Button>
              </div>
            ) : (
              <form
                className="login-stack"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
              >
                {tried && errors.length > 0 && (
                  <Alert tone="err" icon={null}>
                    {errors.map((m) => (
                      <div key={m}>{m}</div>
                    ))}
                  </Alert>
                )}
                <label className="field">
                  <span className="lbl">Họ tên</span>
                  <input className="inp" autoComplete="name" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
                </label>
                <label className="field">
                  <span className="lbl">Email</span>
                  <input className="inp" type="email" inputMode="email" autoComplete="email" spellCheck={false} value={form.email} onChange={(e) => set("email", e.target.value)} />
                </label>
                <label className="field">
                  <span className="lbl">Số điện thoại (không bắt buộc)</span>
                  <input className="inp" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </label>
                <label className="field">
                  <span className="lbl">Mật khẩu</span>
                  <input className="inp" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} />
                </label>
                <label className="field">
                  <span className="lbl">Nhập lại mật khẩu</span>
                  <input className="inp" type="password" autoComplete="new-password" value={form.again} onChange={(e) => set("again", e.target.value)} />
                </label>
                <label className="check">
                  <input type="checkbox" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} />
                  <span>Tôi đồng ý để hệ thống xử lý họ tên, email, số điện thoại của tôi nhằm tạo và quản lý tài khoản.</span>
                </label>
                <button type="submit" className="login-cta" disabled={busy} aria-busy={busy}>
                  {busy ? "Đang đăng ký…" : "Đăng ký"}
                </button>
                <p className="login-note">
                  Đã có tài khoản nội bộ? <Link href="/login">Đăng nhập</Link>
                </p>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
