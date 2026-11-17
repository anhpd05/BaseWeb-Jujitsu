"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, Field, Icon, Input } from "@/components/ui";
import { login } from "@/api/identity/auth";
import { usePublicEvents } from "@/features/competition/public-site";
import { formatDate } from "@/lib/format";
import { AREA_ROLES, DEMO_ACCOUNT, homeOf, type Role } from "@/lib/navigation";

const ROLES: { value: Role; label: string }[] = [
  { value: "btc", label: "Ban tổ chức" },
  { value: "admin", label: "Quản trị hệ thống" },
  { value: "headjudge", label: "Trọng tài chính" },
  { value: "judge", label: "Giám định" },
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
          gridTemplateColumns: "minmax(0,1.15fr) minmax(0,1fr)",
          minHeight: "100%",
          overflowY: "auto",
        }}
      >
        <div
          className="hero"
          style={{
            background:
              'linear-gradient(180deg,rgba(20,18,16,1) 0,rgba(20,18,16,1) 70px,rgba(20,18,16,0) 230px),linear-gradient(0deg,rgba(20,18,16,.92) 0%,rgba(20,18,16,.55) 32%,transparent 60%),linear-gradient(90deg,rgba(20,18,16,.7) 0%,rgba(20,18,16,.15) 55%,transparent 75%),radial-gradient(ellipse 60% 55% at 72% 45%,rgba(214,58,38,.30),transparent 70%),url("/assets/nen-dang-nhap-vo-si.webp") no-repeat right -90px top 70px/min(860px,115%) auto,var(--ink)',
            color: "var(--paper)",
            padding: "44px 56px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: 20,
              top: 28,
              fontFamily: "var(--f-kanji)",
              fontSize: "min(96px,19vh)",
              opacity: 0.9,
              lineHeight: 1,
              letterSpacing: ".02em",
              writingMode: "vertical-rl",
              color: "var(--red)",
              pointerEvents: "none",
              fontWeight: 700,
            }}
          >
            JUJITSU
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              position: "relative",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static logo, same markup as the design */}
            <img src="/assets/logo-jujitsu-trong-suot.png" alt="ViMMA" style={{ width: 48, height: "auto", display: "block" }} />
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: ".22em",
                textTransform: "uppercase",
                color: "var(--faint)",
              }}
            >
              ViMMA · Hệ thống thi đấu
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 24,
              position: "relative",
              maxWidth: 520,
              zIndex: 1,
              marginTop: "min(220px,30vh)",
            }}
          >
            <div
              style={{
                fontFamily: "var(--f-display)",
                fontSize: 96,
                lineHeight: 0.92,
                textTransform: "uppercase",
                letterSpacing: ".005em",
                fontWeight: 700,
              }}
            >
              Ju‑Jitsu
            </div>
            <div
              style={{
                fontSize: 16,
                lineHeight: 1.6,
                color: "#E3DCCD",
                maxWidth: 400,
                textWrap: "pretty",
              }}
            >
              Quản lý giải, đăng ký VĐV, sơ đồ, lịch sàn và kết quả cho giải Jujitsu.
            </div>
          </div>
          <div
            style={{
              display: "flex",
              gap: 40,
              fontSize: 12,
              position: "relative",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <span
                style={{
                  letterSpacing: ".18em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  color: "#8C8375",
                }}
              >
                Giải đang diễn ra
              </span>
              <span style={{ color: "var(--paper)", fontWeight: 600, fontSize: 13 }}>{ev?.name}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <span
                style={{
                  letterSpacing: ".18em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  color: "#8C8375",
                }}
              >
                Bắt đầu
              </span>
              <span style={{ color: "var(--paper)", fontWeight: 600, fontSize: 13 }}>{ev && `${formatDate(ev.startTime)} · ${ev.locationName}`}</span>
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "48px 24px",
            background: 'var(--ground) url("/assets/nen-bong-2-vo-si-do.png") no-repeat center/min(620px,90%) auto',
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 400,
              display: "flex",
              flexDirection: "column",
              gap: 28,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
              <div className="kanji">VÕ ĐƯỜNG</div>
              <div>
                <div className="eyebrow">Đăng nhập</div>
                <div className="h1" style={{ fontSize: 44 }}>
                  Vào sàn đấu
                </div>
              </div>
            </div>
            <Field label="Vai trò" as="div">
              <div className="seg seg5" style={{ gridTemplateColumns: "repeat(2,1fr)" }}>
                {ROLES.map((r) => (
                  <button key={r.value} type="button" className={r.value === role ? "on" : ""} onClick={() => setRole(r.value)}>
                    {r.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Tên đăng nhập">
              <Input
                style={{ height: 48 }}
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
              <input className="inp" style={{ height: 48 }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={!AREA_ROLES[role]} />
            </label>
            {error ? <div className="fhelp c-red">{error}</div> : NOTE[role] && <div className="fhelp">{NOTE[role]}</div>}
            <button
              type="button"
              className="btn pri lg"
              style={{
                height: 56,
                fontFamily: "var(--f-display)",
                fontSize: 17.6,
                letterSpacing: ".1em",
                textTransform: "uppercase",
                justifyContent: "space-between",
                fontWeight: 700,
              }}
              onClick={() => void submit()}
              disabled={busy}
            >
              {busy ? "Đang đăng nhập… " : "Đăng nhập "}
              <Icon name="chevron" />
            </button>
            <div className="publinks">
              <span className="lbl">Không cần đăng nhập</span>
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
