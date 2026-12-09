"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, ConfirmDialog, Icon } from "@/components/ui";
import { CRITERIA, technical, useLive, useLiveCore, winningPoints, type Corner } from "@/features/scoring/live-scoring";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";

type Counter = "oob" | "minus" | "plus2" | "td" | "str";

/** Thuật ngữ gốc in nhỏ dưới nhãn tiếng Việt (nhãn lấy từ CRITERIA dùng chung với màn trọng tài chính). */
const TERM: Record<Counter, string> = { oob: "Out of boundary", minus: "Minus point", plus2: "Plus two points", td: "Takedown", str: "Striking" };
const ROWS = CRITERIA.map(([label, key]) => [key, label, TERM[key]] as const);

const CONN = {
  online: { label: "Đã kết nối", tone: "ok" },
  reconnecting: { label: "Đang kết nối lại…", tone: "pending" },
  offline: { label: "Mất kết nối", tone: "red" },
} as const;

const HINT = {
  active: "Kiểm tra điểm hai góc, rồi bấm Gửi điểm.",
  sending: "Đang gửi điểm cho trọng tài chính…",
  submitted: "Điểm đã gửi và khóa.",
  error: "Chưa gửi được. Kiểm tra kết nối rồi bấm Gửi lại.",
} as const;

const CORNER_LABEL = { red: "Góc Đỏ", blue: "Góc Xanh" } as const;

/** Bảng chấm: tablet của một giám định. Đếm điểm theo góc, đánh dấu kết thúc, Gửi điểm khóa hiệp (có xác nhận). */
export function JudgeBoardView() {
  const router = useRouter();
  const c = useLiveCore();
  const live = useLive();
  const [asking, setAsking] = useState(false);
  const J = live.judge;
  const ro = J.state === "submitted" || J.state === "sending";
  const w = winningPoints(J.red, J.blue);
  const conn = CONN[J.conn];

  const column = (k: Corner) => {
    const s = J[k];
    const who = c[k];
    const tone = k === "red" ? "is-red" : "is-blue";
    return (
      <section className={cn("jd-col", k === "blue" && "is-blue")} aria-label={`${CORNER_LABEL[k]}: ${who.name}`}>
        <div className="who">
          <span className={cn("jd-chip", tone)}>{CORNER_LABEL[k]}</span>
          <b className="nm">{who.name}</b>
          {who.unit && <span className="un">{who.unit}</span>}
        </div>
        {ROWS.map(([key, label, term]) => (
          <div key={key} className="jd-row">
            <span className="lab">
              <b>{label}</b>
              <small>{term}</small>
            </span>
            <span className="step">
              <button type="button" className="jd-btn" disabled={ro || s[key] === 0} aria-label={`Giảm ${label}, ${CORNER_LABEL[k]}`} onClick={() => live.bump(k, key, -1)}>
                −
              </button>
              <b className="val" aria-label={`${label}: ${s[key]}`}>
                {s[key]}
              </b>
              <button type="button" className="jd-btn is-add" disabled={ro} aria-label={`Tăng ${label}, ${CORNER_LABEL[k]}`} onClick={() => live.bump(k, key, 1)}>
                +
              </button>
            </span>
          </div>
        ))}
        <div className="jd-fin" role="group" aria-label={`Kết thúc trận, ${CORNER_LABEL[k]}`}>
          <span className="lb">Kết thúc bằng</span>
          <div className="bs">
            {(["KO", "TKO", "SUB"] as const).map((f) => (
              <button key={f} type="button" className={cn(s.fin === f && "is-on")} aria-pressed={s.fin === f} disabled={ro} onClick={() => live.setFinish(k, f)}>
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="jd-sum">
          <div>
            <span>Điểm kỹ thuật</span>
            <b>{technical(s)}</b>
          </div>
          <div className="w">
            <span>Điểm thắng</span>
            <b>{w[k]}</b>
          </div>
        </div>
      </section>
    );
  };

  const line = (k: Corner) => {
    const fin = J[k].fin;
    return `${CORNER_LABEL[k]} — ${c[k].name}: ${technical(J[k])} điểm kỹ thuật, ${w[k]} điểm thắng${fin ? `, kết thúc bằng ${fin}` : ""}.`;
  };

  return (
    <div className="fs">
      <div className="jd">
        <header className="jd-head">
          <div className="jd-id">
            <span className="pos" aria-hidden="true">
              {J.pos}
            </span>
            <div>
              <div className="eb">{`${c.bout} · ${c.roundLabel}`}</div>
              <h1 className="jd-h1">{`Bảng chấm giám định ${J.pos}`}</h1>
              <div className="cat">{c.category}</div>
            </div>
          </div>
          <div className="jd-tools">
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh của bộ nhận diện */}
            <img className="jd-icon" {...DAI_HOI_IMG.jujitsu} />
            <span role="status">
              <Badge tone={conn.tone}>{conn.label}</Badge>
            </span>
            <Button variant="ghost" aria-label="Thoát về màn đăng nhập giám định" onClick={() => router.push("/judge/login")}>
              Thoát
            </Button>
          </div>
        </header>
        {J.state === "submitted" && (
          <div className="jd-alert">
            <Alert
              tone="ok"
              icon="lockSm"
              action={
                <Button size="sm" onClick={live.newRound}>
                  Chấm hiệp mới
                </Button>
              }
            >
              Đã gửi điểm. Điểm đã khóa, chỉ xem.
            </Alert>
          </div>
        )}
        {J.state === "error" && (
          <div className="jd-alert">
            <Alert tone="err">Chưa gửi được điểm — {conn.label.toLowerCase()}. Kiểm tra kết nối rồi bấm Gửi lại.</Alert>
          </div>
        )}
        <div className="jd-cols">
          {column("red")}
          {column("blue")}
        </div>
        <div className="jd-foot">
          <p className="hint" role="status">
            {HINT[J.state]}
          </p>
          {J.state === "submitted" ? (
            <span className="jd-sent">
              <Icon name="check" />
              Đã gửi điểm
            </span>
          ) : (
            <Button variant="primary" size="lg" className="jd-send" loading={J.state === "sending"} loadingText="Đang gửi…" onClick={() => (J.state === "active" ? setAsking(true) : live.sendScores())}>
              {J.state === "error" ? "Gửi lại" : "Gửi điểm"}
            </Button>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={asking}
        eyebrow={`Giám định ${J.pos} · ${c.roundLabel}`}
        title="Gửi điểm hiệp này?"
        body={[line("red"), line("blue"), "Sau khi gửi, điểm bị khóa và không sửa được."]}
        confirmLabel="Gửi điểm"
        onClose={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          live.sendScores();
        }}
      />
    </div>
  );
}
