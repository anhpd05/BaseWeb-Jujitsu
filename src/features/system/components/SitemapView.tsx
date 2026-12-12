"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, FilterBar, FilterItem, IconButton, PageHeader, SearchInput, Table, Tabs, Tr } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { pad2 } from "@/lib/format";
import { areaAllows, OPEN_HEADJUDGE_SCREENS, ROLE_INFO, type Role } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { OPEN_DECISIONS, SITEMAP, type SitemapArea } from "../sitemap-data";

const AREAS = ["btc", "admin", "headjudge", "judge", "public"] as const;
const AREA_LABEL: Record<SitemapArea, string> = { btc: ROLE_INFO.btc.label, admin: ROLE_INFO.admin.label, headjudge: ROLE_INFO.headjudge.label, judge: ROLE_INFO.judge.label, public: "Công khai" };

/** Danh mục màn hình VIMMA mà tài khoản có thể mở, tìm theo tên hoặc nhóm sử dụng. */
export function SitemapView({ role }: { role: Role }) {
  const { user } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<SitemapArea | "all">("all");
  const [q, setQ] = useState("");
  const kw = q.trim().toLowerCase();
  const entries = SITEMAP.filter(({ area, href, perm }) =>
    (area === "public" || areaAllows(area, user?.roles ?? []) || (area === "headjudge" && OPEN_HEADJUDGE_SCREENS.some((screen) => href === `/headjudge/${screen}`))) &&
    (!perm || hasPermission(user, perm)),
  );
  const counts = new Map<SitemapArea, number>();
  for (const { area } of entries) counts.set(area, (counts.get(area) ?? 0) + 1);
  const rows = entries.filter(({ area, title, group }) => (tab === "all" || area === tab) && (!kw || `${title} ${group}`.toLowerCase().includes(kw)));
  const reset = () => {
    setQ("");
    setTab("all");
  };

  return (
    <>
      <PageHeader
        eyebrow={role === "admin" ? "Hệ thống · VIMMA" : "Tài liệu · VIMMA"}
        title="Sitemap"
        subtitle="Tìm và mở nhanh các trang của VIMMA theo công việc của bạn."
      />
      <Tabs<SitemapArea | "all"> value={tab} onChange={setTab} items={[
        { value: "all", label: "Tất cả", count: entries.length },
        ...AREAS.flatMap((area) => counts.has(area) ? [{ value: area, label: AREA_LABEL[area], count: counts.get(area) }] : []),
      ]} />
      <FilterBar>
        <FilterItem label="Tìm trang" width="lg">
          <SearchInput aria-label="Tìm trang" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên trang hoặc nhóm chức năng" />
        </FilterItem>
        {(q || tab !== "all") && (
          <FilterItem width="auto">
            <Button variant="ghost" icon="x" onClick={reset}>Xóa bộ lọc</Button>
          </FilterItem>
        )}
      </FilterBar>
      <Card>
        <CardHeader title="Danh sách trang" count={rows.length} />
        {rows.length === 0 ? (
          <EmptyState title={kw ? `Không có trang khớp “${q.trim()}”` : "Không có trang trong nhóm này"}>
            <Button onClick={reset}>Xóa bộ lọc</Button>
          </EmptyState>
        ) : (
          <Table minWidth={520} className="sm-table">
            <thead>
              <tr>
                <th>Trang</th>
                <th>Khu vực</th>
                <th className="r">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ area, title, group, href }) => (
                <Tr key={href} hover>
                  <td><b>{title}</b><small>{group}</small></td>
                  <td><Badge tone={area === "public" ? "teal" : "outline"}>{AREA_LABEL[area]}</Badge></td>
                  <td className="r"><IconButton icon="external" label={`Mở ${title}`} onClick={() => router.push(href)} /></td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <Card>
        <CardHeader title="Chưa chốt nghiệp vụ" actions={<Badge tone="red">{OPEN_DECISIONS.length} mục</Badge>} />
        {OPEN_DECISIONS.map(([name, note], i) => (
          <div key={name} className="lrow sm-dec">
            <b>{pad2(i + 1)}</b>
            <div className="grow">
              <strong>{name}</strong>
              <p>{note}</p>
            </div>
          </div>
        ))}
      </Card>
    </>
  );
}
