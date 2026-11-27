"use client";

import { useState } from "react";
import { Alert, Badge, Button, LinkButton, Modal } from "@/components/ui";
import type { SeatRole } from "@/types/domain";
import type { EventRefereeDTO } from "@/api/competition/referees";
import { ROLE_LABEL, SEAT_ROLES, sameClubWarning, type AssignMatch, type AssignSlot, type OfficialResult } from "@/api/competition/assignments";
import { useApproveOfficial } from "../assign-hooks";

/** Who can sit in a seat: suitable / with warnings / not allowed (fixed role in the same match). */
export function SeatPickerModal({ match: m, role, roster, daySlots, refs, seatOf, onPick, onClose, inProposal }: {
  match: AssignMatch;
  role: SeatRole;
  roster: string[];
  daySlots: AssignSlot[];
  refs: Map<string, EventRefereeDTO>;
  /** Current (draft-aware) seat value. */
  seatOf: (m: AssignMatch, k: SeatRole) => string | null;
  onPick: (rid: string | null) => void;
  onClose: () => void;
  inProposal: boolean;
}) {
  const others = new Set(SEAT_ROLES.filter((k) => k !== role).map((k) => seatOf(m, k)).filter(Boolean));
  const fixed = new Set(Object.values(m.fixed).filter(Boolean));
  const allMatches = daySlots.flatMap((s) => s.matches.map((x) => ({ s, x })));
  const mySlot = daySlots.find((s) => s.matches.some((x) => x.id === m.id))!;
  const load = (id: string) => allMatches.filter(({ x }) => SEAT_ROLES.some((k) => x.seats[k].rid === id)).length;
  const clash = (id: string) => allMatches.some(({ s, x }) => s !== mySlot && x.time === m.time && SEAT_ROLES.some((k) => x.seats[k].rid === id));
  const rows = roster.map((id) => {
    const r = refs.get(id)!;
    const hard = fixed.has(id) ? "Đang là vai cố định của chính trận" : "";
    const ws = [sameClubWarning(m, r), others.has(id) ? "Đang ở ghế khác trong trận" : "", clash(id) ? "Trùng giờ ở sàn khác" : ""].filter(Boolean).join(" · ");
    return { id, name: r?.name ?? id, unit: r?.unitShort ?? "", neutral: !!r?.neutral, load: `${load(id)} lượt/ngày`, hard, ws, group: hard ? 2 : ws ? 1 : 0 };
  });
  const side = (s: AssignMatch["red"]) => s.name + (s.unitShort ? ` (${s.unitShort})` : "");

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={m.categoryName}
      title={`Ghế ${ROLE_LABEL[role]} · Trận #${m.bout}`}
      footerStart={
        <Button variant="ghost" onClick={() => onPick(null)}>
          Để trống ghế
        </Button>
      }
      actions={
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="row" style={{ fontSize: 13 }}>
        <span className="cnr red">
          <span className="bar" />
          <span className="n">{side(m.red)}</span>
        </span>
        <span className="cnr blue">
          <span className="bar" />
          <span className="n">{side(m.blue)}</span>
        </span>
      </div>
      {inProposal && <Badge tone="pending">Đang sửa trên bản đề xuất — chưa lưu</Badge>}
      <div className="lbl">Phù hợp</div>
      {rows
        .filter((r) => r.group === 0)
        .map((r) => (
          <button key={r.id} type="button" className="pick-row" onClick={() => onPick(r.id)}>
            <b>{r.name}</b>
            <span className="tag">{r.unit}</span>
            {r.neutral && <Badge tone="teal">Trung lập</Badge>}
            <span className="m">{r.load}</span>
          </button>
        ))}
      <div className="lbl">Có cảnh báo — vẫn chọn được</div>
      {rows
        .filter((r) => r.group === 1)
        .map((r) => (
          <button key={r.id} type="button" className="pick-row warn" onClick={() => onPick(r.id)}>
            <b>{r.name}</b>
            <span className="tag">{r.unit}</span>
            <span className="wchip">{r.ws}</span>
            <span className="m">{r.load}</span>
          </button>
        ))}
      <div className="lbl">Không chọn được</div>
      {rows
        .filter((r) => r.group === 2)
        .map((r) => (
          <div key={r.id} className="pick-row dis">
            <b>{r.name}</b>
            <span className="tag">{r.unit}</span>
            <span className="wchip red">{r.hard}</span>
          </div>
        ))}
    </Modal>
  );
}

/** Official approval per mat: approves every seat of matches not yet started. */
export function OfficialApproveModal({ slots, drafts, onClose }: { slots: AssignSlot[]; drafts: number; onClose: () => void }) {
  const approve = useApproveOfficial();
  const [pick, setPick] = useState<string[]>(slots.map((s) => s.slotId));
  const [result, setResult] = useState<OfficialResult | null>(null);
  const sel = slots.filter((s) => pick.includes(s.slotId));
  const open = sel.flatMap((s) => s.matches.filter((m) => !m.locked));
  const seats = open.flatMap((m) => SEAT_ROLES.map((k) => m.seats[k]));
  const fixed = open.flatMap((m) => Object.values(m.fixed).filter(Boolean));

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Phân công trọng tài"
      title="Duyệt chính thức theo sàn"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Button variant="primary" disabled={!pick.length} loading={approve.isPending} onClick={() => approve.mutate(pick, { onSuccess: setResult })}>
            Duyệt chính thức {pick.length} sàn
          </Button>
        </>
      }
    >
      <div className="row sb">
        <span className="lbl">Chọn sàn</span>
        <LinkButton onClick={() => setPick(slots.map((s) => s.slotId))}>Chọn tất cả</LinkButton>
      </div>
      {slots.map((s) => (
        <label key={s.slotId} className="row" style={{ fontSize: 13 }}>
          <input type="checkbox" checked={pick.includes(s.slotId)} onChange={() => setPick(pick.includes(s.slotId) ? pick.filter((x) => x !== s.slotId) : [...pick, s.slotId])} />
          {s.name} · {s.matches.length} trận
        </label>
      ))}
      <div className="kpis" style={{ gridTemplateColumns: "repeat(4,1fr)" }}>
        {(
          [
            ["Ghế sẽ duyệt", seats.filter((x) => !x.ok).length, ""],
            ["Vai cố định", fixed.length, ""],
            ["Ghế trống", seats.filter((x) => !x.rid).length, "c-red"],
            ["Nháp chưa lưu", drafts, ""],
          ] as const
        ).map(([l, v, c]) => (
          <div key={l} className="kpi">
            <span className="kl">{l}</span>
            <span className={`kval ${c}`}>{v}</span>
          </div>
        ))}
      </div>
      <div className="fhelp">Chỉ áp dụng cho trận chưa diễn ra. Trận đã/đang đấu bị bỏ qua. Duyệt không xóa ghế trống.</div>
      {result && (
        <Alert tone="ok" icon={null}>
          <b>Kết quả:</b> {result.slots} sàn · {result.approved} ghế duyệt mới · {result.matches} trận · bỏ qua {result.skipped}
          <div>Ghế trống: {result.empty}</div>
          <div>Lệch sàn/ngày: {result.drift}</div>
          <div>Đã đồng bộ trọng tài cho {result.matches} trận.</div>
        </Alert>
      )}
    </Modal>
  );
}
