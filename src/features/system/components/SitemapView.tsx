"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, FilterBar, FilterItem, Icon, PageHeader, SearchInput, SignatureBand, Table, Tabs, type BadgeTone, type TabItem } from "@/components/ui";
import { pad2 } from "@/lib/format";
import { screenUrl, type Role } from "@/lib/navigation";
import { OPEN_DECISIONS, SITEMAP, type SitemapRole } from "../sitemap-data";

type Kind = "ok" | "pending" | "off" | "todo";

/** One classification drives both the status badge and the "chưa dựng" count. */
const kindOf = (st: string): Kind => (st.startsWith("Có") ? (st.includes("MMA") ? "pending" : "ok") : /^(Legacy|Bỏ)/.test(st) ? "off" : "todo");
const BADGE: Record<Kind, BadgeTone> = { ok: "ok", pending: "pending", off: "outline", todo: "red" };

const PROD_ROUTES = SITEMAP.filter((r) => !r[0].startsWith("(")).length;
const BUILT = SITEMAP.filter((r) => r[2]).length;
const TODO = SITEMAP.filter((r) => kindOf(r[3]) === "todo").length;
const ROLE_COUNTS = SITEMAP.reduce((m, r) => m.set(r[1], (m.get(r[1]) ?? 0) + 1), new Map<SitemapRole, number>());
const TABS: TabItem<SitemapRole | "all">[] = [
  { value: "all", label: "Tất cả", count: SITEMAP.length },
  ...[...ROLE_COUNTS].map(([value, count]) => ({ value, label: value, count })),
];

/** Hand-off sitemap: source routes ↔ screens, with open business decisions. The button at the end of a row opens the matching screen. */
export function SitemapView({ role }: { role: Role }) {
  const router = useRouter();
  const [tab, setTab] = useState<SitemapRole | "all">("all");
  const [q, setQ] = useState("");
  const kw = q.trim().toLowerCase();
  const rows = SITEMAP.filter((r) => (tab === "all" || r[1] === tab) && (!kw || r[0].toLowerCase().includes(kw)));
  const reset = () => {
    setQ("");
    setTab("all");
  };

  return (
    <>
      <PageHeader
        tag="SƠ ĐỒ"
        eyebrow="Tài liệu bàn giao"
        title="Sitemap & quyết định"
        subtitle={`${PROD_ROUTES} route trong source cũ, kèm màn mới “(mới)” và màn chưa dựng “(chưa có)”. Bấm “Mở màn” ở cuối dòng để mở đúng màn.`}
      />
      <SignatureBand
        kind="stamp"
        stats={[
          ["Route trong source", PROD_ROUTES, "ink"],
          ["Có màn tương ứng", BUILT, "green"],
          ["Mock / chưa dựng", TODO, "red"],
          ["Quyết định chưa chốt", OPEN_DECISIONS.length, "amber"],
        ]}
      />
      <div className="split sm-split">
        <div className="stack">
          <Tabs items={TABS} value={tab} onChange={setTab} />
          <FilterBar>
            <FilterItem label="Tìm route" width="lg">
              <SearchInput aria-label="Tìm route" value={q} onChange={(e) => setQ(e.target.value)} placeholder="/btc/…" />
            </FilterItem>
            {q && (
              <FilterItem width="auto">
                <Button variant="ghost" size="sm" onClick={() => setQ("")}>
                  Xóa tìm
                </Button>
              </FilterItem>
            )}
          </FilterBar>
          <Card>
            {rows.length === 0 ? (
              <EmptyState title={kw ? `Không có route khớp “${q.trim()}”${tab !== "all" ? ` trong nhóm ${tab}` : ""}` : `Không có route nào trong nhóm ${tab}`}>
                Đổi từ khóa hoặc nhóm vai trò.
                <div className="sm-empty-act">
                  <Button variant="ghost" onClick={reset}>
                    Xóa tìm kiếm
                  </Button>
                </div>
              </EmptyState>
            ) : (
              <Table minWidth={560}>
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Vai</th>
                    <th>Trạng thái</th>
                    <th>
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([route, r, screen, st]) => (
                    <tr key={route} className="hov">
                      <td className="mono">{route}</td>
                      <td>
                        <span className="tag">{r}</span>
                      </td>
                      <td>
                        <Badge tone={BADGE[kindOf(st)]}>{st}</Badge>
                      </td>
                      <td className="r">
                        {screen && screen !== "login" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Mở màn ${route}`}
                            onClick={() => router.push(screenUrl(r === "PUBLIC" || r === "SYS" ? role : (r.toLowerCase() as Role), screen))}
                          >
                            {"Mở màn "}
                            <Icon name="chevron" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
        <Card className="sm-aside">
          <CardHeader title="Chưa chốt nghiệp vụ" actions={<Badge tone="red">{OPEN_DECISIONS.length} mục</Badge>} />
          {OPEN_DECISIONS.map(([k, v], i) => (
            <div key={k} className="lrow sm-dec">
              <b>{pad2(i + 1)}</b>
              <div className="grow">
                <strong>{k}</strong>
                <p>{v}</p>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
