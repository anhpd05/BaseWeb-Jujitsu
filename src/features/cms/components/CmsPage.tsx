"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Badge, Button, Card, CardFooter, EmptyState, Icon, IconButton, KpiStrip, PageHeader, Pager, SearchInput, SignatureBand, Stamp, type BadgeTone, type Pagination } from "@/components/ui";
import { cn } from "@/lib/cn";

/** The "CLB / LEGACY" stamp band every legacy CMS page without its own visual carries. */
export const LegacyBand = () => (
  <SignatureBand kind="stamp" visual={<Stamp value="CLB" label="LEGACY" />} stats={[["Phạm vi", "Chưa chốt"]]} caption="Màn CMS/PRO còn trong source — giữ để đối chiếu, chờ quyết định phạm vi (file 08)" />
);

/** One table cell of the CMS tables: avatar/thumbnail, main text, small text, badge. */
export type CmsCell = { t?: ReactNode; s?: ReactNode; badge?: { label: string; tone: BadgeTone }; av?: string; img?: boolean; mono?: boolean; num?: boolean };
export type CmsRow = {
  key: string | number;
  cells: (CmsCell | string)[];
  onClick?: () => void;
  onDelete?: () => void;
  /** Text button in the action column (instead of clicking the row). */
  action?: string;
  /** Extra line under the row. */
  expand?: ReactNode;
  onUp?: () => void;
  onDown?: () => void;
};

const cellOf = (c: CmsCell | string): CmsCell => (typeof c === "string" ? { t: c } : c);

function Cell({ cell }: { cell: CmsCell | string }) {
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

/** Generic CMS list: header, optional KPIs / tabs / filters, table with row click, delete and pager. */
export function CmsList({ kanji, eyebrow, title, subtitle, addLabel, onAdd, kpis, tabs, search, filters, cols, rows, empty, note, pager }: {
  kanji: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  addLabel?: string;
  onAdd?: () => void;
  kpis?: { label: string; value: ReactNode }[];
  tabs?: ReactNode;
  search?: { value: string; onChange: (v: string) => void; placeholder: string };
  filters?: ReactNode[];
  cols: string[];
  rows: CmsRow[];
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
          onAdd && (
            <Button variant="primary" icon="plus" onClick={onAdd}>
              {addLabel}
            </Button>
          )
        }
      />
      <LegacyBand />
      {kpis && <KpiStrip items={kpis.map((k) => ({ label: k.label, value: k.value as string | number }))} />}
      {tabs}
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

function RowFragment({ row: r, colSpan }: { row: CmsRow; colSpan: number }) {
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

export type CmsTable = { title: string; cols: string[]; rows: CmsRow[]; empty?: boolean; reorder?: boolean; filterTabs?: ReactNode; note?: string };

/** Generic CMS detail: back link, actions, optional transitions, key/value sections and tables. */
export function CmsDetail({ backLabel, onBack, kanji, eyebrow, title, actions, transitions, sections, tables }: {
  backLabel: string;
  onBack: () => void;
  kanji: string;
  eyebrow: string;
  title: string;
  actions?: { label: string; onClick: () => void }[];
  transitions?: { label: string; onClick: () => void }[];
  sections: { title: string; items: [string, ReactNode][] }[];
  tables?: CmsTable[];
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
      {transitions && transitions.length > 0 && (
        <Card>
          <div className="card-b row">
            <span className="lbl">Chuyển trạng thái hợp lệ</span>
            {transitions.map((t) => (
              <Button key={t.label} variant="dark" size="sm" onClick={t.onClick}>
                {t.label}
              </Button>
            ))}
          </div>
        </Card>
      )}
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
            {t.reorder && <span className="badge b-line">Sắp xếp bằng ↑↓ (source dùng kéo-thả)</span>}
          </div>
          {t.filterTabs && <div style={{ padding: "0 16px" }}>{t.filterTabs}</div>}
          {t.empty ? (
            <EmptyState title="Chưa có dữ liệu" />
          ) : (
            <div className="tw">
              <table className="tbl" style={{ minWidth: 720 }}>
                <thead>
                  <tr>
                    {t.reorder && <th />}
                    {t.cols.map((c, i) => (
                      <th key={i}>{c}</th>
                    ))}
                    <th className="r" />
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((r) => (
                    <tr key={r.key} className={cn(r.onClick && "click")} onClick={r.onClick}>
                      {t.reorder && (
                        <td onClick={(e) => e.stopPropagation()} style={{ width: 70 }}>
                          <IconButton icon="up" label="Lên" size={26} onClick={r.onUp} />
                          <IconButton icon="down" label="Xuống" size={26} onClick={r.onDown} />
                        </td>
                      )}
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
