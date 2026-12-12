"use client";

import { useState } from "react";
import { Alert, Badge, Button, ConfirmDialog, EmptyState, Field, FormGrid, IconButton, Modal, Select, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { BoutMethod, BoutWinner, ProBout, ProEvent } from "@/api/competition/pro";
import { useAddBout, useDeleteBout, useFighters, useMoveBout, useSetBoutResult } from "../hooks";
import { EVENT_STATUS, METHOD, resultLabel } from "../model";

/** Fight card of a PRO event: bouts in running order (main event last), results update fighter records. */
export function FightCardModal({ event: e, onClose }: { event: ProEvent; onClose: () => void }) {
  const { data: fighters, isPending: loadingFighters } = useFighters();
  const add = useAddBout();
  const move = useMoveBout();
  const del = useDeleteBout();
  const [adding, setAdding] = useState(false);
  const [resultFor, setResultFor] = useState<ProBout | null>(null);
  const [removing, setRemoving] = useState<ProBout | null>(null);
  const [f, setF] = useState({ redId: "", blueId: "", mainEvent: false });
  const ended = e.status === "ENDED";
  const busyIds = new Set(e.bouts.flatMap((b) => [b.redId, b.blueId]));
  const options = (fighters ?? []).filter((x) => x.active && !busyIds.has(x.id)).map((x) => ({ value: x.id, label: `${x.name} · ${x.division} · ${x.win}-${x.loss}-${x.draw}` }));

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      eyebrow={`${e.name} · ${e.leagueName} · ${formatDateTime(e.start)}`}
      title="Thẻ đấu"
      footerStart={<Badge tone={EVENT_STATUS[e.status].tone}>{EVENT_STATUS[e.status].label}</Badge>}
      note={`${e.bouts.length} trận · ${e.bouts.filter((b) => b.result).length} đã có kết quả`}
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
        <div className="pr-addbout">
          <FormGrid>
            <Field label="Góc đỏ" as="div" required>
              <Select aria-label="Võ sĩ góc đỏ" value={f.redId} onChange={(x) => setF({ ...f, redId: x.target.value })} options={[{ value: "", label: "— Chọn võ sĩ —" }, ...options.filter((o) => o.value !== f.blueId)]} />
            </Field>
            <Field label="Góc xanh" as="div" required>
              <Select aria-label="Võ sĩ góc xanh" value={f.blueId} onChange={(x) => setF({ ...f, blueId: x.target.value })} options={[{ value: "", label: "— Chọn võ sĩ —" }, ...options.filter((o) => o.value !== f.redId)]} />
            </Field>
          </FormGrid>
          <div className="pr-addbout-f">
            <Switch on={f.mainEvent} label="Trận chính (đặt cuối thẻ đấu)" onToggle={() => setF({ ...f, mainEvent: !f.mainEvent })} />
            <div className="acts">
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
          {!loadingFighters && options.length < 2 && <Alert tone="warn">Không còn đủ võ sĩ đang thi đấu chưa có trận trên thẻ này. Thêm hồ sơ ở màn Võ sĩ PRO.</Alert>}
        </div>
      )}
      {e.bouts.length === 0 && !adding && (
        <EmptyState title="Thẻ đấu chưa có trận">
          {ended ? "Event đã kết thúc nên không thêm trận được." : "Thêm trận đầu tiên bằng cách chọn võ sĩ góc đỏ và góc xanh."}
          {!ended && (
            <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
              Thêm trận
            </Button>
          )}
        </EmptyState>
      )}
      <div className="pr-bouts">
        {e.bouts.map((b, i) => (
          <div key={b.id} className={cn("pr-bout", b.mainEvent && "is-main")}>
            <b className="pr-bout-n">{b.order}</b>
            <div className="pr-bout-vs">
              <span className={cn("is-red", b.result?.winner === "BLUE" && "is-lose")}>{b.redName}</span>
              <i>vs</i>
              <span className={cn("is-blue", b.result?.winner === "RED" && "is-lose")}>{b.blueName}</span>
              <small>
                {b.division}
                {b.mainEvent && " · Trận chính"} · {resultLabel(b.result, b.redName, b.blueName)}
              </small>
            </div>
            <div className="acts">
              {!ended && (
                <>
                  <IconButton icon="up" label={`Đưa trận ${b.order} lên trước`} disabled={i === 0 || move.isPending} onClick={() => move.mutate({ eventId: e.id, boutId: b.id, dir: -1 })} />
                  <IconButton icon="down" label={`Đưa trận ${b.order} xuống sau`} disabled={i === e.bouts.length - 1 || move.isPending} onClick={() => move.mutate({ eventId: e.id, boutId: b.id, dir: 1 })} />
                </>
              )}
              <Button size="sm" icon={b.result ? "edit" : "flagSm"} onClick={() => setResultFor(b)}>
                {b.result ? "Sửa kết quả" : "Ghi kết quả"}
              </Button>
              {!ended && <IconButton icon="trash" label={b.result ? `Trận ${b.order} đã có kết quả — xóa kết quả trước khi gỡ` : `Gỡ trận ${b.order} khỏi thẻ đấu`} tone="red" disabled={!!b.result} onClick={() => setRemoving(b)} />}
            </div>
          </div>
        ))}
      </div>
      {resultFor && <ResultModal eventId={e.id} bout={resultFor} onClose={() => setResultFor(null)} />}
      {removing && (
        <ConfirmDialog
          title="Gỡ trận khỏi thẻ đấu"
          eyebrow={`Trận ${removing.order} · ${e.name}`}
          body={[`Gỡ trận ${removing.redName} vs ${removing.blueName} khỏi thẻ đấu.`, "Hai võ sĩ quay lại danh sách có thể xếp trận."]}
          confirmLabel="Gỡ trận"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ eventId: e.id, boutId: removing.id }, { onSettled: () => setRemoving(null) })}
          onClose={() => setRemoving(null)}
        />
      )}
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
      eyebrow={`Trận ${b.order} · ${b.redName} vs ${b.blueName}`}
      title="Ghi kết quả"
      footerStart={
        b.result ? (
          <Button variant="danger" size="sm" loading={save.isPending} onClick={() => save.mutate({ eventId, boutId: b.id, result: null }, { onSuccess: onClose })}>
            Xóa kết quả
          </Button>
        ) : (
          <span />
        )
      }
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
          aria-label="Người thắng"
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
          <Select aria-label="Hình thức thắng" value={method} onChange={(x) => setMethod(x.target.value as BoutMethod)} options={(["DECISION", "SUBMISSION", "KO", "TKO"] as const).map((k) => ({ value: k, label: METHOD[k] }))} />
        </Field>
      )}
      <Alert tone="info">Kết quả cập nhật ngay thành tích thắng–thua–hòa của hai võ sĩ. Điểm xếp hạng được cộng khi bấm “Tính lại điểm” ở màn Xếp hạng.</Alert>
    </Modal>
  );
}
