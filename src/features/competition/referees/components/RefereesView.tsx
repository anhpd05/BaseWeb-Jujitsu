"use client";

import { useState } from "react";
import { Badge, Belt, Button, Card, CardFooter, EmptyState, FilterBar, FilterItem, Icon, IconButton, PageHeader, Pager, Scope, SearchInput, Select, SignatureBand, Table, usePagination } from "@/components/ui";
import { useClubs } from "@/features/competition/clubs";
import { useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { formatDateTime, initials } from "@/lib/format";
import type { EventRefereeDTO } from "@/api/competition/referees";
import { useEventReferees } from "../hooks";
import { CreateCatalogRefereeModal, EditRefereeModal, RefereePickerModal, RemoveRefereeModal, UnitDriftModal } from "./RefereeModals";

type Dialog = { kind: "add" | "create" } | { kind: "edit" | "drift" | "remove"; ref: EventRefereeDTO };

/** REF-01 · Trọng tài của giải (event snapshots of catalog referees). */
export function RefereesView() {
  const { event, eventId } = useCurrentEvent();
  const { data: all = [] } = useEventReferees(eventId);
  const { data: clubs = [] } = useClubs();
  const [f, setF] = useState({ q: "", unit: "all", neutral: "all", size: "10" });
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [justAdded, setJustAdded] = useState<string[]>([]);
  const close = () => setDialog(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const q = f.q.trim().toLowerCase();
  const rows = all.filter(
    (r) =>
      (!q || `${r.name} ${r.unitName} ${r.unitShort} ${r.level} ${r.note}`.toLowerCase().includes(q)) &&
      (f.unit === "all" || String(r.unitId) === f.unit) &&
      (f.neutral === "all" || (f.neutral === "yes") === r.neutral),
  );
  const page = usePagination(rows, +f.size, JSON.stringify(f));
  const dist = [...new Map(all.map((r) => [r.unitId, r])).values()]
    .map((r) => ({ unitId: r.unitId, short: clubs.find((u) => u.id === r.unitId)?.shortName ?? "—", full: clubs.find((u) => u.id === r.unitId)?.name ?? "—", color: r.color, n: all.filter((x) => x.unitId === r.unitId).length }))
    .sort((a, b) => b.n - a.n);
  const neutral = all.filter((r) => r.neutral).length;

  return (
    <>
      <PageHeader
        tag="TRỌNG TÀI"
        eyebrow={
          <>
            Trọng tài · <Scope>Giải: <span>{event?.name}</span></Scope>
          </>
        }
        title="Trọng tài của giải"
        subtitle={
          <>
            Danh sách người của giải. Tên và đơn vị lấy từ <b>bản chụp</b> lúc thêm vào giải (referee_snapshot) — dùng cho phân công, không tự đổi theo hồ sơ hệ thống.
          </>
        }
        actions={
          <>
            <Button variant="ghost" icon="plus" onClick={() => setDialog({ kind: "create" })}>
              Tạo hồ sơ hệ thống
            </Button>
            <Button variant="primary" size="lg" icon="users" onClick={() => setDialog({ kind: "add" })}>
              Thêm trọng tài vào giải
            </Button>
          </>
        }
      />
      <SignatureBand
        kind="belt"
        visual={
          <Belt
            segments={[
              ...dist.map((d) => ({ weight: d.n, color: d.color, title: `${d.full} · ${d.n}` })),
              ...(neutral ? [{ weight: neutral, color: "repeating-linear-gradient(90deg,var(--ink) 0 3px,var(--ghost) 3px 6px)", title: `Trung lập · ${neutral}` }] : []),
            ]}
          />
        }
        stats={[
          ["Trọng tài của giải", all.length],
          ["Đơn vị", dist.length],
          ["Trung lập", neutral],
        ]}
        caption="Phân bố đơn vị theo bản chụp — đai càng dài, đơn vị càng nhiều người"
      />
      {all.length === 0 ? (
        <Card>
          <EmptyState title="Giải chưa có trọng tài">
            Thêm người từ danh mục hệ thống để bắt đầu phân công.
            <Button variant="primary" onClick={() => setDialog({ kind: "add" })}>
              Thêm trọng tài
            </Button>
          </EmptyState>
        </Card>
      ) : (
        <>
          <div className="row" style={{ gap: 6 }}>
            <span className="lbl" style={{ marginRight: 6 }}>
              Phân bố đơn vị
            </span>
            {dist.map((d) => (
              <button key={d.unitId} type="button" className={cn("chip", f.unit === String(d.unitId) && "on")} title={d.full} onClick={() => set("unit")(f.unit === String(d.unitId) ? "all" : String(d.unitId))}>
                <i className="dot" style={{ background: d.color }} />
                {d.short} · {d.n}
              </button>
            ))}
            <button type="button" className={cn("chip red", f.neutral === "yes" && "on")} onClick={() => set("neutral")(f.neutral === "yes" ? "all" : "yes")}>
              Chỉ trung lập · {neutral}
            </button>
          </div>
          <FilterBar>
            <FilterItem label="Tìm kiếm" width="lg">
              <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tên, đơn vị, cấp bậc, ghi chú" />
            </FilterItem>
            <FilterItem label="Đơn vị">
              <Select value={f.unit} onChange={(e) => set("unit")(e.target.value)} options={[{ value: "all", label: "Mọi đơn vị" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
            </FilterItem>
            <FilterItem label="Trung lập">
              <Select
                value={f.neutral}
                onChange={(e) => set("neutral")(e.target.value)}
                options={[
                  { value: "all", label: "Trung lập: tất cả" },
                  { value: "yes", label: "Chỉ trung lập" },
                  { value: "no", label: "Không trung lập" },
                ]}
              />
            </FilterItem>
            <FilterItem label="Hiển thị">
              <Select value={f.size} onChange={(e) => set("size")(e.target.value)} options={["10", "20", "50"].map((n) => ({ value: n, label: `${n} / trang` }))} />
            </FilterItem>
            <FilterItem width="auto">
              <Button variant="ghost" icon="refresh" onClick={() => setF({ ...f, q: "", unit: "all", neutral: "all" })}>
                Xóa lọc
              </Button>
            </FilterItem>
          </FilterBar>
          <Card>
            {rows.length === 0 ? (
              <EmptyState title="Không khớp bộ lọc" />
            ) : (
              <>
                <Table minWidth={1050}>
                  <thead>
                    <tr>
                      <th>Trọng tài (bản chụp)</th>
                      <th>Đơn vị (bản chụp)</th>
                      <th>Trung lập</th>
                      <th>Ghi chú</th>
                      <th>Thêm lúc</th>
                      <th className="r">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.rows.map((r) => (
                      <tr key={r.id} className={cn("hov", justAdded.includes(r.id) && "hl")}>
                        <td>
                          <div className="who">
                            <div className="av" style={{ background: r.color }}>
                              {initials(r.name)}
                            </div>
                            <div>
                              <div className="n">
                                {r.name} {justAdded.includes(r.id) && <Badge tone="live">Vừa thêm</Badge>}
                              </div>
                              <div className="m">{[r.level, r.nationality, r.birthYear].filter(Boolean).join(" · ")}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="tagk">{r.unitShort}</span> <span style={{ fontSize: 12.5 }}>{r.unitName}</span>
                          {r.drift && (
                            <div>
                              <button type="button" className="link" style={{ fontSize: 11.5, color: "var(--amber)" }} onClick={() => setDialog({ kind: "drift", ref: r })}>
                                <Icon name="alert" />
                                Lệch đơn vị với hồ sơ hệ thống
                              </button>
                            </div>
                          )}
                        </td>
                        <td>{r.neutral ? <Badge tone="ink">Trung lập</Badge> : <span style={{ color: "var(--faint)" }}>—</span>}</td>
                        <td style={{ fontSize: 12.5, maxWidth: 220 }}>{r.note || "—"}</td>
                        <td className="nw">{formatDateTime(r.createdAt)}</td>
                        <td>
                          <div className="acts" style={{ flexWrap: "nowrap" }}>
                            <IconButton icon="edit" label="Sửa bản chụp trong giải" onClick={() => setDialog({ kind: "edit", ref: r })} />
                            <IconButton icon="trash" label="Gỡ khỏi giải" tone="red" onClick={() => setDialog({ kind: "remove", ref: r })} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                <CardFooter>
                  <span>Trung lập: được chấm trận có võ sĩ cùng đơn vị — không phải người thiếu đơn vị.</span>
                  <Pager p={page} always />
                </CardFooter>
              </>
            )}
          </Card>
        </>
      )}
      {dialog?.kind === "add" && <RefereePickerModal eventId={eventId} onAdded={setJustAdded} onClose={close} />}
      {dialog?.kind === "create" && <CreateCatalogRefereeModal onClose={close} />}
      {dialog?.kind === "edit" && <EditRefereeModal referee={dialog.ref} onClose={close} />}
      {dialog?.kind === "drift" && <UnitDriftModal referee={dialog.ref} onClose={close} />}
      {dialog?.kind === "remove" && <RemoveRefereeModal referee={dialog.ref} onClose={close} />}
    </>
  );
}
