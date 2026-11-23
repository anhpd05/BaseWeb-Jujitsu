"use client";

import { useState } from "react";
import { Alert, Badge, Button, IconButton, Modal } from "@/components/ui";
import type { BracketDTO, Participant } from "@/api/competition/brackets";
import { useSaveKnockoutSlots, useSwapCorners } from "../hooks";

/** Manual KO order: move athletes between first-round slots. Two byes in one pair blocks saving. */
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
    if (!a && !b) errs.push(`Cặp ${i + 1} có hai Bye.`);
    if (sameClub) warns.push(`Cặp ${i + 1}: cùng đơn vị ${a!.unitShort}.`);
    pairs.push({ n: i + 1, a, b, border: !a && !b ? "var(--red)" : sameClub ? "var(--amber)" : "var(--line)", flag: !a && !b ? "HAI BYE · LỖI" : sameClub ? "CÙNG ĐƠN VỊ" : "" });
  }

  const slotRow = (p: Participant | undefined, k: number, color: string) => (
    <div className="row" style={{ padding: "8px 10px", borderTop: "1px solid var(--line)", flexWrap: "nowrap", gap: 8 }}>
      <span style={{ width: 4, height: 30, background: color, flexShrink: 0 }} />
      <div className="grow">
        <div style={{ fontWeight: 600, fontSize: 13 }}>{p?.name ?? "BYE"}</div>
        <div style={{ fontSize: 11, color: "var(--muted)" }}>
          {p?.unit ?? "Miễn đấu"}{" "}
          <span className="mono" style={{ fontSize: 10 }}>
            {p ? `REG ${p.entryId}` : ""}
          </span>
        </div>
      </div>
      <IconButton icon="up" label="Lên một slot" size={28} disabled={k === 0} onClick={() => swap(k, k - 1)} />
      <IconButton icon="down" label="Xuống một slot" size={28} disabled={k === slots.length - 1} onClick={() => swap(k, k + 1)} />
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow="Xếp tay · loại trực tiếp"
      title={name}
      footerStart={
        <Button variant="ghost" icon="refresh" onClick={() => setSlots(original)}>
          Đặt lại
        </Button>
      }
      note="Slot giữ mã hồ sơ đăng ký, không chỉ tên."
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
      <div className="row" style={{ gap: 18, fontSize: 13 }}>
        <span>
          <b>{slots.length}</b> slot
        </span>
        <span>
          <b>{slots.filter((x) => x != null).length}</b> VĐV
        </span>
        <span>
          <b>{slots.filter((x) => x == null).length}</b> Bye
        </span>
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
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 10 }}>
        {pairs.map((p) => (
          <div key={p.n} className="card" style={{ borderColor: p.border }}>
            <div className="mh2" style={{ display: "flex", justifyContent: "space-between", padding: "5px 10px", background: "var(--raise)", fontSize: 10.5, fontWeight: 700, letterSpacing: ".1em", color: "var(--muted)" }}>
              <span>CẶP {p.n}</span>
              <span>{p.flag}</span>
            </div>
            {slotRow(p.a, (p.n - 1) * 2, "var(--red)")}
            {slotRow(p.b, (p.n - 1) * 2 + 1, "var(--blue)")}
          </div>
        ))}
      </div>
    </Modal>
  );
}

/** Round-robin: swap corners per match, and check the round-robin rules. */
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
      eyebrow="Xếp tay · vòng tròn"
      title={name}
      note="Kiểm tra theo luật vòng tròn, không áp luật slot KO."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={() => save.mutate({ categoryId, matchIds: [...swapped] }, { onSuccess: onClose })}>
            Xác nhận
          </Button>
        </>
      }
    >
      <div className="row" style={{ gap: 10 }}>
        <Badge tone={oneMatchPerRound ? "ok" : "red"}>Mỗi VĐV một trận/vòng</Badge>
        <Badge tone={uniquePairs ? "ok" : "red"}>Mỗi cặp gặp một lần</Badge>
        <span style={{ fontSize: 12, color: "var(--muted)" }}>
          {bracket.rounds.length} vòng · {pairs.length} trận
        </span>
      </div>
      {bracket.rounds.map((rd) => (
        <div key={rd.label} className="stack" style={{ gap: 6 }}>
          <span className="lbl">{rd.label}</span>
          {rd.matches.map((m) => {
            const [red, blue] = swapped.has(m.id) ? [m.blue, m.red] : [m.red, m.blue];
            return (
              <div key={m.id} className="row" style={{ flexWrap: "nowrap", fontSize: 13 }}>
                <span className="grow">
                  <i className="dot r" />
                  {red.name}
                </span>
                <Button variant="ghost" size="sm" onClick={() => toggle(m.id)}>
                  ⇄ Đổi góc
                </Button>
                <span className="grow" style={{ textAlign: "right" }}>
                  {blue.name}
                  <i className="dot b" style={{ margin: "0 0 0 6px" }} />
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </Modal>
  );
}
