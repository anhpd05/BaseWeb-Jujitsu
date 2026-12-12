"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, IconButton, Modal } from "@/components/ui";
import type { BracketDTO, Participant } from "@/api/competition/brackets";
import { useSaveKnockoutSlots, useSwapCorners } from "../hooks";

/** Xếp tay vị trí vòng đầu của sơ đồ loại trực tiếp, không cho ghép hai suất miễn đấu. */
export function ManualKnockoutModal({ categoryId, name, bracket, onClose }: { categoryId: string; name: string; bracket: BracketDTO; onClose: () => void }) {
  const byId = new Map(bracket.participants.map((p) => [p.entryId, p]));
  const original = bracket.rounds[0].matches.flatMap((m) => [m.redEntryId, m.bye ? null : m.blueEntryId]);
  const [slots, setSlots] = useState<(number | null)[]>(original);
  const save = useSaveKnockoutSlots();
  const swap = (i: number, j: number) => {
    if (j < 0 || j >= slots.length) return;
    const n = [...slots];
    [n[i], n[j]] = [n[j], n[i]];
    setSlots(n);
  };

  const errs: string[] = [];
  const warns: string[] = [];
  const pairs = [];
  for (let i = 0; i < slots.length / 2; i++) {
    const a = slots[i * 2] != null ? byId.get(slots[i * 2]!) : undefined;
    const b = slots[i * 2 + 1] != null ? byId.get(slots[i * 2 + 1]!) : undefined;
    const sameClub = !!a && !!b && a.unitId === b.unitId;
    if (!a && !b) errs.push(`Cặp ${i + 1} có hai suất miễn đấu.`);
    if (sameClub) warns.push(`Cặp ${i + 1}: cùng đơn vị ${a!.unitShort}.`);
    pairs.push({ n: i + 1, a, b, sameClub });
  }

  const slotRow = (p: Participant | undefined, k: number, corner: "red" | "blue") => {
    const label = `${p?.name ?? "Suất miễn đấu"}, góc ${corner === "red" ? "đỏ" : "xanh"}`;
    return (
      <div className={`row dr-manual-slot is-${corner}`}>
        <div className="grow">
          <b>{p?.name ?? "Suất miễn đấu"}</b>
          {p && <small>{p.unit}</small>}
        </div>
        <IconButton icon="up" label={`Đưa ${label} lên một vị trí`} size={28} disabled={k === 0} onClick={() => swap(k, k - 1)} />
        <IconButton icon="down" label={`Đưa ${label} xuống một vị trí`} size={28} disabled={k === slots.length - 1} onClick={() => swap(k, k + 1)} />
      </div>
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow={name}
      title="Xếp tay sơ đồ loại trực tiếp"
      footerStart={
        <Button variant="ghost" icon="refresh" onClick={() => setSlots(original)}>
          Đặt lại
        </Button>
      }
      note={errs.length > 0 ? "Sửa các cặp có hai suất miễn đấu trước khi lưu." : undefined}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={errs.length > 0} loading={save.isPending} onClick={() => save.mutate({ categoryId, name, slots }, { onSuccess: onClose })}>
            Xác nhận thứ tự
          </Button>
        </>
      }
    >
      <div className="row dr-manual-meta">
        <span><b>{slots.length}</b> vị trí</span>
        <span><b>{bracket.participants.length}</b> VĐV</span>
        <span><b>{slots.filter((x) => x == null).length}</b> suất miễn đấu</span>
      </div>
      {errs.length > 0 && (
        <Alert tone="err">
          <b>Lỗi chặn xác nhận:</b>
          {errs.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}
      {warns.length > 0 && (
        <Alert tone="warn">
          <b>Cảnh báo (vẫn xác nhận được):</b>
          {warns.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}
      <div className="dr-manual-pairs">
        {pairs.map((p) => (
          <Card key={p.n}>
            <CardHeader level="h3" title={`Cặp ${p.n}`} actions={
              !p.a && !p.b ? <Badge tone="red">Hai suất miễn đấu</Badge> :
              p.sameClub ? <Badge tone="pending">Cùng đơn vị</Badge> : undefined
            } />
            {slotRow(p.a, (p.n - 1) * 2, "red")}
            {slotRow(p.b, (p.n - 1) * 2 + 1, "blue")}
          </Card>
        ))}
      </div>
    </Modal>
  );
}

/** Đổi góc theo từng trận vòng tròn; hiện cảnh báo nếu các cặp hoặc số trận mỗi vòng sai quy tắc. */
export function ManualRoundRobinModal({ categoryId, name, bracket, onClose }: { categoryId: string; name: string; bracket: BracketDTO; onClose: () => void }) {
  const [swapped, setSwapped] = useState<Set<string>>(new Set());
  const save = useSwapCorners();
  const toggle = (id: string) =>
    setSwapped((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const oneMatchPerRound = bracket.rounds.every((rd) => {
    const ids = rd.matches.flatMap((m) => [m.redEntryId, m.blueEntryId]);
    return new Set(ids).size === ids.length;
  });
  const pairs = bracket.rounds.flatMap((rd) => rd.matches.map((m) => [m.redEntryId, m.blueEntryId].sort().join("-")));
  const uniquePairs = new Set(pairs).size === pairs.length;

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={name}
      title="Đổi góc ở vòng tròn"
      note={!swapped.size ? "Chưa chọn trận cần đổi góc." : undefined}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={!swapped.size} loading={save.isPending} onClick={() => save.mutate({ categoryId, matchIds: [...swapped] }, { onSuccess: onClose })}>
            Xác nhận
          </Button>
        </>
      }
    >
      <div className="row">
        <Badge tone={oneMatchPerRound ? "ok" : "red"}>Mỗi VĐV một trận/vòng</Badge>
        <Badge tone={uniquePairs ? "ok" : "red"}>Mỗi cặp gặp một lần</Badge>
        <span className="dr-manual-meta">
          {bracket.rounds.length} vòng · {pairs.length} trận
        </span>
      </div>
      {bracket.rounds.map((rd) => (
        <div key={rd.label} className="stack">
          <h3 className="h3">{rd.label}</h3>
          {rd.matches.map((m) => {
            const [red, blue] = swapped.has(m.id) ? [m.blue, m.red] : [m.red, m.blue];
            return (
              <div key={m.id} className="dr-swap">
                <span><i className="dot r" />{red.name}</span>
                <Button variant="ghost" size="sm" icon="shuffle" aria-pressed={swapped.has(m.id)} onClick={() => toggle(m.id)}>
                  Đổi góc
                </Button>
                <span><i className="dot b" />{blue.name}</span>
              </div>
            );
          })}
        </div>
      ))}
    </Modal>
  );
}
