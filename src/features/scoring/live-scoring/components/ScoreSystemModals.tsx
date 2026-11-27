"use client";

import { useState } from "react";
import { Alert, Badge, Button, Field, FormGrid, Input, KeyValue, Modal, Segmented, Select, Help } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useEndMatch, useNextInQueue, useLiveCore } from "../hooks";
import { CRITERIA, mainRemaining, mmss, technical, winningPoints, type JudgePos, type Stats } from "../model";
import { useLive } from "../store";

export const FINISH_LABEL: Record<Stats["fin"], string> = { "": "", KO: "KO", TKO: "TKO", SUB: "Khuất phục" };

/** Hiệp phụ confirmation: a second OT is a forced start. */
export function OvertimeModal({ onClose }: { onClose: () => void }) {
  const used = useLive((s) => s.otUsed);
  const start = useLive((s) => s.startOvertime);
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
          <Button
            variant="primary"
            onClick={() => {
              start();
              onClose();
            }}
          >
            {used ? "Vẫn bắt đầu" : "Bắt đầu hiệp phụ"}
          </Button>
        </>
      }
    >
      {!used ? <Help>Đồng hồ hiệp phụ 01:00. Điểm hiệp phụ hiển thị tách khỏi tổng các hiệp thường.</Help> : <Alert tone="warn" icon={null}>Trận đã dùng hiệp phụ — tiếp tục sẽ bắt đầu thêm một hiệp phụ nữa.</Alert>}
    </Modal>
  );
}

export function ResetAllModal({ onClose }: { onClose: () => void }) {
  const reset = useLive((s) => s.resetAll);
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
          <Button
            variant="danger"
            fill
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Đặt lại toàn trận
          </Button>
        </>
      }
    >
      <Alert tone="err">Xóa đồng hồ, hiệp, điểm giám định của trận đang vận hành. Giữ danh sách giám định và log.</Alert>
    </Modal>
  );
}

/** Review of one judge's submitted counters; approve or skip. */
export function JudgeScoresModal({ round, pos, onClose }: { round: string; pos: JudgePos; onClose: () => void }) {
  const x = useLive((s) => s.rounds[round]?.[pos]);
  const setState = useLive((s) => s.setScoreState);
  if (!x) return null;
  const w = winningPoints(x.red, x.blue);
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
        <>
          <Button variant="ghost" onClick={() => done("skipped")}>
            Bỏ qua
          </Button>
          <Button variant="ok" fill onClick={() => done("approved")}>
            Duyệt điểm
          </Button>
        </>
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

/** Corrects an approved score; the change is only logged (the engine recomputes from counters). */
export function ScoreEditModal({ round, pos, onClose }: { round: string; pos: JudgePos; onClose: () => void }) {
  const x = useLive((s) => s.rounds[round]?.[pos]);
  const log = useLive((s) => s.log);
  const toast = useToast();
  const w = x ? winningPoints(x.red, x.blue) : { red: 0, blue: 0 };
  const [red, setRed] = useState(String(w.red));
  const [blue, setBlue] = useState(String(w.blue));
  const ok = /^\d+$/.test(red) && /^\d+$/.test(blue);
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
          <Button
            variant="primary"
            disabled={!ok}
            onClick={() => {
              log(`Sửa điểm duyệt ${pos} hiệp ${round} → ${red}–${blue}`);
              onClose();
              toast("Đã lưu điểm đã duyệt (ghi log).");
            }}
          >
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
      {!ok && <span className="fhelp c-red">Điểm phải là số nguyên không âm.</span>}
    </Modal>
  );
}

const RESULT_TYPES = [
  { value: "", label: "Chọn phương thức" },
  { value: "SUBMISSION", label: "Khuất phục (Submission)" },
  { value: "DECISION", label: "Thắng điểm (Decision)" },
  { value: "DRAW", label: "Hòa" },
  { value: "WALKOVER", label: "Thắng do đối thủ vắng (WO)" },
  { value: "NC", label: "Không kết quả (NC)" },
];

/** Two steps: enter the result, review it, confirm. Confirming advances the winner and loads the next match. */
export function EndMatchModal({ onClose }: { onClose: () => void }) {
  const core = useLiveCore();
  const { l, match: m } = core;
  const next = useNextInQueue(l.matchId);
  const end = useEndMatch();
  const enterMatch = useLive((s) => s.enterMatch);
  const log = useLive((s) => s.log);
  const [step, setStep] = useState<0 | 1>(0);
  const [win, setWin] = useState<"RED" | "BLUE" | "DRAW" | "">("");
  const [type, setType] = useState("");
  const [round, setRound] = useState(String(l.round));
  const [time, setTime] = useState(mmss(l.base - mainRemaining(l, Date.now())));
  const [desc, setDesc] = useState("");
  if (!m) return null;
  const ok = !!win && !!type;
  const nxt = next.data;

  const confirm = () =>
    end.mutate(
      { matchId: m.id, input: { winCorner: win || null, resultType: type, finishRound: +round || null, finishTime: time, description: desc } },
      {
        onSuccess: (n) => {
          log(`Kết thúc trận #${m.bout} · ${RESULT_TYPES.find((t) => t.value === type)?.label ?? type}`);
          if (n) enterMatch(n.id, n.bout);
          onClose();
        },
      },
    );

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
          <Button variant="danger" fill loading={end.isPending} onClick={confirm}>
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
                { value: "DRAW", label: "Hòa" },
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
              ["Người thắng", <b key="w">{win === "RED" ? m.red.name : win === "BLUE" ? m.blue.name : win === "DRAW" ? "Hòa" : "—"}</b>],
              ["Phương thức", <b key="t">{RESULT_TYPES.find((t) => t.value === type)?.label || "—"}</b>],
              ["Hiệp / thời gian", <b key="r">{`${round || "—"} · ${time || "—"}`}</b>],
              ["Mô tả", <b key="d">{desc || "—"}</b>],
            ]}
          />
          <Alert tone="info" icon={null}>
            {nxt ? `Trận kế tiếp của sàn: #${nxt.bout} · ${nxt.categoryName}` : "Hết hàng đợi — sàn sẽ đóng."}
          </Alert>
        </>
      )}
    </Modal>
  );
}
