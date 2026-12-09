"use client";

import { useState } from "react";
import { Badge, Button, Card, CardFooter, EmptyState, FilterBar, FilterItem, Icon, IconButton, PageHeader, Pager, Scope, SearchInput, Select, SignatureBand, Table, usePagination } from "@/components/ui";
import { Access } from "@/components/layout/Access";
import { useClubs } from "@/features/competition/clubs";
import { useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { formatDateTime, initials } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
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
  const set = (k: keyof typeof f) => (v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setJustAdded([]);
  };

  const q = f.q.trim().toLowerCase();
  const rows = all.filter(
    (r) =>
      (!q || `${r.name} ${r.unitName} ${r.unitShort} ${r.level} ${r.note}`.toLowerCase().includes(q)) &&
      (f.unit === "all" || String(r.unitId) === f.unit) &&
      (f.neutral !== "yes" || r.neutral),
  );
  const page = usePagination(rows, +f.size, JSON.stringify(f));
  const dist = [...new Map(all.map((r) => [r.unitId, r])).values()]
    .map((r) => ({ unitId: r.unitId, short: clubs.find((u) => u.id === r.unitId)?.shortName ?? "—", full: r.unitId === null ? "Không đơn vị" : (clubs.find((u) => u.id === r.unitId)?.name ?? "—"), color: r.color, n: all.filter((x) => x.unitId === r.unitId).length }))
    .sort((a, b) => b.n - a.n);
  const neutral = all.filter((r) => r.neutral).length;
  const hasFilter = !!q || f.unit !== "all" || f.neutral !== "all";
  const clear = () => {
    setF((x) => ({ ...x, q: "", unit: "all", neutral: "all" }));
    setJustAdded([]);
  };

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            Trọng tài · <Scope>Giải: <span>{event?.name}</span></Scope>
          </>
        }
        title="Trọng tài của giải"
        subtitle="Danh sách trọng tài tham gia giải. Tên và đơn vị là bản chụp lúc thêm vào giải, dùng cho phân công — không tự đổi theo hồ sơ hệ thống."
        actions={
          <>
            <Access perm={PERMS.REFEREES_CREATE} hide>
              <Button variant="ghost" icon="plus" onClick={() => setDialog({ kind: "create" })}>
                Tạo hồ sơ hệ thống
              </Button>
            </Access>
            <Access perm={PERMS.EVENT_REFEREES_ADD} hide>
              <Button variant="primary" size="lg" icon="users" onClick={() => setDialog({ kind: "add" })}>
                Thêm trọng tài vào giải
              </Button>
            </Access>
          </>
        }
      />
      <SignatureBand
        kind="belt"
        stats={[
          ["Trọng tài của giải", all.length, "ink"],
          ["Đơn vị", dist.length, "blue"],
          ["Trung lập", neutral, "ink"],
        ]}
      />
      {all.length === 0 ? (
        <Card>
          <EmptyState title="Giải chưa có trọng tài">
            Thêm người từ danh mục hệ thống để bắt đầu phân công.
            <Access perm={PERMS.EVENT_REFEREES_ADD} hide>
              <Button variant="primary" onClick={() => setDialog({ kind: "add" })}>
                Thêm trọng tài
              </Button>
            </Access>
          </EmptyState>
        </Card>
      ) : (
        <>
          <FilterBar>
            <FilterItem label="Tìm kiếm" width="lg">
              <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tên, đơn vị, cấp bậc, ghi chú" />
            </FilterItem>
            <FilterItem label="Đơn vị">
              <Select value={f.unit} onChange={(e) => set("unit")(e.target.value)} options={[{ value: "all", label: "Mọi đơn vị" }, ...dist.map((d) => ({ value: String(d.unitId), label: `${d.full} · ${d.n}` }))]} />
            </FilterItem>
            <FilterItem label="Trung lập" width="auto">
              <button type="button" className={cn("chip red", f.neutral === "yes" && "on")} aria-pressed={f.neutral === "yes"} onClick={() => set("neutral")(f.neutral === "yes" ? "all" : "yes")}>
                Chỉ trung lập · {neutral}
              </button>
            </FilterItem>
            <FilterItem label="Hiển thị">
              <Select value={f.size} onChange={(e) => set("size")(e.target.value)} options={["10", "20", "50"].map((n) => ({ value: n, label: `${n} / trang` }))} />
            </FilterItem>
            <FilterItem width="auto">
              <Button variant="ghost" icon="refresh" disabled={!hasFilter} onClick={clear}>
                Xóa lọc
              </Button>
            </FilterItem>
          </FilterBar>
          <Card>
            {rows.length === 0 ? (
              <EmptyState title={q ? `Không có trọng tài khớp "${f.q.trim()}"` : "Không có trọng tài khớp bộ lọc"}>
                <Button variant="ghost" onClick={clear}>
                  Xóa lọc
                </Button>
              </EmptyState>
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
                            <div className="av" style={{ background: r.color }} aria-hidden="true">
                              {initials(r.name)}
                            </div>
                            <div>
                              <div className="n">
                                {r.name}
                                {justAdded.includes(r.id) && <Badge tone="pending" className="rf-new">Vừa thêm</Badge>}
                              </div>
                              <div className="m">{[r.level, r.nationality, r.birthYear && `sinh ${r.birthYear}`].filter(Boolean).join(" · ")}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="tagk">{r.unitShort}</span>
                          <small className="rf-sub">{r.unitName}</small>
                          {r.drift && (
                            <Access perm={PERMS.EVENT_REFEREES_ACCEPT_UNIT} hide>
                              <button type="button" className="link rf-drift" onClick={() => setDialog({ kind: "drift", ref: r })}>
                                <Icon name="alert" />
                                Lệch đơn vị với hồ sơ hệ thống
                              </button>
                            </Access>
                          )}
                        </td>
                        <td>{r.neutral ? <Badge tone="ink">Trung lập</Badge> : <span className="rf-none">—</span>}</td>
                        <td className="rf-note">{r.note || "—"}</td>
                        <td className="nw">{formatDateTime(r.createdAt)}</td>
                        <td>
                          <div className="acts rf-acts">
                            <Access perm={PERMS.EVENT_REFEREES_UPDATE} hide>
                              <IconButton icon="edit" label={`Sửa bản chụp của ${r.name} trong giải`} onClick={() => setDialog({ kind: "edit", ref: r })} />
                            </Access>
                            <Access perm={PERMS.EVENT_REFEREES_REMOVE} hide>
                              <IconButton icon="trash" label={`Gỡ ${r.name} khỏi giải`} tone="red" onClick={() => setDialog({ kind: "remove", ref: r })} />
                            </Access>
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
