"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Chips,
  EmptyState,

  LinkButton,
  PageHeader,
  Pager,
  Progress,
  Scope,
  SearchInput,
  Table,
  usePagination,
} from "@/components/ui";
import { useToast } from "@/store/toast";
import { useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { PERMS } from "@/lib/permissions";
import type { CategorySummary } from "@/api/competition/categories";
import { useCategories } from "../hooks";
import { categoryLabels, lockBadge } from "../model";
import { ApprovedListModal } from "./ApprovedListModal";
import { CategoryTiles } from "./CategoryTiles";
import { LockConfirmModal } from "./LockConfirmModal";

type LockFilter = "all" | "lock" | "open";

/** BTC-07 · Khóa danh sách. `?target=<categoryId>` highlights the category another screen asked to lock. */
export function LockView() {
  const { event, eventId } = useCurrentEvent();
  const { data: cats = [], refetch } = useCategories(eventId);
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const targetId = useSearchParams().get("target");

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<LockFilter>("all");
  const [dialog, setDialog] = useState<{ kind: "lock" | "approved"; id: string } | null>(null);

  const query = q.trim().toLowerCase();
  const rows = cats.filter(
    (c) => (!query || c.name.toLowerCase().includes(query) || c.code.toLowerCase().includes(query)) && (filter === "all" || (filter === "lock" ? c.isLocked : !c.isLocked)),
  );
  const page = usePagination(rows, 8, `${query}|${filter}`);
  const target = targetId ? cats.find((c) => c.id === targetId) : undefined;
  const clearTarget = () => router.replace(pathname);
  const dialogCat = dialog && cats.find((c) => c.id === dialog.id);

  const toggleButton = (c: CategorySummary, small?: boolean) => (
    <Access perm={c.isLocked ? PERMS.CATEGORIES_UNLOCK : PERMS.CATEGORIES_LOCK} hide>
      <Button variant={c.isLocked ? "ghost" : "dark"} size={small ? "sm" : "md"} icon={c.isLocked ? "unlock" : "lockSm"} onClick={() => setDialog({ kind: "lock", id: c.id })}>
        {c.isLocked ? "Mở khóa" : "Khóa"}
      </Button>
    </Access>
  );

  return (
    <Access perm={PERMS.CATEGORIES_LIST}>
      <PageHeader
        tag="KHÓA SỔ"
        eyebrow={
          <>
            Vận động viên · <Scope>Giải: <span>{event?.name}</span></Scope>
          </>
        }
        title="Khóa danh sách"
        subtitle="Khóa một nội dung để ngừng thêm hoặc sửa đăng ký vào nội dung đó cho đến khi BTC mở khóa. Cần khóa trước khi tạo sơ đồ."
        actions={
          <Button variant="ghost" icon="refresh" onClick={() => refetch().then(() => toast(`Đã tải lại trạng thái khóa của ${cats.length} nội dung.`))}>
            Làm mới
          </Button>
        }
      />
      <CategoryTiles
        tiles={cats.map((c) => ({ ...(c.isLocked ? { color: "var(--ink)" } : { color: "var(--redSolid)", ink: "var(--white)" }), title: `${c.name}${c.isLocked ? " · đã khóa" : " · đang mở"}`, label: c.kg ?? "D" }))}
        stats={[
          ["Tổng nội dung", cats.length, "ink"],
          ["Đã khóa", cats.filter((c) => c.isLocked).length, "green"],
          ["Đang mở", cats.filter((c) => !c.isLocked).length, "red"],
          ["Hồ sơ đã duyệt", cats.reduce((n, c) => n + c.approved, 0), "ink"],
        ]}
        caption="Chiếu tatami: ô sáng là nội dung đã khóa, ô đỏ còn mở đăng ký"
      />
      {targetId && !target && cats.length > 0 && (
        <Alert tone="warn" action={<LinkButton onClick={clearTarget}>Bỏ qua</LinkButton>}>
          Không tìm thấy nội dung được yêu cầu khóa trong giải này. Nội dung có thể đã bị xóa.
        </Alert>
      )}
      {target && (
        <Card style={{ borderColor: "var(--red)", boxShadow: "6px 6px 0 var(--red)" }}>
          <div className="card-h" style={{ borderBottomColor: "var(--red)" }}>
            <div className="h2">Nội dung bạn cần khóa</div>
            <LinkButton onClick={clearTarget}>Ẩn khung này</LinkButton>
          </div>
          <CardBody className="row sb">
            <div className="cat">
              <span className="tagk" style={{ fontSize: 18 }}>
                {categoryLabels(target).kgLabel}
              </span>
              <div>
                <div className="t" style={{ fontSize: 15 }}>
                  {target.name}
                </div>
                <div className="m">
                  {target.code} · {categoryLabels(target).typeLabel} · {target.approved} đã duyệt / {target.total} hồ sơ
                  {target.pending > 0 && (
                    <>
                      {" · "}
                      <b className="c-amber">{target.pending} hồ sơ chờ duyệt</b>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="row">
              <Badge tone={lockBadge(target).tone}>{lockBadge(target).label}</Badge>
              {toggleButton(target)}
            </div>
          </CardBody>
        </Card>
      )}
      <div className="row sb">
        <div style={{ width: "min(340px,100%)" }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên hoặc mã nội dung" />
        </div>
        <Chips<LockFilter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Tất cả" },
            { value: "lock", label: "Đã khóa" },
            { value: "open", label: "Đang mở" },
          ]}
        />
      </div>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="Không có nội dung phù hợp">Đổi từ khóa hoặc bộ lọc khóa/mở.</EmptyState>
        ) : (
          <>
            <Table minWidth={980}>
              <thead>
                <tr>
                  <th>Nội dung</th>
                  <th>Hình thức</th>
                  <th>Hạng cân</th>
                  <th>Đã duyệt / tổng</th>
                  <th>Trạng thái</th>
                  <th>Ghi chú</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((c) => {
                  const l = categoryLabels(c);
                  const pct = c.maxParticipants ? Math.min(100, Math.round((c.approved / c.maxParticipants) * 100)) : 0;
                  return (
                    <tr key={c.id} className={cn("hov", !c.isLocked && "hl")}>
                      <td>
                        <div className="t" style={{ fontWeight: 600 }}>
                          {c.name}
                        </div>
                        <div className="mono" style={{ fontSize: 11 }}>
                          ID {c.id} · {c.code}
                        </div>
                      </td>
                      <td>
                        {l.typeLabel}
                        <div style={{ fontSize: 11, color: "var(--muted)" }}>{l.formatLabel}</div>
                      </td>
                      <td>
                        <span className="tagk">{l.kgLabel}</span>
                      </td>
                      <td>
                        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
                          <span className="num">
                            {c.approved}
                            <small style={{ fontSize: 13, color: "var(--faint)" }}> / {c.total}</small>
                          </span>
                          <Progress value={pct} width={70} />
                        </div>
                        <div style={{ fontSize: 11, color: "var(--muted)" }}>Sức chứa {c.maxParticipants}</div>
                      </td>
                      <td>
                        <Badge tone={lockBadge(c).tone}>{lockBadge(c).label}</Badge>
                      </td>
                      <td style={{ fontSize: 12, color: "var(--amber)", fontWeight: 600 }}>{c.pending ? `${c.pending} hồ sơ chờ duyệt` : ""}</td>
                      <td>
                        <div className="acts" style={{ flexWrap: "nowrap" }}>
                          <Button variant="ghost" size="sm" icon="users" onClick={() => setDialog({ kind: "approved", id: c.id })}>
                            Xem đã duyệt
                          </Button>
                          {toggleButton(c, true)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <CardFooter>
              <span>Mở khóa cho phép sửa đăng ký lại; kiểm tra sơ đồ nếu đã tạo.</span>
              <Pager p={page} always />
            </CardFooter>
          </>
        )}
      </Card>
      {dialogCat && dialog.kind === "approved" && (
        <ApprovedListModal category={dialogCat} onClose={() => setDialog(null)} onToggleLock={() => setDialog({ kind: "lock", id: dialogCat.id })} />
      )}
      {dialogCat && dialog.kind === "lock" && (
        <LockConfirmModal category={dialogCat} onClose={() => setDialog(null)} onLocked={() => dialogCat.id === targetId && clearTarget()} />
      )}
    </Access>
  );
}
