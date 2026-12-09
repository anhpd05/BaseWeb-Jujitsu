"use client";

import { useState } from "react";
import { Alert, Badge, Button, Field, FormGrid, Input, KeyValue, Modal, Segmented, Select, Help } from "@/components/ui";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useToast } from "@/store/toast";
import { useEndMatch, useNextInQueue, useLiveCore } from "../hooks";
import { CRITERIA, judgePoints, mainRemaining, mmss, technical, type JudgePos, type Stats } from "../model";
import { roundControls } from "../round-controls";
import { nowMs } from "../socket";
import { useLive } from "../store";

export const FINISH_LABEL: Record<Stats["fin"], string> = { "": "", KO: "KO", TKO: "TKO", SUB: "Khuất phục" };

/** Hiệp phụ confirmation. Venue: trận chưa hòa thì venue hỏi lại (OT_CONFIRM_REQUIRED), bấm lần nữa là tạo dù chưa hòa. */
export function OvertimeModal({ onClose }: { onClose: () => void }) {
  const used = useLive((s) => s.otUsed);
  const [notDraw, setNotDraw] = useState(false);
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    const code = await roundControls.startOt(notDraw);
    setBusy(false);
    if (code === "OT_CONFIRM_REQUIRED") return setNotDraw(true);
    if (!code) onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Hiệp phụ"
      title="Bắt đầu hiệp phụ (OT)?"
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={busy} onClick={start}>
            {used || notDraw ? "Vẫn bắt đầu" : "Bắt đầu hiệp phụ"}
          </Button>
        </>
      }
    >
      {notDraw ? (
        <Alert tone="warn" icon={null}>
          Trận chưa hòa theo điểm các hiệp đã duyệt. Vẫn bắt đầu hiệp phụ?
        </Alert>
      ) : !used ? (
        <Help>Đồng hồ hiệp phụ 01:00. Điểm hiệp phụ hiển thị tách khỏi tổng các hiệp thường.</Help>
      ) : (
        <Alert tone="warn" icon={null}>
          Trận đã dùng hiệp phụ — tiếp tục sẽ bắt đầu thêm một hiệp phụ nữa.
        </Alert>
      )}
    </Modal>
  );
}

export function ResetAllModal({ onClose }: { onClose: () => void }) {
  const reset = async () => {
    if (!(await roundControls.resetAll())) onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Thao tác nguy hiểm"
      title="Đặt lại toàn trận?"
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="danger" fill onClick={reset}>
            Đặt lại toàn trận
          </Button>
        </>
      }
    >
      <Alert tone="err">
        {VENUE_MODE
          ? "Xóa đồng hồ, hiệp, điểm giám định của trận đang vận hành. Giữ danh sách giám định và log. Chỉ làm được khi chưa duyệt hiệp nào."
          : "Xóa đồng hồ, hiệp, điểm giám định của trận đang vận hành. Giữ danh sách giám định và log."}
      </Alert>
    </Modal>
  );
}

/** Phiếu một giám định. Venue: chỉ xem (bàn duyệt cả hiệp như MMA); backend giả: duyệt hoặc bỏ qua từng ghế. */
export function JudgeScoresModal({ round, pos, onClose }: { round: string; pos: JudgePos; onClose: () => void }) {
  const x = useLive((s) => s.rounds[round]?.[pos]);
  const setState = useLive((s) => s.setScoreState);
  if (!x) return null;
  const w = judgePoints(x);
  const rows = CRITERIA;
  const finish = x.red.fin ? `Đỏ ${FINISH_LABEL[x.red.fin]}` : x.blue.fin ? `Xanh ${FINISH_LABEL[x.blue.fin]}` : "Không";
  const done = (st: "approved" | "skipped") => {
    setState(round, pos, st);
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Hiệp ${round}`}
      title={`Điểm của ${pos}`}
      note=""
      actions={
        VENUE_MODE ? (
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={() => done("skipped")}>
              Bỏ qua
            </Button>
            <Button variant="ok" fill onClick={() => done("approved")}>
              Duyệt điểm
            </Button>
          </>
        )
      }
    >
      {x.state === "scoring" && <Badge tone="blue">Giám định đang chấm — chưa gửi</Badge>}
      <div className="tw">
        <table className="tbl">
          <thead>
            <tr>
              <th>Tiêu chí</th>
              <th className="c c-red">Góc đỏ</th>
              <th className="c c-blue">Góc xanh</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, k]) => (
              <tr key={k}>
                <td>{label}</td>
                <td className="c num">{x.red[k]}</td>
                <td className="c num">{x.blue[k]}</td>
              </tr>
            ))}
            <tr>
              <td>
                <b>Điểm kỹ thuật</b>
              </td>
              <td className="c num">{technical(x.red)}</td>
              <td className="c num">{technical(x.blue)}</td>
            </tr>
            <tr>
              <td>
                <b>Điểm hiệp</b>
              </td>
              <td className="c num hj-big">
                {w.red}
              </td>
              <td className="c num hj-big">
                {w.blue}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <Help>Kết thúc sớm: {finish}</Help>
    </Modal>
  );
}

/** Sửa điểm thắng hiệp của một ghế đã duyệt. Venue: ghi phiếu, gửi lại điểm hiệp lên cloud; backend giả: chỉ ghi log. */
export function ScoreEditModal({ round, pos, onClose }: { round: string; pos: JudgePos; onClose: () => void }) {
  const x = useLive((s) => s.rounds[round]?.[pos]);
  const toast = useToast();
  const w = x ? judgePoints(x) : { red: 0, blue: 0 };
  const [red, setRed] = useState(String(w.red));
  const [blue, setBlue] = useState(String(w.blue));
  const [busy, setBusy] = useState(false);
  const ok = /^\d{1,3}$/.test(red) && /^\d{1,3}$/.test(blue);
  const save = async () => {
    setBusy(true);
    const code = await roundControls.editScore(round, pos, +red, +blue);
    setBusy(false);
    if (code) return;
    onClose();
    toast("Đã lưu điểm đã duyệt.");
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow={`Hiệp ${round} · đã duyệt`}
      title={`Sửa điểm ${pos}`}
      note="Thay đổi được ghi log."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={!ok} loading={busy} onClick={save}>
            Lưu
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Điểm góc đỏ">
          <Input inputMode="numeric" value={red} onChange={(e) => setRed(e.target.value)} />
        </Field>
        <Field label="Điểm góc xanh">
          <Input inputMode="numeric" value={blue} onChange={(e) => setBlue(e.target.value)} />
        </Field>
      </FormGrid>
      {!ok && <span className="fhelp c-red">Điểm phải là số nguyên từ 0 đến 999.</span>}
    </Modal>
  );
}

const RESULT_TYPES = [
  { value: "", label: "Chọn phương thức" },
  { value: "SUBMISSION", label: "Khuất phục (Submission)" },
  { value: "DECISION", label: "Thắng điểm (Decision)" },
  { value: "WALKOVER", label: "Thắng do đối thủ vắng (WO)" },
];

/**
 * Two steps: enter the result, review it, confirm. Venue: gửi update_match_result, trận nằm lại trên sàn để xem kết
 * quả, bàn vào trận kế ở màn Chọn sàn. Backend giả: confirming advances the winner and loads the next match.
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
  const [round, setRound] = useState(String(l.timerRound ?? l.round));
  const [time, setTime] = useState(mmss(l.base - mainRemaining(l, nowMs())));
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  // Trận lúc mở hộp thoại: laptop đổi trận giữa chừng thì venue từ chối, không ghi kết quả sang trận mới.
  const [target] = useState(() => l.matchId);
  if (!m) return null;
  const ok = !!win && !!type;
  const nxt = next.data;

  const confirmVenue = async (corner: "RED" | "BLUE") => {
    setBusy(true);
    const code = await roundControls.updateResult(target ?? m.id, {
      win_corner: corner,
      result_type: type,
      finish_round: +round || null,
      finish_time: time || null,
      win_method_desc: desc || null,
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
      { matchId: m.id, input: { winCorner: win, resultType: type, finishRound: +round || null, finishTime: time, description: desc } },
      {
        onSuccess: (n) => {
          log(`Kết thúc trận #${m.bout} · ${RESULT_TYPES.find((t) => t.value === type)?.label ?? type}`);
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
      eyebrow="Kết thúc trận"
      title="Ghi kết quả"
      footerStart={
        step === 1 ? (
          <Button variant="ghost" onClick={() => setStep(0)}>
            Quay lại
          </Button>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
        )
      }
      note=""
      actions={
        step === 0 ? (
          <Button variant="primary" disabled={!ok} onClick={() => ok && setStep(1)}>
            Xem lại
          </Button>
        ) : (
          <Button variant="danger" fill loading={end.isPending || busy} onClick={confirm}>
            Xác nhận kết thúc
          </Button>
        )
      }
    >
      {step === 0 && (
        <>
          <Field label="Người thắng" as="div">
            <Segmented
              value={win || undefined}
              onChange={setWin}
              options={[
                { value: "RED", label: "Đỏ thắng" },
                { value: "BLUE", label: "Xanh thắng" },
              ]}
            />
          </Field>
          <FormGrid>
            <Field label="Phương thức" as="div">
              <Select value={type} onChange={(e) => setType(e.target.value)} options={RESULT_TYPES} />
            </Field>
            <Field label="Hiệp">
              <Input value={round} onChange={(e) => setRound(e.target.value)} />
            </Field>
            <Field label="Thời gian">
              <Input value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
            <Field label="Mô tả" full>
              <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
            </Field>
          </FormGrid>
        </>
      )}
      {step === 1 && (
        <>
          <KeyValue
            items={[
              ["Người thắng", <b key="w">{win === "RED" ? m.red.name : win === "BLUE" ? m.blue.name : "—"}</b>],
              ["Phương thức", <b key="t">{RESULT_TYPES.find((t) => t.value === type)?.label || "—"}</b>],
              ["Hiệp / thời gian", <b key="r">{`${round || "—"} · ${time || "—"}`}</b>],
              ["Mô tả", <b key="d">{desc || "—"}</b>],
            ]}
          />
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
