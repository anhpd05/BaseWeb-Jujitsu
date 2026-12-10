"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { judgeControls, JUDGE_POSITIONS, useLive, useLiveCore, useVenueSocket, type JudgePos } from "@/features/scoring/live-scoring";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";

// Câu hiển thị ở dòng trạng thái theo từng bước ghép; cls tô màu vạch trái
const STATUS = {
  idle: { cls: "", text: "Nhập PIN do trọng tài chính cung cấp, chọn vị trí rồi bấm Gửi." },
  badpin: { cls: "is-bad", text: "PIN phải gồm đúng 6 chữ số." },
  used: { cls: "is-bad", text: "PIN không đúng, đã dùng hoặc đã hết hạn. Xin trọng tài chính cấp PIN mới." },
  waiting: { cls: "is-wait", text: "Đã gửi, đang chờ trọng tài chính duyệt…" },
  rejected: { cls: "is-bad", text: "Trọng tài chính đã từ chối. Kiểm tra PIN và vị trí rồi gửi lại." },
  approved: { cls: "is-ok", text: "Đã duyệt. Đang mở bảng chấm…" },
} as const;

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
          <h1>Chấm điểm · Ghép cặp / Kiểm tra</h1>
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh của bộ nhận diện */}
          <img className="jl-icon" {...DAI_HOI_IMG.jujitsu} />
        </header>

        <section className="jl-panel" aria-label="Thông tin ghép cặp">
          <div className="jl-fields">
            <label className="jl-field">
              <span className="lb">
                PIN
                <small>(chỉ cần khi ghép cặp mới)</small>
              </span>
              <input
                className="jl-inp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={pin}
                onChange={(e) => patch({ pin: e.target.value.replace(/\D/g, "").slice(0, 6), pair: "idle" })}
                onKeyDown={(e) => e.key === "Enter" && send()}
              />
            </label>

            <label className="jl-field">
              <span className="lb">Giám định</span>
              <select className="jl-inp" value={pinPos} onChange={(e) => patch({ pinPos: e.target.value as JudgePos, pair: "idle" })}>
                {JUDGE_POSITIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <p className={cn("jl-meta", st.cls)} role="status">
          {`Trận: ${c.bout ? `${c.bout} · ${c.category}` : "—"} | ${st.text}`}
        </p>

        <section className="jl-panel is-foot">
          <button type="button" className="jl-send" onClick={send} disabled={pair === "approved"} aria-busy={waiting}>
            {waiting ? "Đang chờ duyệt…" : "Gửi"}
          </button>
        </section>
      </main>
    </div>
  );
}
