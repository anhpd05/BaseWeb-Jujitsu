"use client";

import { useState } from "react";
import { Badge, Button, Card, CardFooter, CardHeader, EmptyState, ErrorState, FilterBar, FilterItem, Icon, IconButton, LoadingState, PageHeader, Pager, PersonCell, Scope, SearchInput, Select, SignatureBand, Table, Tr, usePagination } from "@/components/ui";
import { Access } from "@/components/layout/Access";
import { useClubs } from "@/features/competition/clubs";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { formatDateTime, initials } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { EventRefereeDTO } from "@/api/competition/referees";
import { useEventReferees } from "../hooks";
import { CreateCatalogRefereeModal, EditRefereeModal, RefereePickerModal, RemoveRefereeModal, UnitDriftModal } from "./RefereeModals";

type Dialog = { kind: "add" | "create" } | { kind: "edit" | "drift" | "remove"; ref: EventRefereeDTO };

/** Trọng tài của giải: bản chụp (tên, cấp, đơn vị) của các trọng tài hệ thống đã được thêm vào giải đang chọn. */
export function RefereesView() {
  const ev = useCurrentEvent();
  const { event, eventId } = ev;
  const refsQ = useEventReferees(eventId);
  const clubsQ = useClubs();
  const [f, setF] = useState({ q: "", unit: "all", neutral: "all", size: "10" });
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [justAdded, setJustAdded] = useState<string[]>([]);
  const close = () => setDialog(null);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setJustAdded([]);
  };

  const all = refsQ.data ?? [];
  const clubs = clubsQ.data ?? [];
  const loading = refsQ.isPending || clubsQ.isPending;
  const failed = refsQ.isError || clubsQ.isError;
  const retry = () => {
    if (refsQ.isError) refsQ.refetch();
    if (clubsQ.isError) clubsQ.refetch();
  };

  const q = f.q.trim().toLowerCase();
  const rows = all.filter(
    (r) =>
      (!q || `${r.name} ${r.unitName} ${r.unitShort} ${r.level} ${r.note}`.toLowerCase().includes(q)) &&
      (f.unit === "all" || String(r.unitId) === f.unit) &&
      (f.neutral !== "yes" || r.neutral),
  );
  const page = usePagination(rows, +f.size, JSON.stringify(f));
  const byUnit = new Map<number | null, { unitId: number | null; full: string; n: number }>();
  for (const r of all) {
    const group = byUnit.get(r.unitId);
    if (group) group.n++;
    else byUnit.set(r.unitId, { unitId: r.unitId, full: r.unitId === null ? "Không đơn vị" : (clubs.find((u) => u.id === r.unitId)?.name ?? r.unitName), n: 1 });
  }
  const dist = [...byUnit.values()].sort((a, b) => b.n - a.n);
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
            Vận hành thi đấu
            {event && (
              <>
                {" · "}
                <Scope>
                  Giải: <span>{event.name}</span>
                </Scope>
              </>
            )}
          </>
        }
        title="Trọng tài của giải"
        subtitle="Danh sách trọng tài tham gia giải. Tên và đơn vị là bản chụp lúc thêm vào giải, dùng cho phân công — không tự đổi theo hồ sơ hệ thống."
        actions={
          event && !ev.isError && (
            <>
              <Access perm={PERMS.REFEREES_CREATE} hide>
                <Button variant="ghost" size="lg" icon="plus" onClick={() => setDialog({ kind: "create" })}>
                  Tạo hồ sơ hệ thống
                </Button>
              </Access>
              <Access perm={PERMS.EVENT_REFEREES_ADD} hide>
                <Button variant="primary" size="lg" icon="users" onClick={() => setDialog({ kind: "add" })}>
                  Thêm trọng tài vào giải
                </Button>
              </Access>
            </>
          )
        }
      />
      <EventBoundary ev={ev}>
        {loading && (
          <Card>
            <LoadingState label="Đang tải danh sách trọng tài…" />
          </Card>
        )}
        {!loading && failed && <ErrorState what="danh sách trọng tài của giải" onRetry={retry} />}
        {!loading && !failed && (
          <>
            <SignatureBand
              kind="belt"
              stats={[
                ["Trọng tài của giải", all.length, "ink"],
                ["Đơn vị", dist.length, "blue"],
                ["Trung lập", neutral, "ink"],
              ]}
            />
            <FilterBar>
              <FilterItem label="Tìm kiếm" width="lg">
                <SearchInput aria-label="Tìm trọng tài" value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tên, đơn vị, cấp bậc, ghi chú" />
              </FilterItem>
              <FilterItem label="Đơn vị">
                <Select aria-label="Đơn vị" value={f.unit} onChange={(e) => set("unit")(e.target.value)} options={[{ value: "all", label: "Mọi đơn vị" }, ...dist.map((d) => ({ value: String(d.unitId), label: `${d.full} · ${d.n}` }))]} />
              </FilterItem>
              <FilterItem label="Trung lập" width="auto">
                <button type="button" className={cn("chip red", f.neutral === "yes" && "on")} aria-pressed={f.neutral === "yes"} onClick={() => set("neutral")(f.neutral === "yes" ? "all" : "yes")}>
                  Chỉ trung lập · {neutral}
                </button>
              </FilterItem>
              <FilterItem label="Hiển thị">
                <Select aria-label="Số dòng mỗi trang" value={f.size} onChange={(e) => set("size")(e.target.value)} options={["10", "20", "50"].map((n) => ({ value: n, label: `${n} / trang` }))} />
              </FilterItem>
              {hasFilter && (
                <FilterItem width="auto">
                  <Button variant="ghost" icon="refresh" onClick={clear}>
                    Xóa bộ lọc
                  </Button>
                </FilterItem>
              )}
            </FilterBar>
            <Card>
              {all.length === 0 ? (
                <EmptyState title="Giải chưa có trọng tài">
                  Thêm người từ danh mục hệ thống để bắt đầu phân công.
                  <Access perm={PERMS.EVENT_REFEREES_ADD} hide>
                    <Button variant="ghost" icon="users" onClick={() => setDialog({ kind: "add" })}>
                      Thêm trọng tài vào giải
                    </Button>
                  </Access>
                </EmptyState>
              ) : rows.length === 0 ? (
                <EmptyState title={q ? `Không có trọng tài khớp “${f.q.trim()}”` : "Không có trọng tài khớp bộ lọc"}>
                  <Button variant="ghost" onClick={clear}>
                    Xóa bộ lọc
                  </Button>
                </EmptyState>
              ) : (
                <>
                  <CardHeader title="Danh sách trọng tài" />
                  <Table minWidth={1106}>
                    <thead>
                      <tr>
                        <th className="stt" scope="col">STT</th>
                        <th>Trọng tài (bản chụp)</th>
                        <th>Đơn vị (bản chụp)</th>
                        <th>Trung lập</th>
                        <th>Ghi chú</th>
                        <th className="r">Thêm lúc</th>
                        <th className="r">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((r, i) => (
                        <Tr key={r.id} hover className={cn(justAdded.includes(r.id) && "hl")}>
                          <td className="stt">{page.page * page.size + i + 1}</td>
                          <td>
                            <PersonCell
                              initials={initials(r.name)}
                              color={r.color}
                              name={
                                <>
                                  {r.name}
                                  {justAdded.includes(r.id) && (
                                    <Badge tone="pending" className="rf-new">
                                      Vừa thêm
                                    </Badge>
                                  )}
                                </>
                              }
                              meta={[r.level, r.nationality, r.birthYear && `sinh ${r.birthYear}`].filter(Boolean).join(" · ")}
                            />
                          </td>
                          <td>
                            <span className="tagk">{r.unitShort}</span>
                            <small className="ppl-sub">{r.unitName}</small>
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
                          <td className="r nw ppl-num">{formatDateTime(r.createdAt)}</td>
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
                        </Tr>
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
      </EventBoundary>
      {dialog?.kind === "add" && <RefereePickerModal eventId={eventId} eventName={event?.name ?? ""} onAdded={setJustAdded} onClose={close} />}
      {dialog?.kind === "create" && <CreateCatalogRefereeModal onClose={close} />}
      {dialog?.kind === "edit" && <EditRefereeModal referee={dialog.ref} onClose={close} />}
      {dialog?.kind === "drift" && <UnitDriftModal referee={dialog.ref} onClose={close} />}
      {dialog?.kind === "remove" && <RemoveRefereeModal referee={dialog.ref} onClose={close} />}
    </>
  );
}
