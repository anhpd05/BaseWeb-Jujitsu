"use client";

import { useState } from "react";
import {
  Badge,
  Belt,
  Button,
  Card,
  CardFooter,
  Chips,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  FilterItem,
  IconButton,
  KpiStrip,
  PageHeader,
  Pager,
  SearchInput,
  Select,
  SignatureBand,
  Table,
  usePagination,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { UnitStatus } from "@/types/domain";
import type { Club } from "../api";
import { useClubs, useDeleteClub, useResetClubPassword, useSetClubLocked } from "../hooks";
import { ClubAthletesModal, ClubEmailModal, ClubFormModal, TempPasswordModal } from "./ClubModals";

type Dialog =
  | { kind: "new" }
  | { kind: "edit" | "email" | "athletes" | "reset" | "lock" | "delete"; club: Club }
  | { kind: "password"; club: Club; password: string };

/** BTC-04 · CLB & Tài khoản */
export function ClubsView() {
  const { data: clubs = [] } = useClubs();
  const reset = useResetClubPassword();
  const setLocked = useSetClubLocked();
  const del = useDeleteClub();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<UnitStatus | "all">("all");
  const [city, setCity] = useState("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const query = q.trim().toLowerCase();
  const rows = clubs.filter(
    (u) =>
      (!query || `${u.name} ${u.shortName} ${u.email} ${u.contactName}`.toLowerCase().includes(query)) &&
      (status === "all" || u.status === status) &&
      (city === "all" || u.city === city),
  );
  const page = usePagination(rows, 8, `${query}|${status}|${city}`);
  const activeTotal = clubs.reduce((n, u) => n + u.activeAthletes, 0);

  return (
    <>
      <PageHeader
        tag="ĐƠN VỊ"
        eyebrow="Quản trị"
        title="CLB & Tài khoản"
        subtitle="Mỗi đơn vị có một tài khoản đăng nhập để quản lý VĐV và đăng ký giải. Bấm vào dòng để xem VĐV của đơn vị."
        actions={
          <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "new" })}>
            {" Tạo đơn vị"}
          </Button>
        }
      />
      <SignatureBand
        kind="belt"
        visual={<Belt segments={clubs.map((u) => ({ weight: Math.max(1, u.activeAthletes), color: u.color, title: `${u.name} · ${u.activeAthletes} VĐV`, label: u.shortName }))} />}
        stats={[
          ["Đơn vị", clubs.length],
          ["VĐV hoạt động", activeTotal],
        ]}
        caption="Đai đơn vị: độ dài theo số VĐV hoạt động"
      />
      <KpiStrip
        items={[
          { label: "Tổng đơn vị", value: clubs.length },
          { label: "Hoạt động", value: clubs.filter((u) => u.status === "ACTIVE").length, tone: "green" },
          { label: "Đã khóa", value: clubs.filter((u) => u.status === "LOCKED").length, tone: "muted" },
          { label: "VĐV hoạt động", value: activeTotal },
        ]}
      />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, viết tắt, email, người liên hệ" />
        </FilterItem>
        <FilterItem label="Thành phố">
          <Select value={city} onChange={(e) => setCity(e.target.value)} options={[{ value: "all", label: "Mọi thành phố" }, ...[...new Set(clubs.map((u) => u.city))].map((c) => ({ value: c, label: c }))]} />
        </FilterItem>
        <FilterItem label="Trạng thái" width="auto">
          <Chips
            value={status}
            onChange={setStatus}
            options={[
              { value: "all", label: "Tất cả" },
              { value: "ACTIVE", label: "Hoạt động" },
              { value: "LOCKED", label: "Đã khóa" },
            ]}
          />
        </FilterItem>
      </FilterBar>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="Không có đơn vị phù hợp">Đổi từ khóa hoặc bộ lọc.</EmptyState>
        ) : (
          <>
            <Table minWidth={1180}>
              <thead>
                <tr>
                  <th>Đơn vị</th>
                  <th>Viết tắt</th>
                  <th>Email đăng nhập</th>
                  <th>Thành phố</th>
                  <th>Người liên hệ</th>
                  <th>VĐV hoạt động</th>
                  <th>Trạng thái</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((u) => {
                  const locked = u.status === "LOCKED";
                  return (
                    <tr key={u.id} className={cn("hov clk", locked && "dim")} onClick={() => setDialog({ kind: "athletes", club: u })}>
                      <td>
                        <div className="row" style={{ flexWrap: "nowrap", gap: 12 }}>
                          <span style={{ width: 6, height: 34, background: u.color, flexShrink: 0 }} />
                          <div>
                            <div style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{u.name}</div>
                            <div className="mono" style={{ fontSize: 10.5 }}>
                              ID {u.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="tagk">{u.shortName}</span>
                      </td>
                      <td className="mono">{u.email}</td>
                      <td>{u.city}</td>
                      <td>
                        <div style={{ fontSize: 12.5 }}>{u.contactName}</div>
                        <div className="mono" style={{ fontSize: 11 }}>
                          {u.contactPhone}
                        </div>
                      </td>
                      <td className="num">{u.activeAthletes}</td>
                      <td>{locked ? <Badge>LOCKED · Đã khóa</Badge> : <Badge tone="ok">ACTIVE · Hoạt động</Badge>}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="acts" style={{ flexWrap: "nowrap" }}>
                          <IconButton icon="users" label="Xem VĐV của đơn vị" onClick={() => setDialog({ kind: "athletes", club: u })} />
                          <IconButton icon="edit" label="Sửa đơn vị" onClick={() => setDialog({ kind: "edit", club: u })} />
                          <IconButton icon="mail" label="Đổi email đăng nhập" onClick={() => setDialog({ kind: "email", club: u })} />
                          <IconButton icon="key" label="Cấp lại mật khẩu" onClick={() => setDialog({ kind: "reset", club: u })} />
                          <IconButton icon={locked ? "unlock" : "lockSm"} label={locked ? "Mở khóa tài khoản" : "Khóa tài khoản"} onClick={() => setDialog({ kind: "lock", club: u })} />
                          <IconButton icon="trash" label="Xóa đơn vị" tone="red" onClick={() => setDialog({ kind: "delete", club: u })} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <CardFooter>
              <span>Logo đơn vị có trong dữ liệu nhưng chưa có ô tải lên ở biểu mẫu.</span>
              <Pager p={page} always />
            </CardFooter>
          </>
        )}
      </Card>

      {dialog?.kind === "new" && <ClubFormModal onClose={close} />}
      {dialog?.kind === "edit" && <ClubFormModal club={dialog.club} onClose={close} />}
      {dialog?.kind === "email" && <ClubEmailModal club={dialog.club} onClose={close} />}
      {dialog?.kind === "athletes" && <ClubAthletesModal club={dialog.club} onClose={close} />}
      {dialog?.kind === "password" && <TempPasswordModal club={dialog.club} password={dialog.password} onClose={close} />}
      {dialog?.kind === "reset" && (
        <ConfirmDialog
          title="Cấp lại mật khẩu"
          eyebrow={dialog.club.name}
          body={[`Tạo mật khẩu tạm mới cho tài khoản ${dialog.club.email}. Mật khẩu cũ hết hiệu lực ngay.`]}
          confirmLabel="Tạo mật khẩu tạm"
          loading={reset.isPending}
          onConfirm={() => reset.mutate(dialog.club.id, { onSuccess: (password) => setDialog({ kind: "password", club: dialog.club, password }) })}
          onClose={close}
        />
      )}
      {dialog?.kind === "lock" &&
        (() => {
          const locked = dialog.club.status === "LOCKED";
          return (
            <ConfirmDialog
              title={locked ? "Mở khóa tài khoản" : "Khóa tài khoản"}
              eyebrow={dialog.club.name}
              body={
                locked
                  ? ["Đơn vị đăng nhập lại được và tiếp tục quản lý VĐV, đăng ký giải."]
                  : ["Đơn vị không đăng nhập được cho đến khi BTC mở khóa. Hồ sơ VĐV và đăng ký đã nộp được giữ nguyên.", "Khóa tài khoản đơn vị khác với khóa danh sách nội dung."]
              }
              confirmLabel={locked ? "Mở khóa" : "Khóa tài khoản"}
              danger={!locked}
              loading={setLocked.isPending}
              onConfirm={() => setLocked.mutate({ id: dialog.club.id, name: dialog.club.name, locked: !locked }, { onSuccess: close })}
              onClose={close}
            />
          );
        })()}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa đơn vị"
          eyebrow={dialog.club.name}
          body={[`Xóa đơn vị ${dialog.club.name} (ID ${dialog.club.id}) và tài khoản đăng nhập ${dialog.club.email}.`, `Đơn vị đang có ${dialog.club.activeAthletes} VĐV hoạt động.`]}
          confirmLabel="Xóa đơn vị"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ id: dialog.club.id, name: dialog.club.name }, { onSuccess: close })}
          onClose={close}
        />
      )}
    </>
  );
}
