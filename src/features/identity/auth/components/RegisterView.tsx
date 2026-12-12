"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { DaiHoiRibbons } from "@/components/patterns";
import { useToast } from "@/store/toast";
import { ApiError } from "@/lib/http";
import { registerFan } from "@/api/identity/auth";
import { validateRegister, type IRegisterForm } from "../register";
import { AuthCard } from "./AuthCard";

const EMPTY: IRegisterForm = { fullName: "", email: "", phone: "", password: "", again: "", consent: false };

// /dang-ky: fan tự tạo tài khoản (POST /auth/register). Lỗi hiện dưới từng ô sau lần bấm đầu; email trùng thì BE trả 409.
export function RegisterView() {
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<IRegisterForm>(EMPTY);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const all = validateRegister(form);
  // Chỉ hiện lỗi sau lần bấm đầu để người dùng không bị mắng khi mới gõ dở; từ đó lỗi cập nhật theo từng phím.
  const errors = tried ? all : {};
  const errorCount = Object.keys(errors).length;
  // Số lỗi chốt lúc bấm Đăng ký: câu tóm tắt là vùng role=alert nên chỉ đổi chữ khi bấm, không đổi theo từng phím.
  const [summaryCount, setSummaryCount] = useState(0);
  const set = <K extends keyof IRegisterForm>(key: K, value: IRegisterForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    const firstBad = Object.keys(all)[0];
    if (firstBad) {
      setTried(true);
      setSummaryCount(Object.keys(all).length);
      // Đưa con trỏ về ô lỗi đầu tiên để sửa ngay.
      formRef.current?.querySelector<HTMLElement>(`[name="${firstBad}"]`)?.focus();
      return;
    }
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
      <main className="login is-solo" aria-labelledby="register-title">
        <div className="login-form is-solo">
          <DaiHoiRibbons className="login-ribbons" />
          <AuthCard
            titleId="register-title"
            title="Đăng ký tài khoản"
            subtitle="Tài khoản người hâm mộ: theo dõi giải, VĐV và nhận Xu nhiệm vụ trên ứng dụng."
          >
            {done ? (
              <div className="login-stack">
                <Alert tone="ok" icon={null}>
                  Đã tạo tài khoản. Đăng nhập trên ứng dụng bằng email vừa đăng ký.
                </Alert>
                <Button variant="ghost" icon="calendar" href="/lich-thi-dau">
                  Xem lịch thi đấu
                </Button>
              </div>
            ) : (
              <form
                ref={formRef}
                className="login-stack"
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
              >
                {errorCount > 0 && (
                  <Alert tone="err" icon={null}>
                    {`Còn ${summaryCount} mục chưa hợp lệ. Sửa các ô được đánh dấu rồi bấm Đăng ký lại.`}
                  </Alert>
                )}
                <Field label="Họ tên" error={errors.fullName}>
                  <Input name="fullName" autoComplete="name" invalid={!!errors.fullName} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
                </Field>
                <Field label="Email" error={errors.email}>
                  <Input
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    spellCheck={false}
                    invalid={!!errors.email}
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                  />
                </Field>
                <Field label="Số điện thoại" hint="không bắt buộc" error={errors.phone}>
                  <Input name="phone" type="tel" inputMode="tel" autoComplete="tel" invalid={!!errors.phone} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                </Field>
                <Field label="Mật khẩu" error={errors.password}>
                  <Input
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    invalid={!!errors.password}
                    value={form.password}
                    onChange={(e) => set("password", e.target.value)}
                  />
                </Field>
                <Field label="Nhập lại mật khẩu" error={errors.again}>
                  <Input name="again" type="password" autoComplete="new-password" invalid={!!errors.again} value={form.again} onChange={(e) => set("again", e.target.value)} />
                </Field>
                <div className="field">
                  <label className="check">
                    <input
                      name="consent"
                      type="checkbox"
                      aria-invalid={!!errors.consent || undefined}
                      aria-describedby={errors.consent ? "register-consent-error" : undefined}
                      checked={form.consent}
                      onChange={(e) => set("consent", e.target.checked)}
                    />
                    <span>Tôi đồng ý để hệ thống xử lý họ tên, email, số điện thoại của tôi nhằm tạo và quản lý tài khoản.</span>
                  </label>
                  {errors.consent && (
                    <span id="register-consent-error" className="ferr" role="alert">
                      {errors.consent}
                    </span>
                  )}
                </div>
                <Button type="submit" variant="primary" size="lg" className="login-cta" loading={busy} loadingText="Đang đăng ký…" aria-busy={busy}>
                  Đăng ký
                </Button>
                <p className="login-note">
                  Đã có tài khoản nội bộ? <Link href="/login">Đăng nhập</Link>
                </p>
              </form>
            )}
          </AuthCard>
        </div>
      </main>
    </div>
  );
}
