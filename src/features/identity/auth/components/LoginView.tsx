"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Field, Icon, Input, type IconName } from "@/components/ui";
import { ApiError, hasAccessTokenCookie, isRealTarget, refreshAccessToken } from "@/lib/http";
import { getSession } from "@/store/session";
import { useToast } from "@/store/toast";
import { login, restoreSession } from "@/api/identity/auth";
import { usePublicEvents } from "@/features/competition/public-site";
import { formatDate } from "@/lib/format";
import { areaAllows, AREA_ROLES, DEMO_ACCOUNT, firstAllowedScreen, homeOf, type Role } from "@/lib/navigation";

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

// Lần tự quay lại trang cũ gần nhất (ms). Proxy và trình duyệt bất đồng về phiên thì tự quay lại sẽ lặp vô hạn: trong
// 10 giây chỉ cho tự quay lại một lần.
const AUTO_RETURN_KEY = "vijj.login.autoReturnAt";
const AUTO_RETURN_WINDOW_MS = 10_000;

// Câu báo khi trình duyệt không giữ được cookie vijj_admin_at, nên proxy không cho vào khu nội bộ.
const COOKIE_BLOCKED = "Trình duyệt không lưu được phiên đăng nhập (cookie bị chặn). Cho phép cookie của trang này rồi thử lại.";

// Đường dẫn thuộc một khu: chính trang gốc của khu (/btc) hoặc màn bên trong (/btc/...).
const isInArea = (path: string | null, area: Role) => !!path && (path === `/${area}` || path.startsWith(`/${area}/`));

// Ghi nhận một lần tự quay lại; false khi vừa tự quay lại trong AUTO_RETURN_WINDOW_MS. Storage bị chặn thì vẫn cho quay
// lại: trường hợp đó cookie thường cũng bị chặn và COOKIE_BLOCKED đã dừng trước.
function claimAutoReturn(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(AUTO_RETURN_KEY) ?? 0) < AUTO_RETURN_WINDOW_MS) return false;
    sessionStorage.setItem(AUTO_RETURN_KEY, String(Date.now()));
  } catch {
    // Storage bị chặn: không ghi được mốc, vẫn cho quay lại.
  }
  return true;
}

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
  const ev = events[0];

  // Lỗi đăng nhập (nhập thiếu, sai thông tin, bị khóa, mất mạng) hiện bằng toast thả xuống ở đầu trang.
  const fail = (message: string) => toast(message, "err");

  // Proxy đẩy về đây khi cookie access token đã hết hạn (bỏ máy ~15 phút) trong lúc cookie refresh 7 ngày có thể còn:
  // thử khôi phục phiên rồi quay lại trang cũ. reason=forbidden là đã đăng nhập nhưng sai vai trò: chỉ báo, không tự
  // quay lại (quay lại sẽ bị proxy đẩy về tiếp).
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
      if (!session || !areaAllows(nextArea, session.user.roles)) return;
      // Bị đẩy về khi đang chuyển trang trong app (không tải lại): phiên còn trong bộ nhớ nên restoreSession không gọi
      // mạng, cookie thì đã hết hạn. Làm mới token để có cookie mới cho proxy; 401 thì phiên đã bị xóa, ở lại đăng nhập.
      if (!hasAccessTokenCookie()) {
        try {
          if (!(await refreshAccessToken())) return;
        } catch (error) {
          if (!cancelled) toast(error instanceof Error ? error.message : "Không làm mới được phiên đăng nhập.", "err");
          return;
        }
      }
      if (cancelled) return;
      // Làm mới rồi vẫn không có cookie: trình duyệt chặn cookie, proxy sẽ đẩy về đây nữa nên dừng và báo.
      if (!hasAccessTokenCookie()) return toast(COOKIE_BLOCKED, "err");
      if (!claimAutoReturn()) return toast("Không vào lại được trang cũ dù phiên còn hiệu lực. Đăng nhập lại hoặc báo nhóm phát triển.", "err");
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
      if (!loginEmail) return fail("Nhập email tài khoản nội bộ.");
      // Nút đăng nhập không submit form nên trình duyệt không kiểm type="email"; identity thật trả 400 câu chung.
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(loginEmail)) return fail("Email không hợp lệ.");
      if (!password) return fail("Nhập mật khẩu.");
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
    <div className="app">
      <div
        className="login"
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: "minmax(0,1.2fr) minmax(380px,520px)",
          minHeight: "100%",
          overflowY: "auto",
        }}
      >
        <div
          className="hero"
          style={{
            position: "relative",
            overflow: "hidden",
            background: "radial-gradient(ellipse at 40% 110%,var(--redGlow) 0%,var(--ground) 60%)",
            color: "var(--ink)",
            minHeight: 560,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative hero photo, same markup as the design */}
          <img
            src="/assets/nen-hero-vo-si-toi.png"
            alt=""
            style={{ position: "absolute", left: "4%", bottom: "-6%", width: "92%", filter: "contrast(1.1) brightness(.9)", pointerEvents: "none" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(0deg,var(--ground) 0%,transparent 45%),linear-gradient(90deg,transparent 70%,var(--ground) 100%)",
              pointerEvents: "none",
            }}
          />
          <div style={{ position: "relative", padding: "36px 40px", display: "flex", alignItems: "center", gap: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static logo, same markup as the design */}
            <img src="/assets/logo-jujitsu-trong-suot.png" alt="ViMMA" style={{ width: 52, height: 52, objectFit: "contain", display: "block" }} />
            <div>
              <b style={{ fontFamily: "var(--f-display)", textTransform: "uppercase", fontSize: 28, fontWeight: 800, fontStyle: "italic", letterSpacing: ".06em" }}>VIMMA</b>
              <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Hệ thống thi đấu Jujitsu</div>
            </div>
          </div>
          <div style={{ position: "absolute", left: 40, bottom: 40, right: 40, display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="eyebrow">
              <i className="dot-live" style={{ width: 7, height: 7 }} />
              {ev ? "Giải đang diễn ra" : "Quản lý giải đấu"}
            </span>
            <b
              style={{
                fontFamily: "var(--f-display)",
                textTransform: "uppercase",
                fontSize: "clamp(44px,5.4vw,72px)",
                fontWeight: 800,
                fontStyle: "italic",
                lineHeight: 0.88,
                textWrap: "balance",
              }}
            >
              {ev?.name ?? "Ju‑Jitsu"}
            </b>
            <span style={{ fontSize: 14, color: "var(--ink2)" }}>
              {ev ? `${formatDate(ev.startTime)} · ${ev.locationName}` : "Quản lý giải, đăng ký VĐV, sơ đồ, lịch sàn và kết quả cho giải Jujitsu."}
            </span>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "48px 40px",
            borderLeft: "1px solid var(--line)",
            background: "var(--ground)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 400,
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            <div>
              <div className="h1" style={{ fontSize: 44, lineHeight: 1 }}>
                Đăng nhập
              </div>
              <div className="sub" style={{ marginTop: 6 }}>
                Chọn vai trò để vào đúng bàn làm việc.
              </div>
            </div>
            <Field label="Vai trò" as="div">
              <div className="roletiles">
                {ROLES.map((r) => (
                  <button key={r.value} type="button" className={r.value === role ? "on" : ""} onClick={() => setRole(r.value)}>
                    <Icon name={r.icon} size={18} />
                    {r.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Email">
              <Input
                style={{ height: 50 }}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={!AREA_ROLES[role] ? "Không cần tài khoản" : DEMO_ACCOUNT[role] && !REAL_IDENTITY ? `${DEMO_ACCOUNT[role]} (tài khoản demo)` : "Email tài khoản nội bộ"}
                disabled={!AREA_ROLES[role]}
              />
            </Field>
            <label className="field">
              <span className="lbl">
                <span>Mật khẩu</span>
                <a
                  href="#"
                  style={{
                    letterSpacing: 0,
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: 12,
                  }}
                  title="Liên kết chưa có luồng khôi phục"
                  onClick={(e) => e.preventDefault()}
                >
                  Quên mật khẩu?
                </a>
              </span>
              <input className="inp" style={{ height: 50 }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!AREA_ROLES[role]} />
            </label>
            {NOTE[role] && <div className="fhelp">{NOTE[role]}</div>}
            <button
              type="button"
              className="btn pri lg"
              style={{
                height: 54,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: ".06em",
              }}
              onClick={() => void submit()}
              disabled={busy}
            >
              {busy ? "Đang đăng nhập… " : "Vào sàn đấu "}
              <Icon name="chevron" />
            </button>
            <div className="publinks" style={{ borderTop: 0, paddingTop: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 12, color: "var(--muted)" }}>
                <i style={{ flex: 1, height: 1, background: "var(--line)" }} />
                Không cần đăng nhập
                <i style={{ flex: 1, height: 1, background: "var(--line)" }} />
              </div>
              <div className="row">
                <Button variant="ghost" icon="calendar" onClick={() => router.push("/lich-thi-dau?eventId=EV01")}>
                  Lịch thi đấu công khai
                </Button>
                <Button variant="ghost" icon="bracket" onClick={() => router.push("/bang-dau?eventId=EV01")}>
                  Bảng đấu
                </Button>
                <Button variant="ghost" icon="trophySm" onClick={() => router.push("/ket-qua?eventId=EV01")}>
                  Kết quả
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
