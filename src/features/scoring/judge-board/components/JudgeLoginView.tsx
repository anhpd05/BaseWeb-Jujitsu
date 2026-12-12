"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Alert, Field, Input, Select } from "@/components/ui";
import { judgeControls, JUDGE_POSITIONS, useLive, useLiveCore, useVenueSocket, type JudgePos } from "@/features/scoring/live-scoring";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";

const STATUS = {
  idle: { tone: "info", text: "Nhập PIN do trọng tài chính cung cấp, chọn vị trí rồi bấm Gửi." },
  badpin: { tone: "info", text: "PIN phải gồm đúng 6 chữ số." },
  used: { tone: "err", text: "PIN không đúng, đã dùng hoặc đã hết hạn. Xin trọng tài chính cấp PIN mới." },
  waiting: { tone: "warn", text: "Đã gửi, đang chờ trọng tài chính duyệt…" },
  rejected: { tone: "err", text: "Trọng tài chính đã từ chối. Kiểm tra PIN và vị trí rồi gửi lại." },
  approved: { tone: "ok", text: "Đã duyệt. Đang mở bảng chấm…" },
} as const;
const POSITIONS = JUDGE_POSITIONS.map((value) => ({ value, label: value }));

// /judge/login: màn ghép cặp của giám định, bố cục như màn paring-score bên mma (thanh tiêu đề → PIN + vị trí →
// dòng trạng thái → nút Gửi). Được duyệt thì sau 0,9 giây mở bảng chấm /judge/judgeBoard.
export function JudgeLoginView() {
  const router = useRouter();
  useVenueSocket("pending");
  const c = useLiveCore();
  const { pin, pinPos, pair, patch } = useLive();
  const st = STATUS[pair];
  const waiting = pair === "waiting";
  const send = () => !waiting && pair !== "approved" && void judgeControls.submitPin();

  useEffect(() => {
    if (pair !== "approved") return;
    const id = setTimeout(() => router.push("/judge/judgeBoard"), 900);
    return () => clearTimeout(id);
  }, [pair, router]);

  return (
    <div className="fs">
      <main className="jl">
        <header className="jl-bar">
          <span className="jl-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh của bộ nhận diện, cùng cách dùng với /login */}
            <img {...DAI_HOI_IMG.logo} />
          </span>
          <h1>Đăng nhập giám định</h1>
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh của bộ nhận diện */}
          <img className="jl-icon" {...DAI_HOI_IMG.jujitsu} alt="" />
        </header>

        <section className="jl-panel" aria-label="Thông tin ghép cặp">
          <div className="jl-fields">
            <Field label="PIN" hint="Chỉ cần khi ghép cặp mới" error={pair === "badpin" ? st.text : undefined}>
              <Input
                className="jl-inp"
                invalid={pair === "badpin" || pair === "used"}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={pin}
                onChange={(e) => patch({ pin: e.target.value.replace(/\D/g, "").slice(0, 6), pair: "idle" })}
                onKeyDown={(e) => e.key === "Enter" && send()}
              />
            </Field>
            <Field label="Vị trí giám định">
              <Select className="jl-inp" value={pinPos} onChange={(e) => patch({ pinPos: e.target.value as JudgePos, pair: "idle" })} options={POSITIONS} />
            </Field>
          </div>
        </section>

        {pair !== "badpin" && (
          <div role={st.tone === "err" ? undefined : "status"}>
            <Alert tone={st.tone}>{c.match && !c.gate.loading && !c.gate.error ? `Trận ${c.bout} · ${c.category} | ` : ""}{st.text}</Alert>
          </div>
        )}

        <section className="jl-panel is-foot">
          <button type="button" className="kbtn is-primary is-big" onClick={send} disabled={waiting || pair === "approved"} aria-busy={waiting}>
            {waiting ? "Đang chờ duyệt…" : "Gửi"}
          </button>
        </section>
      </main>
    </div>
  );
}
