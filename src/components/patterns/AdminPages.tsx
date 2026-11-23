"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Select,
  CardFooter,
  EmptyState,
  Icon,
  IconButton,
  PageHeader,
  Pager,
  SearchInput,
  SignatureBand,
  type BadgeTone,
  type Pagination,
} from "@/components/ui";
import { cn } from "@/lib/cn";

/** The "CMS" stamp band every CMS page without its own visual carries: the data is sample data, not wired to commerce/identity yet. */
export const LegacyBand = () => <SignatureBand kind="stamp" stats={[["Nguồn dữ liệu", "Dữ liệu mẫu", "amber"]]} caption="Dữ liệu mẫu — chưa nối commerce/identity" />;

/** One table cell of the CMS tables: avatar/thumbnail, main text, small text, badge. */
export type AdminCell = {
  t?: ReactNode;
  s?: ReactNode;
  badge?: { label: string; tone: BadgeTone };
  av?: string;
  img?: boolean;
  mono?: boolean;
  num?: boolean;
};
export type AdminRow = {
  key: string | number;
  cells: (AdminCell | string)[];
  onClick?: () => void;
  onDelete?: () => void;
  /** Text button in the action column (instead of clicking the row). */
  action?: string;
  /** Extra line under the row. */
  expand?: ReactNode;
};

const cellOf = (c: AdminCell | string): AdminCell => (typeof c === "string" ? { t: c } : c);

function Cell({ cell }: { cell: AdminCell | string }) {
  const c = cellOf(cell);
  return (
    <td>
      <div className="cc">
        {c.av && <span className="av">{c.av}</span>}
        {c.img && <span className="thumb sm" />}
        <div style={{ minWidth: 0 }}>
          <div className={c.num ? "num" : c.mono ? "mono" : ""}>{c.t}</div>
          {c.s != null && c.s !== "" && <div className="cs">{c.s}</div>}
          {c.badge && <Badge tone={c.badge.tone}>{c.badge.label}</Badge>}
        </div>
      </div>
    </td>
  );
}

/** Generic admin list: header, optional KPIs / tabs / filters, table with row click, delete and pager. */
export function AdminList({
  kanji,
  eyebrow,
  title,
  subtitle,
  addLabel,
  onAdd,
  actions,
  kpis,
  tabs,
  search,
  filters,
  cols,
  rows,
  empty,
  note,
  pager,
}: {
  kanji: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  addLabel?: string;
  onAdd?: () => void;
  /** Extra header buttons (export…), before the add button. */
  actions?: ReactNode;
  kpis?: { label: string; value: ReactNode }[];
  tabs?: ReactNode;
  search?: {
    value: string;
    onChange: (v: string) => void;
    placeholder: string;
  };
  filters?: ReactNode[];
  cols: string[];
  rows: AdminRow[];
  empty: boolean;
  note?: string;
  pager?: Pagination;
}) {
  return (
    <>
      <PageHeader
        tag={kanji}
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={
          (actions || onAdd) && (
            <>
              {actions}
              {onAdd && (
                <Button variant="primary" icon="plus" onClick={onAdd}>
                  {addLabel}
                </Button>
              )}
            </>
          )
        }
      />
      {kpis ? <SignatureBand kind="stats" stats={kpis.map((k) => [k.label, k.value])} caption="Dữ liệu mẫu — chưa nối commerce/identity" /> : <LegacyBand />}
      <div className="toolbar">
        {tabs ?? <span />}
        <div className="filters">
        {search && (
          <div style={{ width: "min(300px,100%)" }}>
            <SearchInput value={search.value} onChange={(e) => search.onChange(e.target.value)} placeholder={search.placeholder} />
          </div>
        )}
        {filters?.map((f, i) => (
          <div key={i} style={{ width: "min(190px,100%)" }}>
            {f}
          </div>
        ))}
        </div>
      </div>
      <Card>
        {empty ? (
          <EmptyState title="Không có dữ liệu phù hợp">Đổi từ khóa hoặc bộ lọc.</EmptyState>
        ) : (
          <div className="tw">
            <table className="tbl" style={{ minWidth: 820 }}>
              <thead>
                <tr>
                  {cols.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                  <th className="r" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <RowFragment key={r.key} row={r} colSpan={cols.length + 1} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        <CardFooter>
          <span>{note}</span>
          {pager && <Pager p={pager} />}
        </CardFooter>
      </Card>
    </>
  );
}

function RowFragment({ row: r, colSpan }: { row: AdminRow; colSpan: number }) {
  return (
    <>
      <tr className={r.onClick && !r.action ? "click" : ""} onClick={r.action ? undefined : r.onClick}>
        {r.cells.map((c, i) => (
          <Cell key={i} cell={c} />
        ))}
        <td className="r" onClick={(e) => e.stopPropagation()}>
          <div className="row" style={{ justifyContent: "flex-end", flexWrap: "nowrap", gap: 4 }}>
            {r.action && (
              <Button variant="ghost" size="sm" onClick={r.onClick}>
                {r.action}
              </Button>
            )}
            {r.onDelete && <IconButton icon="trash" label="Xóa" onClick={r.onDelete} />}
          </div>
        </td>
      </tr>
      {r.expand && (
        <tr className="exp">
          <td colSpan={colSpan}>{r.expand}</td>
        </tr>
      )}
    </>
  );
}

export type AdminTable = {
  title: string;
  cols: string[];
  rows: AdminRow[];
  empty?: boolean;
  filterTabs?: ReactNode;
  note?: string;
};

/** Generic admin detail: back link, actions, key/value sections and tables. */
export function AdminDetail({
  backLabel,
  onBack,
  kanji,
  eyebrow,
  title,
  actions,
  sections,
  tables,
}: {
  backLabel: string;
  onBack: () => void;
  kanji: string;
  eyebrow: string;
  title: string;
  actions?: { label: string; onClick: () => void }[];
  sections: { title: string; items: [string, ReactNode][] }[];
  tables?: AdminTable[];
}) {
  return (
    <>
      <button type="button" className="back" onClick={onBack}>
        <Icon name="back" /> {backLabel}
      </button>
      <PageHeader
        tag={kanji}
        eyebrow={eyebrow}
        title={title}
        actions={actions?.map((a) => (
          <Button key={a.label} variant="ghost" onClick={a.onClick}>
            {a.label}
          </Button>
        ))}
      />
      <LegacyBand />
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))" }}>
        {sections.map((s) => (
          <Card key={s.title}>
            <div className="card-h">
              <span className="h3">{s.title}</span>
            </div>
            <div className="card-b">
              <dl className="kv">
                {s.items.map(([k, v]) => (
                  <div key={k} style={{ display: "contents" }}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Card>
        ))}
      </div>
      {tables?.map((t) => (
        <Card key={t.title}>
          <div className="card-h">
            <span className="h3">{t.title}</span>
          </div>
          {t.filterTabs && <div style={{ padding: "0 16px" }}>{t.filterTabs}</div>}
          {t.empty ? (
            <EmptyState title="Chưa có dữ liệu" />
          ) : (
            <div className="tw">
              <table className="tbl" style={{ minWidth: 720 }}>
                <thead>
                  <tr>
                    {t.cols.map((c, i) => (
                      <th key={i}>{c}</th>
                    ))}
                    <th className="r" />
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((r) => (
                    <tr key={r.key} className={cn(r.onClick && "click")} onClick={r.onClick}>
                      {r.cells.map((c, i) => (
                        <Cell key={i} cell={c} />
                      ))}
                      <td className="r" onClick={(e) => e.stopPropagation()}>
                        {r.onDelete && <IconButton icon="trash" label="Xóa" onClick={r.onDelete} />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {t.note && (
            <CardFooter>
              <span>{t.note}</span>
            </CardFooter>
          )}
        </Card>
      ))}
    </>
  );
}

export function useCmsRouter() {
  return useRouter();
}

/** Compact select used in the filter row of admin lists. */
export const filterSelect = (value: string, set: (v: string) => void, options: [string, string][]) => (
  <Select value={value} onChange={(e) => set(e.target.value)} options={options.map(([v, l]) => ({ value: v, label: l }))} />
);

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

/** CMS · Video */
