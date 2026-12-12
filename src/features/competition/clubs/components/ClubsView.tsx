"use client";

import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";
import { useCan } from "@/context/AuthContext";
import { Access } from "@/components/layout/Access";
import { Button, Card, CardFooter, CardHeader, ConfirmDialog, EmptyState, ErrorState, FilterBar, FilterItem, IconButton, LinkButton, LoadingState, PageHeader, Pager, PersonCell, SearchInput, Select, SignatureBand, Table, Tr, usePagination } from "@/components/ui";
import { PERMS } from "@/lib/permissions";
import type { Club } from "@/api/competition/clubs";
import { useClubs, useDeleteClub } from "../hooks";
import { ClubFormModal } from "./ClubModals";

type Dialog = { kind: "new" } | { kind: "edit" | "delete"; club: Club };

/** "CLB Jujitsu Hà Nội" -> "JHN": first letters of the name words, skipping the "CLB" prefix and number-only words. */
const clubInitials = (name: string) =>
  name.split(/\s+/).filter((w) => w && !/^(clb|\d+)$/i.test(w)).map((w) => w[0]).join("").slice(0, 3).toUpperCase() || name.slice(0, 2).toUpperCase();

/** Danh sách CLB (tên, liên hệ, số VĐV); mở danh sách VĐV và nhập đăng ký theo CLB. */
export function ClubsView() {
  const router = useRouter();
  const canViewAthletes = useCan(PERMS.ATHLETES_LIST);
  const { data: clubs = [], isPending, isError, refetch } = useClubs();
  const del = useDeleteClub();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const query = q.trim().toLowerCase();
  const rows = clubs.filter((u) => (!query || `${u.name} ${u.shortName} ${u.email} ${u.contactName}`.toLowerCase().includes(query)) && (city === "all" || u.city === city));
  const page = usePagination(rows, 10, `${query}|${city}`);
  const activeTotal = clubs.reduce((n, u) => n + u.activeAthletes, 0);
  const cities = [...new Set(clubs.map((u) => u.city).filter(Boolean))];
  const noAthletes = clubs.filter((u) => u.activeAthletes === 0).length;
  const stop = (e: MouseEvent) => e.stopPropagation();
  const clearFilters = () => {
    setQ("");
    setCity("all");
  };

  return (
    <Access perm={PERMS.CLUBS_LIST}>
      <PageHeader
        eyebrow="Tổ chức giải"
        title="Câu lạc bộ"
        subtitle={`Danh sách CLB tham gia. BTC quản lý VĐV và nhập đăng ký thay CLB — CLB không có tài khoản đăng nhập.${canViewAthletes ? " Bấm vào dòng để xem VĐV của CLB." : ""}`}
        actions={
          <Access perm={PERMS.CLUBS_CREATE} hide>
            <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "new" })}>
              Tạo CLB
            </Button>
          </Access>
        }
      />
      {isPending && (
        <Card>
          <LoadingState label="Đang tải danh sách CLB…" />
        </Card>
      )}
      {!isPending && isError && <ErrorState what="danh sách CLB" onRetry={() => refetch()} />}
      {!isPending && !isError && (
        <>
          <SignatureBand
            kind="belt"
            stats={[
              ["Câu lạc bộ", clubs.length, "ink"],
              ["VĐV hoạt động", activeTotal, "green"],
              ["Tỉnh/thành", cities.length, "blue"],
              ["CLB chưa có VĐV", noAthletes, "amber"],
            ]}
          />
          <FilterBar>
            <FilterItem label="Tìm kiếm" width="lg">
              <SearchInput aria-label="Tìm CLB" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, viết tắt, email, người liên hệ" />
            </FilterItem>
            <FilterItem label="Thành phố">
              <Select aria-label="Thành phố" value={city} onChange={(e) => setCity(e.target.value)} options={[{ value: "all", label: "Mọi thành phố" }, ...cities.map((c) => ({ value: c, label: c }))]} />
            </FilterItem>
          </FilterBar>
          <Card>
            {rows.length === 0 ? (
              clubs.length === 0 ? (
                <EmptyState title="Chưa có CLB nào">
                  Tạo CLB đầu tiên để quản lý VĐV và nhập đăng ký thay CLB.
                  <Access perm={PERMS.CLUBS_CREATE} hide>
                    <Button variant="ghost" icon="plus" onClick={() => setDialog({ kind: "new" })}>
                      Tạo CLB
                    </Button>
                  </Access>
                </EmptyState>
              ) : (
                <EmptyState title="Không có CLB phù hợp">
                  {query && <>Không tìm thấy “{q.trim()}”. </>}
                  <LinkButton onClick={clearFilters}>Xóa bộ lọc</LinkButton>
                </EmptyState>
              )
            ) : (
              <>
                <CardHeader title="Danh sách CLB" />
                <Table minWidth={916}>
                  <thead>
                    <tr>
                      <th className="stt" scope="col">STT</th>
                      <th>CLB</th>
                      <th>Thành phố</th>
                      <th>Người liên hệ</th>
                      <th className="r">VĐV hoạt động</th>
                      <th className="r">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.rows.map((u, i) => (
                      <Tr key={u.id} hover onActivate={canViewAthletes ? () => router.push(`/btc/athletes?unitId=${u.id}`) : undefined}>
                        <td className="stt">{page.page * page.size + i + 1}</td>
                        <td>
                          <PersonCell
                            initials={clubInitials(u.name)}
                            color={u.color}
                            name={u.name}
                            meta={
                              <span className="mono">
                                {u.shortName} · ID {u.id}
                              </span>
                            }
                          />
                        </td>
                        <td>{u.city}</td>
                        <td className="cl-contact">
                          <span>{u.contactName}</span>
                          <small className="mono">
                            {u.contactPhone && (
                              <a href={`tel:${u.contactPhone}`} onClick={stop}>
                                {u.contactPhone}
                              </a>
                            )}
                            {u.contactPhone && u.email && " · "}
                            {u.email && (
                              <a href={`mailto:${u.email}`} onClick={stop}>
                                {u.email}
                              </a>
                            )}
                          </small>
                        </td>
                        <td className="r ppl-num">{u.activeAthletes}</td>
                        <td onClick={stop}>
                          <div className="acts cl-acts">
                            <Access perm={PERMS.ATHLETES_LIST} hide>
                              <IconButton icon="users" label={`Xem VĐV của ${u.name}`} onClick={() => router.push(`/btc/athletes?unitId=${u.id}`)} />
                            </Access>
                            <Access perm={PERMS.REGISTRATIONS_CLUB_LIST} hide>
                              <IconButton icon="check2" label={`Nhập đăng ký cho ${u.name}`} onClick={() => router.push(`/btc/register?unitId=${u.id}`)} />
                            </Access>
                            <Access perm={PERMS.CLUBS_UPDATE} hide>
                              <IconButton icon="edit" label={`Sửa ${u.name}`} onClick={() => setDialog({ kind: "edit", club: u })} />
                            </Access>
                            <Access perm={PERMS.CLUBS_DELETE} hide>
                              <IconButton icon="trash" label={`Xóa ${u.name}`} tone="red" onClick={() => setDialog({ kind: "delete", club: u })} />
                            </Access>
                          </div>
                        </td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
                <CardFooter className="is-end">
                  <Pager p={page} always />
                </CardFooter>
              </>
            )}
          </Card>
        </>
      )}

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
