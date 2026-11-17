"use client";

import { Fragment, useState } from "react";
import { Alert, Button, Field, FormGrid, Icon, Input, Label, Modal, Segmented, Select, Steps, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { MatchDTO, Notice } from "@/api/competition/matches";
import { useMatch, useRecordResult } from "../hooks";
import { boutLabel, MATCH_STATUS, RESULT_TYPES } from "../model";

type Win = "RED" | "BLUE" | "DRAW";

/** Correct a result in 3 steps: enter → review the diff → saved (with bracket consequences). */
export function EditResultModal({ matchId, onClose }: { matchId: string; onClose: () => void }) {
  const { data: m } = useMatch(matchId);
  if (!m) return null;
  return <EditResult m={m} onClose={onClose} />;
}

function EditResult({ m, onClose }: { m: MatchDTO; onClose: () => void }) {
  const save = useRecordResult();
  const [step, setStep] = useState(0);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [f, setF] = useState({ win: (m.winCorner ?? undefined) as Win | undefined, type: m.resultType ?? "", round: m.finishRound ? String(m.finishRound) : "", time: m.finishTime ?? "", desc: m.winMethod ?? "" });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const winLabel = (w: string | null | undefined) => (w === "RED" ? `Đỏ · ${m.red.name}` : w === "BLUE" ? `Xanh · ${m.blue.name}` : w === "DRAW" ? "Hòa" : "—");
  const typeLabel = (t: string | null) => RESULT_TYPES.find((x) => x.value === (t ?? ""))?.label ?? "—";
  const diff = [
    ["Góc thắng", winLabel(m.winCorner), winLabel(f.win)],
    ["Phương thức", m.resultType ? typeLabel(m.resultType) : "—", typeLabel(f.type)],
    ["Hiệp cuối", m.finishRound ?? "—", f.round || "—"],
    ["Thời gian kết thúc", m.finishTime || "—", f.time || "—"],
    ["Mô tả", m.winMethod || "—", f.desc || "—"],
    ["Trạng thái", MATCH_STATUS[m.status].label, "Đã kết thúc"],
  ].map(([k, a, z]) => ({ k: String(k), a: String(a), z: String(z) }));
  const changed = diff.some((d) => d.a !== d.z);

  const submit = () =>
    changed &&
    save.mutate(
      { id: m.id, input: { winCorner: f.win ?? null, resultType: f.type || null, finishRound: f.round ? +f.round : null, finishTime: f.time || null, description: f.desc || null } },
      {
        onSuccess: (n) => {
          setNotices(n);
          setStep(2);
        },
      },
    );

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`Sửa kết quả · Trận ${boutLabel(m, "chưa có số")} · ${m.roundLabel}`}
      title={m.categoryName}
      footerStart={
        step === 1 && (
          <Button variant="ghost" icon="back" onClick={() => setStep(0)}>
            Sửa lại
          </Button>
        )
      }
      note=""
      actions={
        <>
          {step !== 2 && (
            <Button variant="ghost" onClick={onClose}>
              Hủy
            </Button>
          )}
          {step === 0 && (
            <Button variant="dark" onClick={() => setStep(1)}>
              {"Xem lại thay đổi "}
              <Icon name="chevron" />
            </Button>
          )}
          {step === 1 && (
            <Button variant="primary" disabled={!changed} loading={save.isPending} loadingText="Đang lưu…" onClick={submit}>
              {changed ? "Lưu kết quả" : "Không có thay đổi"}
            </Button>
          )}
          {step === 2 && (
            <Button variant="dark" onClick={onClose}>
              Xong
            </Button>
          )}
        </>
      }
    >
      <Steps steps={["Nhập kết quả", "Xem lại", "Đã lưu"]} current={step} />
      <div className="split even" style={{ fontSize: 13 }}>
        <div className="cnr red">
          <span className="bar" />
          <b>{m.red.name}</b>
        </div>
        <div className="cnr blue">
          <span className="bar" />
          <b>{m.blue.name}</b>
        </div>
      </div>

      {step === 0 && (
        <>
          <div className="field">
            <Label>Góc thắng</Label>
            <div style={{ maxWidth: 420 }}>
              <Segmented<Win>
                value={f.win}
                onChange={(w) => set("win", w)}
                options={[
                  { value: "RED", label: "Đỏ thắng" },
                  { value: "BLUE", label: "Xanh thắng" },
                  { value: "DRAW", label: "Hòa" },
                ]}
              />
            </div>
          </div>
          <FormGrid>
            <Field label="Phương thức (result_type)" full as="div" help="Danh sách đang dùng từ vựng MMA của hệ thống hiện tại — chờ chốt luật Jujitsu.">
              <Select value={f.type} onChange={(e) => set("type", e.target.value)} options={RESULT_TYPES} />
            </Field>
            <Field label="Hiệp cuối">
              <Input type="number" min={1} value={f.round} onChange={(e) => set("round", e.target.value)} />
            </Field>
            <Field label="Thời gian kết thúc">
              <Input value={f.time} onChange={(e) => set("time", e.target.value)} placeholder="mm:ss" />
            </Field>
            <Field label="Mô tả" full>
              <Textarea style={{ minHeight: 70 }} value={f.desc} onChange={(e) => set("desc", e.target.value)} placeholder="VD: Khóa tay (Armbar)" />
            </Field>
          </FormGrid>
          {m.status !== "FINISHED" && <Alert tone="info">Trận chưa kết thúc — khi xác nhận sẽ được đánh dấu kết thúc.</Alert>}
        </>
      )}

      {step === 1 && (
        <>
          <div className="diff">
            <div className="h">Trường</div>
            <div className="h">Trước</div>
            <div className="h">Sau</div>
            {diff.map((d) => (
              <Fragment key={d.k}>
                <div className="k">{d.k}</div>
                <div>{d.a}</div>
                <div className={cn(d.a !== d.z && "chg")}>{d.z}</div>
              </Fragment>
            ))}
          </div>
          <div style={{ fontSize: 13 }}>
            Người thắng sau khi lưu: <b>{winLabel(f.win)}</b>
          </div>
          {!changed && <div className="fhelp">Không có thay đổi nào — không cần lưu.</div>}
        </>
      )}

      {step === 2 && (
        <>
          <Alert tone="ok">
            <b>Đã lưu kết quả.</b> Kiểm tra các hệ quả dưới đây:
          </Alert>
          {notices.map((n) => (
            <Alert key={n.text} tone={n.tone} icon="alert">
              {n.text}
            </Alert>
          ))}
        </>
      )}
    </Modal>
  );
}
