"use client";

import { useState } from "react";
import { SchemaFormModal } from "@/components/patterns";
import { Badge, Button, Card, CardFooter, CardHeader, ConfirmDialog, EmptyState, ErrorState, FilterBar, FilterItem, Icon, IconButton, LoadingState, PageHeader, SearchInput, Select, SignatureBand, Table, Tabs, Tr } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { medalImage } from "@/lib/dai-hoi-assets";
import type { League, LeagueKind, ProEvent, ProEventStatus, ProFighter } from "@/api/competition/pro";
import {
  useAddRankRow,
  useCreateRanking,
  useDeleteFighter,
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
const str = (v: string | boolean | null | undefined) => (typeof v === "string" ? v : "");
const int = (v: string | boolean | null | undefined) => Math.max(0, Math.floor(Number(v) || 0));

/** Màn PRO khi danh sách chính chưa có: giữ tiêu đề trang, hiện đang tải hoặc báo lỗi kèm nút Thử lại. */
function ProPending({ eyebrow, title, what, isError, onRetry }: { eyebrow: string; title: string; what: string; isError: boolean; onRetry: () => void }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} />
      {isError ? (
        <ErrorState what={what} onRetry={onRetry} />
      ) : (
        <Card>
          <LoadingState />
        </Card>
      )}
    </>
  );
}

/** "Không có <noun> khớp “từ khóa” · bộ lọc" — repeats what is being filtered so the empty list is explained. */
const noMatch = (noun: string, parts: (string | false)[]) => `Không có ${noun} khớp ${parts.filter(Boolean).join(" · ")}`;

/** ADM · Event PRO — single-day fight nights; the fight card is ordered by hand. */
export function ProEventsView() {
  const { data: events, isError, refetch } = useProEvents();
  const { data: leagues } = useLeagues();
  const save = useSaveProEvent();
  const saveLeague = useSaveLeague();
  const del = useDeleteProEvent();
  const [q, setQ] = useState("");
  const [league, setLeague] = useState("all");
  const [leagueForm, setLeagueForm] = useState(false);
  const [status, setStatus] = useState<ProEventStatus | "all">("all");
  const [form, setForm] = useState<ProEvent | "new" | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Del>(null);
  const editing = form && form !== "new" ? form : null;

  if (!events) return <ProPending eyebrow="PRO · Đêm thi đấu" title="Event PRO" what="danh sách event" isError={isError} onRetry={() => refetch()} />;

  const proLeagues = (leagues ?? []).filter((l) => LEAGUE_KIND[l.kind].pro);
  const key = q.trim().toLowerCase();
  const rows = events.filter((e) => (!key || e.name.toLowerCase().includes(key)) && (league === "all" || e.leagueId === league) && (status === "all" || e.status === status));
  const filtered = !!key || league !== "all" || status !== "all";
  const clear = () => (setQ(""), setLeague("all"), setStatus("all"));
  const count = (s: ProEventStatus) => events.filter((e) => e.status === s).length;
  const card = events.find((e) => e.id === cardId);

  return (
    <>
      <PageHeader
        eyebrow="PRO · Đêm thi đấu"
        title="Event PRO"
        subtitle="Các đêm thi đấu chuyên nghiệp trong ngày. Bấm một event để mở thẻ đấu: xếp thứ tự trận và ghi kết quả."
        actions={
          <>
            <Button size="lg" icon="plus" onClick={() => setLeagueForm(true)}>
              Thêm hệ thống giải
            </Button>
            <Button variant="primary" size="lg" icon="plus" disabled={!proLeagues.length} title={leagues && !proLeagues.length ? "Cần có hệ thống giải PRO trước khi tạo event." : undefined} onClick={() => setForm("new")}>
              Tạo event
            </Button>
          </>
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
            {!leagues ? null : proLeagues.length ? "Tạo event đầu tiên rồi xếp các trận lên thẻ đấu." : "Cần có một hệ thống giải PRO trước khi tạo event."}
            {proLeagues.length ? (
              <Button variant="primary" icon="plus" onClick={() => setForm("new")}>
                Tạo event
              </Button>
            ) : null}
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title={noMatch("event", [key && `“${q.trim()}”`, league !== "all" && (proLeagues.find((l) => l.id === league)?.name ?? false), status !== "all" && EVENT_STATUS[status].label])}>
            <Button onClick={clear}>Xóa bộ lọc</Button>
          </EmptyState>
        ) : (
          <>
            <Table minWidth={956}>
              <thead>
                <tr>
                  <th className="stt" scope="col">STT</th>
                  <th>Event</th>
                  <th className="r">Bắt đầu</th>
                  <th>Địa điểm</th>
                  <th className="r">Thẻ đấu</th>
                  <th>Trạng thái</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => {
                  const withResult = e.bouts.filter((b) => b.result).length;
                  return (
                    <Tr key={e.id} onActivate={() => setCardId(e.id)}>
                      <td className="stt">{i + 1}</td>
                      <td>
                        <div className="pr-ev">
                          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cloudinary, không qua next/image */}
                          {e.posterUrl ? <img className="pr-thumb" src={e.posterUrl} alt="" /> : <span className="pr-thumb" aria-hidden="true" />}
                          <div className="pr-two">
                            <b>{e.name}</b>
                            <small>{e.leagueName}</small>
                          </div>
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
                    </Tr>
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
      {leagueForm && (
        <SchemaFormModal
          eyebrow="Event PRO"
          title="Thêm hệ thống giải"
          note="Hệ thống giải gom các event cùng loại; cần có một hệ thống PRO trước khi tạo event."
          loading={saveLeague.isPending}
          fields={[
            { key: "name", label: "Tên hệ thống", required: true },
            { key: "kind", label: "Loại", type: "select", required: true, value: "PRO_EVENT", options: (Object.keys(LEAGUE_KIND) as LeagueKind[]).map((k) => ({ value: k, label: LEAGUE_KIND[k].label })) },
            { key: "season", label: "Mùa giải", required: true, value: String(new Date().getFullYear()) },
          ]}
          onClose={() => setLeagueForm(false)}
          onSubmit={(v) => saveLeague.mutate({ id: null, input: { name: str(v.name), kind: str(v.kind) as LeagueKind, season: str(v.season), active: true } }, { onSuccess: () => setLeagueForm(false) })}
        />
      )}
      {form && (
        <SchemaFormModal
          eyebrow={editing ? editing.name : "Event PRO"}
          title={editing ? "Sửa event" : "Tạo event"}
          note=""
          loading={save.isPending}
          fields={[
            { key: "name", label: "Tên event", required: true, value: editing?.name },
            { key: "leagueId", label: "Hệ thống giải", type: "select", required: true, value: editing?.leagueId ?? proLeagues[0]?.id, options: proLeagues.map((l) => ({ value: l.id, label: l.name })) },
            { key: "start", label: "Bắt đầu", type: "datetime-local", required: true, value: editing?.start },
            { key: "venue", label: "Địa điểm", required: true, value: editing?.venue },
            { key: "poster", label: "Poster", type: "upload", uploadKind: "pro_event_poster", value: editing?.posterUrl ?? null },
            { key: "status", label: "Trạng thái", type: "select", required: true, value: editing?.status ?? "UPCOMING", options: (Object.keys(EVENT_STATUS) as ProEventStatus[]).map((s) => ({ value: s, label: EVENT_STATUS[s].label })) },
          ]}
          onClose={() => setForm(null)}
          onSubmit={(v) =>
            save.mutate(
              { id: editing?.id ?? null, input: { name: str(v.name), leagueId: str(v.leagueId), start: str(v.start), venue: str(v.venue), posterUrl: (v.poster as string | null) ?? null, status: str(v.status) as ProEventStatus } },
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

  if (!fighters) return <ProPending eyebrow="PRO · Hồ sơ võ sĩ" title="Võ sĩ PRO" what="danh sách võ sĩ" isError={isError} onRetry={() => refetch()} />;

  const divisions = [...new Set(fighters.map((f) => f.division))];
  const key = q.trim().toLowerCase();
  const matched = fighters.filter((f) => !key || `${f.name} ${f.nickname ?? ""} ${f.unit}`.toLowerCase().includes(key));
  const rows = matched.filter((f) => division === "all" || f.division === division);
  const filtered = !!key || division !== "all";
  const clear = () => (setQ(""), setDivision("all"));

  return (
    <>
      <PageHeader
        eyebrow="PRO · Hồ sơ võ sĩ"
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
              <div className={cn("pf-img", f.corner === "blue" ? "is-blue" : "is-red", f.photoUrl && "has-photo")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cloudinary, không qua next/image */}
                {f.photoUrl && <img className="pf-photo" src={f.photoUrl} alt={`Ảnh ${f.name}`} />}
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
                  <span className={cn("pf-corner", f.corner === "blue" ? "is-blue" : "is-red")}>{f.corner === "blue" ? "Góc xanh" : "Góc đỏ"}</span>
                  {!f.active && <Badge tone="neutral">Ngừng thi đấu</Badge>}
                </div>
                <div className="pf-rec">
                  <span className="is-won">
                    <b>{f.win}</b>Thắng
                  </span>
                  <span className="is-lost">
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
          eyebrow={editing ? editing.name : "Võ sĩ PRO"}
          title={editing ? "Sửa hồ sơ võ sĩ" : "Thêm võ sĩ"}
          note={editing ? "Thành tích là tổng — gồm cả kết quả đã ghi trên thẻ đấu." : ""}
          loading={save.isPending}
          fields={[
            { key: "name", label: "Họ tên", required: true, value: editing?.name },
            { key: "nickname", label: "Biệt danh", value: editing?.nickname },
            { key: "division", label: "Hạng cân", required: true, value: editing?.division, hint: "VD: 66kg, Nữ 52kg" },
            { key: "unit", label: "Đơn vị (viết tắt)", required: true, value: editing?.unit },
            { key: "corner", label: "Góc thi đấu", type: "select", value: editing?.corner ?? "red", options: [{ value: "red", label: "Đỏ" }, { value: "blue", label: "Xanh" }] },
            { key: "rank", label: "Hạng hiện tại", type: "number", value: editing?.rank },
            { key: "win", label: "Thắng", type: "number", value: editing?.win ?? 0 },
            { key: "loss", label: "Thua", type: "number", value: editing?.loss ?? 0 },
            { key: "draw", label: "Hòa", type: "number", value: editing?.draw ?? 0 },
            { key: "active", label: "Đang thi đấu", type: "switch", value: editing?.active ?? true },
            { key: "photo", label: "Ảnh võ sĩ", type: "upload", uploadKind: "pro_fighter_photo", uploadShape: "r34", value: editing?.photoUrl ?? null },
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
                  photoUrl: (v.photo as string | null) ?? null,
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
  const { data: fighters } = useFighters();
  const recalc = useRecalculateRanking();
  const publish = usePublishRanking();
  const setPoints = useSetRankPoints();
  const addRow = useAddRankRow();
  const removeRow = useRemoveRankRow();
  const [id, setId] = useState<string | null>(null);
  const [editRow, setEditRow] = useState<{ rowId: string; name: string; points: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<{ rowId: string; name: string } | null>(null);
  const create = useCreateRanking();
  const [creating, setCreating] = useState(false);
  const createButton = (
    <Button icon="plus" size="lg" variant={tables?.length ? "default" : "primary"} onClick={() => setCreating(true)}>
      Thêm bảng
    </Button>
  );
  const createModal = creating && (
    <SchemaFormModal
      eyebrow="Xếp hạng"
      title="Thêm bảng xếp hạng"
      note="Bảng mới chưa có võ sĩ; thêm võ sĩ sau khi tạo."
      submitLabel="Tạo bảng"
      loading={create.isPending}
      fields={[
        { key: "code", label: "Mã bảng", required: true, hint: "Chữ hoa, không dấu, vd. NWM66." },
        { key: "label", label: "Tên bảng", required: true, hint: "Vd. Ne-Waza Nam 66kg." },
      ]}
      onClose={() => setCreating(false)}
      onSubmit={(v) => create.mutate({ code: str(v.code).trim().toUpperCase(), label: str(v.label).trim() }, { onSuccess: () => setCreating(false) })}
    />
  );

  if (!tables) return <ProPending eyebrow="PRO · Hạng cân" title="Xếp hạng" what="bảng xếp hạng" isError={isError} onRetry={() => refetch()} />;

  if (tables.length === 0) {
    return (
      <>
        <PageHeader eyebrow="PRO · Hạng cân" title="Xếp hạng" subtitle="Bảng xếp hạng võ sĩ PRO theo hạng cân, cập nhật sau mỗi event." />
        <Card>
          <EmptyState title="Chưa có bảng xếp hạng">
            Tạo một bảng cho mỗi hạng cân, rồi thêm võ sĩ PRO vào bảng.
            {createButton}
          </EmptyState>
        </Card>
        {createModal}
      </>
    );
  }

  const t = tables.find((x) => x.id === id) ?? tables[0];
  const free = (fighters ?? []).filter((f) => !t.rows.some((r) => r.fighterId === f.id));
  const top = t.rows.reduce((m, r) => Math.max(m, r.points), 0);

  return (
    <>
      <PageHeader
        eyebrow="PRO · Hạng cân"
        title="Xếp hạng"
        subtitle="Bảng xếp hạng võ sĩ PRO theo hạng cân, cập nhật sau mỗi event. Có thể dùng làm hạt giống cho giải."
        actions={
          <>
            {createButton}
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
              {!fighters ? null : free.length ? "Thêm võ sĩ vào bảng, mỗi võ sĩ bắt đầu từ 0 điểm." : "Cần có hồ sơ võ sĩ PRO trước khi thêm vào bảng."}
              {!fighters ? null : free.length ? (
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
                  <Tr key={r.id} hover>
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
                        {r.move > 0 && <Icon name="up" size={12} />}
                        {r.move < 0 && <Icon name="down" size={12} />}
                        {r.move > 0 ? `Tăng ${r.move}` : r.move < 0 ? `Giảm ${-r.move}` : "Giữ nguyên"}
                      </span>
                    </td>
                    <td>
                      <div className="acts pr-acts">
                        <IconButton icon="edit" label={`Điều chỉnh điểm của ${r.name}`} onClick={() => setEditRow({ rowId: r.id, name: r.name, points: r.points })} />
                        <IconButton icon="x" label={`Gỡ ${r.name} khỏi bảng`} tone="red" onClick={() => setRemoving({ rowId: r.id, name: r.name })} />
                      </div>
                    </td>
                  </Tr>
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
          eyebrow={`${editRow.name} · ${t.label}`}
          title="Điều chỉnh điểm"
          note="Điều chỉnh tay — bảng sắp xếp lại khi bấm Tính lại điểm."
          loading={setPoints.isPending}
          fields={[{ key: "points", label: "Điểm", type: "number", required: true, value: editRow.points }]}
          onClose={() => setEditRow(null)}
          onSubmit={(v) => setPoints.mutate({ id: t.id, rowId: editRow.rowId, name: editRow.name, points: int(v.points) }, { onSuccess: () => setEditRow(null) })}
        />
      )}
      {adding && (
        <SchemaFormModal
          eyebrow={t.label}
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
          eyebrow={`${removing.name} · ${t.label}`}
          body={[`Gỡ ${removing.name} khỏi bảng này cùng điểm hiện có.`, "Hồ sơ võ sĩ không bị xóa."]}
          confirmLabel="Gỡ khỏi bảng"
          danger
          loading={removeRow.isPending}
          onConfirm={() => removeRow.mutate({ id: t.id, ...removing }, { onSuccess: () => setRemoving(null) })}
          onClose={() => setRemoving(null)}
        />
      )}
      {createModal}
    </>
  );
}
