"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button, Field, Icon, IconButton, Input, type IconName } from "@/components/ui";
import { ApiError, hasAccessTokenCookie, isRealTarget, refreshAccessToken } from "@/lib/http";
import { getSession } from "@/store/session";
import { useToast } from "@/store/toast";
import { login, restoreSession } from "@/api/identity/auth";
import { deskLogin } from "@/api/scoring/venue";
import { PUBLIC_PAGES, usePublicEvents, withEvent } from "@/features/competition/public-site";
import { areaAllows, AREA_ROLES, DEMO_ACCOUNT, firstAllowedScreen, type Role } from "@/lib/navigation";
import { setDeskToken, VENUE_MODE } from "@/lib/venue-mode";
import { claimAutoReturn } from "../auto-return";
import { isEmail } from "../register";
import { AuthCard } from "./AuthCard";
import { LoginHero } from "./LoginHero";

// Chỉ các khu cần tài khoản nội bộ; giám định vào bằng PIN ở màn riêng /judge/login.
const ROLES: { value: Role; label: string; icon: IconName }[] = [
  { value: "btc", label: "Ban tổ chức", icon: "users" },
  { value: "headjudge", label: "Trọng tài chính", icon: "swords" },
  { value: "admin", label: "Admin CMS", icon: "sheet" },
];

const NOTE: Partial<Record<Role, string>> = {
  btc: "Ban tổ chức nhập hồ sơ CLB, VĐV và đăng ký thi đấu thay CLB — CLB/HLV/VĐV không có tài khoản.",
  admin: "Thương mại, nội dung và tài khoản nội bộ. Cùng tài khoản nội bộ với Ban tổ chức, chuyển khu ở thanh bên.",
  headjudge: "Trọng tài chính điều hành sàn đấu và mở các màn chiếu, bảng chấm của sàn.",
};

// Chế độ venue (laptop sân): Trọng tài chính vào bằng mã bàn của laptop thay cho tài khoản cloud, mất Internet vẫn vào.
const DESK_NOTE = "Laptop sân: nhập mã bàn của laptop, không cần Internet. Các màn chiếu mở ở tab riêng từ thanh bên.";
const DESK_HOME = "/headjudge/tournaments";

// identity chạy BE thật thì không có tài khoản demo: phải nhập email và mật khẩu thật.
const REAL_IDENTITY = isRealTarget("identity");

// Câu báo khi trình duyệt không giữ được cookie vijj_admin_at, nên proxy không cho vào khu nội bộ.
const COOKIE_BLOCKED = "Trình duyệt không lưu được phiên đăng nhập (cookie bị chặn). Cho phép cookie của trang này rồi thử lại.";

// Câu báo khi tự quay lại vẫn bị đẩy về /login dù phiên còn hiệu lực.
const RETURN_FAILED = "Không vào lại được trang cũ dù phiên còn hiệu lực. Đăng nhập lại hoặc báo nhóm phát triển.";

// Câu báo khi bị đẩy về từ một khu mà không có phiên: refresh token hết hạn, bị thu hồi, chưa từng đăng nhập, hoặc là
// cookie của BE khác sau khi dev server đổi DEV_API_PROXY_TARGET (identity trả 401 và đã xóa cookie đó).
const SESSION_ENDED = "Cần đăng nhập để vào trang này: phiên trước (nếu có) đã hết hạn hoặc không còn hiệu lực.";

// Câu báo khi proxy không tìm được khóa đã ký token trong JWKS của identity nó kiểm (reason=key-mismatch) và làm mới
// token vẫn không qua. Production: identity vừa đổi cặp khóa, server web tải lại JWKS sau tối đa 30 giây. Dev: thêm khả
// năng server web và trình duyệt đang nói chuyện với 2 identity khác nhau (đổi BE mà chưa chạy lại npm run dev).
const KEY_MISMATCH =
  process.env.NODE_ENV === "development"
    ? "Server web chưa nhận ra khóa đã ký phiên đăng nhập. Thử lại sau 30 giây; vẫn lỗi thì tắt rồi chạy lại npm run dev."
    : "Server web chưa nhận ra khóa đã ký phiên đăng nhập (hệ thống vừa đổi khóa). Thử lại sau 30 giây; vẫn lỗi thì báo nhóm phát triển.";

// Đường dẫn thuộc một khu: chính trang gốc của khu (/btc) hoặc màn bên trong (/btc/...).
const isInArea = (path: string | null, area: Role) => !!path && (path === `/${area}` || path.startsWith(`/${area}/`));

// /login: đăng nhập tài khoản nội bộ qua identity (POST /api/identity/admin/auth/login → access token + cookie refresh).
// Ô vai trò chọn khu sẽ vào; giám định không có tài khoản nên có lối sang màn /judge/login (PIN).
export function LoginView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const reason = searchParams.get("reason");
  const nextArea = ROLES.find((r) => isInArea(next, r.value))?.value;
  const { data: events = [] } = usePublicEvents();
  // Bị đẩy về từ một khu (next=/admin/...) thì chọn sẵn đúng ô vai trò, để đăng nhập xong quay lại đúng trang.
  const [role, setRole] = useState<Role>(nextArea ?? "btc");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(REAL_IDENTITY ? "" : "vijj2026");
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const rolesRef = useRef<HTMLDivElement>(null);
  const [deskCode, setDeskCode] = useState("");
  const [tried, setTried] = useState(false);
  const deskMode = VENUE_MODE && role === "headjudge";
  const ev = events[0];
  const loginEmail = email.trim() || (REAL_IDENTITY ? "" : (DEMO_ACCOUNT[role] ?? ""));
  const emailError = !loginEmail ? "Nhập email tài khoản nội bộ." : !isEmail(loginEmail) ? "Email không hợp lệ." : "";
  const passwordError = password ? "" : "Nhập mật khẩu.";
  const deskError = deskCode.trim() ? "" : "Nhập mã bàn.";

  // Lỗi do máy chủ (sai thông tin, bị khóa, mất mạng) hiện bằng toast thả xuống ở đầu trang.
  const fail = (message: string) => toast(message, "err");

  // Ô vai trò theo mẫu radiogroup: Tab vào ô đang chọn, phím mũi tên đổi vai trò.
  const onRoleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!step) return;
    e.preventDefault();
    const i = ROLES.findIndex((r) => r.value === role);
    const nextRole = ROLES[(i + step + ROLES.length) % ROLES.length].value;
    setRole(nextRole);
    setTried(false);
    rolesRef.current?.querySelector<HTMLButtonElement>(`[data-role="${nextRole}"]`)?.focus();
  };

  // Proxy đẩy về đây khi cookie access token đã hết hạn (bỏ máy ~15 phút) trong lúc cookie refresh 7 ngày có thể còn:
  // thử khôi phục phiên rồi quay lại trang cũ. reason=forbidden là đã đăng nhập nhưng sai vai trò: chỉ báo, không tự
  // quay lại (quay lại sẽ bị proxy đẩy về tiếp). reason=key-mismatch (token ký bằng khóa proxy không biết) vẫn thử quay
  // lại một lần vì identity có thể vừa đổi cặp khóa và token làm mới sẽ ký bằng khóa mới; vẫn bị đẩy về thì báo đúng lý do.
  useEffect(() => {
    if (reason === "forbidden") {
      toast("Tài khoản đang đăng nhập không có quyền vào khu này. Đăng nhập bằng tài khoản khác.", "err");
      return;
    }
    const allowed = nextArea ? AREA_ROLES[nextArea] : null;
    if (!next || !nextArea || !allowed) return;
    // Bàn trên laptop sân không có phiên cloud để khôi phục: chờ nhập mã bàn.
    if (VENUE_MODE && nextArea === "headjudge") return;
    let cancelled = false;
    void (async () => {
      const restoreError = await restoreSession();
      if (cancelled) return;
      if (restoreError) return toast(restoreError.message, "err");
      const session = getSession();
      // Phiên đã mất: báo để người dùng biết vì sao phải đăng nhập lại, thay vì đứng im ở màn đăng nhập.
      if (!session) return toast(SESSION_ENDED, "err");
      if (!areaAllows(nextArea, session.user.roles)) return;
      // Bị đẩy về khi đang chuyển trang trong app (không tải lại): phiên còn trong bộ nhớ nên restoreSession không gọi
      // mạng, cookie thì đã hết hạn. Làm mới token để có cookie mới cho proxy; 401 thì phiên đã bị xóa, ở lại đăng nhập.
      if (!hasAccessTokenCookie()) {
        try {
          if (!(await refreshAccessToken())) return cancelled ? undefined : toast(SESSION_ENDED, "err");
        } catch (error) {
          if (!cancelled) toast(error instanceof Error ? error.message : "Không làm mới được phiên đăng nhập.", "err");
          return;
        }
      }
      if (cancelled) return;
      // Làm mới rồi vẫn không có cookie: trình duyệt chặn cookie, proxy sẽ đẩy về đây nữa nên dừng và báo.
      if (!hasAccessTokenCookie()) return toast(COOKIE_BLOCKED, "err");
      if (!claimAutoReturn(next)) return toast(reason === "key-mismatch" ? KEY_MISMATCH : RETURN_FAILED, "err");
      router.replace(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [next, nextArea, reason, router, toast]);

  // Laptop sân: đổi mã bàn lấy token bàn (POST /desk/login của venue), rồi vào màn đang chờ hoặc Chọn sàn.
  const submitDesk = async () => {
    setDeskToken((await deskLogin(deskCode.trim())).token);
    toast("Đã vào bàn trọng tài chính.");
    router.push(next && isInArea(next, "headjudge") ? next : DESK_HOME);
  };

  const submit = async () => {
    const firstInvalid = deskMode ? (deskError && "deskCode") : emailError ? "email" : passwordError && "password";
    if (firstInvalid) {
      setTried(true);
      formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setBusy(true);
    try {
      if (deskMode) return await submitDesk();
      // Đang có phiên của tài khoản khác: bỏ dữ liệu đã tải trước khi nhận token mới, kể cả khi tải hồ sơ mới lỗi.
      if (getSession()) queryClient.clear();
      const s = await login(loginEmail, password);
      if (!areaAllows(role, s.user.roles)) return fail(`Tài khoản ${s.user.email} không có quyền vào khu này. Chọn khu khác hoặc đăng nhập bằng tài khoản khác.`);
      if (!hasAccessTokenCookie()) return fail(COOKIE_BLOCKED);
      // Toast nằm ở store của Toaster (gốc layout), không thuộc trang /login, nên vẫn hiện ở trang đích sau router.push.
      toast(`Đăng nhập thành công. Chào ${s.user.fullName}!`);
      router.push(next && isInArea(next, role) ? next : firstAllowedScreen(role, s.user));
    } catch (e) {
      // 400 là lỗi validate của identity (message dạng mảng), không phải sai mật khẩu.
      if (e instanceof ApiError && e.status === 400) fail("Email hoặc mật khẩu không hợp lệ.");
      else fail(e instanceof Error ? e.message : "Không đăng nhập được.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="app theme-dai-hoi">
      <main className="login" aria-labelledby="login-title">
        <LoginHero />

        <div className="login-form">
          <AuthCard titleId="login-title" title="Đăng nhập" subtitle="Chọn vai trò để vào đúng bàn làm việc.">
            <form
              ref={formRef}
              className="login-stack"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <div className="field">
                <span className="lbl" id="login-role-lbl">
                  Vai trò
                </span>
                <div className="login-roles" role="radiogroup" aria-labelledby="login-role-lbl" ref={rolesRef} onKeyDown={onRoleKey}>
                  {ROLES.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      role="radio"
                      data-role={r.value}
                      aria-checked={r.value === role}
                      tabIndex={r.value === role ? 0 : -1}
                      onClick={() => {
                        setRole(r.value);
                        setTried(false);
                      }}
                    >
                      <Icon name={r.icon} size={18} />
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              {deskMode ? (
                <Field label="Mã bàn" error={tried && deskError}>
                  <Input
                    name="deskCode"
                    type="password"
                    autoComplete="off"
                    invalid={tried && !!deskError}
                    value={deskCode}
                    onChange={(e) => setDeskCode(e.target.value)}
                    placeholder="Mã bàn được giao cho trọng tài chính"
                  />
                </Field>
              ) : (
                <>
                  <Field label="Email" error={tried && emailError}>
                    <Input
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="username"
                      spellCheck={false}
                      invalid={tried && !!emailError}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={DEMO_ACCOUNT[role] && !REAL_IDENTITY ? `${DEMO_ACCOUNT[role]} (tài khoản demo)` : "Email tài khoản nội bộ"}
                    />
                  </Field>
                  <Field
                    as="div"
                    label={<label htmlFor="login-password">Mật khẩu</label>}
                    error={tried && passwordError && <span id="login-password-error">{passwordError}</span>}
                    help={capsLock && <span id="login-caps">Caps Lock đang bật.</span>}
                  >
                    <div className="login-pw">
                      <Input
                        name="password"
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        invalid={tried && !!passwordError}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        // Caps Lock bật là lý do sai mật khẩu hay gặp nhất: báo ngay dưới ô (keyup thấy cả lúc vừa bấm Caps Lock).
                        onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                        aria-describedby={[capsLock && "login-caps", tried && passwordError && "login-password-error"].filter(Boolean).join(" ") || undefined}
                      />
                      <IconButton
                        className="login-eye"
                        icon={showPassword ? "eyeOff" : "eye"}
                        label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                        aria-pressed={showPassword}
                        aria-controls="login-password"
                        onClick={() => setShowPassword((v) => !v)}
                      />
                    </div>
                  </Field>
                </>
              )}
              {(deskMode || NOTE[role]) && (
                <p className="login-note" aria-live="polite">
                  {deskMode ? DESK_NOTE : NOTE[role]}
                </p>
              )}
              <Button type="submit" variant="primary" size="lg" className="login-cta" loading={busy} loadingText="Đang đăng nhập…" aria-busy={busy}>
                Đăng nhập
              </Button>
              <div className="login-divider" aria-hidden="true">
                <i />
                Không cần đăng nhập
                <i />
              </div>
              <nav className="login-links" aria-label="Trang công khai, không cần đăng nhập">
                <Button variant="ghost" icon="calendar" href={withEvent(PUBLIC_PAGES.lich.path, ev?.id)}>
                  Lịch thi đấu
                </Button>
                <Button variant="ghost" icon="bracket" href={withEvent(PUBLIC_PAGES.bd.path, ev?.id)}>
                  Bảng đấu
                </Button>
                <Button variant="ghost" icon="trophySm" href={withEvent(PUBLIC_PAGES.kq.path, ev?.id)}>
                  Kết quả
                </Button>
                <Button variant="ghost" icon="flag" href="/judge/login" className="is-wide">
                  Giám định: vào bằng PIN
                </Button>
                <Button variant="ghost" icon="users" href="/dang-ky" className="is-wide">
                  Người hâm mộ: đăng ký tài khoản
                </Button>
              </nav>
            </form>
          </AuthCard>
        </div>
      </main>
    </div>
  );
}
