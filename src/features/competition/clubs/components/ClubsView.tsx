"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Belt, Button, Card, CardFooter, ConfirmDialog, EmptyState, FilterBar, FilterItem, IconButton, PageHeader, Pager, SearchInput, Select, SignatureBand, Table, usePagination } from "@/components/ui";
import { PERMS } from "@/lib/permissions";
import type { Club } from "@/api/competition/clubs";
import { useClubs, useDeleteClub } from "../hooks";
import { ClubFormModal } from "./ClubModals";

type Dialog = { kind: "new" } | { kind: "edit" | "delete"; club: Club };

/** BTC · CLB: club records (name, contact, athlete count). Athletes and registrations are managed in their own screens. */
export function ClubsView() {
  const router = useRouter();
  const { data: clubs = [] } = useClubs();
  const del = useDeleteClub();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const query = q.trim().toLowerCase();
  const rows = clubs.filter((u) => (!query || `${u.name} ${u.shortName} ${u.email} ${u.contactName}`.toLowerCase().includes(query)) && (city === "all" || u.city === city));
  const page = usePagination(rows, 8, `${query}|${city}`);
  const activeTotal = clubs.reduce((n, u) => n + u.activeAthletes, 0);

  return (
    <Access perm={PERMS.CLUBS_LIST}>
      <PageHeader
        tag="ĐƠN VỊ"
        eyebrow="Quản trị"
        title="CLB"
        subtitle="Danh sách CLB tham gia. BTC quản lý VĐV và nhập đăng ký thay CLB — CLB không có tài khoản đăng nhập. Bấm vào dòng để xem VĐV của CLB."
        actions={
          <Access perm={PERMS.CLUBS_CREATE} hide>
            <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "new" })}>
              {" Tạo CLB"}
            </Button>
          </Access>
        }
      />
      <SignatureBand
        kind="belt"
        visual={<Belt segments={clubs.map((u) => ({ weight: Math.max(1, u.activeAthletes), color: u.color, title: `${u.name} · ${u.activeAthletes} VĐV`, label: u.shortName }))} />}
        stats={[
          ["Câu lạc bộ", clubs.length, "ink"],
          ["VĐV hoạt động", activeTotal, "green"],
        ]}
        caption="Đai CLB: độ dài theo số VĐV hoạt động"
      />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, viết tắt, email, người liên hệ" />
        </FilterItem>
        <FilterItem label="Thành phố">
          <Select value={city} onChange={(e) => setCity(e.target.value)} options={[{ value: "all", label: "Mọi thành phố" }, ...[...new Set(clubs.map((u) => u.city))].map((c) => ({ value: c, label: c }))]} />
        </FilterItem>
      </FilterBar>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="Không có CLB phù hợp">Đổi từ khóa hoặc bộ lọc.</EmptyState>
        ) : (
          <>
            <Table minWidth={980}>
              <thead>
                <tr>
                  <th>CLB</th>
                  <th>Viết tắt</th>
                  <th>Thành phố</th>
                  <th>Người liên hệ</th>
                  <th>VĐV hoạt động</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((u) => (
                  <tr key={u.id} className="hov clk" onClick={() => router.push(`/btc/athletes?unitId=${u.id}`)}>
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
                    <td>{u.city}</td>
                    <td>
                      <div style={{ fontSize: 12.5 }}>{u.contactName}</div>
                      <div className="mono" style={{ fontSize: 11 }}>
                        {[u.contactPhone, u.email].filter(Boolean).join(" · ")}
                      </div>
                    </td>
                    <td className="num">{u.activeAthletes}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="acts" style={{ flexWrap: "nowrap" }}>
                        <IconButton icon="users" label="Xem VĐV của CLB" onClick={() => router.push(`/btc/athletes?unitId=${u.id}`)} />
                        <IconButton icon="check2" label="Nhập đăng ký cho CLB" onClick={() => router.push(`/btc/register?unitId=${u.id}`)} />
                        <Access perm={PERMS.CLUBS_UPDATE} hide>
                          <IconButton icon="edit" label="Sửa CLB" onClick={() => setDialog({ kind: "edit", club: u })} />
                        </Access>
                        <Access perm={PERMS.CLUBS_DELETE} hide>
                          <IconButton icon="trash" label="Xóa CLB" tone="red" onClick={() => setDialog({ kind: "delete", club: u })} />
                        </Access>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <CardFooter>
              <span>Logo CLB có trong dữ liệu nhưng chưa có ô tải lên ở biểu mẫu.</span>
              <Pager p={page} always />
            </CardFooter>
          </>
        )}
      </Card>

      {dialog?.kind === "new" && <ClubFormModal onClose={close} />}
      {dialog?.kind === "edit" && <ClubFormModal club={dialog.club} onClose={close} />}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa CLB"
          eyebrow={dialog.club.name}
          body={[`Xóa CLB ${dialog.club.name} (ID ${dialog.club.id}).`, `CLB đang có ${dialog.club.activeAthletes} VĐV hoạt động. CLB còn hồ sơ VĐV thì không xóa được.`]}
          confirmLabel="Xóa CLB"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ id: dialog.club.id, name: dialog.club.name }, { onSuccess: close })}
          onClose={close}
        />
      )}
    </Access>
  );
}
