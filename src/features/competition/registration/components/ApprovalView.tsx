"use client";

import { useMemo, useState } from "react";
import { Button, EmptyState, FilterBar, FilterItem, Icon, PageHeader, Pager, SearchInput, Select, SignatureBand, Tabs, usePagination } from "@/components/ui";
import { useCategories, useDisciplines } from "@/features/competition/categories";
import { useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import type { RegistrationDTO } from "@/api/competition/registrations";
import { applyFilters, EMPTY_FILTERS, hasActiveFilters, type RegistrationFilters, type StatusFilter } from "../filters";
import { useRegistrationActions, useRegistrations } from "../hooks";
import { registrationView } from "../model";
import { ApproveAllModal } from "./ApproveAllModal";
import { RegistrationDialogs, useRegistrationDialog } from "./RegistrationDialogs";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

type Tab = StatusFilter | "WARN";

const isImage = (u: string | null) => !!u && /^(https?:|\/|data:|blob:)/.test(u);

/** BTC-06 · Duyệt đăng ký — VIMMA layout: tabs + search, list of entries on the left, the selected entry on the right. */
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
  const [selectedId, setSelectedId] = useState<number | null>(null);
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
  const selected = rows.find((r) => r.id === selectedId) ?? page.rows[0] ?? null;

  const kgs = [...new Set(categories.flatMap((c) => (c.kg ? [c.kg] : [])))].sort((a, b) => a - b);
  const units = [...new Map(all.map((r) => [r.unit.id, r.unit])).values()];
  const tabTitle = { PENDING: "Hồ sơ chờ duyệt", WARN: "Hồ sơ có cảnh báo", CONFIRMED: "Hồ sơ đã duyệt", DISQUALIFIED: "Hồ sơ bị loại", all: "Tất cả hồ sơ" }[tab];

  return (
    <>
      <PageHeader
        eyebrow={`Vận động viên${event ? ` · ${event.name}` : ""}`}
        title="Duyệt đăng ký"
        subtitle="Đội tính 1 hồ sơ. Hồ sơ có cảnh báo cần xem chi tiết trước khi duyệt."
        actions={
          <>
            <Button variant="ghost" icon="plus" href="/btc/register">
              Nhập đăng ký
            </Button>
            <Button variant="primary" icon="checkcheck" disabled={!pending.length} onClick={() => setApproveAllOpen(true)} title="Áp dụng cho toàn bộ hồ sơ chờ duyệt đã tải của giải — không theo bộ lọc đang hiển thị.">
              {`Duyệt tất cả (${pending.length})`}
            </Button>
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
        <div className="row" style={{ gap: 8 }}>
          <div style={{ width: 280 }}>
            <SearchInput value={filters.athlete} onChange={(e) => setFilter("athlete")(e.target.value)} placeholder="Tên VĐV, thành viên đội" />
          </div>
          <Button variant="ghost" icon={showFilters ? "chevU" : "chevD"} onClick={() => setShowFilters((v) => !v)}>
            {hasActiveFilters(filters, "all") ? "Bộ lọc •" : "Bộ lọc"}
          </Button>
        </div>
      </div>
      {showFilters && (
        <FilterBar>
          <FilterItem label="Tên nội dung" width="lg">
            <SearchInput value={filters.category} onChange={(e) => setFilter("category")(e.target.value)} placeholder="VD: Ne-Waza Nam 56kg" />
          </FilterItem>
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

      <div className="md">
        <section className="panel">
          <div className="panel-h">
            <b className="h2">{tabTitle}</b>
            <span className="badge">
              {page.rows.length} / {rows.length}
            </span>
          </div>
          {all.length === 0 && <EmptyState title="Chưa có hồ sơ">Giải chưa nhận hồ sơ đăng ký nào.</EmptyState>}
          {all.length > 0 && rows.length === 0 && <EmptyState title="Không có hồ sơ">Không có hồ sơ trong mục này hoặc không khớp bộ lọc.</EmptyState>}
          {page.rows.map((r) => {
            const v = registrationView(r);
            return (
              <button key={r.id} type="button" className={cn("mrow-i", selected?.id === r.id && "on")} onClick={() => setSelectedId(r.id)}>
                <span className="c1">
                  <b>{v.name}</b>
                  <small>
                    {r.isTeam ? `Đội · ${v.members.length + 1} người` : `${v.gender} · ${v.year}`} · {v.unit}
                  </small>
                </span>
                <span className="c2">
                  <span className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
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
                <span className="c3">{v.submitted.slice(0, 5)}</span>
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

        {selected && <EntryDetail r={selected} onOpen={(k) => dialogs.open(k, selected.id)} actions={actions} />}
      </div>

      <RegistrationDialogs dialog={dialogs.dialog} rows={all} actions={actions} onClose={dialogs.close} />
      {approveAllOpen && <ApproveAllModal eventId={eventId} pending={pending} filtered={hasActiveFilters(filters, tab === "WARN" ? "PENDING" : tab)} actions={actions} onClose={() => setApproveAllOpen(false)} />}
    </>
  );
}

type DialogKind = Parameters<ReturnType<typeof useRegistrationDialog>["open"]>[0];

/** Right-hand panel: the selected entry with its papers and the decision buttons. */
function EntryDetail({ r, onOpen, actions }: { r: RegistrationDTO; onOpen: (k: DialogKind) => void; actions: ReturnType<typeof useRegistrationActions> }) {
  const v = registrationView(r);
  const target = { id: r.id, name: v.name };
  return (
    <section className="panel detail">
      <div className="panel-h">
        <b className="h2">{v.name}</b>
        <RegistrationStatusBadge status={r.status} />
      </div>
      <div className="detail-b">
        <div className="row" style={{ gap: 16, alignItems: "flex-end", flexWrap: "nowrap" }}>
          <div className="photo34">
            {/* eslint-disable-next-line @next/next/no-img-element -- uploaded 3×4 photo preview */}
            {isImage(r.athlete.avatar) ? <img src={r.athlete.avatar!} alt="" /> : <span>Ảnh 3×4</span>}
          </div>
          <div style={{ minWidth: 0 }}>
            <small style={{ fontSize: 11.5, color: "var(--muted)" }}>Hồ sơ #{r.id}</small>
            <div className="h2" style={{ fontSize: 30, fontStyle: "italic", lineHeight: 0.95 }}>
              {v.name}
            </div>
            <div style={{ fontSize: 13, color: "var(--ink2)" }}>{v.unit}</div>
          </div>
        </div>
        {v.warnings.map((w) => (
          <div key={w.text} className={cn("alert", w.severe ? "err" : "warn")}>
            <span className="ico">
              <Icon name="alert" />
            </span>
            <b>{w.text}</b>
          </div>
        ))}
        <dl className="kvgrid">
          <div>
            <dt>Ngày sinh</dt>
            <dd>{v.dob}</dd>
          </div>
          <div>
            <dt>Giới tính</dt>
            <dd>{v.gender}</dd>
          </div>
          <div>
            <dt>CCCD</dt>
            <dd>{v.cccd}</dd>
          </div>
          <div>
            <dt>Tuổi tại giải</dt>
            <dd>{v.age}</dd>
          </div>
          <div>
            <dt>Nội dung</dt>
            <dd>{v.category}</dd>
          </div>
          <div>
            <dt>Ngày nộp</dt>
            <dd>{v.submitted}</dd>
          </div>
        </dl>
        {r.isTeam && (
          <div className="stack" style={{ gap: 6 }}>
            <span className="lbl">Thành viên đội · {v.members.length}</span>
            {v.members.map((m, i) => (
              <div key={i} className="row sb" style={{ fontSize: 13, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
                <span>{m.name}</span>
                <span style={{ color: "var(--muted)" }}>
                  {m.gender} · {m.year} · {m.cccd}
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="docs2">
          {[
            ["CCCD mặt trước", r.athlete.cccdFront],
            ["CCCD mặt sau", r.athlete.cccdBack],
          ].map(([label, url]) => (
            <div key={label} className="docph">
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded ID card preview */}
              {isImage(url) && <img src={url!} alt="" />}
              <span>{url ? label : `${label} · chưa có`}</span>
            </div>
          ))}
        </div>
        <div className="row sb">
          <div className="row" style={{ gap: 6 }}>
            <Button variant="ghost" icon="eye" onClick={() => onOpen("review")}>
              Kiểm tra
            </Button>
            <Button variant="ghost" icon="trash" title="Gỡ hồ sơ khỏi giải" onClick={() => onOpen("remove")}>
              Gỡ
            </Button>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {r.status === "PENDING" && (
              <>
                <Button variant="danger" onClick={() => actions.reject.mutate(target)}>
                  Từ chối
                </Button>
                <Button variant="primary" icon="check" onClick={() => actions.approve.mutate(target)}>
                  Duyệt
                </Button>
              </>
            )}
            {r.status === "CONFIRMED" && (
              <>
                <Button variant="ghost" icon="edit" onClick={() => onOpen("snapshot")}>
                  Sửa bản chụp
                </Button>
                <Button variant="danger" icon="flagSm" onClick={() => onOpen("disqualify")}>
                  Loại
                </Button>
              </>
            )}
            {r.status === "DISQUALIFIED" && (
              <Button variant="primary" icon="check" onClick={() => actions.approve.mutate(target)}>
                Duyệt lại
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
