"use client";

import { useMemo, useState } from "react";
import { Access } from "@/components/layout/Access";
import { Button, EmptyState, FilterBar, FilterItem, Icon, LinkButton, PageHeader, Pager, SearchInput, Select, SignatureBand, Tabs, usePagination } from "@/components/ui";
import { useCategories, useDisciplines } from "@/features/competition/categories";
import { useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { PERMS } from "@/lib/permissions";
import type { RegistrationDTO } from "@/api/competition/registrations";
import { applyFilters, countActiveFilters, EMPTY_FILTERS, hasActiveFilters, type RegistrationFilters, type StatusFilter } from "../filters";
import { useRegistrationActions, useRegistrations } from "../hooks";
import { registrationView } from "../model";
import { ApproveAllModal } from "./ApproveAllModal";
import { RegistrationDialogs, useRegistrationDialog } from "./RegistrationDialogs";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

type Tab = StatusFilter | "WARN";

/** BTC-06 · Duyệt đăng ký — VIMMA layout: tabs + search, the list of entries; a row opens the review dialog (decide there, step with Trước / Sau). */
export function ApprovalView() {
  const { event, eventId } = useCurrentEvent();
  const { data: all = [] } = useRegistrations(eventId);
  const { data: categories = [] } = useCategories(eventId);
  const { data: disciplines = [] } = useDisciplines();
  const actions = useRegistrationActions();
  const dialogs = useRegistrationDialog();

  const [filters, setFilters] = useState<RegistrationFilters>(EMPTY_FILTERS);
  const [tab, setTab] = useState<Tab>("PENDING");
  const [showFilters, setShowFilters] = useState(false);
  const [approveAllOpen, setApproveAllOpen] = useState(false);
  const setFilter = (k: keyof RegistrationFilters) => (v: string) => setFilters((f) => ({ ...f, [k]: v }));

  const matched = useMemo(() => applyFilters(all, filters), [all, filters]);
  const hasWarn = (r: RegistrationDTO) => registrationView(r).warnings.length > 0;
  const inTab = (r: RegistrationDTO, t: Tab) => (t === "all" ? true : t === "WARN" ? r.status === "PENDING" && hasWarn(r) : r.status === t);
  const rows = matched.filter((r) => inTab(r, tab));
  const page = usePagination(rows, 10, JSON.stringify([filters, tab]));
  const count = (t: Tab) => matched.filter((r) => inTab(r, t)).length;

  const pending = all.filter((r) => r.status === "PENDING");
  const approved = all.filter((r) => r.status === "CONFIRMED").length;

  const kgs = [...new Set(categories.flatMap((c) => (c.kg ? [c.kg] : [])))].sort((a, b) => a - b);
  const units = [...new Map(all.map((r) => [r.unit.id, r.unit])).values()];

  return (
    <Access perm={PERMS.REGISTRATIONS_LIST}>
      <PageHeader
        eyebrow={`Tổ chức giải${event ? ` · ${event.name}` : ""}`}
        title="Xác nhận đăng ký"
        subtitle="Đội tính 1 hồ sơ. Hồ sơ có cảnh báo cần xem chi tiết trước khi duyệt."
        actions={
          <>
            <Access perm={PERMS.REGISTRATIONS_CLUB_LIST} hide>
              <Button variant="ghost" size="lg" icon="plus" href="/btc/register">
                Nhập đăng ký
              </Button>
            </Access>
            <Access perm={PERMS.REGISTRATIONS_APPROVE_ALL} hide>
              <Button variant="primary" size="lg" icon="checkcheck" disabled={!pending.length} onClick={() => setApproveAllOpen(true)}>
                {`Duyệt tất cả (${pending.length})`}
              </Button>
            </Access>
          </>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Chờ duyệt", pending.length, "red"],
          ["Có cảnh báo", pending.filter(hasWarn).length, "ink"],
          ["Đã duyệt", approved, "green"],
          ["Đã loại", all.filter((r) => r.status === "DISQUALIFIED").length, "ink"],
        ]}
      />
      <div className="toolbar">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { value: "PENDING", label: "Chờ duyệt", count: count("PENDING") },
            { value: "WARN", label: "Có cảnh báo", count: count("WARN") },
            { value: "CONFIRMED", label: "Đã duyệt", count: count("CONFIRMED") },
            { value: "DISQUALIFIED", label: "Đã loại", count: count("DISQUALIFIED") },
            { value: "all", label: "Tất cả", count: count("all") },
          ]}
        />
        <div className="row ap-tools">
          <div className="ap-search">
            <SearchInput aria-label="Tìm VĐV hoặc thành viên đội" value={filters.athlete} onChange={(e) => setFilter("athlete")(e.target.value)} placeholder="Tên VĐV, thành viên đội" />
          </div>
          <Button variant="ghost" icon={showFilters ? "chevU" : "chevD"} aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
            {countActiveFilters(filters) ? `Bộ lọc (${countActiveFilters(filters)})` : "Bộ lọc"}
          </Button>
        </div>
      </div>
      {showFilters && (
        <FilterBar>
          <FilterItem label="Loại hình">
            <Select value={filters.disciplineId} onChange={(e) => setFilter("disciplineId")(e.target.value)} options={[{ value: "all", label: "Tất cả loại hình" }, ...disciplines.map((d) => ({ value: String(d.id), label: d.name }))]} />
          </FilterItem>
          <FilterItem label="Hạng cân">
            <Select value={filters.kg} onChange={(e) => setFilter("kg")(e.target.value)} options={[{ value: "all", label: "Mọi hạng cân" }, ...kgs.map((k) => ({ value: String(k), label: `${k} kg` }))]} />
          </FilterItem>
          <FilterItem label="Nội dung cụ thể" width="lg">
            <Select value={filters.categoryId} onChange={(e) => setFilter("categoryId")(e.target.value)} options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
          </FilterItem>
          <FilterItem label="Đơn vị" width="lg">
            <Select value={filters.unitId} onChange={(e) => setFilter("unitId")(e.target.value)} options={[{ value: "all", label: "Mọi đơn vị" }, ...units.map((u) => ({ value: String(u.id), label: u.name }))]} />
          </FilterItem>
          <FilterItem width="auto">
            <Button variant="ghost" icon="refresh" onClick={() => setFilters(EMPTY_FILTERS)}>
              Đặt lại
            </Button>
          </FilterItem>
        </FilterBar>
      )}

      <section className="panel">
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
            {hasActiveFilters(filters, "PENDING") && <LinkButton onClick={() => setFilters(EMPTY_FILTERS)}>Xóa bộ lọc</LinkButton>}
          </EmptyState>
        )}
        {page.rows.map((r) => {
          const v = registrationView(r);
          return (
            <button key={r.id} type="button" className={cn("mrow-i", dialogs.dialog?.registrationId === r.id && "on")} onClick={() => dialogs.open("review", r.id)}>
              <span className="c1">
                <b>{v.name}</b>
                <small>
                  {r.isTeam ? `Đội · ${v.members.length + 1} người` : `${v.gender} · ${v.year}`} · {v.unit}
                </small>
              </span>
              <span className="c2">
                <span className="ap-cat">
                  <span className="tagk">{v.categoryTag}</span>
                  <span className="ell">{v.category}</span>
                </span>
                {v.warnings.length ? (
                  <small className="c-red">
                    <Icon name="alert" size={13} />
                    {v.warnings[0].text}
                  </small>
                ) : (
                  <small className="c-green">
                    <Icon name="ok" size={13} />
                    Hợp lệ
                  </small>
                )}
              </span>
              <span className="c4 mono">{v.cccd}</span>
              {/* submitted = "dd/mm/yyyy HH:mm": ngày một dòng, giờ dòng dưới để vừa cột hẹp mà không mất năm. */}
              <span className="c3">
                {v.submitted.slice(0, 10)}
                <br />
                {v.submitted.slice(11)}
              </span>
              <span className="c5">
                <RegistrationStatusBadge status={r.status} />
              </span>
              <Icon name="chevron" />
            </button>
          );
        })}
        {rows.length > 0 && (
          <div className="card-f">
            <span>Hồ sơ của nội dung đã khóa có thể bị máy chủ từ chối thay đổi.</span>
            <Pager p={page} />
          </div>
        )}
      </section>

      <RegistrationDialogs dialog={dialogs.dialog} rows={all} actions={actions} onClose={dialogs.close} order={rows.map((r) => r.id)} onOpen={dialogs.open} />
      {approveAllOpen && <ApproveAllModal eventId={eventId} pending={pending} filtered={hasActiveFilters(filters, tab === "WARN" ? "PENDING" : tab)} actions={actions} onClose={() => setApproveAllOpen(false)} />}
    </Access>
  );
}
