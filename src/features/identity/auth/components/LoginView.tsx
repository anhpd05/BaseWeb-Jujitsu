"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Button, Icon, type IconName } from "@/components/ui";
import { ApiError, hasAccessTokenCookie, isRealTarget, refreshAccessToken } from "@/lib/http";
import { getSession } from "@/store/session";
import { useToast } from "@/store/toast";
import { login, restoreSession } from "@/api/identity/auth";
import { PUBLIC_PAGES, usePublicEvents, withEvent } from "@/features/competition/public-site";
import { formatDate } from "@/lib/format";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { areaAllows, AREA_ROLES, DEMO_ACCOUNT, firstAllowedScreen, homeOf, type Role } from "@/lib/navigation";
import { DaiHoiRibbons } from "@/components/patterns";
import { claimAutoReturn } from "../auto-return";

const ROLES: { value: Role; label: string; icon: IconName }[] = [
  { value: "btc", label: "Ban tổ chức", icon: "users" },
  { value: "headjudge", label: "Trọng tài chính", icon: "swords" },
  { value: "judge", label: "Giám định", icon: "flag" },
  { value: "admin", label: "Admin CMS", icon: "sheet" },
];

const NOTE: Partial<Record<Role, string>> = {
  btc: "Ban tổ chức nhập hồ sơ CLB, VĐV và đăng ký thi đấu thay CLB — CLB/HLV/VĐV không có tài khoản.",
  admin: "Thương mại, nội dung và tài khoản nội bộ. Cùng tài khoản nội bộ với Ban tổ chức, chuyển khu ở thanh bên.",
  judge: "Giám định vào bằng PIN do trọng tài chính cấp — không cần mật khẩu.",
  headjudge: "Vận hành sàn dùng engine chấm MMA hiện tại — luật Jujitsu chưa chốt.",
};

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
// Ô vai trò chọn khu sẽ vào; giám định không có tài khoản nên vào thẳng màn ghép PIN của laptop sân.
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
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const rolesRef = useRef<HTMLDivElement>(null);
  const ev = events[0];
  const needsAccount = !!AREA_ROLES[role];

  // Lỗi đăng nhập (nhập thiếu, sai thông tin, bị khóa, mất mạng) hiện bằng toast thả xuống ở đầu trang; lỗi của một ô
  // thì đưa con trỏ về ô đó để sửa ngay.
  const fail = (message: string, field?: RefObject<HTMLInputElement | null>) => {
    toast(message, "err");
    field?.current?.focus();
  };

  // Ô vai trò theo mẫu radiogroup: Tab vào ô đang chọn, phím mũi tên đổi vai trò.
  const onRoleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!step) return;
    e.preventDefault();
    const i = ROLES.findIndex((r) => r.value === role);
    const nextRole = ROLES[(i + step + ROLES.length) % ROLES.length].value;
    setRole(nextRole);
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

  const submit = async () => {
    const allowed = AREA_ROLES[role];
    if (!allowed) return router.push(homeOf(role));
    setBusy(true);
    try {
      // Mock identity cho phép để trống email để vào bằng tài khoản demo của khu; identity thật bắt buộc nhập.
      const loginEmail = email.trim() || (REAL_IDENTITY ? "" : (DEMO_ACCOUNT[role] ?? ""));
      if (!loginEmail) return fail("Nhập email tài khoản nội bộ.", emailRef);
      // Nút đăng nhập không submit form nên trình duyệt không kiểm type="email"; identity thật trả 400 câu chung.
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(loginEmail)) return fail("Email không hợp lệ.", emailRef);
      if (!password) return fail("Nhập mật khẩu.", passwordRef);
      // Đang có phiên của tài khoản khác: bỏ dữ liệu đã tải trước khi nhận token mới, kể cả khi tải hồ sơ mới lỗi.
      if (getSession()) queryClient.clear();
      const s = await login(loginEmail, password);
      if (!areaAllows(role, s.user.roles)) return fail(`Tài khoản ${s.user.email} (${s.user.roles.join(", ")}) không vào được khu này.`);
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
        <section className="login-hero" aria-label="Đại hội Thể thao toàn quốc lần thứ X - 2026, môn Jujitsu">
          <DaiHoiRibbons className="login-ribbons" />
          <div className="login-brand">
            <b>VIMMA</b>
            <i aria-hidden="true" />
            <span>Hệ thống thi đấu Jujitsu</span>
          </div>
          <div className="login-body">
            <div>
              <span className="login-live">
                {ev && <i className="dot-live" aria-hidden="true" />}
                {ev ? "Giải đang diễn ra" : "Quản lý giải đấu"}
              </span>
              <p className="login-title">
                <span className="login-t1">Đại hội</span>
                <span className="login-t2">Thể thao toàn quốc</span>
                <span className="login-t3">Lần thứ X - 2026</span>
              </p>
              <p className="login-ev">
                {ev ? (
                  <>
                    <b>{ev.name}</b>
                    <i aria-hidden="true" />
                    <span>{formatDate(ev.startTime)}</span>
                    <i aria-hidden="true" />
                    <span>{ev.locationName}</span>
                  </>
                ) : (
                  "Quản lý giải, đăng ký VĐV, sơ đồ, lịch sàn và kết quả cho giải Jujitsu."
                )}
              </p>
            </div>
            <figure className="login-badge">
              <div className="login-badge-disc">
                {/* eslint-disable-next-line @next/next/no-img-element -- static brand icon (293px PNG), no resize needed */}
                <img {...DAI_HOI_IMG.jujitsu} fetchPriority="high" />
              </div>
              <figcaption>
                <strong>Jujitsu</strong>
                <small>Môn thi đấu tại Đại hội X</small>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="login-form" aria-labelledby="login-title">
          <div className="login-card">
            <span className="login-logo">
              {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo, same markup as the design */}
              <img {...DAI_HOI_IMG.logo} />
            </span>
            <h1 className="login-h1" id="login-title">
              Đăng nhập
            </h1>
            <p className="sub">Chọn vai trò để vào đúng bàn làm việc.</p>

            <div className="login-stack">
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
                      onClick={() => setRole(r.value)}
                    >
                      <Icon name={r.icon} size={18} />
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span className="lbl">Email</span>
                <input
                  ref={emailRef}
                  className="inp"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={!needsAccount ? "Không cần tài khoản" : DEMO_ACCOUNT[role] && !REAL_IDENTITY ? `${DEMO_ACCOUNT[role]} (tài khoản demo)` : "Email tài khoản nội bộ"}
                  disabled={!needsAccount}
                />
              </label>
              <div className="field">
                <span className="lbl">
                  <label htmlFor="login-password">Mật khẩu</label>
                  <a href="#" title="Liên kết chưa có luồng khôi phục" onClick={(e) => e.preventDefault()}>
                    Quên mật khẩu?
                  </a>
                </span>
                <div className="login-pw">
                  <input
                    ref={passwordRef}
                    id="login-password"
                    className="inp"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    // Caps Lock bật là lý do sai mật khẩu hay gặp nhất: báo ngay dưới ô (keyup thấy cả lúc vừa bấm Caps Lock).
                    onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                    aria-describedby={capsLock ? "login-caps" : undefined}
                    disabled={!needsAccount}
                  />
                  <button
                    type="button"
                    className="login-eye"
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    aria-pressed={showPassword}
                    aria-controls="login-password"
                    onClick={() => setShowPassword((v) => !v)}
                    disabled={!needsAccount}
                  >
                    <Icon name={showPassword ? "eyeOff" : "eye"} size={20} />
                  </button>
                </div>
                {capsLock && needsAccount && (
                  <span className="login-caps" id="login-caps">
                    Caps Lock đang bật.
                  </span>
                )}
              </div>
              {NOTE[role] && (
                <p className="login-note" aria-live="polite">
                  {NOTE[role]}
                </p>
              )}
              <button type="button" className="login-cta" onClick={() => void submit()} disabled={busy} aria-busy={busy}>
                {busy ? (
                  <>
                    <span className="login-spin" aria-hidden="true" />
                    Đang đăng nhập…
                  </>
                ) : (
                  <>
                    {needsAccount ? "Vào sàn đấu" : "Ghép PIN giám định"}
                    <Icon name="chevron" size={18} />
                  </>
                )}
              </button>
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
              </nav>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
