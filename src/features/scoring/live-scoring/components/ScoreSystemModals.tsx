"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, FormGrid, Icon, Input, LoadingState, Modal, Select, Table } from "@/components/ui";
import { cn } from "@/lib/cn";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useToast } from "@/store/toast";
import { useEndMatch, useLeaveMatch, useNextInQueue, useLiveCore } from "../hooks";
import { CORNERS, CORNER_SHORT, countsOnApprove, JUDGE_POSITIONS, judgePoints, mainRemaining, mmss, scoringKey, technical, zeroReason, type JudgePos, type JudgeScore, type Stats } from "../model";
import { roundControls, type OtVerdict } from "../round-controls";
import { nowMs } from "../socket";
import { useLive } from "../store";
import { CornerCard } from "./CornerCard";

// Popup của bàn điều khiển, luồng thao tác theo màn score-system của MMA (ControlPanel, RoundEndTab, JudgeScoresPopup,
// ScoreEditPopup, EndMatchPopup); nhãn nút, tiêu đề tiếng Anh như MMA, câu giải thích, toast, lỗi tiếng Việt.

/** Tên cách kết thúc sớm được giám định ghi trên phiếu. */
export const FINISH_LABEL: Record<Stats["fin"], string> = { "": "", KO: "KO", TKO: "TKO", SUB: "SUB" };

/** Nhãn hiệp trên bảng chốt điểm và các popup: R1, R2…, hiệp phụ "OT". */
export const roundName = (key: string) => (key === "OT" ? "OT" : `R${key}`);

const VERDICT_LABEL: Record<OtVerdict["verdict"], string> = { RED: "Đỏ thắng", BLUE: "Xanh thắng", DRAW: "Hòa" };

/**
 * Nút OT như MMA: bấm là gửi lệnh tạo hiệp phụ, venue báo trận chưa hòa thì mới hỏi lại kèm kết quả hiện tại.
 * `matchId`: trận màn đang hiện; hộp hỏi lại giữ trận lúc bấm và tự ẩn khi laptop đã sang trận khác.
 * `busy` khóa nút trong lúc chờ venue trả lời; `modal` là hộp hỏi lại (null khi không hỏi).
 */
export function useOvertime(matchId: string | null) {
  const [ask, setAsk] = useState<{ matchId: string; verdict: OtVerdict } | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async (target: string, force: boolean) => {
    setBusy(true);
    const reply = await roundControls.startOt(target, force);
    setBusy(false);
    setAsk(typeof reply === "object" && reply ? { matchId: target, verdict: reply } : null);
  };
  const cancel = () => setAsk(null);
  const verdict = ask && ask.matchId === matchId ? ask.verdict : null;
  const modal = verdict && ask && (
    <ConfirmDialog
      onClose={cancel}
      eyebrow="Match not eligible for a draw"
      title="Create overtime (OT) anyway?"
      confirmLabel="Create OT anyway" cancelLabel="Cancel"
      loading={busy}
      onConfirm={() => void send(ask.matchId, true)}
      body={[`Kết quả hiện tại: ${VERDICT_LABEL[verdict.verdict]} (Đỏ ${verdict.redVotes} · Xanh ${verdict.blueVotes} · Hòa ${verdict.drawVotes}).`]}
    />
  );
  return { start: () => matchId && void send(matchId, false), busy, modal };
}

/** `matchId`: trận lúc mở hộp thoại; laptop đã sang trận khác thì venue từ chối, không đặt lại nhầm trận. */
export function ResetAllModal({ matchId, onClose }: { matchId: string; onClose: () => void }) {
  const reset = async () => {
    if (!(await roundControls.resetAll(matchId))) onClose();
  };
  return (
    <ConfirmDialog
      danger
      onClose={onClose}
      eyebrow="Current match"
      title="Reset the entire match?"
      confirmLabel="Reset" cancelLabel="Cancel"
      onConfirm={reset}
      body={[
        "Đồng hồ về hiệp 1, xóa tất cả điểm chấm và đặt thời gian y tế về 180 giây. Không thể hoàn tác.",
        ...(VENUE_MODE ? ["Chỉ đặt lại được khi chưa duyệt hiệp nào."] : []),
      ]}
    />
  );
}

/**
 * Venue: rời sàn khi trận vừa mở chưa duyệt hiệp (kể cả trận tự mở sau khi ghi kết quả), để vào chấm sàn hoặc ngày
 * khác rồi quay lại sau. Venue gửi hủy mở trận lên cloud; xong thì bàn về màn Chọn sàn.
 */
export function LeaveMatModal({ matchId, onClose }: { matchId: string; onClose: () => void }) {
  const router = useRouter();
  const leave = useLeaveMatch();
  return (
    <ConfirmDialog
      onClose={onClose}
      eyebrow="Current match"
      title="Leave this mat to score another one?"
      confirmLabel="LEAVE MAT" cancelLabel="Cancel"
      loading={leave.isPending}
      // mutateAsync: venue phát state không còn trận có thể tới trước trả lời HTTP và gỡ hộp này; promise vẫn chạy tiếp
      // nên bàn luôn về màn Chọn sàn. Lỗi đã được useApiMutation báo bằng toast.
      onConfirm={() => void leave.mutateAsync(matchId).then(() => router.push("/headjudge/tournaments"), () => undefined)}
      body={[
        "Trận này trở lại chờ đấu; quay lại sàn lúc nào cũng vào chấm được.",
        "Điểm giám định đang chấm (chưa duyệt) của trận bị xóa. Giám định đang ngồi ghế đi theo sang trận bạn vào kế tiếp.",
        "Chỉ rời được khi chưa duyệt hiệp nào.",
      ]}
    />
  );
}

// Ghi chú của phiếu như cột Comment của MMA: điểm một góc về 0 vì phạt (ra biên 3 lần, trừ điểm 2 lần), kết thúc sớm
// nếu giám định đánh dấu, còn lại là phiếu chính thức. `warn`: tô vàng như ô DQ của MMA.
function sheetNote(x: JudgeScore): { text: string; warn: boolean } {
  const penalties = CORNERS.flatMap((k) => {
    const why = zeroReason(x[k]);
    return why ? [`${CORNER_SHORT[k]} 0 điểm: ${why}`] : [];
  });
  if (penalties.length) return { text: penalties.join(" · "), warn: true };
  if (x.red.fin) return { text: `RED ${FINISH_LABEL[x.red.fin]}`, warn: false };
  if (x.blue.fin) return { text: `BLUE ${FINISH_LABEL[x.blue.fin]}`, warn: false };
  return { text: "OFFICIAL", warn: false };
}

/**
 * Điểm giám định của một hiệp (JudgeScoresPopup của MMA): phiếu các ghế đã gửi (kèm phiếu đang sửa lại sau khi nộp, vì
 * venue tính bản hiện tại của nó), nút duyệt cả hiệp; sau khi duyệt hiện ghế được tính và ghế bị bỏ qua. Bàn tự mở
 * popup khi có giám định vừa gửi phiếu. Venue chỉ duyệt được hiệp đang chấm. `matchId`: trận lúc mở popup.
 */
export function JudgeScoresModal({ matchId, round, onClose }: { matchId: string; round: string; onClose: () => void }) {
  const l = useLive();
  const R = l.rounds[round] ?? {};
  const sheets = JUDGE_POSITIONS.flatMap((pos) => {
    const x = R[pos];
    return x && (x.state !== "scoring" || x.resubmit) ? [{ pos, x }] : [];
  });
  const count = (state: JudgeScore["state"]) => sheets.filter(({ x }) => x.state === state).length;
  const approved = count("approved") + count("skipped") > 0;
  const counted = sheets.filter(({ x }) => countsOnApprove(x)).length;
  const canApprove = !approved && counted > 0 && (!VENUE_MODE || round === scoringKey(l));
  const name = roundName(round);
  const approve = () => {
    roundControls.approveRound(matchId, round);
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={name}
      title="Judge Scores"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          {canApprove && (
            <Button variant="ok" fill icon="check" onClick={approve}>
              Approve Round
            </Button>
          )}
        </>
      }
    >
      {approved ? <Badge tone="ok">✓ APPROVED</Badge> : counted > 0 && <Badge tone="pending">{`${counted} submitted — waiting approve`}</Badge>}
      <Table className="ss-js">
          <thead>
            <tr>
              <th scope="col">Judge</th>
              <th scope="col" className="c c-red">
                Score RED
              </th>
              <th scope="col" className="c c-blue">
                Score BLUE
              </th>
              <th scope="col" className="c">
                Tech RED
              </th>
              <th scope="col" className="c">
                Tech BLUE
              </th>
              <th scope="col" className="c">
                Comment
              </th>
              {approved && (
                <th scope="col" className="c">
                  Result
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {sheets.length === 0 ? (
              <tr>
                <td colSpan={approved ? 7 : 6}><EmptyState>{`Chưa có giám định nào nộp điểm cho ${name}`}</EmptyState></td>
              </tr>
            ) : (
              sheets.map(({ pos, x }) => {
                const skipped = x.state === "skipped";
                const w = judgePoints(x);
                const note = sheetNote(x);
                return (
                  <tr key={pos} className={cn(skipped && "is-skipped")}>
                    <th scope="row">{pos}</th>
                    <td className="c num c-red">{skipped ? "–" : w.red}</td>
                    <td className="c num c-blue">{skipped ? "–" : w.blue}</td>
                    <td className="c num">{skipped ? "–" : technical(x.red)}</td>
                    <td className="c num">{skipped ? "–" : technical(x.blue)}</td>
                    <td className="c">
                      {skipped ? (
                        "Not sent"
                      ) : x.state === "scoring" ? (
                        <Badge tone="pending">Editing · current version counts</Badge>
                      ) : (
                        <Badge tone={note.warn ? "pending" : "ok"}>{note.text}</Badge>
                      )}
                    </td>
                    {approved && <td className="c"><Badge tone={skipped ? "neutral" : "ok"}>{skipped ? "skipped" : "✓ counted"}</Badge></td>}
                  </tr>
                );
              })
            )}
          </tbody>
      </Table>
      {approved && (
        <p className="ss-note">
          {[`Approved: ${count("approved")} judges`, count("skipped") > 0 && `Skipped: ${count("skipped")}`, round !== "OT" && !l.ot && `Next round: ${roundName(String(l.round))}`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </Modal>
  );
}

/**
 * Sửa điểm thắng hiệp của một ghế đã duyệt (ScoreEditPopup của MMA). Venue: ghi phiếu, gửi lại điểm hiệp lên cloud.
 * `matchId`: trận lúc mở popup.
 */
export function ScoreEditModal({ matchId, round, pos, onClose }: { matchId: string; round: string; pos: JudgePos; onClose: () => void }) {
  const x = useLive((s) => s.rounds[round]?.[pos]);
  const toast = useToast();
  const [initial] = useState(() => (x ? judgePoints(x) : { red: 0, blue: 0 }));
  const [red, setRed] = useState(String(initial.red));
  const [blue, setBlue] = useState(String(initial.blue));
  const [busy, setBusy] = useState(false);
  const invalidRed = !/^\d{1,3}$/.test(red);
  const invalidBlue = !/^\d{1,3}$/.test(blue);
  const ok = !invalidRed && !invalidBlue;
  const error = "Nhập số nguyên từ 0 đến 999.";
  const changed = +red !== initial.red || +blue !== initial.blue;
  const save = async () => {
    setBusy(true);
    const code = await roundControls.editScore(matchId, round, pos, +red, +blue);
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
      eyebrow={`${roundName(round)} · ${pos}`}
      title="Edit Score"
      actions={
        <>
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!ok || !changed} loading={busy} onClick={save}>
            Confirm
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Red Winning Score" error={invalidRed ? error : undefined}>
          <Input inputMode="numeric" value={red} invalid={invalidRed} disabled={busy} onChange={(e) => setRed(e.target.value)} />
        </Field>
        <Field label="Blue Winning Score" error={invalidBlue ? error : undefined}>
          <Input inputMode="numeric" value={blue} invalid={invalidBlue} disabled={busy} onChange={(e) => setBlue(e.target.value)} />
        </Field>
      </FormGrid>
      {ok && !changed && <span className="fhelp">Không có thay đổi nào.</span>}
    </Modal>
  );
}

// Cách thắng writer nhận (FinishMatchDto của scoring); MMA có thêm Hòa, NC, DQ… nhưng cloud chưa nhận.
const RESULT_TYPES = [
  { value: "", label: "Select result type..." },
  { value: "KO", label: "KO" },
  { value: "TKO", label: "TKO" },
  { value: "SUBMISSION", label: "Submission" },
  { value: "DECISION", label: "Decision" },
  { value: "WALKOVER", label: "Walkover (W.O)" },
];
// Mô tả cách thắng tối đa như ô nhập của MMA.
const DESCRIPTION_MAX = 500;

/**
 * Kết thúc trận như EndMatchPopup của MMA: bước 1 chọn góc thắng, cách thắng (hiệp và thời điểm kết thúc lấy từ đồng
 * hồ, chỉ đọc), bước 2 soát tên võ sĩ rồi xác nhận. Hiệp và thời điểm lấy từ đồng hồ đã dừng: bàn bấm Kết thúc trận
 * thì gửi lệnh dừng, form chờ venue báo đồng hồ đã dừng mới cho đi tiếp, và chốt hai số đó khi sang bước xác nhận.
 * Venue: gửi update_match_result rồi next_match, sàn sang trận kế ngay (hết trận thì báo, sàn giữ trận cũ). Backend giả:
 * xác nhận thì người thắng đi tiếp và sàn nạp trận kế. `matchId`: trận lúc mở hộp thoại.
 */
export function EndMatchModal({ matchId, onClose }: { matchId: string; onClose: () => void }) {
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
  const running = l.status === "RUNNING";
  // Bước 1 đọc thẳng đồng hồ; sang bước xác nhận thì chốt lại, đồng hồ đổi sau đó không đổi số đã soát.
  const [fixed, setFixed] = useState<{ round: number; time: string } | null>(null);
  const round = fixed?.round ?? l.timerRound ?? l.round;
  const time = fixed?.time ?? mmss(Math.floor(l.base - mainRemaining(l, nowMs())));
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  if (!m || core.gate.error) return (
    <Modal open onClose={onClose} title="End Match">
      {core.gate.error ? <ErrorState what="trận đấu" onRetry={core.gate.retry} /> : <LoadingState label="Đang tải trận đấu…" />}
    </Modal>
  );
  const missing = [!win && "góc thắng", !type && "cách thắng"].filter(Boolean);
  const typeLabel = RESULT_TYPES.find((t) => t.value === type)?.label ?? type;
  const nxt = next.data;

  const confirmVenue = async (corner: "RED" | "BLUE") => {
    setBusy(true);
    const code = await roundControls.updateResult(matchId, {
      win_corner: corner,
      result_type: type,
      finish_round: round,
      finish_time: time,
      win_method_desc: desc.trim() || null,
    });
    setBusy(false);
    if (code) return;
    toast(`Đã ghi kết quả trận #${m.bout}.`);
    // Trận kế mở xong mọi màn nhận `state` mới; null là hết trận đủ điều kiện, undefined là venue từ chối (đã có toast lỗi).
    if ((await roundControls.nextMatch(matchId)) === null) toast("Sàn đã hết trận.");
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
          else useLive.getState().stopClocks();
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Match ${core.bout}`}
      title={step === 0 ? "End Match" : "Confirm End"}
      footerStart={
        step === 1 ? (
          <Button
            variant="ghost"
            icon="back"
            disabled={busy || end.isPending}
            onClick={() => {
              setFixed(null);
              setStep(0);
            }}
          >
            Back
          </Button>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        )
      }
      actions={
        step === 0 ? (
          <Button
            variant="primary"
            disabled={missing.length > 0 || running}
            onClick={() => {
              setFixed({ round, time });
              setStep(1);
            }}
          >
            Continue <Icon name="chevron" />
          </Button>
        ) : (
          <Button variant="danger" fill loading={end.isPending || busy} onClick={confirm}>
            Confirm & End
          </Button>
        )
      }
    >
      {step === 0 && (
        <>
          <FormGrid>
            <Field label="Winning Corner" required full>
              <Select
                className={cn(win && `ss-win-${win.toLowerCase()}`)}
                value={win}
                onChange={(e) => setWin(e.target.value as "RED" | "BLUE" | "")}
                options={[
                  { value: "", label: "Select winning corner..." },
                  { value: "RED", label: `Red wins — ${m.red.name}` },
                  { value: "BLUE", label: `Blue wins — ${m.blue.name}` },
                ]}
              />
            </Field>
            <Field label="Result Type" required full>
              <Select value={type} onChange={(e) => setType(e.target.value)} options={RESULT_TYPES} />
            </Field>
            <Field label="Finish Round">
              <Input readOnly value={String(round)} />
            </Field>
            <Field label="Finish Time">
              <Input readOnly value={time} />
            </Field>
            <Field label="Win Method Description" full>
              <Input value={desc} maxLength={DESCRIPTION_MAX} placeholder="e.g. Rear naked choke…" onChange={(e) => setDesc(e.target.value)} />
            </Field>
          </FormGrid>
          {running ? (
            <Alert tone="warn" icon={null}>
              Đồng hồ còn chạy. Chờ đồng hồ dừng (hoặc bấm pause) để chốt thời điểm kết thúc.
            </Alert>
          ) : (
            missing.length > 0 && (
              <Alert tone="warn" icon={null}>
                {`Chọn ${missing.join(" và ")} để tiếp tục.`}
              </Alert>
            )
          )}
        </>
      )}
      {step === 1 && (
        <>
          <div className="hj-corners is-pair">
            {CORNERS.map((corner) => <CornerCard key={corner} corner={corner} name={m[corner].name} label={corner.toUpperCase()} />)}
          </div>
          <p className={cn("ss-endw", win === "RED" ? "is-red" : "is-blue")}>
            {win === "RED" ? `RED WINS: ${m.red.name}` : `BLUE WINS: ${m.blue.name}`}
          </p>
          <p className="ss-endd">{[typeLabel, `Round ${round}`, time, desc.trim()].filter(Boolean).join(" · ")}</p>
          {next.isError ? (
            <ErrorState what="trận kế tiếp" onRetry={() => void next.refetch()} />
          ) : next.isPending ? (
            <LoadingState label="Đang tải trận kế tiếp…" />
          ) : (
            <Alert tone="info" icon={null}>
              {VENUE_MODE
                ? `Xác nhận sẽ ghi kết quả và sang trận kế ngay.${nxt ? ` Trận kế tiếp: #${nxt.bout} · ${nxt.categoryName}.` : " Sàn không còn trận đủ điều kiện."}`
                : nxt
                  ? `Trận kế tiếp của sàn: #${nxt.bout} · ${nxt.categoryName}`
                  : "Hết hàng đợi — sàn sẽ đóng."}
            </Alert>
          )}
        </>
      )}
    </Modal>
  );
}

/**
 * Trận đã xử thắng do đối thủ vắng (W.O) từ trước: kết quả đã ghi, không ghi đè. Như popup W.O của MMA: đóng để vẫn
 * cho đánh biểu diễn, hoặc sang trận kế. Venue: gửi next_match (hết trận thì báo, sàn giữ trận cũ); backend giả: về
 * màn Chọn sàn và trận.
 */
export function WalkoverModal({ onClose }: { onClose: () => void }) {
  const { match: m, gate } = useLiveCore();
  const router = useRouter();
  const toast = useToast();
  if (!m || gate.error) return (
    <Modal open onClose={onClose} title="Match Result">
      {gate.error ? <ErrorState what="trận đấu" onRetry={gate.retry} /> : <LoadingState label="Đang tải trận đấu…" />}
    </Modal>
  );
  const goNext = async () => {
    if (!VENUE_MODE) return router.push("/headjudge/tournaments");
    if ((await roundControls.nextMatch(m.id)) === null) toast("Sàn đã hết trận.");
  };
  const winner =
    m.winCorner === "RED" ? `Góc đỏ thắng: ${m.red.name}` : m.winCorner === "BLUE" ? `Góc xanh thắng: ${m.blue.name}` : "Không có góc thắng (cả hai không đạt cân)";
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Match #${m.bout}`}
      title="Match decided by W.O"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={goNext}>
            Next Match
          </Button>
        </>
      }
    >
      <p>{`${winner}${m.winMethod ? ` — ${m.winMethod}` : ""}. Kết quả đã được ghi nhận, bấm “Next Match” để sang trận tiếp theo.`}</p>
    </Modal>
  );
}
