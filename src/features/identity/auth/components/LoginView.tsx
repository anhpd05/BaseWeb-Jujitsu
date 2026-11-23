"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Field, Icon, Input, type IconName } from "@/components/ui";
import { login } from "@/api/identity/auth";
import { usePublicEvents } from "@/features/competition/public-site";
import { formatDate } from "@/lib/format";
import { AREA_ROLES, DEMO_ACCOUNT, homeOf, type Role } from "@/lib/navigation";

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

/**
 * /login · sign in an internal account through identity (POST /api/identity/auth/login → JWT + refresh token).
 * The role switch picks the area to enter (and its demo account when the name is left empty). Giám định has no
 * account: they go straight to the PIN pairing screen of the venue laptop.
 */
export function LoginView() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const { data: events = [] } = usePublicEvents();
  const [role, setRole] = useState<Role>("btc");
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("vijj2026");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ev = events[0];

  const submit = async () => {
    setError("");
    const allowed = AREA_ROLES[role];
    if (!allowed) return router.push(homeOf(role));
    setBusy(true);
    try {
      const s = await login(user.trim() || DEMO_ACCOUNT[role]!, password);
      if (!s.user.roles.some((r) => allowed.includes(r))) return setError(`Tài khoản ${s.user.username} (${s.user.roles.join(", ")}) không vào được khu này.`);
      router.push(next && next.startsWith(`/${role}/`) ? next : homeOf(role));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không đăng nhập được.");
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
            <Field label="Tên đăng nhập">
              <Input
                style={{ height: 50 }}
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder={DEMO_ACCOUNT[role] ? `${DEMO_ACCOUNT[role]} (tài khoản demo)` : "Không cần tài khoản"}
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
            {error ? <div className="fhelp c-red">{error}</div> : NOTE[role] && <div className="fhelp">{NOTE[role]}</div>}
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
