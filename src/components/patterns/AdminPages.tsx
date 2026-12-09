"use client";

import type { KeyboardEvent, ReactNode } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardFooter,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  FilterItem,
  IconButton,
  KeyValue,
  PageHeader,
  Pager,
  SearchInput,
  Select,
  SignatureBand,
  Table,
  usePagination,
  type BadgeTone,
  type Stat,
} from "@/components/ui";
import { cn } from "@/lib/cn";

/** One table cell: main text, small lines under it (each its own block), badges. */
export type AdminCell = {
  t?: ReactNode;
  /** Small grey line(s) under the main text; an array gives one block per entry. */
  s?: ReactNode | ReactNode[];
  badge?: { label: string; tone: BadgeTone } | { label: string; tone: BadgeTone }[];
  mono?: boolean;
  /** Big display number. */
  num?: boolean;
};
/** Column header; `r` right-aligns the whole column (numbers, money, dates). */
export type AdminCol = string | { label: string; r?: boolean };
export type AdminRow = {
  key: string | number;
  cells: (AdminCell | string)[];
  /** Click / Enter on the row. */
  onClick?: () => void;
  onDelete?: () => void;
  /** Class của <tr> (vd. `is-attn` làm nổi hàng cần xử lý). */
  className?: string;
  /** Nội dung thẻ khi danh sách ở chế độ lưới (`grid`). */
  card?: ReactNode;
  /** Accessible name of the delete button, e.g. `Xóa video “Tên”`. */
  deleteLabel?: string;
};

const colOf = (c: AdminCol) => (typeof c === "string" ? { label: c, r: false } : { label: c.label, r: !!c.r });

function Cell({ cell, right }: { cell: AdminCell | string; right: boolean }) {
  const c = typeof cell === "string" ? { t: cell } : cell;
  const subs = c.s == null || c.s === "" ? [] : Array.isArray(c.s) ? c.s : [c.s];
  const badges = !c.badge ? [] : Array.isArray(c.badge) ? c.badge : [c.badge];
  return (
    <td className={right ? "r" : undefined}>
      {c.t != null && c.t !== "" && <div className={cn("adm-t", c.mono && "mono", c.num && "num")}>{c.t}</div>}
      {subs.map((x, i) => (
        <small key={i} className="adm-s">
          {x}
        </small>
      ))}
      {badges.length > 0 && (
        <div className="adm-b">
          {badges.map((b) => (
            <Badge key={b.label} tone={b.tone}>
              {b.label}
            </Badge>
          ))}
        </div>
      )}
    </td>
  );
}

const onRowKey = (e: KeyboardEvent, run: () => void) => {
  if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    run();
  }
};

/** Table of the admin pages: clickable rows (mouse + Enter/Space), right-aligned columns, optional delete column. */
function DataTable({ cols, rows, minWidth, className }: { cols: AdminCol[]; rows: AdminRow[]; minWidth: number; className?: string }) {
  const heads = cols.map(colOf);
  const hasActions = rows.some((r) => r.onDelete);
  return (
    <Table minWidth={minWidth} className={cn("adm-tbl", className)}>
      <thead>
        <tr>
          {heads.map((h) => (
            <th key={h.label} className={h.r ? "r" : undefined}>
              {h.label}
            </th>
          ))}
          {hasActions && (
            <th className="r">
              <span className="sr-only">Thao tác</span>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={r.key}
            className={cn("hov", r.onClick && "clk", r.className)}
            tabIndex={r.onClick ? 0 : undefined}
            onClick={r.onClick}
            onKeyDown={r.onClick ? (e) => onRowKey(e, r.onClick!) : undefined}
          >
            {r.cells.map((c, i) => (
              <Cell key={i} cell={c} right={!!heads[i]?.r} />
            ))}
            {hasActions && (
              <td className="r" onClick={(e) => e.stopPropagation()}>
                {r.onDelete && <IconButton icon="trash" tone="red" label={r.deleteLabel ?? "Xóa"} onClick={r.onDelete} />}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export type AdminFilter = {
  label: string;
  value: string;
  set: (v: string) => void;
  /** [value, label]; the first option is "no filter". */
  options: [string, string][];
};

/** Lưới thẻ thay cho bảng: mỗi thẻ bấm/Enter như một dòng. */
function CardGrid({ rows }: { rows: AdminRow[] }) {
  return (
    <ul className="sh-grid">
      {rows.map((r) => (
        <li key={r.key} className={cn("sh-card", r.onClick && "clk")} tabIndex={r.onClick ? 0 : undefined} onClick={r.onClick} onKeyDown={r.onClick ? (e) => onRowKey(e, r.onClick!) : undefined}>
          {r.card}
        </li>
      ))}
    </ul>
  );
}

/** Generic admin list: header → stats band → tabs / filters → table card with pager. */
export function AdminList({
  eyebrow,
  title,
  subtitle,
  addLabel,
  onAdd,
  actions,
  stats,
  bandKind = "stats",
  tabs,
  search,
  filters,
  filtered,
  onReset,
  cols,
  rows,
  emptyTitle,
  emptyHint,
  loading,
  error,
  onRetry,
  pageSize = 10,
  resetKey,
  minWidth = 900,
  grid,
  tableClass,
  extra,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  addLabel?: string;
  onAdd?: () => void;
  /** Extra header buttons (export…), before the add button. */
  actions?: ReactNode;
  /** Up to 4 cells, all counted over the same scope. */
  stats?: Stat[];
  /** `"money"` shrinks the numbers so amounts fit a phone-width cell. */
  bandKind?: "stats" | "money";
  tabs?: ReactNode;
  search?: { value: string; onChange: (v: string) => void; label?: string; placeholder: string };
  filters?: AdminFilter[];
  /** Any tab / search / filter is active: an empty table then reads "no match" with a clear button. */
  filtered: boolean;
  onReset: () => void;
  cols: AdminCol[];
  rows: AdminRow[];
  /** Shown when there is nothing at all (no filter active). */
  emptyTitle: string;
  emptyHint?: string;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  pageSize?: number;
  /** Page goes back to 1 when this changes (the filter values). */
  resetKey?: unknown;
  minWidth?: number;
  /** Hiện lưới thẻ (`row.card`) thay cho bảng. */
  grid?: boolean;
  /** Class thêm cho <table> (khoảng cách dòng, kiểu riêng của màn). */
  tableClass?: string;
  /** Khối thêm dưới dải số liệu (biểu đồ nhỏ…); ẩn khi đang tải hoặc lỗi. */
  extra?: ReactNode;
}) {
  const page = usePagination(rows, pageSize, resetKey);
  const showBar = !!(tabs || search || filters?.length);
  const bar = (search || filters?.length) && (
    <FilterBar>
      {search && (
        <FilterItem label={search.label ?? "Tìm kiếm"} width="lg">
          <SearchInput value={search.value} onChange={(e) => search.onChange(e.target.value)} placeholder={search.placeholder} aria-label={search.label ?? "Tìm kiếm"} />
        </FilterItem>
      )}
      {filters?.map((f) => (
        <FilterItem key={f.label} label={f.label}>
          <Select aria-label={f.label} value={f.value} onChange={(e) => f.set(e.target.value)} options={f.options.map(([value, label]) => ({ value, label }))} />
        </FilterItem>
      ))}
    </FilterBar>
  );
  const query = search?.value.trim();

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={
          (actions || onAdd) && (
            <>
              {actions}
              {onAdd && (
                <Button variant="primary" size="lg" icon="plus" onClick={onAdd}>
                  {addLabel}
                </Button>
              )}
            </>
          )
        }
      />
      {stats && !loading && !error && <SignatureBand kind={bandKind} stats={stats} />}
      {extra && !loading && !error && extra}
      {showBar && (tabs ? <div className="adm-bar">{tabs}{bar}</div> : bar)}
      {error ? (
        <Alert
          tone="err"
          action={
            <Button size="sm" onClick={onRetry}>
              Thử lại
            </Button>
          }
        >
          Không tải được dữ liệu. Kiểm tra kết nối rồi thử lại.
        </Alert>
      ) : (
        <Card>
          {loading ? (
            <div className="sh-skel" role="status">
              <span className="sr-only">Đang tải…</span>
              {Array.from({ length: 6 }, (_, i) => (
                <i key={i} aria-hidden />
              ))}
            </div>
          ) : rows.length === 0 ? (
            filtered ? (
              <EmptyState title="Không có kết quả">
                {query ? `Không có mục nào khớp “${query}”${filters?.some((f) => f.value !== f.options[0][0]) ? " và bộ lọc đang chọn" : ""}.` : "Không có mục nào khớp bộ lọc đang chọn."}
                <Button size="sm" onClick={onReset}>
                  Xóa bộ lọc
                </Button>
              </EmptyState>
            ) : (
              <EmptyState title={emptyTitle}>
                {emptyHint}
                {onAdd && (
                  <Button icon="plus" onClick={onAdd}>
                    {addLabel}
                  </Button>
                )}
              </EmptyState>
            )
          ) : (
            <>
              {grid ? <CardGrid rows={page.rows} /> : <DataTable cols={cols} rows={page.rows} minWidth={minWidth} className={tableClass} />}
              <CardFooter className="adm-foot">
                <Pager p={page} always />
              </CardFooter>
            </>
          )}
        </Card>
      )}
    </>
  );
}

export type AdminTable = {
  title: string;
  cols: AdminCol[];
  rows: AdminRow[];
  filterTabs?: ReactNode;
  /** Text when `rows` is empty; the action sits under it. */
  emptyText?: string;
  emptyAction?: { label: string; onClick: () => void };
  minWidth?: number;
};

/** Generic admin detail: back link, actions, optional stats band, key/value sections and tables. */
export function AdminDetail({
  backLabel,
  onBack,
  eyebrow,
  title,
  actions,
  stats,
  bandKind = "stats",
  sections,
  tables,
}: {
  backLabel: string;
  onBack: () => void;
  eyebrow: string;
  title: string;
  /** At most one `primary` (the main edit action). */
  actions?: { label: string; onClick: () => void; primary?: boolean }[];
  stats?: Stat[];
  bandKind?: "stats" | "money";
  sections: { title: string; items: [string, ReactNode][] }[];
  tables?: AdminTable[];
}) {
  return (
    <>
      <PageHeader
        back={{ label: backLabel, onClick: onBack }}
        eyebrow={eyebrow}
        title={title}
        actions={actions?.map((a) => (
          <Button key={a.label} variant={a.primary ? "primary" : "ghost"} onClick={a.onClick}>
            {a.label}
          </Button>
        ))}
      />
      {stats && <SignatureBand kind={bandKind} stats={stats} />}
      <div className="adm-sections">
        {sections.map((s) => (
          <Card key={s.title}>
            <div className="card-h">
              <span className="h3">{s.title}</span>
            </div>
            <div className="card-b">
              <KeyValue items={s.items} />
            </div>
          </Card>
        ))}
      </div>
      {tables?.map((t) => (
        <Card key={t.title}>
          <div className="card-h">
            <span className="h3">{t.title}</span>
          </div>
          {t.filterTabs && <div className="adm-tabs">{t.filterTabs}</div>}
          {t.rows.length === 0 ? (
            <EmptyState title={t.emptyText ?? "Chưa có dữ liệu"}>
              {t.emptyAction && (
                <Button size="sm" onClick={t.emptyAction.onClick}>
                  {t.emptyAction.label}
                </Button>
              )}
            </EmptyState>
          ) : (
            <DataTable cols={t.cols} rows={t.rows} minWidth={t.minWidth ?? 720} />
          )}
        </Card>
      ))}
    </>
  );
}

/** Detail page that could not load: keeps the header and the way back, with a retry. */
export function AdminDetailError({ backLabel, onBack, eyebrow, title, onRetry }: { backLabel: string; onBack: () => void; eyebrow: string; title: string; onRetry: () => void }) {
  return (
    <>
      <PageHeader back={{ label: backLabel, onClick: onBack }} eyebrow={eyebrow} title={title} />
      <Alert
        tone="err"
        action={
          <Button size="sm" onClick={onRetry}>
            Thử lại
          </Button>
        }
      >
        Không tải được dữ liệu. Kiểm tra kết nối rồi thử lại.
      </Alert>
    </>
  );
}

export type ConfirmAction = {
  title: string;
  eyebrow: string;
  body: string;
  ok: string;
  run: () => void;
};

/** Danger confirmation driven by a `ConfirmAction` (null = closed). */
export function ConfirmActionDialog({ c, onClose }: { c: ConfirmAction | null; onClose: () => void }) {
  if (!c) return null;
  return (
    <ConfirmDialog
      title={c.title}
      eyebrow={c.eyebrow}
      danger
      confirmLabel={c.ok}
      body={[c.body]}
      onClose={onClose}
      onConfirm={() => {
        c.run();
        onClose();
      }}
    />
  );
}
