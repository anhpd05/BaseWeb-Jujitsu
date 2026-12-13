"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Access } from "@/components/layout/Access";
import { Alert, Badge, Button, Card, EmptyState, FilterBar, FilterItem, IconButton, PageHeader, Select, Table } from "@/components/ui";
import { bracketBadge, categoryLabels, progressBadge, useCategories, useCategory } from "@/features/competition/categories";
import { Corner, MATCH_STATUS, MatchDialogs, scoreLabel, useMatchDialogs, useMatches, dayLabel } from "@/features/competition/matches";
import { medalImage } from "@/lib/dai-hoi-assets";
import { cn } from "@/lib/cn";
import { getResults, type Medalist } from "@/api/competition/results";
import { PERMS } from "@/lib/permissions";
import { useBracket } from "../hooks";
import { BracketBand } from "./BracketBand";
import { KnockoutTree, RoundRobinRounds } from "./BracketTree";
import { DrawLoadError, DrawLoading } from "./DrawLoadError";

const BASE = "/btc/draw";
// Các mục của trang: id neo và nhãn mục lục.
const SECTIONS = [["bd-athletes", "VĐV tham gia"], ["bd-bracket", "Sơ đồ thi đấu"], ["bd-matches", "Danh sách trận"], ["bd-results", "Kết quả chung cuộc"]] as const;
const MEDAL_LABEL = { 1: "HCV", 2: "HCB", 3: "HCĐ" } as const;

/** Chi tiết sơ đồ một nội dung, chia 4 mục: VĐV, cây sơ đồ, danh sách trận, kết quả chung cuộc. BTC xem được bản nháp và sửa kết quả trận. */
export function BracketDetailView({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const { data: c, isError: cErr, refetch: refetchCategory } = useCategory(categoryId);
  const { data: siblings = [] } = useCategories(c?.eventId ?? "");
  const { data: b, isError: bErr, refetch: refetchBracket } = useBracket(categoryId);
  const matchesQ = useMatches(c?.eventId ?? "");
  const dialogs = useMatchDialogs();
  const { data: results, isError: resultsErr } = useQuery({ queryKey: ["results", c?.eventId], queryFn: () => getResults(c!.eventId), enabled: !!c?.eventId });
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
  // Trận BYE không đấu thật nên không đưa vào danh sách và số đếm.
  const matches = matchesQ.data.filter((m) => m.categoryId === c.id && !m.bye).sort((x, y) => (x.bout ?? 9999) - (y.bout ?? 9999) || x.roundNumber - y.roundNumber);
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
  // Hạng của nội dung này theo BE (GET /admin/events/:id/results); chưa đấu xong chung kết thì chưa có.
  const podium = results?.podiums.find((p) => p.categoryId === c.id);
  const medalRows = podium
    ? [{ rank: 1 as const, m: podium.gold }, { rank: 2 as const, m: podium.silver }, ...podium.bronze.map((m) => ({ rank: 3 as const, m }))].filter((r): r is { rank: 1 | 2 | 3; m: Medalist } => r.m !== null)
    : [];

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
          </>
        }
      />
      <BracketBand athletes={b.participants.length} matches={matches} champion={champion ?? "—"} />
      {picker}
      {c.bracket === "draft" && <Alert tone="warn" icon="eyeOff">Bản nháp — chưa công khai</Alert>}
      <nav className="bd-toc" aria-label="Các mục của trang">
        {SECTIONS.map(([id, label], i) => (
          <a key={id} href={`#${id}`}>
            <span>{i + 1}</span>
            {label}
          </a>
        ))}
      </nav>

      <section id="bd-athletes" className="bd-sec" aria-labelledby="bd-athletes-h">
        <h2 id="bd-athletes-h" className="bd-h">
          <span className="bd-n">1</span>Danh sách VĐV tham gia<small>{b.participants.length} VĐV</small>
        </h2>
        <Card>
          <Table minWidth={616}>
            <thead>
              <tr>
                <th className="stt" scope="col">STT</th>
                <th>Họ và tên</th>
                <th>Năm sinh</th>
                <th>Đơn vị</th>
              </tr>
            </thead>
            <tbody>
              {b.participants.map((p, i) => (
                <tr key={p.entryId} className="hov">
                  <td className="stt">{i + 1}</td>
                  <td>
                    <b>{p.name}</b>
                  </td>
                  <td>{p.year}</td>
                  <td>
                    {p.unit}
                    {p.unitShort && <span className="bd-code"> ({p.unitShort})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </section>

      <section id="bd-bracket" className="bd-sec" aria-labelledby="bd-bracket-h">
        <h2 id="bd-bracket-h" className="bd-h">
          <span className="bd-n">2</span>Sơ đồ thi đấu (Bracket)
          <small>
            {b.rounds.length} vòng · {matches.length} trận
          </small>
          <span className="bd-h-acts">
            <Button variant="ghost" size="sm" icon="file" onClick={() => window.print()}>
              In sơ đồ
            </Button>
          </span>
        </h2>
        <Card>
          <div className="bd-legend" aria-label="Chú thích">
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
              {" Người thắng (đã có KQ)"}
            </span>
            <Badge tone="live">Đang đấu</Badge>
            <Badge tone="blue">Chờ</Badge>
          </div>
          {b.type === "KO" ? <KnockoutTree bracket={b} onMatchClick={openMatch} /> : <RoundRobinRounds bracket={b} onMatchClick={openMatch} />}
        </Card>
      </section>

      <section id="bd-matches" className="bd-sec" aria-labelledby="bd-matches-h">
        <h2 id="bd-matches-h" className="bd-h">
          <span className="bd-n">3</span>Danh sách trận đấu<small>{matches.length} trận</small>
        </h2>
        <Card>
          {matches.length === 0 ? (
            <EmptyState title="Chưa có trận">Sơ đồ chưa được công khai nên chưa có trận để xếp lịch.</EmptyState>
          ) : (
            <Table minWidth={1036}>
              <thead>
                <tr>
                  <th className="stt" scope="col">STT</th>
                  <th>Trận</th>
                  <th>Giờ thi đấu</th>
                  <th>Vòng</th>
                  <th>Góc đỏ</th>
                  <th>Góc xanh</th>
                  <th>Người thắng</th>
                  <th>Trạng thái</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m, i) => (
                  <tr key={m.id} className={cn("hov", m.status === "FIGHTING" && "is-live")}>
                    <td className="stt">{i + 1}</td>
                    <td className="nw dr-bout">{m.bout ? <span className="num">{m.bout}</span> : <span className="tbd">Chưa có số</span>}</td>
                    <td className="nw">
                      <b>{m.time ?? "Chưa chốt giờ"}</b>
                      <small className="dr-sub">{dayLabel(m)}</small>
                    </td>
                    <td className="nw">
                      <span className="bd-round">{m.roundLabel}</span>
                    </td>
                    <td>
                      <Corner corner="red" side={m.red} meta={`${m.red.year} · ${m.red.unit}`} />
                    </td>
                    <td>
                      <Corner corner="blue" side={m.blue} meta={`${m.blue.year} · ${m.blue.unit}`} />
                    </td>
                    <td>
                      {m.status === "FINISHED" && m.winCorner ? <b className="bd-win">{m.winCorner === "RED" ? m.red.name : m.blue.name}</b> : <span className="tbd">—</span>}
                      {m.status === "FINISHED" && <small className="dr-sub">{scoreLabel(m)}</small>}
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
            </Table>
          )}
        </Card>
      </section>

      <section id="bd-results" className="bd-sec" aria-labelledby="bd-results-h">
        <h2 id="bd-results-h" className="bd-h">
          <span className="bd-n">4</span>Kết quả chung cuộc<small>Huy chương</small>
          <span className="bd-h-acts">
            <Badge tone={podium ? "ok" : "pending"}>{podium ? "Đã có kết quả" : "Chờ kết quả cuối"}</Badge>
          </span>
        </h2>
        <Card>
          <Table minWidth={696}>
            <thead>
              <tr>
                <th className="stt" scope="col">STT</th>
                <th>Hạng</th>
                <th>Họ và tên</th>
                <th>Năm sinh</th>
                <th>Đơn vị</th>
              </tr>
            </thead>
            <tbody>
              {medalRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="bd-empty">
                    {resultsErr ? "Không tải được kết quả chung cuộc." : "Chưa có kết quả chung cuộc."}
                  </td>
                </tr>
              ) : (
                medalRows.map(({ rank, m }, i) => (
                  <tr key={`${rank}-${m.name}`} className={cn("hov", rank === 1 && "is-gold")}>
                    <td className="stt">{i + 1}</td>
                    <td className="nw">
                      <span className="dr-medalcell">
                        <img className="dr-medal" {...medalImage(rank, "front")} alt="" />
                        {MEDAL_LABEL[rank]}
                      </span>
                    </td>
                    <td>
                      <b>{m.name}</b>
                    </td>
                    <td>{m.year}</td>
                    <td>{m.unit}</td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </Card>
      </section>
      <MatchDialogs eventId={c.eventId} state={dialogs} />
    </>
  );
}
