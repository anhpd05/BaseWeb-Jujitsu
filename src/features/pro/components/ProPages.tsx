"use client";

import { useState } from "react";
import { SchemaFormModal } from "@/components/patterns";
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, Icon, IconButton, PageHeader, SearchInput, Select, SignatureBand, Table, Tabs } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import type { League, LeagueKind, ProEvent, ProEventStatus, ProFighter } from "@/api/competition/pro";
import {
  useAddRankRow,
  useDeleteFighter,
  useDeleteLeague,
  useDeleteProEvent,
  useFighters,
  useLeagues,
  usePointRules,
  useProEvents,
  usePublishRanking,
  useRankings,
  useRecalculateRanking,
  useRemoveRankRow,
  useSaveFighter,
  useSaveLeague,
  useSaveProEvent,
  useSetRankPoints,
} from "../hooks";
import { EVENT_STATUS, LEAGUE_KIND } from "../model";
import { FightCardModal } from "./FightCardModal";

type Del = { id: string; name: string } | null;
const NOTE = "Lưu vào dịch vụ competition (mock trong trình duyệt).";
const str = (v: string | boolean | null | undefined) => (typeof v === "string" ? v : "");
const int = (v: string | boolean | null | undefined) => Math.max(0, Math.floor(Number(v) || 0));

/** ADM · Hệ thống giải — leagues / series every PRO event and amateur championship belongs to. */
export function LeaguesView() {
  const { data: leagues = [] } = useLeagues();
  const save = useSaveLeague();
  const del = useDeleteLeague();
  const [form, setForm] = useState<League | "new" | null>(null);
  const [deleting, setDeleting] = useState<Del>(null);
  const editing = form && form !== "new" ? form : null;

  return (
    <>
      <PageHeader
        eyebrow="CMS · Hệ thống giải"
        title="Hệ thống giải"
        subtitle="League và chuỗi giải. Mỗi event PRO và giải phong trào thuộc một hệ thống."
        actions={
          <Button variant="primary" icon="plus" onClick={() => setForm("new")}>
            Thêm hệ thống
          </Button>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Hệ thống", leagues.length, "ink"],
          ["PRO", leagues.filter((l) => LEAGUE_KIND[l.kind].pro).length, "red"],
          ["Đang hoạt động", leagues.filter((l) => l.active).length, "green"],
          ["Giải / event", leagues.reduce((n, l) => n + l.events, 0), "gold"],
        ]}
      />
      <section className="panel">
        <div className="panel-h">
          <b className="h2">Hệ thống giải</b>
          <span className="badge">{leagues.length} hệ thống</span>
        </div>
        {leagues.length === 0 ? (
          <EmptyState title="Chưa có hệ thống giải">Bấm Thêm hệ thống.</EmptyState>
        ) : (
          <Table minWidth={760}>
            <thead>
              <tr>
                <th>Tên</th>
                <th>Loại</th>
                <th>Số giải/event</th>
                <th>Mùa hiện tại</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {leagues.map((l) => (
                <tr key={l.id} className="hov clk" onClick={() => setForm(l)}>
                  <td>
                    <div className="who">
                      <span className={cn("ico-box", LEAGUE_KIND[l.kind].pro && "red")}>
                        <Icon name="trophySm" />
                      </span>
                      <span className="n">{l.name}</span>
                    </div>
                  </td>
                  <td style={{ color: "var(--ink2)" }}>{LEAGUE_KIND[l.kind].label}</td>
                  <td className="num">{l.events}</td>
                  <td>{l.season}</td>
                  <td>
                    <Badge tone={l.active ? "ok" : "neutral"}>{l.active ? "Hoạt động" : "Tạm dừng"}</Badge>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div className="acts">
                      <IconButton icon="edit" label="Sửa hệ thống" onClick={() => setForm(l)} />
                      <IconButton icon="trash" label="Xóa hệ thống" tone="red" onClick={() => setDeleting({ id: l.id, name: l.name })} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
      {form && (
        <SchemaFormModal
          eyebrow="CMS · Hệ thống giải"
          title={editing ? `Sửa ${editing.name}` : "Thêm hệ thống giải"}
          note={NOTE}
          loading={save.isPending}
          fields={[
            { key: "name", label: "Tên hệ thống", required: true, value: editing?.name },
            { key: "kind", label: "Loại", type: "select", required: true, value: editing?.kind ?? "PRO_EVENT", options: (Object.keys(LEAGUE_KIND) as LeagueKind[]).map((k) => ({ value: k, label: LEAGUE_KIND[k].label })) },
            { key: "season", label: "Mùa hiện tại", required: true, value: editing?.season ?? "Mùa 2026" },
            { key: "active", label: "Đang hoạt động", type: "switch", value: editing?.active ?? true },
          ]}
          onClose={() => setForm(null)}
          onSubmit={(v) => save.mutate({ id: editing?.id ?? null, input: { name: str(v.name), kind: str(v.kind) as LeagueKind, season: str(v.season), active: !!v.active } }, { onSuccess: () => setForm(null) })}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Xóa ${deleting.name}`}
          eyebrow="Thao tác không hoàn tác"
          body={["Chỉ xóa được hệ thống không còn event PRO nào."]}
          confirmLabel="Xóa hệ thống"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate(deleting, { onSettled: () => setDeleting(null) })}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

/** ADM · Event PRO — single-day fight nights; the fight card is ordered by hand (no multi-day / mat schedule). */
export function ProEventsView() {
  const { data: events = [] } = useProEvents();
  const { data: leagues = [] } = useLeagues();
  const save = useSaveProEvent();
  const del = useDeleteProEvent();
  const [q, setQ] = useState("");
  const [league, setLeague] = useState("all");
  const [status, setStatus] = useState<ProEventStatus | "all">("all");
  const [form, setForm] = useState<ProEvent | "new" | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Del>(null);
  const editing = form && form !== "new" ? form : null;
  const proLeagues = leagues.filter((l) => LEAGUE_KIND[l.kind].pro);
  const key = q.trim().toLowerCase();
  const rows = events.filter((e) => (!key || e.name.toLowerCase().includes(key)) && (league === "all" || e.leagueId === league) && (status === "all" || e.status === status));
  const count = (s: ProEventStatus) => events.filter((e) => e.status === s).length;
  const card = events.find((e) => e.id === cardId);

  return (
    <>
      <PageHeader
        eyebrow="CMS · Event PRO"
        title="Event PRO"
        subtitle="Sự kiện đơn ngày, trận xếp thứ tự trên thẻ đấu. Không dùng lịch nhiều ngày/sàn như giải phong trào. Bấm một event để mở thẻ đấu."
        actions={
          <Button variant="primary" icon="plus" disabled={!proLeagues.length} onClick={() => setForm("new")}>
            Tạo event
          </Button>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Event", events.length, "ink"],
          ["Sắp tới", count("UPCOMING"), "blue"],
          ["Đang diễn ra", count("LIVE"), "red"],
          ["Đã kết thúc", count("ENDED"), "ink"],
          ["Trận trên thẻ đấu", events.reduce((n, e) => n + e.bouts.length, 0), "gold"],
        ]}
      />
      <div className="row" style={{ gap: 10 }}>
        <div style={{ width: 300 }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên event" />
        </div>
        <div style={{ width: 220 }}>
          <Select value={league} onChange={(e) => setLeague(e.target.value)} options={[{ value: "all", label: "Mọi league" }, ...proLeagues.map((l) => ({ value: l.id, label: l.name }))]} />
        </div>
        <div style={{ width: 200 }}>
          <Select value={status} onChange={(e) => setStatus(e.target.value as ProEventStatus | "all")} options={[{ value: "all", label: "Mọi trạng thái" }, ...(Object.keys(EVENT_STATUS) as ProEventStatus[]).map((s) => ({ value: s, label: EVENT_STATUS[s].label }))]} />
        </div>
      </div>
      <section className="panel">
        <div className="panel-h">
          <b className="h2">Event</b>
          <span className="badge">{rows.length} event</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Không có event">Đổi từ khóa hoặc bộ lọc, hoặc bấm Tạo event.</EmptyState>
        ) : (
          <Table minWidth={900}>
            <thead>
              <tr>
                <th>Event</th>
                <th>League</th>
                <th>Bắt đầu</th>
                <th>Địa điểm</th>
                <th>Thẻ đấu</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="hov clk" onClick={() => setCardId(e.id)}>
                  <td>
                    <div className="who">
                      <span className="ico-box inv">EV</span>
                      <span className="n">{e.name}</span>
                    </div>
                  </td>
                  <td>{e.leagueName}</td>
                  <td className="nw">{formatDateTime(e.start)}</td>
                  <td>{e.venue}</td>
                  <td className="nw" style={{ color: "var(--muted)" }}>
                    {e.bouts.length} trận{e.bouts.some((b) => b.result) ? ` · ${e.bouts.filter((b) => b.result).length} KQ` : ""}
                  </td>
                  <td>
                    <Badge tone={EVENT_STATUS[e.status].tone}>{EVENT_STATUS[e.status].label}</Badge>
                  </td>
                  <td onClick={(x) => x.stopPropagation()}>
                    <div className="acts">
                      <IconButton icon="swords" label="Thẻ đấu" onClick={() => setCardId(e.id)} />
                      <IconButton icon="edit" label="Sửa event" onClick={() => setForm(e)} />
                      <IconButton icon="trash" label="Xóa event" tone="red" onClick={() => setDeleting({ id: e.id, name: e.name })} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
      {card && <FightCardModal event={card} onClose={() => setCardId(null)} />}
      {form && (
        <SchemaFormModal
          eyebrow="CMS · Event PRO"
          title={editing ? `Sửa ${editing.name}` : "Tạo event PRO"}
          note={NOTE}
          loading={save.isPending}
          fields={[
            { key: "name", label: "Tên event", required: true, value: editing?.name },
            { key: "leagueId", label: "League", type: "select", required: true, value: editing?.leagueId ?? proLeagues[0]?.id, options: proLeagues.map((l) => ({ value: l.id, label: l.name })) },
            { key: "start", label: "Bắt đầu", type: "datetime-local", required: true, value: editing?.start },
            { key: "venue", label: "Địa điểm", required: true, value: editing?.venue },
            { key: "status", label: "Trạng thái", type: "select", required: true, value: editing?.status ?? "UPCOMING", options: (Object.keys(EVENT_STATUS) as ProEventStatus[]).map((s) => ({ value: s, label: EVENT_STATUS[s].label })) },
          ]}
          onClose={() => setForm(null)}
          onSubmit={(v) =>
            save.mutate(
              { id: editing?.id ?? null, input: { name: str(v.name), leagueId: str(v.leagueId), start: str(v.start), venue: str(v.venue), status: str(v.status) as ProEventStatus } },
              { onSuccess: () => setForm(null) },
            )
          }
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Xóa ${deleting.name}`}
          eyebrow="Thao tác không hoàn tác"
          body={["Event và thẻ đấu bị xóa. Event đã có kết quả trận không xóa được — đặt trạng thái Đã kết thúc."]}
          confirmLabel="Xóa event"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate(deleting, { onSettled: () => setDeleting(null) })}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

/** ADM · Võ sĩ PRO — professional profiles (record, division) used on event pages and fight cards. */
export function ProFightersView() {
  const { data: fighters = [] } = useFighters();
  const save = useSaveFighter();
  const del = useDeleteFighter();
  const [q, setQ] = useState("");
  const [division, setDivision] = useState("all");
  const [form, setForm] = useState<ProFighter | "new" | null>(null);
  const [deleting, setDeleting] = useState<Del>(null);
  const editing = form && form !== "new" ? form : null;
  const divisions = [...new Set(fighters.map((f) => f.division))];
  const key = q.trim().toLowerCase();
  const matched = fighters.filter((f) => !key || `${f.name} ${f.nickname ?? ""} ${f.unit}`.toLowerCase().includes(key));
  const rows = matched.filter((f) => division === "all" || f.division === division);

  return (
    <>
      <PageHeader
        eyebrow="CMS · VĐV PRO"
        title="Võ sĩ PRO"
        subtitle="Hồ sơ võ sĩ chuyên nghiệp: thành tích, hạng cân, đơn vị. Thành tích tự cập nhật khi ghi kết quả trên thẻ đấu."
        actions={
          <Button variant="primary" icon="plus" onClick={() => setForm("new")}>
            Thêm võ sĩ
          </Button>
        }
      />
      <div className="toolbar">
        <Tabs value={division} onChange={setDivision} items={[{ value: "all", label: "Tất cả", count: matched.length }, ...divisions.map((d) => ({ value: d, label: d, count: matched.filter((f) => f.division === d).length }))]} />
        <div style={{ width: 280 }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, biệt danh, đơn vị" />
        </div>
      </div>
      {rows.length === 0 ? (
        <Card>
          <EmptyState title="Không có võ sĩ phù hợp">Đổi từ khóa hoặc tab, hoặc bấm Thêm võ sĩ.</EmptyState>
        </Card>
      ) : (
        <div className="fgridc">
          {rows.map((f) => (
            <div key={f.id} className={cn("fcard", !f.active && "off")}>
              <button type="button" className={cn("fcard-img", f.corner)} onClick={() => setForm(f)} title="Sửa hồ sơ">
                <span className="tagk">{f.division}</span>
                {f.rank != null && <b>#{f.rank}</b>}
              </button>
              <div className="fcard-b">
                <div className="row sb" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
                  <div style={{ minWidth: 0 }}>
                    <b className="fcard-n">{f.name}</b>
                    <small>
                      {f.nickname ? `"${f.nickname}"` : "—"} · {f.unit}
                      {!f.active && " · ngừng thi đấu"}
                    </small>
                  </div>
                  <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                    <IconButton icon="edit" label="Sửa hồ sơ" size={30} onClick={() => setForm(f)} />
                    <IconButton icon="trash" label="Xóa võ sĩ" tone="red" size={30} onClick={() => setDeleting({ id: f.id, name: f.name })} />
                  </div>
                </div>
                <div className="wld">
                  <span className="c-green">
                    <b>{f.win}</b>Thắng
                  </span>
                  <span className="c-red">
                    <b>{f.loss}</b>Thua
                  </span>
                  <span>
                    <b>{f.draw}</b>Hòa
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {form && (
        <SchemaFormModal
          eyebrow="CMS · Võ sĩ PRO"
          title={editing ? `Sửa ${editing.name}` : "Thêm võ sĩ PRO"}
          note={editing ? "Thành tích là tổng — gồm cả kết quả đã ghi trên thẻ đấu." : NOTE}
          loading={save.isPending}
          fields={[
            { key: "name", label: "Họ tên", required: true, value: editing?.name },
            { key: "nickname", label: "Biệt danh", value: editing?.nickname },
            { key: "division", label: "Hạng cân", required: true, value: editing?.division, hint: "VD: 66kg, Nữ 52kg" },
            { key: "unit", label: "Đơn vị (viết tắt)", required: true, value: editing?.unit },
            { key: "corner", label: "Màu thẻ", type: "select", value: editing?.corner ?? "red", options: [{ value: "red", label: "Đỏ" }, { value: "blue", label: "Xanh" }] },
            { key: "rank", label: "Hạng hiện tại", type: "number", value: editing?.rank },
            { key: "win", label: "Thắng", type: "number", value: editing?.win ?? 0 },
            { key: "loss", label: "Thua", type: "number", value: editing?.loss ?? 0 },
            { key: "draw", label: "Hòa", type: "number", value: editing?.draw ?? 0 },
            { key: "active", label: "Đang thi đấu", type: "switch", value: editing?.active ?? true },
          ]}
          onClose={() => setForm(null)}
          onSubmit={(v) =>
            save.mutate(
              {
                id: editing?.id ?? null,
                input: {
                  name: str(v.name),
                  nickname: str(v.nickname) || null,
                  division: str(v.division),
                  unit: str(v.unit),
                  corner: v.corner === "blue" ? "blue" : "red",
                  rank: str(v.rank) ? int(v.rank) || null : null,
                  win: int(v.win),
                  loss: int(v.loss),
                  draw: int(v.draw),
                  active: !!v.active,
                },
              },
              { onSuccess: () => setForm(null) },
            )
          }
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Xóa ${deleting.name}`}
          eyebrow="Thao tác không hoàn tác"
          body={["Hồ sơ võ sĩ bị xóa. Võ sĩ đang có trên thẻ đấu không xóa được — gỡ khỏi các trận trước."]}
          confirmLabel="Xóa võ sĩ"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate(deleting, { onSettled: () => setDeleting(null) })}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}

/** ADM · Xếp hạng — ranking per division: recalculate from fight-card results, publish, adjust points, add/remove fighters. */
export function RankingView() {
  const { data: tables = [] } = useRankings();
  const { data: rules } = usePointRules();
  const { data: fighters = [] } = useFighters();
  const recalc = useRecalculateRanking();
  const publish = usePublishRanking();
  const setPoints = useSetRankPoints();
  const addRow = useAddRankRow();
  const removeRow = useRemoveRankRow();
  const [id, setId] = useState("NWM66");
  const [editRow, setEditRow] = useState<{ rowId: string; name: string; points: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<{ rowId: string; name: string } | null>(null);
  const t = tables.find((x) => x.id === id) ?? tables[0];
  if (!t) return null;
  const free = fighters.filter((f) => !t.rows.some((r) => r.fighterId === f.id));

  return (
    <>
      <PageHeader
        eyebrow="CMS · Xếp hạng"
        title="Xếp hạng"
        subtitle="Bảng xếp hạng theo hạng cân, cập nhật sau mỗi event. Dùng làm hạt giống cho giải."
        actions={
          <>
            <Button icon="refresh" loading={recalc.isPending} onClick={() => recalc.mutate({ id: t.id, label: t.label })}>
              Tính lại điểm
            </Button>
            <Button variant={t.publishedAt ? "default" : "primary"} icon="globe" loading={publish.isPending} onClick={() => publish.mutate({ id: t.id, label: t.label, published: !t.publishedAt })}>
              {t.publishedAt ? "Gỡ công khai" : "Công khai bảng"}
            </Button>
          </>
        }
      />
      <Tabs value={t.id} onChange={setId} items={tables.map((r) => ({ value: r.id, label: r.label }))} />
      <div className="mdv">
        <section className="panel">
          <div className="panel-h">
            <b className="h2">{t.label}</b>
            <div className="row" style={{ gap: 6 }}>
              <Badge tone={t.publishedAt ? "ok" : "pending"}>{t.publishedAt ? `Công khai ${formatDateTime(t.publishedAt)}` : "Chưa công khai"}</Badge>
              <span className="badge">Cập nhật {t.updated}</span>
              <Button size="sm" icon="plus" disabled={!free.length} onClick={() => setAdding(true)}>
                Thêm võ sĩ
              </Button>
            </div>
          </div>
          {t.rows.length === 0 && <div className="empty">Bảng chưa có võ sĩ.</div>}
          {t.rows.map((r, i) => (
            <div key={r.id} className={cn("rk", i === 0 && "top")}>
              <b className="rk-pos">{i + 1}</b>
              <span className="grow">
                <b>{r.name}</b>
                <small>
                  {r.unit}
                  {!r.fighterId && " · chưa có hồ sơ PRO"}
                </small>
              </span>
              <b className="rk-pt">{r.points}</b>
              <span className={cn("rk-mv", r.move > 0 && "up", r.move < 0 && "down")}>{r.move > 0 ? `▲ ${r.move}` : r.move < 0 ? `▼ ${-r.move}` : "–"}</span>
              <div className="acts">
                <IconButton icon="edit" label="Điều chỉnh điểm" size={30} onClick={() => setEditRow({ rowId: r.id, name: r.name, points: r.points })} />
                <IconButton icon="x" label="Gỡ khỏi bảng" tone="red" size={30} onClick={() => setRemoving({ rowId: r.id, name: r.name })} />
              </div>
            </div>
          ))}
        </section>
        <section className="panel">
          <div className="panel-h">
            <b className="h2">Cách tính điểm</b>
          </div>
          {rules?.rules.map(([label, pts]) => (
            <div key={label} className="rk-rule">
              <span>{label}</span>
              <b>{pts}</b>
            </div>
          ))}
          <div style={{ padding: 18 }}>
            <Alert tone="warn">{rules?.factorNote}</Alert>
          </div>
        </section>
      </div>
      {editRow && (
        <SchemaFormModal
          eyebrow={`Xếp hạng · ${t.label}`}
          title={`Điểm của ${editRow.name}`}
          note="Điều chỉnh tay — bảng sắp xếp lại khi bấm Tính lại điểm."
          loading={setPoints.isPending}
          fields={[{ key: "points", label: "Điểm", type: "number", required: true, value: editRow.points }]}
          onClose={() => setEditRow(null)}
          onSubmit={(v) => setPoints.mutate({ id: t.id, rowId: editRow.rowId, name: editRow.name, points: int(v.points) }, { onSuccess: () => setEditRow(null) })}
        />
      )}
      {adding && (
        <SchemaFormModal
          eyebrow={`Xếp hạng · ${t.label}`}
          title="Thêm võ sĩ vào bảng"
          note="Võ sĩ vào bảng với 0 điểm."
          submitLabel="Thêm"
          loading={addRow.isPending}
          fields={[{ key: "fighterId", label: "Võ sĩ PRO", type: "select", required: true, options: free.map((f) => ({ value: f.id, label: `${f.name} · ${f.division} · ${f.unit}` })) }]}
          onClose={() => setAdding(false)}
          onSubmit={(v) => addRow.mutate({ id: t.id, fighterId: str(v.fighterId) }, { onSuccess: () => setAdding(false) })}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Gỡ ${removing.name}`}
          eyebrow={`Xếp hạng · ${t.label}`}
          body={["Võ sĩ bị gỡ khỏi bảng này cùng điểm hiện có. Hồ sơ võ sĩ không bị xóa."]}
          confirmLabel="Gỡ khỏi bảng"
          danger
          loading={removeRow.isPending}
          onConfirm={() => removeRow.mutate({ id: t.id, ...removing }, { onSuccess: () => setRemoving(null) })}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
