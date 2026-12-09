"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Field, FormGrid, Input, Modal, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useToast } from "@/store/toast";
import { useEndMatch, useNextInQueue, useLiveCore } from "../hooks";
import { JUDGE_POSITIONS, judgePoints, mainRemaining, mmss, scoringKey, technical, type JudgePos, type JudgeScore, type Stats } from "../model";
import { roundControls, type OtVerdict } from "../round-controls";
import { nowMs } from "../socket";
import { useLive } from "../store";

// Popup của bàn điều khiển, luồng thao tác theo màn score-system của MMA (ControlPanel, RoundEndTab, JudgeScoresPopup,
// ScoreEditPopup, EndMatchPopup); chữ tiếng Việt.

export const FINISH_LABEL: Record<Stats["fin"], string> = { "": "", KO: "KO", TKO: "TKO", SUB: "Khuất phục" };

/** Nhãn hiệp trên bảng chốt điểm và các popup: R1, R2…, hiệp phụ "OT". */
export const roundName = (key: string) => (key === "OT" ? "OT" : `R${key}`);

const VERDICT_LABEL: Record<OtVerdict["verdict"], string> = { RED: "Đỏ thắng", BLUE: "Xanh thắng", DRAW: "Hòa" };

/**
 * Nút OT như MMA: bấm là gửi lệnh tạo hiệp phụ, venue báo trận chưa hòa thì mới hỏi lại kèm kết quả hiện tại.
 * `busy` khóa nút trong lúc chờ venue trả lời; `modal` là hộp hỏi lại (null khi không hỏi).
 */
export function useOvertime() {
  const [verdict, setVerdict] = useState<OtVerdict | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async (force: boolean) => {
    setBusy(true);
    const reply = await roundControls.startOt(force);
    setBusy(false);
    setVerdict(typeof reply === "object" ? reply : null);
  };
  const cancel = () => setVerdict(null);
  const modal = verdict && (
    <Modal
      open
      onClose={cancel}
      eyebrow="Hiệp phụ (OT)"
      title="Trận chưa đủ điều kiện hòa"
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={cancel}>
            Hủy
          </Button>
          <Button variant="primary" loading={busy} onClick={() => send(true)}>
            Vẫn tạo OT
          </Button>
        </>
      }
    >
      <p>{`Kết quả hiện tại: ${VERDICT_LABEL[verdict.verdict]} (Đỏ ${verdict.redVotes} · Xanh ${verdict.blueVotes} · Hòa ${verdict.drawVotes}). Bạn vẫn muốn tạo hiệp phụ (OT)?`}</p>
    </Modal>
  );
  return { start: () => void send(false), busy, modal };
}

export function ResetAllModal({ onClose }: { onClose: () => void }) {
  const reset = async () => {
    if (!(await roundControls.resetAll())) onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Thao tác không hoàn tác"
      title="Đặt lại toàn bộ trận đấu?"
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="danger" fill onClick={reset}>
            Đặt lại
          </Button>
        </>
      }
    >
      <p>
        {VENUE_MODE
          ? "Đồng hồ về hiệp 1, xóa tất cả điểm chấm và đặt thời gian y tế về 180 giây. Không thể hoàn tác. Chỉ làm được khi chưa duyệt hiệp nào."
          : "Đồng hồ về hiệp 1, xóa tất cả điểm chấm và đặt thời gian y tế về 180 giây. Không thể hoàn tác."}
      </p>
    </Modal>
  );
}

// Ghi chú của phiếu như cột Comment của MMA: kết thúc sớm nếu giám định đánh dấu, còn lại là phiếu chính thức.
const sheetNote = (x: JudgeScore) => (x.red.fin ? `Đỏ ${FINISH_LABEL[x.red.fin]}` : x.blue.fin ? `Xanh ${FINISH_LABEL[x.blue.fin]}` : "Chính thức");

/**
 * Điểm giám định của một hiệp (JudgeScoresPopup của MMA): phiếu các ghế đã gửi, nút duyệt cả hiệp; sau khi duyệt hiện
 * ghế được tính và ghế bị bỏ qua. Bàn tự mở popup khi có giám định vừa gửi phiếu. Venue chỉ duyệt được hiệp đang chấm.
 */
export function JudgeScoresModal({ round, onClose }: { round: string; onClose: () => void }) {
  const l = useLive();
  const R = l.rounds[round] ?? {};
  const sheets = JUDGE_POSITIONS.flatMap((pos) => {
    const x = R[pos];
    return x && x.state !== "scoring" ? [{ pos, x }] : [];
  });
  const count = (state: JudgeScore["state"]) => sheets.filter(({ x }) => x.state === state).length;
  const approved = count("approved") + count("skipped") > 0;
  const sent = count("sent");
  const canApprove = !approved && sent > 0 && (!VENUE_MODE || round === scoringKey(l));
  const name = roundName(round);
  const approve = () => {
    roundControls.approveRound(round);
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Điểm giám định"
      title={
        <span className="ss-js-title">
          {name}
          {approved ? <Badge tone="ok">✓ Đã duyệt</Badge> : sent > 0 && <Badge tone="pending">{`${sent} đã gửi · chờ duyệt`}</Badge>}
        </span>
      }
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          {canApprove && (
            <Button variant="ok" fill onClick={approve}>
              ✓ Duyệt hiệp
            </Button>
          )}
        </>
      }
    >
      <div className="tw">
        <table className="tbl ss-js">
          <thead>
            <tr>
              <th scope="col">Giám định</th>
              <th scope="col" className="c c-red">
                Điểm ĐỎ
              </th>
              <th scope="col" className="c c-blue">
                Điểm XANH
              </th>
              <th scope="col" className="c">
                Kỹ thuật đỏ
              </th>
              <th scope="col" className="c">
                Kỹ thuật xanh
              </th>
              <th scope="col" className="c">
                Ghi chú
              </th>
              {approved && (
                <th scope="col" className="c">
                  Kết quả
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {sheets.length === 0 ? (
              <tr>
                <td colSpan={approved ? 7 : 6} className="c c-muted">{`Chưa có giám định nào nộp điểm cho ${name}`}</td>
              </tr>
            ) : (
              sheets.map(({ pos, x }) => {
                const skipped = x.state === "skipped";
                const w = judgePoints(x);
                return (
                  <tr key={pos} className={cn(skipped && "is-skipped")}>
                    <th scope="row">{pos}</th>
                    <td className="c num c-red">{skipped ? "–" : w.red}</td>
                    <td className="c num c-blue">{skipped ? "–" : w.blue}</td>
                    <td className="c num">{skipped ? "–" : technical(x.red)}</td>
                    <td className="c num">{skipped ? "–" : technical(x.blue)}</td>
                    <td className="c">{skipped ? "Chưa gửi" : <span className="ss-js-note">{sheetNote(x)}</span>}</td>
                    {approved && <td className={cn("c", skipped ? "c-muted" : "c-green")}>{skipped ? "Bỏ qua" : "✓ Được tính"}</td>}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {approved && (
        <p className="ss-note">
          {[`Được tính: ${count("approved")} giám định`, count("skipped") > 0 && `Bỏ qua: ${count("skipped")}`, round !== "OT" && !l.ot && `Hiệp kế: ${roundName(String(l.round))}`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </Modal>
  );
}

/** Sửa điểm thắng hiệp của một ghế đã duyệt (ScoreEditPopup của MMA). Venue: ghi phiếu, gửi lại điểm hiệp lên cloud. */
export function ScoreEditModal({ round, pos, onClose }: { round: string; pos: JudgePos; onClose: () => void }) {
  const x = useLive((s) => s.rounds[round]?.[pos]);
  const toast = useToast();
  const [initial] = useState(() => (x ? judgePoints(x) : { red: 0, blue: 0 }));
  const [red, setRed] = useState(String(initial.red));
  const [blue, setBlue] = useState(String(initial.blue));
  const [busy, setBusy] = useState(false);
  const ok = /^\d{1,3}$/.test(red) && /^\d{1,3}$/.test(blue);
  const changed = +red !== initial.red || +blue !== initial.blue;
  const save = async () => {
    setBusy(true);
    const code = await roundControls.editScore(round, pos, +red, +blue);
    setBusy(false);
    if (code) return;
    onClose();
    toast("Điểm đã được cập nhật.");
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow="Sửa điểm"
      title={`${roundName(round)} · ${pos}`}
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={!ok || !changed} loading={busy} onClick={save}>
            Xác nhận
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Điểm thắng ĐỎ">
          <Input inputMode="numeric" value={red} disabled={busy} onChange={(e) => setRed(e.target.value)} />
        </Field>
        <Field label="Điểm thắng XANH">
          <Input inputMode="numeric" value={blue} disabled={busy} onChange={(e) => setBlue(e.target.value)} />
        </Field>
      </FormGrid>
      {!ok && <span className="fhelp c-amber">Vui lòng nhập số nguyên từ 0 đến 999.</span>}
      {ok && !changed && <span className="fhelp">Không có thay đổi nào.</span>}
    </Modal>
  );
}

// Cách thắng writer nhận (FinishMatchDto của scoring); MMA có thêm Hòa, NC, DQ… nhưng cloud chưa nhận.
const RESULT_TYPES = [
  { value: "", label: "Chọn cách thắng…" },
  { value: "KO", label: "KO" },
  { value: "TKO", label: "TKO" },
  { value: "SUBMISSION", label: "Khuất phục (Submission)" },
  { value: "DECISION", label: "Thắng điểm (Decision)" },
  { value: "WALKOVER", label: "Thắng do đối thủ vắng (W.O)" },
];
// Mô tả cách thắng tối đa như ô nhập của MMA.
const DESCRIPTION_MAX = 500;

/**
 * Kết thúc trận như EndMatchPopup của MMA: bước 1 chọn góc thắng, cách thắng (hiệp và thời điểm kết thúc lấy từ đồng
 * hồ, chỉ đọc), bước 2 soát tên võ sĩ rồi xác nhận. Venue: gửi update_match_result, trận nằm lại trên sàn để xem kết
 * quả, bàn vào trận kế ở màn Chọn sàn. Backend giả: xác nhận thì người thắng đi tiếp và sàn nạp trận kế.
 */
export function EndMatchModal({ onClose }: { onClose: () => void }) {
  const core = useLiveCore();
  const { l, match: m } = core;
  const next = useNextInQueue(l.matchId);
  const end = useEndMatch();
  const enterMatch = useLive((s) => s.enterMatch);
  const log = useLive((s) => s.log);
  const toast = useToast();
  const [step, setStep] = useState<0 | 1>(0);
  const [win, setWin] = useState<"RED" | "BLUE" | "">("");
  const [type, setType] = useState("");
  const [round] = useState(() => l.timerRound ?? l.round);
  const [time] = useState(() => mmss(Math.floor(l.base - mainRemaining(l, nowMs()))));
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  // Trận lúc mở hộp thoại: laptop đổi trận giữa chừng thì venue từ chối, không ghi kết quả sang trận mới.
  const [target] = useState(() => l.matchId);
  if (!m) return null;
  const missing = [!win && "góc thắng", !type && "cách thắng"].filter(Boolean);
  const typeLabel = RESULT_TYPES.find((t) => t.value === type)?.label ?? type;
  const nxt = next.data;

  const confirmVenue = async (corner: "RED" | "BLUE") => {
    setBusy(true);
    const code = await roundControls.updateResult(target ?? m.id, {
      win_corner: corner,
      result_type: type,
      finish_round: round,
      finish_time: time,
      win_method_desc: desc.trim() || null,
    });
    setBusy(false);
    if (code) return;
    toast(`Đã ghi kết quả trận #${m.bout}.`);
    onClose();
  };

  const confirm = () => {
    if (!win) return;
    if (VENUE_MODE) return void confirmVenue(win);
    end.mutate(
      { matchId: m.id, input: { winCorner: win, resultType: type, finishRound: round, finishTime: time, description: desc.trim() } },
      {
        onSuccess: (n) => {
          log(`Kết thúc trận #${m.bout} · ${typeLabel}`);
          if (n) enterMatch(n.id, n.bout);
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Trận ${core.bout}`}
      title={step === 0 ? "Kết thúc trận đấu" : "Xác nhận kết thúc"}
      note=""
      footerStart={
        step === 1 ? (
          <Button variant="ghost" disabled={busy || end.isPending} onClick={() => setStep(0)}>
            ← Quay lại
          </Button>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
        )
      }
      actions={
        step === 0 ? (
          <Button variant="primary" disabled={missing.length > 0} onClick={() => setStep(1)}>
            Tiếp tục →
          </Button>
        ) : (
          <Button variant="danger" fill loading={end.isPending || busy} onClick={confirm}>
            Xác nhận & Kết thúc
          </Button>
        )
      }
    >
      {step === 0 && (
        <>
          <FormGrid>
            <Field label="Góc thắng" required full>
              <Select
                className={cn(win && `ss-win-${win.toLowerCase()}`)}
                value={win}
                onChange={(e) => setWin(e.target.value as "RED" | "BLUE" | "")}
                options={[
                  { value: "", label: "Chọn góc thắng…" },
                  { value: "RED", label: `Góc đỏ thắng — ${m.red.name}` },
                  { value: "BLUE", label: `Góc xanh thắng — ${m.blue.name}` },
                ]}
              />
            </Field>
            <Field label="Cách thắng" required full>
              <Select value={type} onChange={(e) => setType(e.target.value)} options={RESULT_TYPES} />
            </Field>
            <Field label="Hiệp kết thúc">
              <Input readOnly value={String(round)} />
            </Field>
            <Field label="Thời điểm kết thúc">
              <Input readOnly value={time} />
            </Field>
            <Field label="Mô tả cách thắng" full>
              <Input value={desc} maxLength={DESCRIPTION_MAX} placeholder="VD: Siết cổ từ phía sau…" onChange={(e) => setDesc(e.target.value)} />
            </Field>
          </FormGrid>
          {missing.length > 0 && (
            <Alert tone="warn" icon={null}>
              {`Chọn ${missing.join(" và ")} để tiếp tục.`}
            </Alert>
          )}
        </>
      )}
      {step === 1 && (
        <>
          <div className="ss-endc">
            <div className="ss-endc-c is-red">
              <small>Góc đỏ</small>
              <b>{m.red.name}</b>
            </div>
            <div className="ss-endc-c is-blue">
              <small>Góc xanh</small>
              <b>{m.blue.name}</b>
            </div>
          </div>
          <p className={cn("ss-endw", win === "RED" ? "is-red" : "is-blue")}>
            {win === "RED" ? `GÓC ĐỎ THẮNG: ${m.red.name}` : `GÓC XANH THẮNG: ${m.blue.name}`}
          </p>
          <p className="ss-endd">{[typeLabel, `Hiệp ${round}`, time, desc.trim()].filter(Boolean).join(" · ")}</p>
          <Alert tone="info" icon={null}>
            {VENUE_MODE
              ? `Trận nằm lại trên sàn để xem kết quả.${nxt ? ` Trận kế tiếp: #${nxt.bout} · ${nxt.categoryName}, vào chấm ở màn Chọn sàn và trận.` : ""}`
              : nxt
                ? `Trận kế tiếp của sàn: #${nxt.bout} · ${nxt.categoryName}`
                : "Hết hàng đợi — sàn sẽ đóng."}
          </Alert>
        </>
      )}
    </Modal>
  );
}

/**
 * Trận đã xử thắng do đối thủ vắng (W.O) từ trước: kết quả đã ghi, không ghi đè. Như popup W.O của MMA: đóng để vẫn
 * cho đánh biểu diễn, hoặc sang trận kế (màn Chọn sàn và trận).
 */
export function WalkoverModal({ onClose }: { onClose: () => void }) {
  const { match: m } = useLiveCore();
  const router = useRouter();
  if (!m) return null;
  const winner =
    m.winCorner === "RED" ? `Góc đỏ thắng: ${m.red.name}` : m.winCorner === "BLUE" ? `Góc xanh thắng: ${m.blue.name}` : "Không có góc thắng (cả hai không đạt cân)";
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Trận #${m.bout}`}
      title="Trận đã xử kết quả W.O"
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Button variant="primary" onClick={() => router.push("/headjudge/tournaments")}>
            Chuyển trận kế
          </Button>
        </>
      }
    >
      <p>{`${winner}${m.winMethod ? ` — ${m.winMethod}` : ""}. Kết quả đã được ghi nhận, bấm “Chuyển trận kế” để sang trận tiếp theo.`}</p>
    </Modal>
  );
}
