"use client";

import { useState } from "react";
import { Badge, Belt, Button, Card, CardFooter, Chips, ConfirmDialog, EmptyState, IconButton, KpiStrip, PageHeader, Pager, SearchInput, SignatureBand, Table, usePagination } from "@/components/ui";
import { formatDate, genderLabel, initials, maskId } from "@/lib/format";
import type { Gender } from "@/types/domain";
import type { AthleteDTO } from "../api";
import { useAthletes, useDeleteAthlete } from "../hooks";
import { AthleteFormModal } from "./AthleteFormModal";

type Dialog = { kind: "form"; athlete: AthleteDTO | null } | { kind: "delete"; athlete: AthleteDTO };

/** CLB · VĐV của tôi: the club's own athlete records (not event registrations). */
export function RosterView({ unitId, unitName }: { unitId: number; unitName: string }) {
  const { data: all = [] } = useAthletes(unitId);
  const del = useDeleteAthlete();
  const [q, setQ] = useState("");
  const [gender, setGender] = useState<Gender | "all">("all");
  const [active, setActive] = useState<"all" | "true" | "false">("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const query = q.trim().toLowerCase();
  const rows = all.filter((a) => (!query || a.fullName.toLowerCase().includes(query)) && (gender === "all" || a.gender === gender) && (active === "all" || String(a.isActive) === active));
  const page = usePagination(rows, 10, `${query}|${gender}|${active}`);
  const male = all.filter((a) => a.gender === "M" && a.isActive).length;
  const female = all.filter((a) => a.gender === "F" && a.isActive).length;
  const inactive = all.filter((a) => !a.isActive).length;

  return (
    <>
      <PageHeader
        tag="VĐV"
        eyebrow="Đăng ký"
        title="VĐV của tôi"
        subtitle={`${unitName} · ${all.length} vận động viên. Đây là hồ sơ gốc của đơn vị, không phải hồ sơ đăng ký một giải.`}
        actions={
          <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "form", athlete: null })}>
            {" Thêm VĐV"}
          </Button>
        }
      />
      <SignatureBand
        kind="belt"
        visual={
          <Belt
            segments={[
              { weight: male, color: "#FBF8F1", title: "Nam", label: "Nam" },
              { weight: female, color: "#D3381C", title: "Nữ", label: "Nữ" },
              { weight: inactive, color: "rgba(255,255,255,.2)", title: "Ngừng", label: "Ngừng" },
            ]}
          />
        }
        stats={[
          ["VĐV", all.length],
          ["Hoạt động", all.filter((a) => a.isActive).length],
        ]}
        caption="Đai đơn vị: Nam · Nữ · ngừng hoạt động"
      />
      <KpiStrip
        items={[
          { label: "Tổng VĐV", value: all.length, sub: "Toàn đơn vị" },
          { label: "Hoạt động", value: page.rows.filter((a) => a.isActive).length, tone: "green", sub: "Trên trang hiện tại" },
          { label: "Ngừng hoạt động", value: page.rows.filter((a) => !a.isActive).length, tone: "muted", sub: "Trên trang hiện tại" },
        ]}
      />
      <div className="row sb">
        <div style={{ width: "min(320px,100%)" }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên VĐV" />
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
            <Table minWidth={980}>
              <thead>
                <tr>
                  <th>Ảnh</th>
                  <th>ID</th>
                  <th>Họ tên</th>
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
                      <div className="av ph34" style={{ background: "var(--ink)" }} title="Ảnh biểu diễn — không phải ảnh thật">
                        {initials(a.fullName)}
                      </div>
                    </td>
                    <td className="mono">{a.id}</td>
                    <td style={{ fontWeight: 600 }}>{a.fullName}</td>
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
                        <IconButton icon="edit" label="Sửa" onClick={() => setDialog({ kind: "form", athlete: a })} />
                        <IconButton icon="trash" label="Xóa" tone="red" onClick={() => setDialog({ kind: "delete", athlete: a })} />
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

      {dialog?.kind === "form" && <AthleteFormModal unitId={unitId} unitName={unitName} athlete={dialog.athlete} onClose={close} />}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa VĐV"
          eyebrow={dialog.athlete.fullName}
          danger
          confirmLabel="Xóa VĐV"
          loading={del.isPending}
          body={[`Xóa hồ sơ gốc của ${dialog.athlete.fullName} (ID ${dialog.athlete.id}, sinh ${dialog.athlete.dob ? formatDate(dialog.athlete.dob) : "—"}) khỏi đơn vị.`, "Khác với hủy một hồ sơ đăng ký giải."]}
          onClose={close}
          onConfirm={() => del.mutate({ id: dialog.athlete.id, name: dialog.athlete.fullName }, { onSuccess: close })}
        />
      )}
    </>
  );
}
