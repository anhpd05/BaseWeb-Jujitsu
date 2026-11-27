"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, Icon, IconButton, PageHeader, Select, Table } from "@/components/ui";
import { bracketBadge, categoryLabels, progressBadge, useCategories, useCategory } from "@/features/competition/categories";
import { Corner, MATCH_STATUS, MatchDialogs, scoreLabel, useMatchDialogs, useMatches, dayLabel } from "@/features/competition/matches";
import { initials } from "@/lib/format";
import { useBracket } from "../hooks";
import { BracketBand } from "./BracketBand";
import { KnockoutTree, RoundRobinRounds } from "./BracketTree";
import { MedalAdjustModal } from "./MedalAdjustModal";
import { DrawLoadError } from "./DrawLoadError";

const MEDAL_CLS = { 1: "c-gold", 2: "c-muted", 3: "c-red" } as const;

const BASE = "/btc/draw";

/** OPS-04 · Chi tiết sơ đồ. BTC sees drafts and can correct results / adjust medals. */
export function BracketDetailView({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const { data: c, isError: cErr } = useCategory(categoryId);
  const { data: siblings = [] } = useCategories(c?.eventId ?? "");
  const { data: b, isError: bErr } = useBracket(categoryId);
  const { data: allMatches = [] } = useMatches(c?.eventId ?? "");
  const dialogs = useMatchDialogs();
  const [medals, setMedals] = useState(false);
  if (cErr || bErr) return <DrawLoadError />;
  if (!c || b === undefined) return null;

  // Nội dung chưa có sơ đồ vẫn phải có trong danh sách, không thì ô chọn hiện nhầm nội dung đầu tiên.
  const options = siblings.filter((x) => x.bracket !== "none" || x.id === c.id);
  const matches = allMatches.filter((m) => m.categoryId === c.id).sort((x, y) => x.roundNumber - y.roundNumber || (x.bout ?? 999) - (y.bout ?? 999));
  const byRound = new Map<string, typeof matches>();
  matches.forEach((m) => byRound.set(m.roundLabel, [...(byRound.get(m.roundLabel) ?? []), m]));
  const prog = progressBadge(c);

  const header = (
    <>
      <button type="button" className="back" onClick={() => router.push(BASE)}>
        <Icon name="back" /> Tổng quan sơ đồ
      </button>
      <div className="row" style={{ gap: 10 }}>
        <span className="lbl">Nội dung</span>
        <div style={{ minWidth: "min(380px,100%)" }}>
          <Select
            value={c.id}
            onChange={(e) => router.push(`${BASE}/${e.target.value}`)}
            options={options.map((x) => ({ value: x.id, label: x.name + (x.bracket === "published" ? "" : x.bracket === "draft" ? " · nháp" : " · chưa công khai") }))}
          />
        </div>
      </div>
    </>
  );

  if (!b)
    return (
      <>
        {header}
        <PageHeader tag="SƠ ĐỒ" eyebrow={categoryLabels(c).meta} title={c.name} />
        <Card>
          <EmptyState title="Chưa có sơ đồ">
            {c.name} chưa được tạo sơ đồ.
            <Button variant="primary" onClick={() => router.push(`/btc/draw/${c.id}/config`)}>
              Cấu hình & tạo sơ đồ
            </Button>
          </EmptyState>
        </Card>
      </>
    );

  const done = matches.filter((m) => m.status === "FINISHED").length;
  const champion = b.champion?.name ?? b.standings?.[0]?.name ?? "Chờ kết quả";
  const openMatch = (m: (typeof matches)[number]) => dialogs.open("detail", m);

  return (
    <>
      {header}
      <PageHeader
        tag="SƠ ĐỒ"
        eyebrow={categoryLabels(c).meta}
        title={c.name}
        subtitle={
          <>
            {b.type === "KO" ? "Loại trực tiếp" : "Vòng tròn"} · {b.participants.length} VĐV · {matches.length} trận · đã đấu {done}/{matches.length} · Vô địch:{" "}
            <b style={{ color: "var(--ink)" }}>{champion}</b>
          </>
        }
        actions={
          <>
            <Badge tone={bracketBadge(c).tone}>{bracketBadge(c).label}</Badge>
            {prog && <Badge tone={prog.tone}>{prog.label}</Badge>}
            {b.standings && (
              <Button variant="ghost" icon="medal" onClick={() => setMedals(true)}>
                Điều chỉnh huy chương
              </Button>
            )}
          </>
        }
      />
      <BracketBand category={c} athletes={b.participants.length} matches={matches} />
      {c.bracket === "draft" && (
        <div className="draft-band">
          <Icon name="eyeOff" />
          {" Bản nháp — chưa công khai"}
        </div>
      )}
      <Card>
        <div className="card-h">
          <div className="h2">Sơ đồ</div>
          <div className="legend">
            <span>
              <i className="dot r" />
              Góc đỏ
            </span>
            <span>
              <i className="dot b" />
              Góc xanh
            </span>
            <span>
              <span className="w" style={{ fontFamily: "var(--f-display)", fontSize: 12, color: "var(--black)", background: "var(--green)", padding: "0 4px", fontWeight: 700 }}>
                W
              </span>
              {" Người thắng"}
            </span>
            <span>
              <Badge tone="live">Đang đấu</Badge>
            </span>
          </div>
        </div>
        {b.type === "KO" ? <KnockoutTree bracket={b} onMatchClick={openMatch} /> : <RoundRobinRounds bracket={b} onMatchClick={openMatch} />}
      </Card>
      <div className="split">
        <Card>
          <CardHeader title="Kết quả chung cuộc" actions={b.standings && b.standings.filter((s) => s.rank === 3).length > 1 ? <Badge tone="outline">Đồng hạng 3 · 2 HCĐ</Badge> : undefined} />
          {!b.standings ? (
            <EmptyState title="Chờ kết quả">Chưa có kết quả chung cuộc đã xác nhận cho nội dung này.</EmptyState>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>Hạng</th>
                  <th>Họ tên</th>
                  <th>Năm sinh</th>
                  <th>Đơn vị</th>
                  <th>Huy chương</th>
                  {b.type === "RR" && <th>Điểm thi đấu</th>}
                </tr>
              </thead>
              <tbody>
                {b.standings.map((s) => (
                  <tr key={s.entryId}>
                    <td className={`num ${MEDAL_CLS[s.rank]}`} style={{ fontSize: 24 }}>
                      {s.rank}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {s.name}
                      <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500 }}>{s.tie}</div>
                    </td>
                    <td>{s.year}</td>
                    <td>{s.unit}</td>
                    <td>
                      <span className={`badge b-line ${MEDAL_CLS[s.rank]}`}>
                        <Icon name="medal" />
                        {s.medal}
                      </span>
                    </td>
                    {b.type === "RR" && <td style={{ fontSize: 12 }}>{s.points}</td>}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title="VĐV tham gia" count={<span style={{ color: "var(--muted)" }}>{b.participants.length}</span>} />
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {b.participants.map((p) => (
              <div key={p.entryId} className="lrow">
                <div className="av" style={{ background: p.color, width: 28, height: 28 }}>
                  {initials(p.name)}
                </div>
                <div className="grow">
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>
                    {p.year} · {p.unit}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card>
        <div className="card-h">
          <div className="h2">Danh sách trận theo vòng</div>
          <div className="legend">
            <span>
              <Icon name="eye" /> Chi tiết
            </span>
            <span>
              <Icon name="edit" /> Sửa kết quả
            </span>
            <span>
              <Icon name="file" /> Truy xuất điểm
            </span>
          </div>
        </div>
        {[...byRound].map(([label, rows]) => (
          <div key={label}>
            <div style={{ padding: "10px 18px 0" }} className="h3">
              {label}{" "}
              <small style={{ fontFamily: "var(--f-body)", fontSize: 11, color: "var(--muted)", letterSpacing: ".06em" }}>{rows.length} trận</small>
            </div>
            <Table minWidth={980}>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id} className="hov">
                    <td className="nw" style={{ width: 110 }}>
                      {m.bout ? (
                        <span className="num" style={{ fontSize: 22 }}>
                          #{m.bout}
                        </span>
                      ) : (
                        <span className="tbd">Chưa có số</span>
                      )}
                    </td>
                    <td className="nw" style={{ width: 150 }}>
                      <b>{m.time ?? "Chưa chốt giờ"}</b>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {dayLabel(m)} · {m.slotName ?? "—"}
                      </div>
                    </td>
                    <td>
                      <Corner corner="red" side={m.red} meta={`${m.red.year} · ${m.red.unit}`} />
                    </td>
                    <td>
                      <Corner corner="blue" side={m.blue} meta={`${m.blue.year} · ${m.blue.unit}`} />
                    </td>
                    <td style={{ minWidth: 150 }}>
                      <b className="num" style={{ fontSize: 16 }}>
                        {scoreLabel(m)}
                      </b>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {m.winText} · {m.resultText}
                      </div>
                    </td>
                    <td>
                      <Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>
                    </td>
                    <td>
                      <div className="acts" style={{ flexWrap: "nowrap" }}>
                        <IconButton icon="eye" label="Chi tiết" onClick={() => dialogs.open("detail", m)} />
                        <IconButton icon="edit" label="Sửa kết quả" onClick={() => dialogs.open("edit", m)} />
                        <IconButton icon="file" label="Truy xuất điểm" onClick={() => dialogs.open("score", m)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        ))}
      </Card>
      <MatchDialogs eventId={c.eventId} state={dialogs} />
      {medals && <MedalAdjustModal categoryId={c.id} name={c.name} roundRobin={c.bracketType === "ROUND_ROBIN"} bracket={b} matches={matches} onClose={() => setMedals(false)} />}
    </>
  );
}
