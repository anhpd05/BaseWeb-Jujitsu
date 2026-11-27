"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Badge, Button, Field } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { JUDGE_POSITIONS, requestPairing, useLive, useLiveCore, type JudgePos } from "@/features/scoring/live-scoring";
import { cn } from "@/lib/cn";

const MESSAGE = {
  idle: { text: "Nhập PIN do trọng tài chính cung cấp và chọn vị trí.", tone: "outline" },
  badpin: { text: "PIN phải gồm 6 chữ số.", tone: "red" },
  used: { text: "PIN đã được dùng cho phiên khác.", tone: "red" },
  waiting: { text: "Đã gửi yêu cầu — chờ trọng tài chính duyệt…", tone: "pending" },
  rejected: { text: "Trọng tài chính đã từ chối yêu cầu.", tone: "red" },
  approved: { text: "Đã được duyệt — đang mở bảng chấm…", tone: "ok" },
} as const satisfies Record<string, { text: string; tone: BadgeTone }>;

/** GĐ-01 · Ghép trận: a judge enters the PIN from the head judge and picks a seat; opens the scoring board once approved. */
export function PairingView() {
  const router = useRouter();
  const c = useLiveCore();
  const { pin, pinPos, pair, patch } = useLive();
  const msg = MESSAGE[pair];

  useEffect(() => {
    if (pair !== "approved") return;
    const id = setTimeout(() => router.push("/judge/judgeBoard"), 900);
    return () => clearTimeout(id);
  }, [pair, router]);

  return (
    <div className="fs">
      <div className="fs-pair">
        <div className="pair-card">
          <div className="row sb">
            <div className="row">
              {/* eslint-disable-next-line @next/next/no-img-element -- static logo, same markup as the design */}
              <img src="/assets/logo-jujitsu-trong-suot.png" alt="ViMMA" style={{ width: 52, height: 52, objectFit: "contain" }} />
              <div>
                <div className="eyebrow">Giám định · /paring-score</div>
                <h1 className="h2" style={{ fontSize: 30, margin: 0 }}>
                  Ghép vào trận
                </h1>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => router.push("/login")}>
              Thoát
            </Button>
          </div>
          <div className="pair-match">
            <span className="lbl" style={{ color: "var(--faint)" }}>
              Trận đang vận hành
            </span>
            <b>{`${c.bout} · ${c.category}`}</b>
            <div>
              <i className="dot r" />
              {c.red.name}
              {"   "}
              <i className="dot b" />
              {c.blue.name}
            </div>
          </div>
          <Field label="PIN 6 số" as="div" help="Thử: 6 số bất kỳ = được duyệt · 111111 = PIN đã dùng · 000000 = bị từ chối (dữ liệu minh họa)">
            <div className="pinrow">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span key={i} className="pd">
                  {pin[i] ?? ""}
                </span>
              ))}
              <input
                className="pin-hidden"
                inputMode="numeric"
                value={pin}
                onChange={(e) => patch({ pin: e.target.value.replace(/\D/g, "").slice(0, 6), pair: "idle" })}
                aria-label="Nhập PIN"
              />
            </div>
          </Field>
          <Field label="Vị trí giám định" as="div">
            <div className="seg">
              {JUDGE_POSITIONS.map((j: JudgePos) => (
                <button key={j} type="button" className={cn(j === pinPos && "on")} onClick={() => patch({ pinPos: j, pair: "idle" })}>
                  {j}
                </button>
              ))}
            </div>
          </Field>
          <div className="row sb">
            <Badge tone={msg.tone} style={{ whiteSpace: "normal" }}>
              {msg.text}
            </Badge>
            <button type="button" className="btn pri lg" style={{ minWidth: 160 }} disabled={pair === "waiting"} onClick={requestPairing}>
              SEND
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
