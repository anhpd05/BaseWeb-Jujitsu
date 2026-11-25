"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Badge, Belt, Button, Card, CardFooter, Chips, ConfirmDialog, EmptyState, IconButton, PageHeader, Pager, SearchInput, Select, SignatureBand, Table, usePagination } from "@/components/ui";
import { useClubs } from "@/features/competition/clubs";
import { formatDate, genderLabel, initials, maskId } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { Gender } from "@/types/domain";
import type { AthleteDTO } from "@/api/competition/athletes";
import { useAthletes, useDeleteAthlete } from "../hooks";
import { AthleteFormModal } from "./AthleteFormModal";

type Dialog = { kind: "form"; athlete: AthleteDTO | null } | { kind: "delete"; athlete: AthleteDTO };

/** BTC · VĐV: master athlete records of every club (not event registrations). `?unitId=` pre-selects the club filter. */
export function AthletesView() {
  const initialUnit = useSearchParams().get("unitId");
  const { data: all = [] } = useAthletes();
  const { data: clubs = [] } = useClubs();
  const del = useDeleteAthlete();
  const [unit, setUnit] = useState(initialUnit && /^\d+$/.test(initialUnit) ? initialUnit : "all");
  const [q, setQ] = useState("");
  const [gender, setGender] = useState<Gender | "all">("all");
  const [active, setActive] = useState<"all" | "true" | "false">("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const club = unit === "all" ? undefined : clubs.find((c) => String(c.id) === unit);
  const scoped = unit === "all" ? all : all.filter((a) => String(a.unitId) === unit);
  const query = q.trim().toLowerCase();
  const rows = scoped.filter((a) => (!query || a.fullName.toLowerCase().includes(query)) && (gender === "all" || a.gender === gender) && (active === "all" || String(a.isActive) === active));
  const page = usePagination(rows, 10, `${unit}|${query}|${gender}|${active}`);
  const male = scoped.filter((a) => a.gender === "M" && a.isActive).length;
  const female = scoped.filter((a) => a.gender === "F" && a.isActive).length;
  const inactive = scoped.filter((a) => !a.isActive).length;

  return (
    <Access perm={PERMS.ATHLETES_LIST}>
      <PageHeader
        tag="VĐV"
        eyebrow="Đăng ký"
        title="Vận động viên"
        subtitle={`${club ? club.name : "Tất cả CLB"} · ${scoped.length} vận động viên. Đây là hồ sơ gốc của VĐV theo CLB, không phải hồ sơ đăng ký một giải.`}
        actions={
          <>
            <Button variant="ghost" size="lg" icon="users" href={club ? `/btc/register?unitId=${club.id}` : "/btc/register"}>
              {" Nhập đăng ký"}
            </Button>
            <Access perm={PERMS.ATHLETES_CREATE} hide>
              <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "form", athlete: null })}>
                {" Thêm VĐV"}
              </Button>
            </Access>
          </>
        }
      />
      <SignatureBand
        kind="belt"
        visual={
          <Belt
            segments={[
              { weight: male, color: "var(--ink)", title: "Nam", label: "Nam" },
              { weight: female, color: "var(--red)", title: "Nữ", label: "Nữ" },
              { weight: inactive, color: "var(--track)", title: "Ngừng", label: "Ngừng" },
            ]}
          />
        }
        stats={[
          ["Tổng VĐV", scoped.length, "ink"],
          ["Hoạt động", rows.filter((a) => a.isActive).length, "green"],
          ["Ngừng hoạt động", rows.filter((a) => !a.isActive).length, "ink"],
        ]}
        caption="Đai VĐV: Nam · Nữ · ngừng hoạt động"
      />
      <div className="row sb">
        <div className="row">
          <div style={{ width: "min(320px,100%)" }}>
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên VĐV" />
          </div>
          <div style={{ width: 260 }}>
            <Select value={unit} onChange={(e) => setUnit(e.target.value)} options={[{ value: "all", label: "Mọi CLB" }, ...clubs.map((c) => ({ value: String(c.id), label: c.name }))]} />
          </div>
        </div>
        <div className="row">
          <Chips
            value={gender}
            onChange={setGender}
            options={[
              { value: "all", label: "Tất cả" },
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
            ]}
          />
          <Chips
            value={active}
            onChange={setActive}
            options={[
              { value: "all", label: "Mọi trạng thái" },
              { value: "true", label: "Hoạt động" },
              { value: "false", label: "Ngừng" },
            ]}
          />
        </div>
      </div>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="Không có VĐV phù hợp">Đổi từ khóa hoặc bộ lọc.</EmptyState>
        ) : (
          <>
            <Table minWidth={1100}>
              <thead>
                <tr>
                  <th>Ảnh</th>
                  <th>ID</th>
                  <th>Họ tên</th>
                  <th>CLB</th>
                  <th>Giới</th>
                  <th>Ngày sinh</th>
                  <th>CCCD</th>
                  <th>Ngày nộp</th>
                  <th>Hoạt động</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((a) => (
                  <tr key={a.id} className="hov">
                    <td>
                      <div className="av ph34" style={{ background: "var(--raise2)" }} title="Ảnh biểu diễn — không phải ảnh thật">
                        {initials(a.fullName)}
                      </div>
                    </td>
                    <td className="mono">{a.id}</td>
                    <td style={{ fontWeight: 600 }}>{a.fullName}</td>
                    <td>{a.unitName}</td>
                    <td>{genderLabel(a.gender)}</td>
                    <td className="nw">{a.dob ? formatDate(a.dob) : "Chưa có"}</td>
                    <td className="mono nw">{maskId(a.cccd)}</td>
                    <td className="nw" title="Ngày tạo hồ sơ — không phải ngày đăng ký giải">
                      {formatDate(a.createdAt)}
                    </td>
                    <td>
                      <Badge tone={a.isActive ? "ok" : "neutral"}>{a.isActive ? "Có" : "Không"}</Badge>
                    </td>
                    <td>
                      <div className="acts">
                        <Access perm={PERMS.ATHLETES_UPDATE} hide>
                          <IconButton icon="edit" label="Sửa" onClick={() => setDialog({ kind: "form", athlete: a })} />
                        </Access>
                        <Access perm={PERMS.ATHLETES_DELETE} hide>
                          <IconButton icon="trash" label="Xóa" tone="red" onClick={() => setDialog({ kind: "delete", athlete: a })} />
                        </Access>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <CardFooter>
              <span>“Ngày nộp” là ngày tạo hồ sơ VĐV. Ảnh trong bảng là ảnh đại diện biểu diễn.</span>
              <Pager p={page} always />
            </CardFooter>
          </>
        )}
      </Card>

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
