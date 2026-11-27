"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, Icon, PageHeader, SearchInput, type BadgeTone } from "@/components/ui";
import { CategoryTiles } from "@/features/competition/categories";
import { cn } from "@/lib/cn";
import { pad2 } from "@/lib/format";
import { screenUrl, type Role } from "@/lib/navigation";
import { OPEN_DECISIONS, SITEMAP, type SitemapRole } from "../sitemap-data";

const tone = (st: string): BadgeTone => (st.startsWith("Có") ? (st.includes("MMA") ? "pending" : "ok") : st.startsWith("Legacy") || st.startsWith("Bỏ") ? "outline" : "red");

/** Hand-off sitemap: source routes ↔ screens, with open business decisions. Rows open the matching screen. */
export function SitemapView({ role }: { role: Role }) {
  const router = useRouter();
  const [tab, setTab] = useState<SitemapRole | "all">("all");
  const [q, setQ] = useState("");
  const counts = new Map<SitemapRole, number>();
  SITEMAP.forEach((r) => counts.set(r[1], (counts.get(r[1]) ?? 0) + 1));
  const rows = SITEMAP.filter((r) => (tab === "all" || r[1] === tab) && (!q || r[0].includes(q.toLowerCase())));

  return (
    <>
      <PageHeader
        tag="SƠ ĐỒ"
        eyebrow="Tài liệu bàn giao · file 09 & 10"
        title="Sitemap & quyết định"
        subtitle={`${SITEMAP.filter((r) => !r[0].startsWith("(")).length} route trong source cũ, kèm màn mới “(mới)” và màn chưa dựng “(chưa có)”. Bấm một dòng để mở đúng màn.`}
      />
      <CategoryTiles
        tiles={SITEMAP.map((r) => ({ color: r[3].startsWith("Có") ? "var(--ink)" : r[3].startsWith("Legacy") || r[3].startsWith("Bỏ") ? "var(--ghost)" : "var(--red)", title: r[0], label: "" }))}
        stats={[
          ["Route trong source", SITEMAP.filter((r) => !r[0].startsWith("(")).length],
          ["Có màn tương ứng", SITEMAP.filter((r) => r[2]).length],
          ["Quyết định chưa chốt", OPEN_DECISIONS.length],
        ]}
        caption="Mỗi ô là một route — đen: có, xám: đã bỏ theo phạm vi mới, đỏ: mock/redirect/chưa dựng"
      />
      <div className="split" style={{ gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)" }}>
        <div className="stack">
          <div className="row sb">
            <div className="tabs" style={{ border: 0 }}>
              {(["all", ...counts.keys()] as (SitemapRole | "all")[]).map((k) => (
                <button key={k} type="button" className={cn("tab", tab === k && "on")} onClick={() => setTab(k)}>
                  {k === "all" ? "Tất cả" : k}
                  <span className="n">{k === "all" ? SITEMAP.length : counts.get(k)}</span>
                </button>
              ))}
            </div>
            <div style={{ width: 220 }}>
              <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="/btc/…" />
            </div>
          </div>
          <Card>
            <div className="tw">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Vai</th>
                    <th>Trạng thái</th>
                    <th />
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
                        <Badge tone={tone(st)}>{st}</Badge>
                      </td>
                      <td className="r">
                        {screen && screen !== "login" && (
                          <Button variant="ghost" size="sm" onClick={() => router.push(screenUrl(r === "PUBLIC" || r === "SYS" ? role : (r.toLowerCase() as Role), screen))}>
                            {"Mở màn "}
                            <Icon name="chevron" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        <Card style={{ alignSelf: "start" }}>
          <div className="card-h">
            <div className="h2">Chưa chốt nghiệp vụ</div>
            <Badge tone="red">Không bịa luật</Badge>
          </div>
          {OPEN_DECISIONS.map(([k, v], i) => (
            <div key={k} className="lrow" style={{ alignItems: "flex-start" }}>
              <span style={{ fontFamily: "var(--f-display)", fontSize: 16, color: "var(--redTx)", width: 30, fontWeight: 700 }}>{pad2(i + 1)}</span>
              <div className="grow">
                <b>{k}</b>
                <div style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.45 }}>{v}</div>
              </div>
            </div>
          ))}
          <div className="card-f">Phần engine Jujitsu trong prototype đều gắn nhãn “chưa chốt luật”.</div>
        </Card>
      </div>
    </>
  );
}
