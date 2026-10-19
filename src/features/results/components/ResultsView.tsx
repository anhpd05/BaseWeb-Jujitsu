"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, EmptyState, PageHeader, Select, SignatureBand, Tabs, useToast } from "@/components/ui";
import { MedalAdjustDialog } from "@/features/brackets";
import { useCategories, useDisciplines } from "@/features/categories";
import { EventStatusBadge, useCurrentEvent } from "@/features/events";
import { cn } from "@/lib/cn";
import { genderLabel } from "@/lib/format";
import { getResults, type Medalist } from "../api";

type Viewer = { role: "btc" } | { role: "clb"; unitId: number; unitName: string };
type Tab = "podium" | "detail" | "overall";

const bigNum = { fontFamily: "var(--f-display)", fontSize: 27.2, fontWeight: 700 } as const;
const small = { fontSize: 12, fontFamily: "var(--f-body)", fontWeight: 700 } as const;

/** Kết quả giải (BTC & CLB-09): podiums, detail table and the medal table by club. */
export function ResultsView({ viewer }: { viewer: Viewer }) {
  const router = useRouter();
  const toast = useToast();
  const { event, eventId } = useCurrentEvent({ forClub: viewer.role === "clb" });
  const { data: r, refetch } = useQuery({ queryKey: ["results", eventId], queryFn: () => getResults(eventId) });
  const { data: discs = [] } = useDisciplines();
  const { data: cats = [] } = useCategories(eventId);
  const [tab, setTab] = useState<Tab>("podium");
  const [f, setF] = useState({ disc: "all", g: "all", age: "all" });
  const [medalFor, setMedalFor] = useState<string | null>(null);
  if (!r || !event) return null;

  const clb = viewer.role === "clb" ? viewer : null;
  const isMine = (m?: Medalist) => !!clb && !!m && m.unitId === clb.unitId;
  const podiums = r.podiums.filter((p) => (f.disc === "all" || String(p.disciplineId) === f.disc) && (f.g === "all" || String(p.gender) === f.g) && (f.age === "all" || p.ageGroup === f.age));
  const tally = r.tally.map((t, i) => ({ ...t, rank: i + 1 }));
  const mine = clb && tally.find((t) => t.unitId === clb.unitId);
  const golds = r.tally.filter((t) => t.gold > 0).sort((a, b) => b.gold - a.gold);
  const meta = (p: (typeof podiums)[number]) => `${p.disciplineName} · ${genderLabel(p.gender)} · ${p.ageGroup}`;

  return (
    <>
      <PageHeader
        tag="KẾT QUẢ"
        eyebrow={`Kết quả · ${r.podiums.length} / ${r.categoryCount} nội dung có kết quả`}
        title="Kết quả giải"
        subtitle={event.name}
        actions={
          <>
            <EventStatusBadge status={event.status} />
            <Button variant="ghost" icon="monitor" onClick={() => router.push(`/ket-qua?eventId=${eventId}`)}>
              Trang kết quả công khai
            </Button>
            <Button variant="ghost" icon="refresh" onClick={() => refetch().then(() => toast("Đã tải lại kết quả."))}>
              Làm mới
            </Button>
          </>
        }
      />
      {golds.length > 0 && (
        <SignatureBand
          kind="podium"
          visual={
            <div className="mini-pod">
              {(
                [
                  [golds[1], 2, 46, "#CFC8BA"],
                  [golds[0], 1, 70, "#E0B455"],
                  [golds[2], 3, 32, "#D3381C"],
                ] as const
              ).map(([t, n, h, c]) => (
                <div key={n} className="mp">
                  <span>{t ? t.shortName : "—"}</span>
                  <i style={{ height: h, background: c }}>{n}</i>
                </div>
              ))}
            </div>
          }
          stats={[
            ["Đơn vị có HCV", golds.length],
            ["HCV đã trao", golds.reduce((n, t) => n + t.gold, 0)],
          ]}
          caption="Bục vinh quang theo số HCV đơn vị"
        />
      )}
      {!clb && r.walkovers.length > 0 && (
        <Alert tone="warn">
          <b>VĐV thắng/thua WO cần rà huy chương.</b>
          <div className="row" style={{ gap: 6, marginTop: 6 }}>
            {r.walkovers.map((w) => (
              <Button key={w.categoryId} variant="ghost" size="sm" icon="medal" onClick={() => setMedalFor(w.categoryId)}>
                {w.category} · {w.count} trận WO
              </Button>
            ))}
          </div>
        </Alert>
      )}
      {clb && !r.participatingUnitIds.includes(clb.unitId) && <Alert tone="info">{clb.unitName} chưa có VĐV tham gia giải này — vẫn xem được kết quả toàn giải.</Alert>}
      {mine && (
        <Card style={{ borderColor: "var(--red)" }}>
          <div className="card-b row sb">
            <div>
              <div className="eyebrow">Đơn vị của bạn</div>
              <div className="h2" style={{ marginTop: 6 }}>
                {clb!.unitName} · hạng {mine.rank} toàn đoàn
              </div>
            </div>
            <div className="row" style={{ gap: 22 }}>
              <div className="c-gold" style={bigNum}>
                {mine.gold}
                <small style={small}> VÀNG</small>
              </div>
              <div className="c-muted" style={bigNum}>
                {mine.silver}
                <small style={small}> BẠC</small>
              </div>
              <div className="c-red" style={bigNum}>
                {mine.bronze}
                <small style={small}> ĐỒNG</small>
              </div>
            </div>
          </div>
        </Card>
      )}
      <div className="row sb">
        <Tabs<Tab>
            style={{ border: 0 }}
            value={tab}
            onChange={setTab}
            items={[
              { value: "podium", label: "Podium", count: podiums.length },
              { value: "detail", label: "Chi tiết", count: podiums.length },
              { value: "overall", label: "Bảng tổng sắp", count: tally.length },
            ]}
          />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ width: 170 }}>
            <Select value={f.disc} onChange={(e) => setF({ ...f, disc: e.target.value })} options={[{ value: "all", label: "Mọi loại hình" }, ...discs.map((d) => ({ value: String(d.id), label: d.name }))]} />
          </div>
          <div style={{ width: 150 }}>
            <Select
              value={f.g}
              onChange={(e) => setF({ ...f, g: e.target.value })}
              options={[
                { value: "all", label: "Mọi giới tính" },
                { value: "M", label: "Nam" },
                { value: "F", label: "Nữ" },
                { value: "null", label: "Hỗn hợp" },
              ]}
            />
          </div>
          <div style={{ width: 150 }}>
            <Select value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} options={[{ value: "all", label: "Mọi lứa tuổi" }, ...[...new Set(cats.map((c) => c.ageGroup))].map((a) => ({ value: a, label: a }))]} />
          </div>
        </div>
      </div>
      {podiums.length === 0 && (
        <Card>
          <EmptyState title="Chưa có kết quả">Chưa có nội dung nào kết thúc theo bộ lọc hiện tại.</EmptyState>
        </Card>
      )}

      {tab === "podium" && (
        <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))" }}>
          {podiums.map((p) => (
            <div key={p.categoryId} className="card" style={{ padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div style={{ fontFamily: "var(--f-display)", fontSize: 17.6, lineHeight: 1.15, textTransform: "uppercase", fontWeight: 700 }}>{p.name}</div>
                <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase" }}>
                  {meta(p)}
                  {p.roundRobin && " · vòng tròn"}
                </div>
              </div>
              <div className="podium">
                <div className={cn("p", isMine(p.silver) && "mine")}>
                  <div className="n">{p.silver.name}</div>
                  <div className="u">{p.silver.unit}</div>
                  <div className="blk" style={{ height: 70, background: "#CFC8BA", fontSize: 30 }}>
                    2
                  </div>
                </div>
                <div className={cn("p", isMine(p.gold) && "mine")}>
                  <div className="n" style={{ fontWeight: 700 }}>
                    {p.gold.name}
                  </div>
                  <div className="u">{p.gold.unit}</div>
                  <div className="blk" style={{ height: 104, background: "var(--ink)", color: "var(--goldHi)", fontSize: 40 }}>
                    1
                  </div>
                </div>
                <div className={cn("p", isMine(p.bronze[0]) && "mine")}>
                  <div className="n">{p.bronze[0]?.name ?? "—"}</div>
                  <div className="u">{p.bronze[0]?.unit ?? ""}</div>
                  {p.bronze[1] && (
                    <>
                      <div className="n" style={{ marginTop: 4 }}>
                        {p.bronze[1].name}
                      </div>
                      <div className="u">{p.bronze[1].unit}</div>
                    </>
                  )}
                  <div className="blk" style={{ height: 48, background: "var(--red)", color: "var(--white)", fontSize: 26 }}>
                    3
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "detail" && (
        <Card>
          <div className="tw">
            <table className="tbl" style={{ minWidth: 920 }}>
              <thead>
                <tr>
                  <th>Nội dung</th>
                  <th className="c-gold">Vàng</th>
                  <th>Bạc</th>
                  <th className="c-red">Đồng (có thể đồng hạng)</th>
                </tr>
              </thead>
              <tbody>
                {r.unsupported.map((u) => (
                  <tr key={u.name}>
                    <td>
                      <b>{u.name}</b>
                    </td>
                    <td colSpan={3}>
                      <span className="badge b-line">Unsupported</span> <span style={{ fontSize: 12, color: "var(--muted)" }}>{u.why}</span>
                    </td>
                  </tr>
                ))}
                {podiums.map((p) => (
                  <tr key={p.categoryId} className={cn([p.gold, p.silver, ...p.bronze].some(isMine) && "mine")}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{meta(p)}</div>
                    </td>
                    <td>
                      <b>{p.gold.name}</b>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{p.gold.unit}</div>
                    </td>
                    <td>
                      {p.silver.name}
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>{p.silver.unit}</div>
                    </td>
                    <td style={{ fontSize: 12.5 }}>{p.bronze.map((b) => `${b.name} (${b.unit})`).join(" · ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "overall" && (
        <Card>
          <div className="tw">
            <table className="tbl inv">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>Hạng</th>
                  <th>Đơn vị</th>
                  <th className="c">Vàng</th>
                  <th className="c">Bạc</th>
                  <th className="c">Đồng</th>
                  <th className="c">Tổng</th>
                </tr>
              </thead>
              <tbody>
                {tally.map((t, i) => (
                  <tr key={t.unitId} className={cn(clb && t.unitId === clb.unitId && "mine")}>
                    <td className={`num ${i === 0 ? "c-gold" : i < 3 ? "c-ink" : "c-muted"}`} style={{ fontSize: 26 }}>
                      {t.rank}
                    </td>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <span style={{ width: 12, height: 12, borderRadius: 2, background: t.color }} />
                        <b>{t.name}</b>
                      </div>
                    </td>
                    <td className="c num">{t.gold}</td>
                    <td className="c num">{t.silver}</td>
                    <td className="c num">{t.bronze}</td>
                    <td className="c num c-muted">{t.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {medalFor && <MedalAdjustDialog categoryId={medalFor} onClose={() => setMedalFor(null)} />}
    </>
  );
}
