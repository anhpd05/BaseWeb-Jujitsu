"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Access } from "@/components/layout/Access";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  ErrorState,
  FilterBar,
  FilterItem,
  LinkButton,
  LoadingState,
  PageHeader,
  Pager,
  Progress,
  Scope,
  SearchInput,
  Table,
  Tabs,
  usePagination,
  WarnChip,
} from "@/components/ui";
import { useToast } from "@/store/toast";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { PERMS } from "@/lib/permissions";
import type { CategorySummary } from "@/api/competition/categories";
import { useCategories } from "../hooks";
import { categoryLabels, lockBadge, unlockBlocked } from "../model";
import { ApprovedListModal } from "./ApprovedListModal";
import { CategoryTiles } from "./CategoryTiles";
import { LockConfirmModal } from "./LockConfirmModal";

type LockFilter = "all" | "lock" | "open";

/** Nội dung chờ của màn Khóa danh sách khi đang đọc tham số URL: giữ tiêu đề, khối tải thay chỗ danh sách. */
export function LockViewFallback() {
  return (
    <>
      <PageHeader eyebrow="Tổ chức giải" title="Khóa danh sách" />
      <Card><LoadingState label="Đang tải danh sách nội dung…" /></Card>
    </>
  );
}

/** Khóa danh sách: khóa / mở khóa từng nội dung của giải đang chọn. `?target=<categoryId>` làm nổi nội dung mà màn khác yêu cầu khóa. */
export function LockView() {
  const ev = useCurrentEvent();
  const { event, eventId } = ev;
  const catsQ = useCategories(eventId);
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const targetId = useSearchParams().get("target");

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<LockFilter>("all");
  const [dialog, setDialog] = useState<{ kind: "lock" | "approved"; id: string } | null>(null);

  const cats = catsQ.data ?? [];
  const loading = catsQ.isPending;
  const failed = catsQ.isError;
  const retry = () => catsQ.refetch();

  const query = q.trim().toLowerCase();
  const rows = cats.filter(
    (c) => (!query || c.name.toLowerCase().includes(query) || c.code.toLowerCase().includes(query)) && (filter === "all" || (filter === "lock" ? c.isLocked : !c.isLocked)),
  );
  const page = usePagination(rows, 10, `${query}|${filter}`);
  const lockedCount = cats.filter((c) => c.isLocked).length;
  const openCount = cats.length - lockedCount;
  const target = targetId ? cats.find((c) => c.id === targetId) : undefined;
  const targetRow = useRef<HTMLTableRowElement>(null);
  const loaded = cats.length > 0;
  // Bring the requested category into view once the list has loaded; filtering afterwards never scrolls.
  useEffect(() => {
    if (targetId && loaded) targetRow.current?.scrollIntoView({ block: "center" });
  }, [targetId, loaded]);
  const emptyTitle = query
    ? `Không có nội dung khớp “${q.trim()}”${filter === "all" ? "" : filter === "lock" ? " trong mục Đã khóa" : " trong mục Đang mở"}`
    : filter === "lock"
      ? "Chưa có nội dung nào đã khóa"
      : "Không có nội dung nào đang mở";
  const clearFilters = () => {
    setQ("");
    setFilter("all");
  };
  const clearTarget = () => router.replace(pathname);
  const dialogCat = dialog && cats.find((c) => c.id === dialog.id);

  // Nội dung đã có sơ đồ (nháp hay công khai) thì BE không cho mở khóa: sơ đồ dựng từ danh sách đã khóa.
  const toggleButton = (c: CategorySummary, small?: boolean) => {
    const blocked = unlockBlocked(c);
    return (
      <Access perm={c.isLocked ? PERMS.CATEGORIES_UNLOCK : PERMS.CATEGORIES_LOCK} hide>
        <Button
          variant={c.isLocked ? "ghost" : "dark"}
          size={small ? "sm" : "md"}
          icon={c.isLocked ? "unlock" : "lockSm"}
          disabled={!!blocked}
          title={blocked ?? undefined}
          onClick={() => setDialog({ kind: "lock", id: c.id })}
        >
          {c.isLocked ? "Mở khóa" : "Khóa"}
        </Button>
      </Access>
    );
  };

  return (
    <Access perm={PERMS.CATEGORIES_LIST}>
      <PageHeader
        eyebrow={
          <>
            Tổ chức giải
            {event && (
              <>
                {" · "}
                <Scope>
                  Giải: <span>{event.name}</span>
                </Scope>
              </>
            )}
          </>
        }
        title="Khóa danh sách"
        subtitle="Khóa một nội dung để ngừng thêm hoặc sửa đăng ký vào nội dung đó cho đến khi BTC mở khóa. Cần khóa trước khi tạo sơ đồ."
        actions={
          event && !ev.isError && !loading && !failed && (
            <Button variant="ghost" icon="refresh" onClick={async () => {
              const result = await catsQ.refetch();
              if (result.isSuccess) toast(`Đã tải lại trạng thái khóa của ${result.data.length} nội dung.`);
            }}>
              Làm mới
            </Button>
          )
        }
      />
      <EventBoundary ev={ev}>
        {loading && (
          <Card>
            <LoadingState label="Đang tải danh sách nội dung…" />
          </Card>
        )}
        {!loading && failed && <ErrorState what="danh sách nội dung" onRetry={retry} />}
        {!loading && !failed && (
          <>
            <CategoryTiles
              tiles={cats.map((c) => ({ ...(c.isLocked ? { color: "var(--ink)" } : { color: "var(--redSolid)", ink: "var(--white)" }), title: `${c.name}${c.isLocked ? " · đã khóa" : " · đang mở"}`, label: c.kg ?? "D" }))}
              stats={[
                ["Tổng nội dung", cats.length, "ink"],
                ["Đã khóa", lockedCount, "green"],
                ["Đang mở", openCount, "red"],
                ["Hồ sơ đã duyệt", cats.reduce((n, c) => n + c.approved, 0), "ink"],
              ]}
              caption="Mỗi ô là một nội dung: ô sáng đã khóa, ô đỏ còn mở đăng ký"
            />
            {targetId && !target && cats.length > 0 && (
              <Alert tone="warn" action={<LinkButton onClick={clearTarget}>Bỏ qua</LinkButton>}>
                Không tìm thấy nội dung được yêu cầu khóa trong giải này. Nội dung có thể đã bị xóa.
              </Alert>
            )}
            {target && (
              <Card className="lk-target">
                <CardHeader title="Nội dung bạn cần khóa" actions={<LinkButton onClick={clearTarget}>Ẩn khung này</LinkButton>} />
                <CardBody className="row sb">
                  <div className="cat">
                    <span className="tagk lk-tag">{categoryLabels(target).kgLabel}</span>
                    <div>
                      <div className="t lk-name">{target.name}</div>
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
            <Tabs<LockFilter>
              value={filter}
              onChange={setFilter}
              items={[
                { value: "all", label: "Tất cả", count: cats.length },
                { value: "open", label: "Đang mở", count: openCount },
                { value: "lock", label: "Đã khóa", count: lockedCount },
              ]}
            />
            <FilterBar>
              <FilterItem label="Tìm kiếm" width="lg">
                <SearchInput aria-label="Tìm tên hoặc mã nội dung" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên hoặc mã nội dung" />
              </FilterItem>
            </FilterBar>
            <Card>
              {rows.length === 0 ? (
                cats.length === 0 ? (
                  <EmptyState title="Giải chưa có nội dung">
                    Tạo nội dung ở màn Hạng cân &amp; Nội dung rồi quay lại để khóa danh sách.
                    <Button variant="ghost" icon="chevron" href="/btc/weights">
                      Hạng cân &amp; Nội dung
                    </Button>
                  </EmptyState>
                ) : (
                  <EmptyState title={emptyTitle}>
                    <Button variant="ghost" onClick={clearFilters}>
                      Xóa bộ lọc
                    </Button>
                  </EmptyState>
                )
              ) : (
                <>
                  <CardHeader title="Danh sách nội dung" />
                  <Table minWidth={916}>
                    <thead>
                      <tr>
                        <th className="stt" scope="col">STT</th>
                        <th>Nội dung</th>
                        <th>Hình thức</th>
                        <th>Hạng cân</th>
                        <th className="r">Đã duyệt / tổng</th>
                        <th>Trạng thái</th>
                        <th className="r">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((c, i) => {
                        const l = categoryLabels(c);
                        const pct = c.maxParticipants ? Math.min(100, Math.round((c.approved / c.maxParticipants) * 100)) : 0;
                        return (
                          <tr key={c.id} ref={c.id === targetId ? targetRow : undefined} className={cn("hov lk-row", c.id === targetId && "is-target")}>
                            <td className="stt">{page.page * page.size + i + 1}</td>
                            <td className="lk-cell">
                              <b>{c.name}</b>
                              <small className="mono">
                                ID {c.id} · {c.code}
                              </small>
                            </td>
                            <td className="lk-cell">
                              <span>{l.typeLabel}</span>
                              <small>{l.formatLabel}</small>
                            </td>
                            <td>
                              <span className="tagk">{l.kgLabel}</span>
                            </td>
                            <td className="r">
                              <div className="lk-prog">
                                <span className="num">
                                  {c.approved}
                                  <small> / {c.total}</small>
                                </span>
                                {c.maxParticipants != null && <Progress value={pct} width={70} />}
                              </div>
                              <small className="ppl-sub">{c.maxParticipants == null ? "Không giới hạn" : `Sức chứa ${c.maxParticipants}`}</small>
                              {c.pending > 0 && <WarnChip icon={false}>{c.pending} chờ duyệt</WarnChip>}
                            </td>
                            <td>
                              <Badge tone={lockBadge(c).tone}>{lockBadge(c).label}</Badge>
                            </td>
                            <td>
                              <div className="acts lk-acts">
                                <Button variant="ghost" size="sm" icon="users" onClick={() => setDialog({ kind: "approved", id: c.id })}>
                                  Xem đã duyệt
                                </Button>
                                {c.isLocked && c.bracket === "none" && (
                                  <Access perm={PERMS.BRACKETS_SETUP} hide>
                                    <Button variant="ghost" size="sm" icon="chevron" href={`/btc/draw/${c.id}/config`}>
                                      Tạo sơ đồ
                                    </Button>
                                  </Access>
                                )}
                                {toggleButton(c, true)}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                  <CardFooter>
                    <span>Mở khóa cho phép sửa đăng ký lại. Nội dung đã có sơ đồ thì không mở khóa được, vì sơ đồ dựng từ danh sách đã khóa.</span>
                    <Pager p={page} always />
                  </CardFooter>
                </>
              )}
            </Card>
          </>
        )}
      </EventBoundary>
      {dialogCat && dialog.kind === "approved" && (
        <ApprovedListModal category={dialogCat} onClose={() => setDialog(null)} onToggleLock={() => setDialog({ kind: "lock", id: dialogCat.id })} />
      )}
      {dialogCat && dialog.kind === "lock" && (
        <LockConfirmModal category={dialogCat} onClose={() => setDialog(null)} onLocked={() => dialogCat.id === targetId && clearTarget()} />
      )}
    </Access>
  );
}
