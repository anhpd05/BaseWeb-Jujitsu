"use client";

import { useState } from "react";
import { Alert, Badge, Button, Field, FormGrid, IconButton, Modal, Select, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { BoutMethod, BoutWinner, ProBout, ProEvent } from "@/api/competition/pro";
import { useAddBout, useDeleteBout, useFighters, useMoveBout, useSetBoutResult } from "../hooks";
import { EVENT_STATUS, METHOD, resultLabel } from "../model";

/** Fight card of a PRO event: bouts in running order (main event last), results update fighter records. */
export function FightCardModal({ event: e, onClose }: { event: ProEvent; onClose: () => void }) {
  const { data: fighters = [] } = useFighters();
  const add = useAddBout();
  const move = useMoveBout();
  const del = useDeleteBout();
  const [adding, setAdding] = useState(false);
  const [resultFor, setResultFor] = useState<ProBout | null>(null);
  const [f, setF] = useState({ redId: "", blueId: "", mainEvent: false });
  const ended = e.status === "ENDED";
  const busyIds = new Set(e.bouts.flatMap((b) => [b.redId, b.blueId]));
  const options = fighters.filter((x) => x.active && !busyIds.has(x.id)).map((x) => ({ value: x.id, label: `${x.name} · ${x.division} · ${x.win}-${x.loss}-${x.draw}` }));

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      eyebrow={`Thẻ đấu · ${e.leagueName} · ${formatDateTime(e.start)}`}
      title={e.name}
      footerStart={<Badge tone={EVENT_STATUS[e.status].tone}>{EVENT_STATUS[e.status].label}</Badge>}
      note={`${e.bouts.length} trận · ${e.bouts.filter((b) => b.result).length} có kết quả`}
      actions={
        <>
          {!ended && !adding && (
            <Button icon="plus" onClick={() => setAdding(true)}>
              Thêm trận
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
        </>
      }
    >
      {adding && (
        <div className="panel" style={{ padding: 16 }}>
          <FormGrid>
            <Field label="Góc đỏ" as="div" required>
              <Select value={f.redId} onChange={(x) => setF({ ...f, redId: x.target.value })} options={[{ value: "", label: "— Chọn võ sĩ —" }, ...options.filter((o) => o.value !== f.blueId)]} />
            </Field>
            <Field label="Góc xanh" as="div" required>
              <Select value={f.blueId} onChange={(x) => setF({ ...f, blueId: x.target.value })} options={[{ value: "", label: "— Chọn võ sĩ —" }, ...options.filter((o) => o.value !== f.redId)]} />
            </Field>
          </FormGrid>
          <div className="row sb" style={{ marginTop: 12 }}>
            <Switch on={f.mainEvent} label="Trận chính (đặt cuối thẻ đấu)" onToggle={() => setF({ ...f, mainEvent: !f.mainEvent })} />
            <div className="row" style={{ gap: 6 }}>
              <Button variant="ghost" size="sm" onClick={() => setAdding(false)}>
                Hủy
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon="check"
                disabled={!f.redId || !f.blueId}
                loading={add.isPending}
                onClick={() => add.mutate({ eventId: e.id, ...f }, { onSuccess: () => (setAdding(false), setF({ redId: "", blueId: "", mainEvent: false })) })}
              >
                Thêm vào thẻ
              </Button>
            </div>
          </div>
        </div>
      )}
      {e.bouts.length === 0 && !adding && <div className="empty">Thẻ đấu chưa có trận. Bấm Thêm trận.</div>}
      <div>
        {e.bouts.map((b, i) => (
          <div key={b.id} className={cn("bout", b.mainEvent && "is-main")}>
            <b className="bout-n">{b.order}</b>
            <div className="bout-vs">
              <span className={cn("r", b.result?.winner === "BLUE" && "lose")}>{b.redName}</span>
              <i>vs</i>
              <span className={cn("b", b.result?.winner === "RED" && "lose")}>{b.blueName}</span>
              <small>
                {b.division}
                {b.mainEvent && " · Trận chính"} · {resultLabel(b.result, b.redName, b.blueName)}
              </small>
            </div>
            <div className="acts">
              {!ended && (
                <>
                  <IconButton icon="up" label="Lên" disabled={i === 0 || move.isPending} onClick={() => move.mutate({ eventId: e.id, boutId: b.id, dir: -1 })} />
                  <IconButton icon="down" label="Xuống" disabled={i === e.bouts.length - 1 || move.isPending} onClick={() => move.mutate({ eventId: e.id, boutId: b.id, dir: 1 })} />
                </>
              )}
              <Button size="sm" icon={b.result ? "edit" : "flagSm"} onClick={() => setResultFor(b)}>
                {b.result ? "Sửa kết quả" : "Ghi kết quả"}
              </Button>
              {!ended && <IconButton icon="trash" label={b.result ? "Xóa kết quả trước khi gỡ trận" : "Gỡ trận"} tone="red" disabled={!!b.result} onClick={() => del.mutate({ eventId: e.id, boutId: b.id })} />}
            </div>
          </div>
        ))}
      </div>
      {resultFor && <ResultModal eventId={e.id} bout={resultFor} onClose={() => setResultFor(null)} />}
    </Modal>
  );
}

function ResultModal({ eventId, bout: b, onClose }: { eventId: string; bout: ProBout; onClose: () => void }) {
  const save = useSetBoutResult();
  const [winner, setWinner] = useState<BoutWinner>(b.result?.winner ?? "RED");
  const [method, setMethod] = useState<BoutMethod>(b.result?.method ?? "DECISION");
  const draw = winner === "DRAW";
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      eyebrow={`Kết quả trận ${b.order}`}
      title={`${b.redName} vs ${b.blueName}`}
      footerStart={
        b.result ? (
          <Button variant="danger" size="sm" loading={save.isPending} onClick={() => save.mutate({ eventId, boutId: b.id, result: null }, { onSuccess: onClose })}>
            Xóa kết quả
          </Button>
        ) : (
          <span />
        )
      }
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" icon="check" loading={save.isPending} onClick={() => save.mutate({ eventId, boutId: b.id, result: { winner, method: draw ? "DRAW" : method === "DRAW" ? "DECISION" : method } }, { onSuccess: onClose })}>
            Lưu kết quả
          </Button>
        </>
      }
    >
      <Field label="Người thắng" as="div">
        <Select
          value={winner}
          onChange={(x) => setWinner(x.target.value as BoutWinner)}
          options={[
            { value: "RED", label: `Góc đỏ · ${b.redName}` },
            { value: "BLUE", label: `Góc xanh · ${b.blueName}` },
            { value: "DRAW", label: "Hòa" },
          ]}
        />
      </Field>
      {!draw && (
        <Field label="Hình thức" as="div">
          <Select value={method} onChange={(x) => setMethod(x.target.value as BoutMethod)} options={(["DECISION", "SUBMISSION", "KO", "TKO"] as const).map((k) => ({ value: k, label: METHOD[k] }))} />
        </Field>
      )}
      <Alert tone="info">Kết quả cập nhật ngay thành tích thắng–thua–hòa của hai võ sĩ. Điểm xếp hạng được cộng khi bấm “Tính lại điểm” ở màn Xếp hạng.</Alert>
    </Modal>
  );
}
