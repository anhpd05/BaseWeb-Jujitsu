"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Alert, Badge, Button, Card, CardHeader, EmptyState, FilterBar, FilterItem, IconButton, PageHeader, Select, Table } from "@/components/ui";
import { bracketBadge, categoryLabels, progressBadge, useCategories, useCategory } from "@/features/competition/categories";
import { Corner, MATCH_STATUS, MatchDialogs, scoreLabel, useMatchDialogs, useMatches, dayLabel } from "@/features/competition/matches";
import { medalImage } from "@/lib/dai-hoi-assets";
import { initials } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import { useBracket } from "../hooks";
import { BracketBand } from "./BracketBand";
import { KnockoutTree, RoundRobinRounds } from "./BracketTree";
import { MedalAdjustModal } from "./MedalAdjustModal";
import { DrawLoadError, DrawLoading } from "./DrawLoadError";

const BASE = "/btc/draw";

/** Chi tiết sơ đồ và kết quả theo vòng; BTC có thể xem bản nháp và điều chỉnh huy chương. */
export function BracketDetailView({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const { data: c, isError: cErr, refetch: refetchCategory } = useCategory(categoryId);
  const { data: siblings = [] } = useCategories(c?.eventId ?? "");
  const { data: b, isError: bErr, refetch: refetchBracket } = useBracket(categoryId);
  const matchesQ = useMatches(c?.eventId ?? "");
  const dialogs = useMatchDialogs();
  const [medals, setMedals] = useState(false);
  if (cErr || bErr || matchesQ.isError)
    return (
      <DrawLoadError
        onRetry={() => {
          if (cErr) refetchCategory();
          if (bErr) refetchBracket();
          if (matchesQ.isError) matchesQ.refetch();
        }}
      />
    );
  if (!c || b === undefined || !matchesQ.data) return <DrawLoading title="Chi tiết sơ đồ" />;

  // Nội dung chưa có sơ đồ vẫn phải có trong danh sách, không thì ô chọn hiện nhầm nội dung đầu tiên.
  const options = siblings.length ? siblings.filter((x) => x.bracket !== "none" || x.id === c.id) : [c];
  const matches = matchesQ.data.filter((m) => m.categoryId === c.id).sort((x, y) => x.roundNumber - y.roundNumber || (x.bout ?? 999) - (y.bout ?? 999));
  const byRound = new Map<string, typeof matches>();
  matches.forEach((m) => byRound.set(m.roundLabel, [...(byRound.get(m.roundLabel) ?? []), m]));
  const prog = progressBadge(c);

  const back = { label: "Tổng quan sơ đồ", onClick: () => router.push(`${BASE}?cat=${encodeURIComponent(c.id)}`) };
  const picker = (
    <FilterBar>
      <FilterItem label="Nội dung" width="lg">
        <Select
          aria-label="Chọn nội dung xem sơ đồ"
          value={c.id}
          onChange={(e) => router.push(`${BASE}/${e.target.value}`)}
          options={options.map((x) => ({ value: x.id, label: `${x.name} · ${bracketBadge(x).label}` }))}
        />
      </FilterItem>
    </FilterBar>
  );

  if (!b)
    return (
      <>
        <PageHeader back={back} eyebrow={`Tổ chức giải · ${c.name}`} title="Chi tiết sơ đồ" subtitle={categoryLabels(c).meta} />
        {picker}
        <Card>
          <EmptyState title="Chưa có sơ đồ">
            {c.name} chưa được tạo sơ đồ.
            <Button variant="primary" href={`${BASE}/${c.id}/config`}>
              Cấu hình & tạo sơ đồ
            </Button>
          </EmptyState>
        </Card>
      </>
    );

  const champion = b.champion?.name ?? b.standings?.[0]?.name;
  const openMatch = (m: (typeof matches)[number]) => dialogs.open("detail", m);

  return (
    <>
      <PageHeader
        back={back}
        eyebrow={`Tổ chức giải · ${c.name}`}
        title="Chi tiết sơ đồ"
        subtitle={
          <>
            {b.type === "KO" ? "Loại trực tiếp" : "Vòng tròn"}
            {champion && (
              <>
                {" · Vô địch: "}
                <b>{champion}</b>
              </>
            )}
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
      <BracketBand athletes={b.participants.length} matches={matches} />
      {picker}
      {c.bracket === "draft" && <Alert tone="warn" icon="eyeOff">Bản nháp — chưa công khai</Alert>}
      <Card>
        <CardHeader title="Sơ đồ" actions={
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
              <span className="dr-w">W</span>
              {" Người thắng"}
            </span>
            <span>
              <Badge tone="live">Đang đấu</Badge>
            </span>
          </div>
        } />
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
                  <th className="r">Hạng</th>
                  <th>Họ tên</th>
                  <th>Năm sinh</th>
                  <th>Đơn vị</th>
                  <th>Huy chương</th>
                  {b.type === "RR" && <th className="r">Điểm thi đấu</th>}
                </tr>
              </thead>
              <tbody>
                {b.standings.map((s) => (
                  <tr key={s.entryId}>
                    <td className="num r">{s.rank}</td>
                    <td className="dr-name">
                      <b>{s.name}</b>
                      <small>{s.tie}</small>
                    </td>
                    <td>{s.year}</td>
                    <td>{s.unit}</td>
                    <td className="nw">
                      <span className="dr-medalcell">
                        <img className="dr-medal" {...medalImage(s.rank, "front")} alt="" />
                        {s.medal}
                      </span>
                    </td>
                    {b.type === "RR" && <td className="r nw">{s.points}</td>}
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title="VĐV tham gia" count={b.participants.length} />
          <div className="dr-plist">
            {b.participants.map((p) => (
              <div key={p.entryId} className="lrow">
                <div className="av dr-av" style={{ background: p.color }} aria-hidden="true">
                  {initials(p.name)}
                </div>
                <div className="grow dr-name">
                  <b>{p.name}</b>
                  <small>
                    {p.year} · {p.unit}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="Danh sách trận theo vòng" />
        <Table minWidth={980}>
          <thead>
            <tr>
              <th>Trận</th>
              <th>Giờ thi đấu</th>
              <th>Góc đỏ</th>
              <th>Góc xanh</th>
              <th>Kết quả</th>
              <th>Trạng thái</th>
              <th className="r">Thao tác</th>
            </tr>
          </thead>
          {[...byRound].map(([label, rows]) => (
            <tbody key={label}>
              <tr className="dr-round">
                <th colSpan={7}>
                  {label} <small>{rows.length} trận</small>
                </th>
              </tr>
              {rows.map((m) => (
                <tr key={m.id} className="hov">
                  <td className="nw dr-bout">{m.bout ? <span className="num">#{m.bout}</span> : <span className="tbd">Chưa có số</span>}</td>
                  <td className="nw">
                    <b>{m.time ?? "Chưa chốt giờ"}</b>
                    <small className="dr-sub">
                      {dayLabel(m)} · {m.slotName ?? "—"}
                    </small>
                  </td>
                  <td>
                    <Corner corner="red" side={m.red} meta={`${m.red.year} · ${m.red.unit}`} />
                  </td>
                  <td>
                    <Corner corner="blue" side={m.blue} meta={`${m.blue.year} · ${m.blue.unit}`} />
                  </td>
                  <td className="dr-result">
                    <b className="num">{scoreLabel(m)}</b>
                    <small className="dr-sub">
                      {m.winText} · {m.resultText}
                    </small>
                  </td>
                  <td>
                    <Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>
                  </td>
                  <td>
                    <div className="acts dr-row-acts">
                      <IconButton icon="eye" label="Chi tiết" onClick={() => dialogs.open("detail", m)} />
                      <Access perm={PERMS.MATCHES_RECORD_RESULT} hide>
                        <IconButton icon="edit" label="Sửa kết quả" onClick={() => dialogs.open("edit", m)} />
                      </Access>
                      <IconButton icon="file" label="Truy xuất điểm" onClick={() => dialogs.open("score", m)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </Table>
      </Card>
      <MatchDialogs eventId={c.eventId} state={dialogs} />
      {medals && <MedalAdjustModal categoryId={c.id} name={c.name} roundRobin={c.bracketType === "ROUND_ROBIN"} bracket={b} matches={matches} onClose={() => setMedals(false)} />}
    </>
  );
}
