"use client";

import { Fragment, useMemo, useState } from "react";
import {
  Button,
  Card,
  CardFooter,
  CategoryCell,
  EmptyState,
  FilterBar,
  FilterItem,
  Help,
  IconButton,
  LinkButton,
  PageHeader,
  Pager,
  PersonCell,
  SearchInput,
  Select,
  SignatureBand,
  Stamp,
  Table,
  Tabs,
  Tr,
  usePagination,
  WarnChip,
} from "@/components/ui";
import { useCategories, useDisciplines } from "@/features/competition/categories";
import { useCurrentEvent } from "@/features/competition/events";
import { applyFilters, EMPTY_FILTERS, hasActiveFilters, type RegistrationFilters, type StatusFilter } from "../filters";
import { useRegistrationActions, useRegistrations } from "../hooks";
import { registrationView } from "../model";
import { ApproveAllModal } from "./ApproveAllModal";
import { RegistrationDialogs, useRegistrationDialog } from "./RegistrationDialogs";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

/** BTC-06 · Duyệt đăng ký */
export function ApprovalView() {
  const { eventId } = useCurrentEvent();
  const { data: all = [] } = useRegistrations(eventId);
  const { data: categories = [] } = useCategories(eventId);
  const { data: disciplines = [] } = useDisciplines();
  const actions = useRegistrationActions();
  const dialogs = useRegistrationDialog();

  const [filters, setFilters] = useState<RegistrationFilters>(EMPTY_FILTERS);
  const [status, setStatus] = useState<StatusFilter>("PENDING");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [approveAllOpen, setApproveAllOpen] = useState(false);
  const setFilter = (k: keyof RegistrationFilters) => (v: string) => setFilters((f) => ({ ...f, [k]: v }));

  const matched = useMemo(() => applyFilters(all, filters), [all, filters]);
  const rows = status === "all" ? matched : matched.filter((r) => r.status === status);
  const page = usePagination(rows, 10, JSON.stringify([filters, status]));

  const count = (s: StatusFilter) => (s === "all" ? matched.length : matched.filter((r) => r.status === s).length);
  const pending = all.filter((r) => r.status === "PENDING");
  const approved = all.filter((r) => r.status === "CONFIRMED").length;

  const kgs = [...new Set(categories.flatMap((c) => (c.kg ? [c.kg] : [])))].sort((a, b) => a - b);
  const units = [...new Map(all.map((r) => [r.unit.id, r.unit])).values()];

  const toggle = (id: number) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <PageHeader
        tag="XÉT DUYỆT"
        eyebrow="Vận động viên"
        title="Xác nhận đăng ký"
        subtitle={`${pending.length} chờ duyệt · ${approved} đã duyệt · ${all.length} tổng hồ sơ (đội tính 1 hồ sơ)`}
        actionsStyle={{ flexDirection: "column", alignItems: "flex-end", gap: 6 }}
        actions={
          <>
            <Button variant="ghost" size="lg" icon="plus" href="/btc/register">
              {" Nhập đăng ký"}
            </Button>
            <Button variant="ok" fill size="lg" icon="checkcheck" disabled={!pending.length} onClick={() => setApproveAllOpen(true)}>
              {` Duyệt tất cả (${pending.length})`}
            </Button>
            <Help style={{ maxWidth: 300, textAlign: "right" }}>Áp dụng cho toàn bộ hồ sơ chờ duyệt đã tải của giải — không theo bộ lọc đang hiển thị.</Help>
          </>
        }
      />
      <SignatureBand
        kind="stamp"
        visual={<Stamp value={pending.length} label="CHỜ DUYỆT" ghost={approved} ghostLabel="ĐÃ ĐÓNG DẤU" />}
        stats={[
          ["Đã duyệt", approved],
          ["Loại", all.filter((r) => r.status === "DISQUALIFIED").length],
          ["Có cảnh báo", all.filter((r) => registrationView(r).warnings.length > 0).length],
        ]}
        caption="Dấu hanko: số hồ sơ còn chờ BTC đóng dấu duyệt"
      />
      <FilterBar>
        <FilterItem label="Tên VĐV" width="lg">
          <SearchInput value={filters.athlete} onChange={(e) => setFilter("athlete")(e.target.value)} placeholder="Tìm theo tên VĐV hoặc thành viên đội" />
        </FilterItem>
        <FilterItem label="Tên nội dung" width="lg">
          <SearchInput value={filters.category} onChange={(e) => setFilter("category")(e.target.value)} placeholder="VD: Ne-Waza Nam 56kg" />
        </FilterItem>
        <FilterItem label="Loại hình">
          <Select
            value={filters.disciplineId}
            onChange={(e) => setFilter("disciplineId")(e.target.value)}
            options={[{ value: "all", label: "Tất cả loại hình" }, ...disciplines.map((d) => ({ value: String(d.id), label: d.name }))]}
          />
        </FilterItem>
        <FilterItem label="Hạng cân">
          <Select
            value={filters.kg}
            onChange={(e) => setFilter("kg")(e.target.value)}
            options={[{ value: "all", label: "Mọi hạng cân" }, ...kgs.map((k) => ({ value: String(k), label: `${k} kg` }))]}
          />
        </FilterItem>
        <FilterItem label="Nội dung cụ thể" width="lg">
          <Select
            value={filters.categoryId}
            onChange={(e) => setFilter("categoryId")(e.target.value)}
            options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
          />
        </FilterItem>
        <FilterItem label="Đơn vị" width="lg">
          <Select
            value={filters.unitId}
            onChange={(e) => setFilter("unitId")(e.target.value)}
            options={[{ value: "all", label: "Mọi đơn vị" }, ...units.map((u) => ({ value: String(u.id), label: u.name }))]}
          />
        </FilterItem>
        <FilterItem width="auto">
          <Button variant="ghost" icon="refresh" onClick={() => setFilters(EMPTY_FILTERS)}>
            Đặt lại
          </Button>
        </FilterItem>
      </FilterBar>
      <Tabs<StatusFilter>
        value={status}
        onChange={setStatus}
        items={[
          { value: "all", label: "Tất cả", count: count("all") },
          { value: "PENDING", label: "Chờ duyệt", count: count("PENDING") },
          { value: "CONFIRMED", label: "Đã duyệt", count: count("CONFIRMED") },
          { value: "DISQUALIFIED", label: "Loại", count: count("DISQUALIFIED") },
        ]}
      />
      <Card>
        {all.length === 0 && <EmptyState title="Chưa có hồ sơ">Giải chưa nhận hồ sơ đăng ký nào.</EmptyState>}
        {all.length > 0 && rows.length === 0 && <EmptyState title="Không khớp bộ lọc">Thử bỏ bớt điều kiện hoặc bấm Đặt lại.</EmptyState>}
        {rows.length > 0 && (
          <>
            <Table minWidth={1080}>
              <thead>
                <tr>
                  <th>Vận động viên</th>
                  <th>Năm sinh</th>
                  <th>Đơn vị</th>
                  <th>Nội dung</th>
                  <th>CCCD</th>
                  <th>Ngày nộp</th>
                  <th>Trạng thái</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((r) => {
                  const v = registrationView(r);
                  const open = expanded.has(r.id);
                  const target = { id: r.id, name: v.name };
                  return (
                    <Fragment key={r.id}>
                      <Tr hover>
                        <td style={{ minWidth: 240 }}>
                          <PersonCell initials={v.initials} color={v.color} name={v.name} meta={`${v.gender} · Hồ sơ #${r.id}${v.hasPhoto ? " · có ảnh 3×4" : ""}`}>
                            {v.warnings.length > 0 && (
                              <div className="warns">
                                {v.warnings.map((w) => (
                                  <WarnChip key={w.text} tone={w.severe ? "red" : "amber"}>
                                    {w.text}
                                  </WarnChip>
                                ))}
                              </div>
                            )}
                            {r.isTeam && (
                              <LinkButton icon={open ? "chevU" : "chevD"} style={{ marginTop: 4, fontSize: 11.5 }} onClick={() => toggle(r.id)}>
                                Đội · trưởng nhóm + {v.members.length} thành viên
                              </LinkButton>
                            )}
                          </PersonCell>
                        </td>
                        <td className="nw">
                          <span className="num">{v.year}</span>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>{v.age} tuổi tại giải</div>
                        </td>
                        <td style={{ minWidth: 150 }}>{v.unit}</td>
                        <td style={{ minWidth: 220 }}>
                          <CategoryCell tag={v.categoryTag} name={v.category} meta={v.categoryMeta} />
                        </td>
                        <td className="mono nw" title="Che bớt trong bảng — mở Kiểm tra hồ sơ để xem đầy đủ">
                          {v.cccd}
                        </td>
                        <td className="nw">{v.submitted}</td>
                        <td>
                          <RegistrationStatusBadge status={r.status} />
                        </td>
                        <td>
                          <div className="acts" style={{ flexWrap: "nowrap" }}>
                            {r.status === "PENDING" && (
                              <>
                                <Button variant="ghost" size="sm" icon="eye" onClick={() => dialogs.open("review", r.id)}>
                                  Kiểm tra
                                </Button>
                                <IconButton icon="x" label="Từ chối (chuyển Loại)" tone="red" onClick={() => actions.reject.mutate(target)} />
                              </>
                            )}
                            {r.status === "CONFIRMED" && (
                              <>
                                <IconButton icon="edit" label="Sửa bản chụp hồ sơ" onClick={() => dialogs.open("snapshot", r.id)} />
                                <Button variant="danger" size="sm" icon="flagSm" title="Loại khỏi nội dung" onClick={() => dialogs.open("disqualify", r.id)}>
                                  Loại
                                </Button>
                              </>
                            )}
                            {r.status === "DISQUALIFIED" && (
                              <Button variant="ok" size="sm" icon="check" title="Duyệt lại" onClick={() => actions.approve.mutate(target)}>
                                Duyệt lại
                              </Button>
                            )}
                            <IconButton icon="trash" label="Gỡ hồ sơ khỏi giải" tone="red" onClick={() => dialogs.open("remove", r.id)} />
                          </div>
                        </td>
                      </Tr>
                      {open &&
                        v.members.map((m, i) => (
                          <Tr sub key={i}>
                            <td>
                              <PersonCell
                                style={{ paddingLeft: 22 }}
                                size={28}
                                color="var(--ghost)"
                                initials={m.initials}
                                name={<span style={{ fontWeight: 500 }}>{m.name}</span>}
                                meta={`Thành viên đội · ${m.gender}`}
                              />
                            </td>
                            <td className="nw">{m.year}</td>
                            <td>{v.unit}</td>
                            <td className="m" style={{ color: "var(--muted)" }}>
                              Theo hồ sơ trưởng nhóm
                            </td>
                            <td className="mono">{m.cccd}</td>
                            <td />
                            <td />
                            <td />
                          </Tr>
                        ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </Table>
            <CardFooter>
              <span>Hồ sơ của nội dung đã khóa có thể bị máy chủ từ chối thay đổi.</span>
              <Pager p={page} always />
            </CardFooter>
          </>
        )}
      </Card>
      <RegistrationDialogs dialog={dialogs.dialog} rows={all} actions={actions} onClose={dialogs.close} />
      {approveAllOpen && (
        <ApproveAllModal eventId={eventId} pending={pending} filtered={hasActiveFilters(filters, status)} actions={actions} onClose={() => setApproveAllOpen(false)} />
      )}
    </>
  );
}
