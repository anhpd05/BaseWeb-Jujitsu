"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Badge, Button, Field } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { JUDGE_POSITIONS, requestPairing, useLive, useLiveCore, type JudgePos } from "@/features/scoring/live-scoring";
import { cn } from "@/lib/cn";

type Status = { badge: string; tone: BadgeTone; cls: string; text: string };

const STATUS = {
  idle: { badge: "Chưa kết nối", tone: "outline", cls: "", text: "Nhập PIN 6 số do trọng tài chính cung cấp, chọn vị trí rồi gửi yêu cầu." },
  badpin: { badge: "PIN chưa hợp lệ", tone: "red", cls: "is-bad", text: "PIN phải gồm đúng 6 chữ số." },
  used: { badge: "PIN đã dùng", tone: "red", cls: "is-bad", text: "PIN này đã được dùng cho phiên khác. Xin trọng tài chính cấp PIN mới." },
  waiting: { badge: "Đang chờ duyệt", tone: "pending", cls: "is-wait", text: "Đã gửi yêu cầu. Đang chờ trọng tài chính duyệt…" },
  rejected: { badge: "Bị từ chối", tone: "red", cls: "is-bad", text: "Trọng tài chính đã từ chối yêu cầu. Kiểm tra PIN và vị trí rồi gửi lại." },
  approved: { badge: "Đã kết nối", tone: "ok", cls: "is-ok", text: "Đã được duyệt. Đang mở bảng chấm…" },
} as const satisfies Record<string, Status>;

/** Ghép trận: giám định nhập PIN trọng tài chính cấp + chọn vị trí; được duyệt thì vào bảng chấm. */
export function PairingView() {
  const router = useRouter();
  const c = useLiveCore();
  const { pin, pinPos, pair, patch } = useLive();
  const st = STATUS[pair];
  const cur = Math.min(pin.length, 5);

  useEffect(() => {
    if (pair !== "approved") return;
    const id = setTimeout(() => router.push("/judge/judgeBoard"), 900);
    return () => clearTimeout(id);
  }, [pair, router]);

  return (
    <div className="fs">
      <div className="jp">
        <div className="jp-card">
          <div className="jp-head">
            <span className="brand-chip">
              {/* eslint-disable-next-line @next/next/no-img-element -- static logo, same markup as the design */}
              <img src="/assets/logo-jujitsu-trong-suot.png" alt="Logo Jujitsu" />
            </span>
            <div className="ttl">
              <div className="eyebrow">Giám định</div>
              <h1 className="jp-h1">Ghép vào trận</h1>
            </div>
            <Button variant="ghost" onClick={() => router.push("/login")}>
              Thoát
            </Button>
          </div>

          <section className="jp-match" aria-label="Trận đang vận hành">
            <span className="lbl">Trận đang vận hành</span>
            {c.bout ? (
              <>
                <b className="bout">{`${c.bout} · ${c.category}`}</b>
                {(["red", "blue"] as const).map((k) => {
                  const who = c[k];
                  return (
                    <div key={k} className="jp-corner">
                      <span className={cn("jd-chip", k === "red" ? "is-red" : "is-blue")}>{k === "red" ? "Góc Đỏ" : "Góc Xanh"}</span>
                      <div>
                        <b>{who.name}</b>
                        {who.unit && <small>{who.unit}</small>}
                      </div>
                    </div>
                  );
                })}
              </>
            ) : (
              <p className="jp-none">Chưa có trận nào đang vận hành trên sàn.</p>
            )}
          </section>

          <Field label="PIN 6 số" as="div">
            <div className="jp-pin">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span key={i} className={cn("d", i === cur && "is-cur")} aria-hidden="true">
                  {pin[i] ?? ""}
                </span>
              ))}
              <input
                className="jp-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={pin}
                onChange={(e) => patch({ pin: e.target.value.replace(/\D/g, "").slice(0, 6), pair: "idle" })}
                aria-label="PIN 6 số do trọng tài chính cung cấp"
              />
            </div>
          </Field>

          <Field label="Vị trí giám định" as="div">
            <div className="jp-seats" role="group" aria-label="Vị trí giám định">
              {JUDGE_POSITIONS.map((j: JudgePos) => (
                <button key={j} type="button" className={cn(j === pinPos && "is-on")} aria-pressed={j === pinPos} onClick={() => patch({ pinPos: j, pair: "idle" })}>
                  {j}
                </button>
              ))}
            </div>
          </Field>

          <div className={cn("jp-status", st.cls)} role="status">
            <Badge tone={st.tone}>{st.badge}</Badge>
            <p>{st.text}</p>
          </div>

          <Button variant="primary" size="lg" className="jp-send" loading={pair === "waiting"} loadingText="Đang chờ duyệt…" disabled={pair === "approved"} onClick={requestPairing}>
            Gửi yêu cầu ghép
          </Button>
        </div>
      </div>
    </div>
  );
}
