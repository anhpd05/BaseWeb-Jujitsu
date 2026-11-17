"use client";

import { useState } from "react";
import { Alert, Button, Input, Label, Modal, Select } from "@/components/ui";
import { useCategory } from "@/features/competition/categories";
import { useMatches, type MatchDTO } from "@/features/competition/matches";
import type { BracketDTO, MedalAdjustment } from "@/api/competition/brackets";
import { useBracket, useSaveMedals } from "../hooks";

type Row = { eligible: boolean; points: string; override: MedalAdjustment["override"] };

/** BTC adjustments of medals/ranking: eligibility, manual points (all or none in round-robin), overrides. */
export function MedalAdjustModal({ categoryId, name, roundRobin, bracket, matches, onClose }: {
  categoryId: string;
  name: string;
  roundRobin: boolean;
  bracket: BracketDTO;
  matches: MatchDTO[];
  onClose: () => void;
}) {
  const save = useSaveMedals();
  const [rows, setRows] = useState<Record<number, Row>>({});
  const get = (id: number): Row => rows[id] ?? { eligible: true, points: "", override: "" };
  const set = (id: number, patch: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...get(id), ...patch } }));

  const medalOf = (id: number) => bracket.standings?.find((s) => s.entryId === id)?.medal ?? "—";
  const pointsOf = (id: number) => bracket.table?.find((x) => x.entryId === id)?.pts ?? "—";
  const wonByWalkover = (id: number) =>
    matches.some((m) => m.resultType === "WALKOVER" && ((m.winCorner === "RED" && m.redEntryId === id) || (m.winCorner === "BLUE" && m.blueEntryId === id)));

  const list = bracket.participants.map((p) => ({ p, r: get(p.entryId) }));
  const filled = list.filter((x) => x.r.points !== "");
  const partial = roundRobin && filled.length > 0 && filled.length < list.filter((x) => x.r.eligible).length;
  const duplicate = new Set(filled.map((x) => x.r.points)).size !== filled.length;
  const changes = list
    .filter((x) => !x.r.eligible || x.r.points || x.r.override)
    .map((x) => `${x.p.name}: ${[!x.r.eligible && "không xét HC", x.r.points && `điểm BTC ${x.r.points}`, x.r.override && `medalOverride ${x.r.override}`].filter(Boolean).join(", ")}`);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow="Điều chỉnh huy chương / phân hạng"
      title={name}
      footerStart={
        <Button variant="ghost" onClick={() => setRows({})}>
          Đặt lại
        </Button>
      }
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            disabled={partial || !changes.length}
            loading={save.isPending}
            onClick={() => save.mutate({ categoryId, name, rows: list.map((x) => ({ entryId: x.p.entryId, ...x.r })) }, { onSuccess: onClose })}
          >
            Lưu điều chỉnh
          </Button>
        </>
      }
    >
      {partial && (
        <Alert tone="err" icon={null}>
          Vòng tròn: phải nhập điểm BTC cho <b>tất cả</b> VĐV được xét, hoặc để trống toàn bộ.
        </Alert>
      )}
      {duplicate && (
        <Alert tone="warn" icon={null}>
          Có điểm BTC trùng nhau — có thể tạo đồng hạng.
        </Alert>
      )}
      <div className="tw">
        <table className="tbl" style={{ minWidth: 760 }}>
          <thead>
            <tr>
              <th>VĐV</th>
              <th>WO</th>
              <th>Xét HC</th>
              <th className="c">Điểm BXH</th>
              <th>Điểm BTC</th>
              <th>medalOverride</th>
              <th>HC hiện tại</th>
            </tr>
          </thead>
          <tbody>
            {list.map(({ p, r }) => (
              <tr key={p.entryId}>
                <td>
                  <b>{p.name}</b>
                  <div className="m" style={{ fontSize: 11.5, color: "var(--muted)" }}>
                    {p.unitShort}
                  </div>
                </td>
                <td>{wonByWalkover(p.entryId) ? "Thắng WO" : "—"}</td>
                <td>
                  <button type="button" className={`chip ${r.eligible ? "on" : ""}`} onClick={() => set(p.entryId, { eligible: !r.eligible })}>
                    {r.eligible ? "Được xét HC" : "Không xét HC"}
                  </button>
                </td>
                <td className="c num">{pointsOf(p.entryId)}</td>
                <td>
                  <Input style={{ width: 80, height: 32 }} value={r.points} onChange={(e) => set(p.entryId, { points: e.target.value })} />
                </td>
                <td style={{ minWidth: 180 }}>
                  <Select
                    value={r.override}
                    onChange={(e) => set(p.entryId, { override: e.target.value as Row["override"] })}
                    options={[
                      { value: "", label: "null · theo kết quả" },
                      { value: "NONE", label: "NONE" },
                      { value: "WAIVED", label: "WAIVED · miễn trừ WO" },
                    ]}
                  />
                </td>
                <td>{medalOf(p.entryId)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {changes.length > 0 && (
        <div className="stack" style={{ gap: 4 }}>
          <Label>Thay đổi</Label>
          {changes.map((t) => (
            <div key={t} style={{ fontSize: 12.5 }}>
              • {t}
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

/** Loads what the medal dialog needs from a category id (used outside the bracket screen, e.g. results). */
export function MedalAdjustDialog({ categoryId, onClose }: { categoryId: string; onClose: () => void }) {
  const { data: c } = useCategory(categoryId);
  const { data: b } = useBracket(categoryId);
  const { data: matches = [] } = useMatches(c?.eventId ?? "");
  if (!c || !b) return null;
  return (
    <MedalAdjustModal
      categoryId={categoryId}
      name={c.name}
      roundRobin={c.bracketType === "ROUND_ROBIN"}
      bracket={b}
      matches={matches.filter((m) => m.categoryId === categoryId)}
      onClose={onClose}
    />
  );
}
