"use client";

import { useMemo, useState } from "react";
import { Access } from "@/components/layout/Access";
import { Button, Card, CardFooter, CardHeader, CategoryCell, EmptyState, ErrorState, FilterBar, FilterItem, IconButton, LinkButton, LoadingState, PageHeader, Pager, Scope, SearchInput, Select, SignatureBand, Table, Tabs, Tr, usePagination, WarnChip } from "@/components/ui";
import { useCategories, useDisciplines } from "@/features/competition/categories";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { formatDate } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { RegistrationDTO } from "@/api/competition/registrations";
import { applyFilters, countActiveFilters, EMPTY_FILTERS, hasActiveFilters, type RegistrationFilters, type StatusFilter } from "../filters";
import { useRegistrationActions, useRegistrations } from "../hooks";
import { registrationView, warningsOf } from "../model";
import { ApproveAllModal } from "./ApproveAllModal";
import { RegistrationDialogs, useRegistrationDialog } from "./RegistrationDialogs";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

type Tab = StatusFilter | "WARN";

/** Xác nhận đăng ký: tab trạng thái + tìm kiếm + danh sách hồ sơ; bấm một dòng mở hộp duyệt (quyết định ngay trong đó, đi tiếp bằng Trước / Sau). */
export function ApprovalView() {
  const ev = useCurrentEvent();
  const { event, eventId } = ev;
  const regsQ = useRegistrations(eventId);
  const { data: categories = [] } = useCategories(eventId);
  const { data: disciplines = [] } = useDisciplines();
  const actions = useRegistrationActions();
  const dialogs = useRegistrationDialog();

  const [filters, setFilters] = useState<RegistrationFilters>(EMPTY_FILTERS);
  const [tab, setTab] = useState<Tab>("PENDING");
  const [showFilters, setShowFilters] = useState(false);
  const [approveAllOpen, setApproveAllOpen] = useState(false);
  const setFilter = (k: keyof RegistrationFilters) => (v: string) => setFilters((f) => ({ ...f, [k]: v }));

  const all = regsQ.data ?? [];
  const loading = regsQ.isPending;
  const failed = regsQ.isError;
  const retry = () => regsQ.refetch();

  const matched = useMemo(() => applyFilters(all, filters), [all, filters]);
  const hasWarn = (r: RegistrationDTO) => warningsOf(r).length > 0;
  const inTab = (r: RegistrationDTO, t: Tab) => (t === "all" ? true : t === "WARN" ? r.status === "PENDING" && hasWarn(r) : r.status === t);
  const rows = matched.filter((r) => inTab(r, tab));
  const page = usePagination(rows, 10, JSON.stringify([filters, tab]));
  // Số trên tab tính theo các hồ sơ khớp bộ lọc; dải đếm tính toàn bộ hồ sơ của giải.
  const counts: Record<Tab, number> = { all: matched.length, PENDING: 0, WARN: 0, CONFIRMED: 0, DISQUALIFIED: 0 };
  for (const r of matched) {
    counts[r.status]++;
    if (inTab(r, "WARN")) counts.WARN++;
  }

  const pending = all.filter((r) => r.status === "PENDING");
  const band = {
    pending: pending.length,
    warn: pending.filter(hasWarn).length,
    confirmed: all.filter((r) => r.status === "CONFIRMED").length,
    disqualified: all.filter((r) => r.status === "DISQUALIFIED").length,
  };

  const kgs = [...new Set(categories.flatMap((c) => (c.kg ? [c.kg] : [])))].sort((a, b) => a - b);
  const units = [...new Map(all.map((r) => [r.unit.id, r.unit])).values()];
  const activeFilterCount = countActiveFilters(filters);
  const filtered = hasActiveFilters(filters, "PENDING");

  return (
    <Access perm={PERMS.REGISTRATIONS_LIST}>
      <PageHeader
        eyebrow={
          <>
            Tổ chức giải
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
        title="Xác nhận đăng ký"
        subtitle="Đội tính 1 hồ sơ. Hồ sơ có cảnh báo cần xem chi tiết trước khi duyệt."
        actions={
          <>
            <Access perm={PERMS.REGISTRATIONS_CLUB_LIST} hide>
              <Button variant="ghost" size="lg" icon="plus" href="/btc/register">
                Nhập đăng ký
              </Button>
            </Access>
            {event && !ev.isError && !loading && !failed && <Access perm={PERMS.REGISTRATIONS_APPROVE_ALL} hide>
              <Button variant="primary" size="lg" icon="checkcheck" disabled={!pending.length} onClick={() => setApproveAllOpen(true)}>
                {`Duyệt tất cả (${pending.length})`}
              </Button>
            </Access>}
          </>
        }
      />
      <EventBoundary ev={ev}>
        {loading && (
          <Card>
            <LoadingState label="Đang tải hồ sơ đăng ký…" />
          </Card>
        )}
        {!loading && failed && <ErrorState what="danh sách hồ sơ đăng ký" onRetry={retry} />}
        {!loading && !failed && (
          <>
            <SignatureBand
              kind="stats"
              stats={[
                ["Chờ duyệt", band.pending, "red"],
                ["Có cảnh báo", band.warn, "ink"],
                ["Đã duyệt", band.confirmed, "green"],
                ["Đã loại", band.disqualified, "ink"],
              ]}
            />
            <Tabs<Tab>
              value={tab}
              onChange={setTab}
              items={[
                { value: "PENDING", label: "Chờ duyệt", count: counts.PENDING },
                { value: "WARN", label: "Có cảnh báo", count: counts.WARN },
                { value: "CONFIRMED", label: "Đã duyệt", count: counts.CONFIRMED },
                { value: "DISQUALIFIED", label: "Đã loại", count: counts.DISQUALIFIED },
                { value: "all", label: "Tất cả", count: counts.all },
              ]}
            />
            <FilterBar>
              <FilterItem label="Tìm kiếm" width="lg">
                <SearchInput aria-label="Tìm VĐV hoặc thành viên đội" value={filters.athlete} onChange={(e) => setFilter("athlete")(e.target.value)} placeholder="Tên VĐV, thành viên đội" />
              </FilterItem>
              {showFilters && (
                <>
                  <FilterItem label="Loại hình">
                    <Select aria-label="Loại hình" value={filters.disciplineId} onChange={(e) => setFilter("disciplineId")(e.target.value)} options={[{ value: "all", label: "Tất cả loại hình" }, ...disciplines.map((d) => ({ value: String(d.id), label: d.name }))]} />
                  </FilterItem>
                  <FilterItem label="Hạng cân">
                    <Select aria-label="Hạng cân" value={filters.kg} onChange={(e) => setFilter("kg")(e.target.value)} options={[{ value: "all", label: "Mọi hạng cân" }, ...kgs.map((k) => ({ value: String(k), label: `${k} kg` }))]} />
                  </FilterItem>
                  <FilterItem label="Nội dung cụ thể" width="lg">
                    <Select aria-label="Nội dung cụ thể" value={filters.categoryId} onChange={(e) => setFilter("categoryId")(e.target.value)} options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
                  </FilterItem>
                  <FilterItem label="Đơn vị" width="lg">
                    <Select aria-label="Đơn vị" value={filters.unitId} onChange={(e) => setFilter("unitId")(e.target.value)} options={[{ value: "all", label: "Mọi đơn vị" }, ...units.map((u) => ({ value: String(u.id), label: u.name }))]} />
                  </FilterItem>
                </>
              )}
              <FilterItem width="auto">
                <Button variant="ghost" icon={showFilters ? "chevU" : "chevD"} aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
                  {activeFilterCount ? `Bộ lọc · ${activeFilterCount}` : "Bộ lọc"}
                </Button>
              </FilterItem>
              {filtered && (
                <FilterItem width="auto">
                  <Button variant="ghost" icon="refresh" onClick={() => setFilters(EMPTY_FILTERS)}>
                    Xóa bộ lọc
                  </Button>
                </FilterItem>
              )}
            </FilterBar>

            <Card>
              {all.length === 0 && (
                <EmptyState title="Chưa có hồ sơ">
                  Giải chưa nhận hồ sơ đăng ký nào.
                  <Access perm={PERMS.REGISTRATIONS_CLUB_LIST} hide>
                    <Button variant="ghost" icon="plus" href="/btc/register">
                      Nhập đăng ký
                    </Button>
                  </Access>
                </EmptyState>
              )}
              {all.length > 0 && rows.length === 0 && (
                <EmptyState title="Không có hồ sơ">
                  {filters.athlete.trim() ? <>Không có hồ sơ khớp “{filters.athlete.trim()}” trong mục này. </> : "Không có hồ sơ trong mục này. "}
                  {filtered ? <LinkButton onClick={() => setFilters(EMPTY_FILTERS)}>Xóa bộ lọc</LinkButton> : tab !== "all" && <LinkButton onClick={() => setTab("all")}>Xem tất cả</LinkButton>}
                </EmptyState>
              )}
              {rows.length > 0 && (
                <>
                  <CardHeader title="Danh sách hồ sơ" />
                  <Table minWidth={916}>
                    <thead>
                      <tr>
                        <th className="stt" scope="col">STT</th>
                        <th>VĐV</th>
                        <th>Nội dung</th>
                        <th>CCCD</th>
                        <th className="r">Ngày nộp</th>
                        <th>Trạng thái</th>
                        <th className="r">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((r, i) => {
                        const v = registrationView(r);
                        const open = () => dialogs.open("review", r.id);
                        return (
                          <Tr key={r.id} className={dialogs.dialog?.registrationId === r.id ? "hl" : undefined} onActivate={open}>
                            <td className="stt">{page.page * page.size + i + 1}</td>
                            <td>
                              <b>{v.name}</b>
                              <small className="ppl-sub">
                                {r.isTeam ? `Đội · ${v.members.length + 1} người` : `${v.gender} · ${v.year}`} · {v.unit}
                              </small>
                            </td>
                            <td>
                              <CategoryCell tag={v.categoryTag} name={v.category} />
                              <div className="ppl-sub">
                                {v.warnings.length > 0 ? (
                                  <WarnChip tone={v.warnings[0].severe ? "red" : "amber"}>{v.warnings[0].text}</WarnChip>
                                ) : <span className="c-green">Hợp lệ</span>}
                              </div>
                            </td>
                            <td className="mono nw">{v.cccd}</td>
                            <td className="r nw ppl-num" title={v.submitted}>{formatDate(r.registeredAt)}</td>
                            <td><RegistrationStatusBadge status={r.status} /></td>
                            <td className="r">
                              <IconButton icon="chevron" label={`Xem hồ sơ ${v.name}`} onClick={(e) => { e.stopPropagation(); open(); }} />
                            </td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                  <CardFooter>
                    <span>Hồ sơ của nội dung đã khóa có thể bị máy chủ từ chối thay đổi.</span>
                    <Pager p={page} />
                  </CardFooter>
                </>
              )}
            </Card>
          </>
        )}

      </EventBoundary>
      <RegistrationDialogs dialog={dialogs.dialog} rows={all} actions={actions} onClose={dialogs.close} order={rows.map((r) => r.id)} onOpen={dialogs.open} />
      {approveAllOpen && <ApproveAllModal eventId={eventId} pending={pending} filtered={hasActiveFilters(filters, tab === "WARN" ? "PENDING" : tab)} actions={actions} onClose={() => setApproveAllOpen(false)} />}
    </Access>
  );
}
