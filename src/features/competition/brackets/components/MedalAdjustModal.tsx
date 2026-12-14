"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Button, EmptyState, ErrorState, Input, Label, LoadingState, Modal, Select, Switch, Table } from "@/components/ui";
import { useCategory } from "@/features/competition/categories";
import { useMatches, type MatchDTO } from "@/features/competition/matches";
import type { BracketDTO, MedalAdjustment } from "@/api/competition/brackets";
import { getResults, type Podium } from "@/api/competition/results";
import { useBracket, useMedalAdjustments, useSaveMedals } from "../hooks";

type Row = { eligible: boolean; points: string; override: MedalAdjustment["override"] };

const OVERRIDES: { value: Row["override"]; label: string }[] = [
  { value: "", label: "Theo kết quả thi đấu" },
  { value: "NONE", label: "Không trao huy chương" },
  { value: "WAIVED", label: "Miễn trừ quy định bỏ cuộc" },
];

// Điểm BTC hợp lệ: số nguyên 0–9999 (cột smallint của BE).
const POINTS_PATTERN = /^\d{1,4}$/;

// Huy chương hiện tại của từng hồ sơ theo bục của BE (đã áp điều chỉnh đã lưu).
function medalsOf(podium: Podium | undefined): Map<number, string> {
  if (!podium) return new Map();
  const rows: [number | undefined, string][] = [[podium.gold?.registrationId, "HCV"], [podium.silver?.registrationId, "HCB"], ...podium.bronze.map((m): [number, string] => [m.registrationId, "HCĐ"])];
  return new Map(rows.filter((r): r is [number, string] => r[0] !== undefined));
}

/** Điều chỉnh điều kiện nhận huy chương, điểm xếp hạng và trường hợp ngoại lệ của từng VĐV. */
export function MedalAdjustModal({ categoryId, name, roundRobin, bracket, matches, saved, podium, onClose }: {
  categoryId: string;
  name: string;
  roundRobin: boolean;
  bracket: BracketDTO;
  matches: MatchDTO[];
  /** Điều chỉnh đã lưu, làm giá trị ban đầu của form. */
  saved: MedalAdjustment[];
  podium: Podium | undefined;
  onClose: () => void;
}) {
  const save = useSaveMedals();
  const [rows, setRows] = useState<Record<number, Row>>(() => Object.fromEntries(saved.map(({ entryId, ...r }) => [entryId, r])));
  const current = medalsOf(podium);
  const get = (id: number): Row => rows[id] ?? { eligible: true, points: "", override: "" };
  const set = (id: number, patch: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...get(id), ...patch } }));

  const medalOf = (id: number) => current.get(id) ?? "—";
  const pointsOf = (id: number) => bracket.table?.find((x) => x.entryId === id)?.pts ?? "—";
  const wonByWalkover = (id: number) =>
    matches.some((m) => m.resultType === "WALKOVER" && ((m.winCorner === "RED" && m.redEntryId === id) || (m.winCorner === "BLUE" && m.blueEntryId === id)));

  const list = bracket.participants.map((p) => ({ p, r: get(p.entryId) }));
  const filled = list.filter((x) => x.r.points !== "");
  const partial = roundRobin && filled.length > 0 && filled.length < list.filter((x) => x.r.eligible).length;
  const duplicate = new Set(filled.map((x) => x.r.points)).size !== filled.length;
  const badPoints = filled.some((x) => !POINTS_PATTERN.test(x.r.points.trim()));
  const changes = list
    .filter((x) => !x.r.eligible || x.r.points || x.r.override)
    .map((x) => ({
      id: x.p.entryId,
      text: `${x.p.name}: ${[!x.r.eligible && "không xét huy chương", x.r.points && `điểm BTC ${x.r.points}`, x.r.override && OVERRIDES.find((o) => o.value === x.r.override)?.label].filter(Boolean).join(", ")}`,
    }));

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow={name}
      title="Điều chỉnh huy chương và phân hạng"
      note={!changes.length && !saved.length ? "Chưa có thay đổi để lưu." : undefined}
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
            disabled={partial || badPoints || (!changes.length && !saved.length)}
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
      {badPoints && (
        <Alert tone="err" icon={null}>
          Điểm BTC phải là số nguyên từ 0 đến 9999.
        </Alert>
      )}
      {duplicate && (
        <Alert tone="warn" icon={null}>
          Có điểm BTC trùng nhau — có thể tạo đồng hạng.
        </Alert>
      )}
      <Table minWidth={816} className="dr-medal-table">
          <thead>
            <tr>
              <th className="stt" scope="col">STT</th>
              <th>VĐV</th>
              <th>Thắng do đối thủ bỏ cuộc</th>
              <th>Xét huy chương</th>
              <th className="c">Điểm BXH</th>
              <th>Điểm BTC</th>
              <th>Quyết định trao huy chương</th>
              <th>Huy chương hiện tại</th>
            </tr>
          </thead>
          <tbody>
            {list.map(({ p, r }, i) => (
              <tr key={p.entryId}>
                <td className="stt">{i + 1}</td>
                <td>
                  <b>{p.name}</b>
                  <small>{p.unitShort}</small>
                </td>
                <td>{wonByWalkover(p.entryId) ? "Có" : "—"}</td>
                <td>
                  <Switch on={r.eligible} label={r.eligible ? "Được xét" : "Không xét"} aria-label={`Xét huy chương cho ${p.name}`} onToggle={() => set(p.entryId, { eligible: !r.eligible })} />
                </td>
                <td className="c num">{pointsOf(p.entryId)}</td>
                <td>
                  <Input className="dr-medal-points" aria-label={`Điểm BTC của ${p.name}`} invalid={(partial && r.eligible && !r.points) || (r.points !== "" && !POINTS_PATTERN.test(r.points.trim()))} value={r.points} onChange={(e) => set(p.entryId, { points: e.target.value })} />
                </td>
                <td>
                  <Select
                    aria-label={`Quyết định trao huy chương cho ${p.name}`}
                    value={r.override}
                    onChange={(e) => set(p.entryId, { override: e.target.value as Row["override"] })}
                    options={OVERRIDES}
                  />
                </td>
                <td>{medalOf(p.entryId)}</td>
              </tr>
            ))}
          </tbody>
      </Table>
      {changes.length > 0 && (
        <div>
          <Label>Thay đổi</Label>
          <ul>
            {changes.map(({ id, text }) => <li key={id}>{text}</li>)}
          </ul>
        </div>
      )}
    </Modal>
  );
}

/** Tải nội dung, sơ đồ và trận trước khi mở thao tác điều chỉnh huy chương. */
export function MedalAdjustDialog({ categoryId, onClose }: { categoryId: string; onClose: () => void }) {
  const categoryQ = useCategory(categoryId);
  const bracketQ = useBracket(categoryId);
  const c = categoryQ.data;
  const b = bracketQ.data;
  const matchesQ = useMatches(c?.eventId ?? "");
  const savedQ = useMedalAdjustments(categoryId);
  const resultsQ = useQuery({ queryKey: ["results", c?.eventId], queryFn: () => getResults(c!.eventId), enabled: !!c?.eventId });
  const matches = matchesQ.data;
  const saved = savedQ.data;
  const failed = categoryQ.isError || bracketQ.isError || matchesQ.isError || savedQ.isError || resultsQ.isError;
  if (failed || !c || !b || !matches || !saved || !resultsQ.data) {
    return (
      <Modal open onClose={onClose} title="Điều chỉnh huy chương và phân hạng" eyebrow={c?.name}>
        {failed ? (
          <ErrorState what="dữ liệu huy chương" onRetry={() => {
            if (categoryQ.isError) categoryQ.refetch();
            if (bracketQ.isError) bracketQ.refetch();
            if (matchesQ.isError) matchesQ.refetch();
            if (savedQ.isError) savedQ.refetch();
            if (resultsQ.isError) resultsQ.refetch();
          }} />
        ) : b === null ? (
          <EmptyState title="Chưa có sơ đồ">Cần có sơ đồ trước khi điều chỉnh huy chương.</EmptyState>
        ) : (
          <LoadingState />
        )}
      </Modal>
    );
  }
  return (
    <MedalAdjustModal
      categoryId={categoryId}
      name={c.name}
      roundRobin={c.bracketType === "ROUND_ROBIN"}
      bracket={b}
      matches={matches.filter((m) => m.categoryId === categoryId)}
      saved={saved}
      podium={resultsQ.data.podiums.find((p) => p.categoryId === categoryId)}
      onClose={onClose}
    />
  );
}
