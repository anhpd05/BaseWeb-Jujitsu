"use client";

import { useState } from "react";
import { SchemaFormModal } from "@/components/patterns";
import { Badge, Button, Card, CardFooter, CardHeader, ConfirmDialog, EmptyState, FilterBar, FilterItem, Icon, IconButton, PageHeader, SearchInput, Select, SignatureBand, Table, Tabs } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { medalImage } from "@/lib/dai-hoi-assets";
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
import { LoadFailed } from "./LoadFailed";

type Del = { id: string; name: string } | null;
const str = (v: string | boolean | null | undefined) => (typeof v === "string" ? v : "");
const int = (v: string | boolean | null | undefined) => Math.max(0, Math.floor(Number(v) || 0));

/** "Không có <noun> khớp “từ khóa” · bộ lọc" — repeats what is being filtered so the empty list is explained. */
const noMatch = (noun: string, parts: (string | false)[]) => `Không có ${noun} khớp ${parts.filter(Boolean).join(" · ")}`;

/** ADM · Hệ thống giải — leagues / series every PRO event and amateur championship belongs to. */
export function LeaguesView() {
  const { data: leagues, isError, refetch } = useLeagues();
  const save = useSaveLeague();
  const del = useDeleteLeague();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<LeagueKind | "all">("all");
  const [form, setForm] = useState<League | "new" | null>(null);
  const [deleting, setDeleting] = useState<Del>(null);
  const editing = form && form !== "new" ? form : null;

  if (!leagues) return isError ? <LoadFailed eyebrow="Admin CMS" title="Hệ thống giải" what="danh sách hệ thống giải" onRetry={() => refetch()} /> : null;

  const key = q.trim().toLowerCase();
  const rows = leagues.filter((l) => (!key || l.name.toLowerCase().includes(key)) && (kind === "all" || l.kind === kind));
  const filtered = !!key || kind !== "all";
  const clear = () => (setQ(""), setKind("all"));

  return (
    <>
      <PageHeader
        eyebrow="Admin CMS"
        title="Hệ thống giải"
        subtitle="Các hệ thống và chuỗi giải. Mỗi event PRO và giải phong trào thuộc về một hệ thống."
        actions={
          <Button variant="primary" size="lg" icon="plus" onClick={() => setForm("new")}>
            Thêm hệ thống
          </Button>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Hệ thống", leagues.length, "ink"],
          ["Hệ thống PRO", leagues.filter((l) => LEAGUE_KIND[l.kind].pro).length, "blue"],
          ["Đang hoạt động", leagues.filter((l) => l.active).length, "green"],
          ["Giải và event", leagues.reduce((n, l) => n + l.events, 0), "gold"],
        ]}
      />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput aria-label="Tìm hệ thống giải" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên hệ thống" />
        </FilterItem>
        <FilterItem label="Loại">
          <Select
            aria-label="Loại hệ thống"
            value={kind}
            onChange={(e) => setKind(e.target.value as LeagueKind | "all")}
            options={[{ value: "all", label: "Mọi loại" }, ...(Object.keys(LEAGUE_KIND) as LeagueKind[]).map((k) => ({ value: k, label: LEAGUE_KIND[k].label }))]}
          />
        </FilterItem>
        {filtered && (
          <FilterItem width="auto">
            <Button variant="ghost" onClick={clear}>
              Xóa bộ lọc
            </Button>
          </FilterItem>
        )}
      </FilterBar>
      <Card>
        {leagues.length === 0 ? (
          <EmptyState title="Chưa có hệ thống giải">
            Tạo hệ thống đầu tiên để gắn event PRO và giải phong trào vào.
            <Button variant="primary" icon="plus" onClick={() => setForm("new")}>
              Thêm hệ thống
            </Button>
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title={noMatch("hệ thống", [key && `“${q.trim()}”`, kind !== "all" && LEAGUE_KIND[kind].label])}>
            <Button onClick={clear}>Xóa bộ lọc</Button>
          </EmptyState>
        ) : (
          <>
            <Table minWidth={780}>
              <thead>
                <tr>
                  <th>Hệ thống</th>
                  <th>Loại</th>
                  <th className="r">Giải và event</th>
                  <th>Mùa hiện tại</th>
                  <th>Trạng thái</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} className="hov clk" onClick={() => setForm(l)}>
                    <td>
                      <div className="pr-cell">
                        <span className={cn("pr-ico", LEAGUE_KIND[l.kind].pro && "is-pro")} aria-hidden="true">
                          <Icon name="trophySm" />
                        </span>
                        <div className="pr-two">
                          <b>{l.name}</b>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="pr-two">
                        <Badge tone={LEAGUE_KIND[l.kind].pro ? "navy" : "neutral"}>{LEAGUE_KIND[l.kind].pro ? "PRO" : "Phong trào"}</Badge>
                        <small>{LEAGUE_KIND[l.kind].detail}</small>
                      </div>
                    </td>
                    <td className="num">{l.events}</td>
                    <td>{l.season}</td>
                    <td>
                      <Badge tone={l.active ? "ok" : "neutral"}>{l.active ? "Hoạt động" : "Tạm dừng"}</Badge>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="acts pr-acts">
                        <IconButton icon="edit" label={`Sửa ${l.name}`} onClick={() => setForm(l)} />
                        <IconButton icon="trash" label={`Xóa ${l.name}`} tone="red" onClick={() => setDeleting({ id: l.id, name: l.name })} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <CardFooter className="pr-foot">
              <span className="pr-count">
                {rows.length}/{leagues.length} hệ thống
              </span>
            </CardFooter>
          </>
        )}
      </Card>
      {form && (
        <SchemaFormModal
          eyebrow="Hệ thống giải"
          title={editing ? `Sửa ${editing.name}` : "Thêm hệ thống giải"}
          note=""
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
          title="Xóa hệ thống giải"
          eyebrow={deleting.name}
          body={[`Xóa hệ thống ${deleting.name}.`, "Chỉ xóa được hệ thống không còn event PRO nào."]}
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

/** ADM · Event PRO — single-day fight nights; the fight card is ordered by hand. */
export function ProEventsView() {
  const { data: events, isError, refetch } = useProEvents();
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

  if (!events) return isError ? <LoadFailed eyebrow="Event PRO" title="Event PRO" what="danh sách event" onRetry={() => refetch()} /> : null;

  const proLeagues = leagues.filter((l) => LEAGUE_KIND[l.kind].pro);
  const key = q.trim().toLowerCase();
  const rows = events.filter((e) => (!key || e.name.toLowerCase().includes(key)) && (league === "all" || e.leagueId === league) && (status === "all" || e.status === status));
  const filtered = !!key || league !== "all" || status !== "all";
  const clear = () => (setQ(""), setLeague("all"), setStatus("all"));
  const count = (s: ProEventStatus) => events.filter((e) => e.status === s).length;
  const card = events.find((e) => e.id === cardId);

  return (
    <>
      <PageHeader
        eyebrow="Event PRO"
        title="Event PRO"
        subtitle="Các đêm thi đấu chuyên nghiệp trong ngày. Bấm một event để mở thẻ đấu: xếp thứ tự trận và ghi kết quả."
        actions={
          <Button variant="primary" size="lg" icon="plus" disabled={!proLeagues.length} onClick={() => setForm("new")}>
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
        ]}
      />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput aria-label="Tìm event" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên event" />
        </FilterItem>
        <FilterItem label="Hệ thống giải">
          <Select aria-label="Hệ thống giải" value={league} onChange={(e) => setLeague(e.target.value)} options={[{ value: "all", label: "Mọi hệ thống" }, ...proLeagues.map((l) => ({ value: l.id, label: l.name }))]} />
        </FilterItem>
        <FilterItem label="Trạng thái">
          <Select
            aria-label="Trạng thái event"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProEventStatus | "all")}
            options={[{ value: "all", label: "Mọi trạng thái" }, ...(Object.keys(EVENT_STATUS) as ProEventStatus[]).map((s) => ({ value: s, label: EVENT_STATUS[s].label }))]}
          />
        </FilterItem>
        {filtered && (
          <FilterItem width="auto">
            <Button variant="ghost" onClick={clear}>
              Xóa bộ lọc
            </Button>
          </FilterItem>
        )}
      </FilterBar>
      <Card>
        {events.length === 0 ? (
          <EmptyState title="Chưa có event PRO">
            {proLeagues.length ? "Tạo event đầu tiên rồi xếp các trận lên thẻ đấu." : "Cần có một hệ thống giải PRO trước khi tạo event."}
            {proLeagues.length ? (
              <Button variant="primary" icon="plus" onClick={() => setForm("new")}>
                Tạo event
              </Button>
            ) : (
              <Button variant="primary" href="/admin/adLeague">
                Mở Hệ thống giải
              </Button>
            )}
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title={noMatch("event", [key && `“${q.trim()}”`, league !== "all" && (proLeagues.find((l) => l.id === league)?.name ?? false), status !== "all" && EVENT_STATUS[status].label])}>
            <Button onClick={clear}>Xóa bộ lọc</Button>
          </EmptyState>
        ) : (
          <>
            <Table minWidth={900}>
              <thead>
                <tr>
                  <th>Event</th>
                  <th className="r">Bắt đầu</th>
                  <th>Địa điểm</th>
                  <th className="r">Thẻ đấu</th>
                  <th>Trạng thái</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const withResult = e.bouts.filter((b) => b.result).length;
                  return (
                    <tr key={e.id} className="hov clk" onClick={() => setCardId(e.id)}>
                      <td>
                        <div className="pr-two">
                          <b>{e.name}</b>
                          <small>{e.leagueName}</small>
                        </div>
                      </td>
                      <td className="r nw">{formatDateTime(e.start)}</td>
                      <td>{e.venue}</td>
                      <td className="num">
                        <div className="pr-two">
                          <b>{e.bouts.length} trận</b>
                          {withResult > 0 && <small>{withResult} đã có kết quả</small>}
                        </div>
                      </td>
                      <td>
                        <Badge tone={EVENT_STATUS[e.status].tone}>{EVENT_STATUS[e.status].label}</Badge>
                      </td>
                      <td onClick={(x) => x.stopPropagation()}>
                        <div className="acts pr-acts">
                          <IconButton icon="swords" label={`Mở thẻ đấu ${e.name}`} onClick={() => setCardId(e.id)} />
                          <IconButton icon="edit" label={`Sửa ${e.name}`} onClick={() => setForm(e)} />
                          <IconButton icon="trash" label={`Xóa ${e.name}`} tone="red" onClick={() => setDeleting({ id: e.id, name: e.name })} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <CardFooter className="pr-foot">
              <span className="pr-count">
                {rows.length}/{events.length} event
              </span>
            </CardFooter>
          </>
        )}
      </Card>
      {card && <FightCardModal event={card} onClose={() => setCardId(null)} />}
      {form && (
        <SchemaFormModal
          eyebrow="Event PRO"
          title={editing ? `Sửa ${editing.name}` : "Tạo event PRO"}
          note=""
          loading={save.isPending}
          fields={[
            { key: "name", label: "Tên event", required: true, value: editing?.name },
            { key: "leagueId", label: "Hệ thống giải", type: "select", required: true, value: editing?.leagueId ?? proLeagues[0]?.id, options: proLeagues.map((l) => ({ value: l.id, label: l.name })) },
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
          title="Xóa event PRO"
          eyebrow={deleting.name}
          body={[`Xóa event ${deleting.name} cùng thẻ đấu của event.`, "Event đã có kết quả trận không xóa được — hãy đặt trạng thái Đã kết thúc."]}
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
  const { data: fighters, isError, refetch } = useFighters();
  const save = useSaveFighter();
  const del = useDeleteFighter();
  const [q, setQ] = useState("");
  const [division, setDivision] = useState("all");
  const [form, setForm] = useState<ProFighter | "new" | null>(null);
  const [deleting, setDeleting] = useState<Del>(null);
  const editing = form && form !== "new" ? form : null;

  if (!fighters) return isError ? <LoadFailed eyebrow="Võ sĩ PRO" title="Võ sĩ PRO" what="danh sách võ sĩ" onRetry={() => refetch()} /> : null;

  const divisions = [...new Set(fighters.map((f) => f.division))];
  const key = q.trim().toLowerCase();
  const matched = fighters.filter((f) => !key || `${f.name} ${f.nickname ?? ""} ${f.unit}`.toLowerCase().includes(key));
  const rows = matched.filter((f) => division === "all" || f.division === division);
  const filtered = !!key || division !== "all";
  const clear = () => (setQ(""), setDivision("all"));

  return (
    <>
      <PageHeader
        eyebrow="Võ sĩ PRO"
        title="Võ sĩ PRO"
        subtitle="Hồ sơ võ sĩ chuyên nghiệp: hạng cân, đơn vị và thành tích. Thành tích tự cập nhật khi ghi kết quả trên thẻ đấu."
        actions={
          <Button variant="primary" size="lg" icon="plus" onClick={() => setForm("new")}>
            Thêm võ sĩ
          </Button>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Võ sĩ", fighters.length, "ink"],
          ["Đang thi đấu", fighters.filter((f) => f.active).length, "green"],
          ["Hạng cân", divisions.length, "blue"],
          ["Ngừng thi đấu", fighters.filter((f) => !f.active).length, "amber"],
        ]}
      />
      <Tabs value={division} onChange={setDivision} items={[{ value: "all", label: "Tất cả", count: matched.length }, ...divisions.map((d) => ({ value: d, label: d, count: matched.filter((f) => f.division === d).length }))]} />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput aria-label="Tìm võ sĩ" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, biệt danh, đơn vị" />
        </FilterItem>
        {filtered && (
          <FilterItem width="auto">
            <Button variant="ghost" onClick={clear}>
              Xóa bộ lọc
            </Button>
          </FilterItem>
        )}
      </FilterBar>
      {fighters.length === 0 ? (
        <Card>
          <EmptyState title="Chưa có võ sĩ PRO">
            Thêm hồ sơ đầu tiên để xếp võ sĩ lên thẻ đấu và vào bảng xếp hạng.
            <Button variant="primary" icon="plus" onClick={() => setForm("new")}>
              Thêm võ sĩ
            </Button>
          </EmptyState>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState title={noMatch("võ sĩ", [key && `“${q.trim()}”`, division !== "all" && `hạng cân ${division}`])}>
            <Button onClick={clear}>Xóa bộ lọc</Button>
          </EmptyState>
        </Card>
      ) : (
        <div className="pf-grid">
          {rows.map((f) => (
            <article key={f.id} className="pf-card">
              <div className={cn("pf-img", f.corner === "blue" ? "is-blue" : "is-red")}>
                <span className="pf-div">{f.division}</span>
                {f.rank != null && (
                  <b className="pf-rank">
                    <span className="sr-only">Hạng </span>#{f.rank}
                  </b>
                )}
              </div>
              <div className="pf-body">
                <div className="pf-id">
                  <b className="pf-name">{f.name}</b>
                  <small>{f.nickname ? `“${f.nickname}”` : "Chưa có biệt danh"}</small>
                  <small>{f.unit}</small>
                </div>
                <div className="pf-tags">
                  <span className={cn("pf-corner", f.corner === "blue" ? "is-blue" : "is-red")}>{f.corner === "blue" ? "Thẻ xanh" : "Thẻ đỏ"}</span>
                  {!f.active && <Badge tone="neutral">Ngừng thi đấu</Badge>}
                </div>
                <div className="pf-rec">
                  <span className="is-win">
                    <b>{f.win}</b>Thắng
                  </span>
                  <span className="is-loss">
                    <b>{f.loss}</b>Thua
                  </span>
                  <span>
                    <b>{f.draw}</b>Hòa
                  </span>
                </div>
                <div className="pf-acts">
                  <Button size="sm" icon="edit" onClick={() => setForm(f)} aria-label={`Sửa hồ sơ ${f.name}`}>
                    Sửa hồ sơ
                  </Button>
                  <IconButton icon="trash" label={`Xóa ${f.name}`} tone="red" onClick={() => setDeleting({ id: f.id, name: f.name })} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {form && (
        <SchemaFormModal
          eyebrow="Võ sĩ PRO"
          title={editing ? `Sửa ${editing.name}` : "Thêm võ sĩ PRO"}
          note={editing ? "Thành tích là tổng — gồm cả kết quả đã ghi trên thẻ đấu." : ""}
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
          title="Xóa võ sĩ PRO"
          eyebrow={deleting.name}
          body={[`Xóa hồ sơ võ sĩ ${deleting.name}.`, "Võ sĩ đang có trên thẻ đấu không xóa được — hãy gỡ khỏi các trận trước."]}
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
  const { data: tables, isError, refetch } = useRankings();
  const { data: rules } = usePointRules();
  const { data: fighters = [] } = useFighters();
  const recalc = useRecalculateRanking();
  const publish = usePublishRanking();
  const setPoints = useSetRankPoints();
  const addRow = useAddRankRow();
  const removeRow = useRemoveRankRow();
  const [id, setId] = useState<string | null>(null);
  const [editRow, setEditRow] = useState<{ rowId: string; name: string; points: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<{ rowId: string; name: string } | null>(null);

  if (!tables) return isError ? <LoadFailed eyebrow="Xếp hạng" title="Xếp hạng" what="bảng xếp hạng" onRetry={() => refetch()} /> : null;

  if (tables.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Xếp hạng" title="Xếp hạng" subtitle="Bảng xếp hạng võ sĩ PRO theo hạng cân, cập nhật sau mỗi event." />
        <Card>
          <EmptyState title="Chưa có bảng xếp hạng">
            Bảng xếp hạng được lập theo hạng cân từ hồ sơ võ sĩ PRO.
            <Button variant="primary" href="/admin/adFighters">
              Mở Võ sĩ PRO
            </Button>
          </EmptyState>
        </Card>
      </>
    );
  }

  const t = tables.find((x) => x.id === id) ?? tables[0];
  const free = fighters.filter((f) => !t.rows.some((r) => r.fighterId === f.id));
  const top = t.rows.reduce((m, r) => Math.max(m, r.points), 0);

  return (
    <>
      <PageHeader
        eyebrow="Xếp hạng"
        title="Xếp hạng"
        subtitle="Bảng xếp hạng võ sĩ PRO theo hạng cân, cập nhật sau mỗi event. Có thể dùng làm hạt giống cho giải."
        actions={
          <>
            <Button icon="refresh" size="lg" loading={recalc.isPending} onClick={() => recalc.mutate({ id: t.id, label: t.label })}>
              Tính lại điểm
            </Button>
            <Button variant={t.publishedAt ? "default" : "primary"} size="lg" icon="globe" loading={publish.isPending} onClick={() => publish.mutate({ id: t.id, label: t.label, published: !t.publishedAt })}>
              {t.publishedAt ? "Gỡ công khai" : "Công khai bảng"}
            </Button>
          </>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Võ sĩ trong bảng", t.rows.length, "ink"],
          ["Điểm cao nhất", top, "gold"],
          ["Tăng hạng", t.rows.filter((r) => r.move > 0).length, "green"],
          ["Giảm hạng", t.rows.filter((r) => r.move < 0).length, "amber"],
        ]}
      />
      <Tabs value={t.id} onChange={setId} items={tables.map((r) => ({ value: r.id, label: r.label, count: r.rows.length }))} />
      <div className="pr-split">
        <Card>
          <CardHeader
            title={t.label}
            actions={
              <div className="pr-head">
                <Badge tone={t.publishedAt ? "ok" : "pending"}>{t.publishedAt ? `Công khai ${formatDateTime(t.publishedAt)}` : "Chưa công khai"}</Badge>
                <span className="pr-count">Cập nhật {t.updated}</span>
                <Button size="sm" icon="plus" disabled={!free.length} onClick={() => setAdding(true)}>
                  Thêm võ sĩ
                </Button>
              </div>
            }
          />
          {t.rows.length === 0 ? (
            <EmptyState title="Bảng chưa có võ sĩ">
              {free.length ? "Thêm võ sĩ vào bảng, mỗi võ sĩ bắt đầu từ 0 điểm." : "Cần có hồ sơ võ sĩ PRO trước khi thêm vào bảng."}
              {free.length ? (
                <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
                  Thêm võ sĩ
                </Button>
              ) : (
                <Button variant="primary" href="/admin/adFighters">
                  Mở Võ sĩ PRO
                </Button>
              )}
            </EmptyState>
          ) : (
            <Table minWidth={620}>
              <thead>
                <tr>
                  <th>Hạng</th>
                  <th>Võ sĩ</th>
                  <th className="r">Điểm</th>
                  <th className="r">Thay đổi</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, i) => (
                  <tr key={r.id} className="hov">
                    <td>
                      <div className="pr-rank">
                        {i < 3 ? (
                          // eslint-disable-next-line @next/next/no-img-element -- decorative medal, the rank number beside it already says it
                          <img className="pr-medal" {...medalImage((i + 1) as 1 | 2 | 3)} alt="" />
                        ) : (
                          <span className="pr-medal" aria-hidden="true" />
                        )}
                        <b>{i + 1}</b>
                      </div>
                    </td>
                    <td>
                      <div className="pr-two">
                        <b>{r.name}</b>
                        <small>{r.unit}</small>
                        {!r.fighterId && <small className="is-warn">Chưa có hồ sơ PRO</small>}
                      </div>
                    </td>
                    <td className="num">
                      <b className="pr-pt">{r.points}</b>
                    </td>
                    <td className="r">
                      <span className={cn("pr-mv", r.move > 0 && "is-up", r.move < 0 && "is-down")}>
                        {r.move > 0 ? `▲ Tăng ${r.move}` : r.move < 0 ? `▼ Giảm ${-r.move}` : "Giữ nguyên"}
                      </span>
                    </td>
                    <td>
                      <div className="acts pr-acts">
                        <IconButton icon="edit" label={`Điều chỉnh điểm của ${r.name}`} onClick={() => setEditRow({ rowId: r.id, name: r.name, points: r.points })} />
                        <IconButton icon="x" label={`Gỡ ${r.name} khỏi bảng`} tone="red" onClick={() => setRemoving({ rowId: r.id, name: r.name })} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        {rules && (
          <Card>
            <CardHeader title="Cách tính điểm" />
            <dl className="pr-rules">
              {rules.rules.map(([label, pts]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{pts}</dd>
                </div>
              ))}
            </dl>
            <p className="pr-note">{rules.factorNote}</p>
          </Card>
        )}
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
          title="Gỡ võ sĩ khỏi bảng"
          eyebrow={`Xếp hạng · ${t.label}`}
          body={[`Gỡ ${removing.name} khỏi bảng này cùng điểm hiện có.`, "Hồ sơ võ sĩ không bị xóa."]}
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
