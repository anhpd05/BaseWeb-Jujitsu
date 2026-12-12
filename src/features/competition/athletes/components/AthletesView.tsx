"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Badge, Button, Card, CardFooter, CardHeader, ConfirmDialog, EmptyState, ErrorState, FilterBar, FilterItem, IconButton, LinkButton, LoadingState, PageHeader, Pager, PersonCell, SearchInput, Select, SignatureBand, Table, Tr, usePagination, WarnChip } from "@/components/ui";
import { useClubs } from "@/features/competition/clubs";
import { formatDate, genderLabel, initials, maskId } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { Gender } from "@/types/domain";
import type { AthleteDTO } from "@/api/competition/athletes";
import { useAthletes, useDeleteAthlete } from "../hooks";
import { AthleteFormModal } from "./AthleteFormModal";

type Dialog = { kind: "form"; athlete: AthleteDTO | null } | { kind: "delete"; athlete: AthleteDTO };

/** Nội dung chờ của màn Vận động viên khi đang đọc tham số URL: giữ tiêu đề, khối tải thay chỗ danh sách. */
export function AthletesViewFallback() {
  return (
    <>
      <PageHeader eyebrow="Tổ chức giải" title="Vận động viên" />
      <Card><LoadingState label="Đang tải danh sách VĐV…" /></Card>
    </>
  );
}

/** Danh sách hồ sơ gốc của VĐV; tham số `unitId` chọn sẵn bộ lọc CLB. */
export function AthletesView() {
  const initialUnit = useSearchParams().get("unitId");
  const athletesQ = useAthletes();
  const clubsQ = useClubs();
  const del = useDeleteAthlete();
  const [unit, setUnit] = useState(initialUnit && /^\d+$/.test(initialUnit) ? initialUnit : "all");
  const [q, setQ] = useState("");
  const [gender, setGender] = useState<Gender | "all">("all");
  const [active, setActive] = useState<"all" | "true" | "false">("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const all = athletesQ.data ?? [];
  const clubs = clubsQ.data ?? [];
  const pending = athletesQ.isPending || clubsQ.isPending;
  const failed = athletesQ.isError || clubsQ.isError;
  const retry = () => {
    if (athletesQ.isError) athletesQ.refetch();
    if (clubsQ.isError) clubsQ.refetch();
  };

  const club = unit === "all" ? undefined : clubs.find((c) => String(c.id) === unit);
  const scoped = unit === "all" ? all : all.filter((a) => String(a.unitId) === unit);
  const query = q.trim().toLowerCase();
  const rows = scoped.filter((a) => (!query || a.fullName.toLowerCase().includes(query)) && (gender === "all" || a.gender === gender) && (active === "all" || String(a.isActive) === active));
  const page = usePagination(rows, 10, `${unit}|${query}|${gender}|${active}`);
  const inactive = scoped.filter((a) => !a.isActive).length;
  const noDob = scoped.filter((a) => !a.dob).length;
  const reset = () => {
    setUnit("all");
    setQ("");
    setGender("all");
    setActive("all");
  };

  return (
    <Access perm={PERMS.ATHLETES_LIST}>
      <PageHeader
        eyebrow="Tổ chức giải"
        title="Vận động viên"
        subtitle={pending || failed ? "Hồ sơ gốc của VĐV theo CLB, không phải hồ sơ đăng ký một giải." : `${club ? club.name : "Tất cả CLB"} · ${scoped.length} vận động viên. Đây là hồ sơ gốc của VĐV theo CLB, không phải hồ sơ đăng ký một giải.`}
        actions={
          <>
            <Access perm={PERMS.REGISTRATIONS_CLUB_LIST} hide>
              <Button variant="ghost" size="lg" icon="users" href={club ? `/btc/register?unitId=${club.id}` : "/btc/register"}>
                Nhập đăng ký
              </Button>
            </Access>
            <Access perm={PERMS.ATHLETES_CREATE} hide>
              <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "form", athlete: null })}>
                Thêm VĐV
              </Button>
            </Access>
          </>
        }
      />
      {pending && (
        <Card>
          <LoadingState label="Đang tải danh sách VĐV…" />
        </Card>
      )}
      {!pending && failed && <ErrorState what="danh sách VĐV" onRetry={retry} />}
      {!pending && !failed && (
        <>
          <SignatureBand
            kind="belt"
            stats={[
              ["Tổng VĐV", scoped.length, "ink"],
              ["Hoạt động", scoped.length - inactive, "green"],
              ["Ngừng hoạt động", inactive, "ink"],
              ["Thiếu ngày sinh", noDob, "amber"],
            ]}
          />
          <FilterBar>
            <FilterItem label="Tìm kiếm" width="lg">
              <SearchInput aria-label="Tìm tên VĐV" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên VĐV" />
            </FilterItem>
            <FilterItem label="CLB">
              <Select aria-label="CLB" value={unit} onChange={(e) => setUnit(e.target.value)} options={[{ value: "all", label: "Mọi CLB" }, ...clubs.map((c) => ({ value: String(c.id), label: c.name }))]} />
            </FilterItem>
            <FilterItem label="Giới">
              <Select
                aria-label="Giới"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender | "all")}
                options={[
                  { value: "all", label: "Tất cả" },
                  { value: "M", label: "Nam" },
                  { value: "F", label: "Nữ" },
                ]}
              />
            </FilterItem>
            <FilterItem label="Trạng thái">
              <Select
                aria-label="Trạng thái"
                value={active}
                onChange={(e) => setActive(e.target.value as "all" | "true" | "false")}
                options={[
                  { value: "all", label: "Mọi trạng thái" },
                  { value: "true", label: "Hoạt động" },
                  { value: "false", label: "Ngừng" },
                ]}
              />
            </FilterItem>
          </FilterBar>
          <Card>
            {rows.length === 0 ? (
              <EmptyState title={scoped.length ? "Không có VĐV phù hợp" : club ? `${club.name} chưa có VĐV` : "Chưa có VĐV nào"}>
                {scoped.length ? (
                  <>
                    {query && <>Không tìm thấy “{q.trim()}”. </>}
                    <LinkButton onClick={reset}>Xóa bộ lọc</LinkButton>
                  </>
                ) : (
                  <Access perm={PERMS.ATHLETES_CREATE} hide>
                    <Button variant="ghost" icon="plus" onClick={() => setDialog({ kind: "form", athlete: null })}>
                      Thêm VĐV
                    </Button>
                  </Access>
                )}
              </EmptyState>
            ) : (
              <>
                <CardHeader title="Danh sách VĐV" />
                <Table minWidth={956}>
                  <thead>
                    <tr>
                      <th className="stt" scope="col">STT</th>
                      <th>VĐV</th>
                      <th>CLB</th>
                      <th>Giới</th>
                      <th className="r">Ngày sinh</th>
                      <th>CCCD</th>
                      <th className="r">Tạo hồ sơ</th>
                      <th>Trạng thái</th>
                      <th className="r">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.rows.map((a, i) => (
                      <Tr key={a.id} hover>
                        <td className="stt">{page.page * page.size + i + 1}</td>
                        <td>
                          <PersonCell initials={initials(a.fullName)} color={clubs.find((c) => c.id === a.unitId)?.color} name={a.fullName} meta={<span className="mono">ID {a.id}</span>} />
                        </td>
                        <td>{a.unitName}</td>
                        <td>{genderLabel(a.gender)}</td>
                        <td className="r nw ppl-num">{a.dob ? formatDate(a.dob) : <WarnChip icon={false}>Thiếu ngày sinh</WarnChip>}</td>
                        <td className="mono nw">{maskId(a.cccd)}</td>
                        <td className="r nw ppl-num">{formatDate(a.createdAt)}</td>
                        <td>
                          <Badge tone={a.isActive ? "ok" : "neutral"}>{a.isActive ? "Hoạt động" : "Ngừng"}</Badge>
                        </td>
                        <td>
                          <div className="acts">
                            <Access perm={PERMS.ATHLETES_UPDATE} hide>
                              <IconButton icon="edit" label={`Sửa hồ sơ ${a.fullName}`} onClick={() => setDialog({ kind: "form", athlete: a })} />
                            </Access>
                            <Access perm={PERMS.ATHLETES_DELETE} hide>
                              <IconButton icon="trash" label={`Xóa ${a.fullName}`} tone="red" onClick={() => setDialog({ kind: "delete", athlete: a })} />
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

      {dialog?.kind === "form" && <AthleteFormModal unitId={dialog.athlete ? undefined : club?.id} athlete={dialog.athlete} onClose={close} />}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa VĐV"
          eyebrow={dialog.athlete.fullName}
          danger
          confirmLabel="Xóa VĐV"
          loading={del.isPending}
          body={[
            `Xóa hồ sơ gốc của ${dialog.athlete.fullName} (ID ${dialog.athlete.id}, sinh ${dialog.athlete.dob ? formatDate(dialog.athlete.dob) : "—"}) khỏi ${dialog.athlete.unitName}.`,
            "VĐV đã có hồ sơ đăng ký giải không xóa được — chuyển sang Ngừng hoạt động thay thế.",
          ]}
          onClose={close}
          onConfirm={() => del.mutate({ id: dialog.athlete.id, name: dialog.athlete.fullName }, { onSuccess: close })}
        />
      )}
    </Access>
  );
}
