"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, EmptyState, ErrorState, FilterBar, FilterItem, Gauge, Icon, IconButton, Input, LinkButton, LoadingState, PageHeader, SearchInput, Select, SignatureBand, Table, Tabs, Tr, WarnChip } from "@/components/ui";
import { Access } from "@/components/layout/Access";
import { useCan } from "@/context/AuthContext";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { weekday } from "@/features/competition/schedule";
import { PERMS } from "@/lib/permissions";
import { formatDate, genderLabel, initials, pad2 } from "@/lib/format";
import type { WeighCorner, WeighEntry } from "@/api/competition/weigh-in";
import { useWeighAutosave, useWeighDay } from "../hooks";
import { WeighCommitModal } from "./WeighCommitModal";

type Known = Extract<WeighCorner, { tbd: false }>;
type Row = WeighCorner & { e?: WeighEntry; locked?: boolean };
type StatusFilter = "all" | "pending" | "done" | "fail";
type GenderFilter = "all" | "M" | "F";

/** "62,5" and "62.5" both count: the operator types the decimal comma. */
const kgNum = (s: string) => parseFloat(s.replace(",", "."));

/** Cân theo ngày: nhập số theo bảng hạng cân hoặc trạm cân; thay đổi tự lưu. */
export function WeighDayView({ day }: { day: number }) {
  const router = useRouter();
  const ev = useCurrentEvent();
  const { eventId } = ev;
  const dayQ = useWeighDay(eventId, day);
  const data = dayQ.data;
  const auto = useWeighAutosave(eventId, day);
  const canSave = useCan(PERMS.WEIGH_IN_SAVE);
  const [layout, setLayout] = useState<"A" | "B">("A");
  const [q, setQ] = useState("");
  const [st, setSt] = useState<StatusFilter>("all");
  const [g, setG] = useState<GenderFilter>("all");
  const [age, setAge] = useState("all");
  const [committing, setCommitting] = useState(false);
  const back = { label: "Danh sách ngày cân", onClick: () => router.push("/btc/weighList") };
  if (!ev.event || ev.isError || dayQ.isError || !data) {
    return (
      <>
        <PageHeader back={back} eyebrow="Vận hành thi đấu · Cân võ sĩ" title={`Cân ngày ${day}`} />
        <EventBoundary ev={ev}>
          {dayQ.isError ? <ErrorState what="danh sách cân trong ngày" onRetry={() => dayQ.refetch()} /> : <Card><LoadingState /></Card>}
        </EventBoundary>
      </>
    );
  }

  const { summary: d, corners } = data;
  const s = d.stats;
  const rows: Row[] = corners.map((c) => {
    if (c.tbd) return c;
    const e = auto.entry(c.entryId, c.entry);
    return { ...c, e, locked: !canSave || e.committed || c.matchFinished || d.committed };
  });
  const query = q.trim().toLowerCase();
  const filtered = !!query || st !== "all" || g !== "all" || age !== "all";
  const shown = rows.filter((r) => {
    if (r.tbd) return (!query || r.placeholder.toLowerCase().includes(query)) && st === "all" && g === "all" && (age === "all" || r.ageGroup === age);
    const k = r as Known & Row;
    return (
      (!query || `${k.name} ${k.unit}`.toLowerCase().includes(query)) &&
      (st === "all" || (st === "pending" ? !k.e!.status : st === "done" ? !!k.e!.status : k.e!.status === "FAIL")) &&
      (g === "all" || k.gender === g) &&
      (age === "all" || k.ageGroup === age)
    );
  });
  const groups = new Map<string, Row[]>();
  shown.forEach((r) => groups.set(r.categoryName, [...(groups.get(r.categoryName) ?? []), r]));
  const ages = [...new Set(corners.map((c) => c.ageGroup))];
  const reset = () => {
    setQ("");
    setSt("all");
    setG("all");
    setAge("all");
  };

  const now = (id: number) => {
    const t = new Date();
    auto.set(id, { time: `${pad2(t.getHours())}:${pad2(t.getMinutes())}` });
  };
  const over = (r: Known & Row) => !!r.e!.kg && !!r.limitKg && kgNum(r.e!.kg) > r.limitKg;
  const badge = (e: WeighEntry) => (e.status === "PASS" ? <Badge tone="ok">Đạt</Badge> : e.status === "FAIL" ? <Badge tone="red">Rớt cân</Badge> : <Badge>Chưa cân</Badge>);
  const lockText = (r: Known & Row) => (r.matchFinished ? "Trận đã đấu" : "Đã chốt");
  const overText = (r: Known & Row) => `Vượt ${(kgNum(r.e!.kg) - r.limitKg!).toFixed(1)} kg — chưa tự đánh Rớt`;
  const cornerName = (r: Row) => (r.corner === "red" ? "Đỏ" : "Xanh");

  return (
    <>
      <PageHeader
        back={back}
        eyebrow={`Vận hành thi đấu · ${weekday(d.date)} ${formatDate(d.date)}`}
        title={`Cân ngày ${day}`}
        subtitle={
          <>
            {d.mats} sàn · {d.matches} trận · <Badge tone="outline">{auto.saving ? "Đang lưu…" : d.savedAt ? `Tự lưu lúc ${d.savedAt}` : "Chưa có thay đổi"}</Badge>
          </>
        }
        actions={
          d.committed ? (
            <Badge tone="ink" className="wg-done">
              <Icon name="lockSm" />
              Đã chốt cân
            </Badge>
          ) : (
            <Access perm={PERMS.WEIGH_IN_COMMIT} hide>
              {/* Chờ tự lưu xong mới cho chốt: BE chốt theo dữ liệu đã lưu, không theo thay đổi còn trên màn. */}
              <Button variant="primary" size="lg" icon="lockSm" disabled={auto.saving} title={auto.saving ? "Đang lưu số cân, chờ lưu xong" : undefined} onClick={() => setCommitting(true)}>
                {auto.saving ? "Đang lưu…" : "Chốt cân"}
              </Button>
            </Access>
          )
        }
      />
      <SignatureBand
        kind="gauge"
        visual={<Gauge percent={s.total ? (s.weighed / s.total) * 100 : 0} size={168} />}
        stats={[
          ["Đã cân", `${s.weighed}/${s.total}`, "ink"],
          ["Đạt", s.passed, "green"],
          ["Chưa cân", s.pending, "amber"],
          ["Rớt cân", s.failed, "red"],
        ]}
        caption={`Kim cân ngày ${day} — góc chờ thắng trận nguồn không tính vào tổng`}
      />
      <Tabs
        label="Cách xem"
        value={layout}
        onChange={setLayout}
        items={[
          { value: "A", label: "Bảng theo hạng cân" },
          { value: "B", label: "Trạm cân" },
        ]}
      />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên VĐV hoặc đơn vị" aria-label="Tìm theo tên VĐV hoặc đơn vị" />
        </FilterItem>
        <FilterItem label="Trạng thái cân">
          <Select
            aria-label="Lọc theo trạng thái cân"
            value={st}
            onChange={(e) => setSt(e.target.value as StatusFilter)}
            options={[
              { value: "all", label: "Tất cả" },
              { value: "pending", label: "Chưa cân" },
              { value: "done", label: "Đã cân" },
              { value: "fail", label: "Rớt cân" },
            ]}
          />
        </FilterItem>
        <FilterItem label="Giới tính">
          <Select
            aria-label="Lọc theo giới tính"
            value={g}
            onChange={(e) => setG(e.target.value as GenderFilter)}
            options={[
              { value: "all", label: "Nam và nữ" },
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
            ]}
          />
        </FilterItem>
        <FilterItem label="Lứa tuổi">
          <Select aria-label="Lọc theo lứa tuổi" value={age} onChange={(e) => setAge(e.target.value)} options={[{ value: "all", label: "Mọi lứa" }, ...ages.map((a) => ({ value: a, label: a }))]} />
        </FilterItem>
        {filtered && (
          <FilterItem width="auto">
            <LinkButton onClick={reset}>Xóa bộ lọc</LinkButton>
          </FilterItem>
        )}
      </FilterBar>
      <Alert tone="info">
        Kg vượt hạng chỉ được <b>tô cảnh báo</b>, không tự đánh Rớt. Góc cùng hồ sơ đăng ký trong ngày dùng chung số liệu cân. Trận đã đấu hoặc góc đã chốt chỉ xem.
        {s.tbd > 0 && ` Có ${s.tbd} góc chờ người thắng trận nguồn nên chưa nhập cân được.`}
      </Alert>
      {shown.length === 0 && (
        <Card>
          {corners.length === 0 ? (
            <EmptyState title="Chưa có trận cần cân">
              Trận xuất hiện ở đây sau khi chốt lịch cho ngày này.
              <Button href="/btc/schedule">Mở lịch thi đấu</Button>
            </EmptyState>
          ) : (
            <EmptyState title="Không có góc phù hợp">
              {query ? `Không thấy “${q.trim()}” với bộ lọc hiện tại.` : "Không có góc nào khớp bộ lọc hiện tại."}
              <Button onClick={reset}>Xóa bộ lọc</Button>
            </EmptyState>
          )}
        </Card>
      )}

      {layout === "A" &&
        [...groups].map(([name, list]) => {
          const first = list[0];
          const free = list.filter((r): r is Known & Row => !r.tbd && !r.locked && !r.e!.status && !over(r as Known & Row));
          return (
            <Card key={name}>
              <CardHeader
                title={name}
                actions={
                  <div className="wg-group">
                    <Badge tone="outline">{first.limitKg ? `≤ ${first.limitKg} kg` : "Không chia kg"}</Badge>
                    <span className="wg-sum">
                      {list.length} dòng · {list.filter((r) => !r.tbd && r.e?.status).length} đã cân · <b className="c-red">{list.filter((r) => !r.tbd && r.e?.status === "FAIL").length} rớt</b>
                      {list.some((r) => r.locked) && ` · ${list.filter((r) => r.locked).length} khóa`}
                    </span>
                    {free.length > 0 && (
                      <Button variant="ok" size="sm" icon="checkcheck" onClick={() => free.forEach((r) => auto.set(r.entryId, { status: "PASS" }))}>
                        Đạt cho {free.length} dòng chưa cân
                      </Button>
                    )}
                  </div>
                }
              />
              <Table minWidth={920} className="wg-table">
                <thead>
                  <tr>
                    <th className="stt" scope="col">STT</th>
                    <th>Trận</th>
                    <th>VĐV</th>
                    <th>Giờ cân</th>
                    <th className="r">Cân nặng</th>
                    <th>Kết quả</th>
                    <th className="r">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((r, i) => {
                    const key = `${r.matchId}:${r.corner}`;
                    return r.tbd ? (
                      <Tr key={key} className={`wg-corner is-${r.corner}`}>
                        <td className="stt">{i + 1}</td>
                        <td>
                          <b>#{r.bout ?? "?"}</b>
                          <div className="wg-sub">{r.roundLabel} · {cornerName(r)}</div>
                        </td>
                        <td className="tbd">{r.placeholder}</td>
                        <td colSpan={4} className="fhelp">Chưa xác định VĐV — không nhập cân</td>
                      </Tr>
                    ) : (
                      <WeighRow key={key} stt={i + 1} r={r as Known & Row} cornerName={cornerName(r)} over={over(r as Known & Row)} overText={overText(r as Known & Row)} lockText={lockText(r as Known & Row)} set={auto.set} now={now} badge={badge(r.e!)} />
                    );
                  })}
                </tbody>
              </Table>
            </Card>
          );
        })}

      {layout === "B" && (
        <div className="wg-stations">
          {shown.map((r) => (
            <Card key={`${r.matchId}:${r.corner}`} className={`station ${r.corner}`}>
              {r.tbd ? (
                <div className="card-b">
                  <div className="row sb">
                    <b>
                      #{r.bout ?? "?"} · {cornerName(r)}
                    </b>
                    <Badge tone="outline">Chờ người</Badge>
                  </div>
                  <div className="tbd wg-st-tbd">{r.placeholder}</div>
                  <div className="wg-sub">{r.categoryName}</div>
                </div>
              ) : (
                (() => {
                  const k = r as Known & Row;
                  return (
                    <div className="card-b stack">
                      <div className="row sb">
                        <div className="who">
                          <div className="av">{initials(k.name)}</div>
                          <div>
                            <div className="n">{k.name}</div>
                            <div className="m">
                              {k.unitShort} · {genderLabel(k.gender)} · {k.ageGroup}
                            </div>
                          </div>
                        </div>
                        {badge(k.e!)}
                      </div>
                      <div className="wg-st-meta">
                        #{k.bout} · {k.roundLabel} · {k.categoryName} · {k.limitKg ? `≤ ${k.limitKg} kg` : "Không chia kg"}
                      </div>
                      <div className="row wg-st-act">
                        <Input
                          aria-label={`Cân nặng (kg): ${k.name}`}
                          className="wg-kg is-station"
                          invalid={over(k)}
                          value={k.e!.kg}
                          onChange={(e) => auto.set(k.entryId, { kg: e.target.value })}
                          placeholder="kg"
                          inputMode="decimal"
                          disabled={k.locked}
                        />
                        <Button variant="ok" fill={k.e!.status === "PASS"} aria-label={`Đạt: ${k.name}`} aria-pressed={k.e!.status === "PASS"} disabled={k.locked} onClick={() => auto.set(k.entryId, { status: "PASS" })}>
                          Đạt
                        </Button>
                        <Button variant="danger" fill={k.e!.status === "FAIL"} aria-label={`Rớt: ${k.name}`} aria-pressed={k.e!.status === "FAIL"} disabled={k.locked} onClick={() => auto.set(k.entryId, { status: "FAIL" })}>
                          Rớt
                        </Button>
                      </div>
                      {over(k) && <WarnChip>{overText(k)}</WarnChip>}
                      {k.locked && <WarnChip tone="grey" icon={false}>{lockText(k)}</WarnChip>}
                    </div>
                  );
                })()
              )}
            </Card>
          ))}
        </div>
      )}
      {committing && <WeighCommitModal eventId={eventId} day={day} corners={rows.map((r) => (r.tbd ? r : { ...r, entry: r.e! }))} stats={s} onClose={() => setCommitting(false)} />}
    </>
  );
}

function WeighRow({ stt, r, cornerName, over, overText, lockText, set, now, badge }: {
  stt: number;
  r: Known & Row;
  cornerName: string;
  over: boolean;
  overText: string;
  lockText: string;
  set: (id: number, patch: Partial<WeighEntry>) => void;
  now: (id: number) => void;
  badge: React.ReactNode;
}) {
  const e = r.e!;
  return (
    <Tr className={`wg-corner is-${r.corner}`}>
      <td className="stt">{stt}</td>
      <td>
        <b>#{r.bout}</b>
        <div className="wg-sub">
          {r.roundLabel} · {cornerName}
        </div>
      </td>
      <td>
        <div className="who">
          <div className="av">{initials(r.name)}</div>
          <div>
            <div className="n">{r.name}</div>
            <div className="m">{r.unit}</div>
          </div>
        </div>
      </td>
      <td><div className="row wg-cell">
        <Input className="wg-time" type="time" aria-label={`Giờ cân: ${r.name}`} value={e.time} onChange={(ev) => set(r.entryId, { time: ev.target.value })} disabled={r.locked} />
        <Button variant="ghost" size="sm" disabled={r.locked} aria-label={`Điền giờ hiện tại: ${r.name}`} onClick={() => now(r.entryId)} title="Điền giờ hiện tại">
          Giờ hiện tại
        </Button>
      </div></td>
      <td className="r"><div className="row wg-cell">
        <Input
          aria-label={`Cân nặng (kg): ${r.name}`}
          className="wg-kg"
          invalid={over}
          value={e.kg}
          onChange={(ev) => set(r.entryId, { kg: ev.target.value })}
          placeholder="—"
          inputMode="decimal"
          disabled={r.locked}
        />
        <span className="wg-unit">kg</span>
      </div></td>
      <td><div className="row wg-cell">
        <Button variant={e.status === "PASS" ? "ok" : "ghost"} fill={e.status === "PASS"} size="sm" aria-label={`Đạt: ${r.name}`} aria-pressed={e.status === "PASS"} disabled={r.locked} onClick={() => set(r.entryId, { status: "PASS" })}>
          Đạt
        </Button>
        <Button variant={e.status === "FAIL" ? "danger" : "ghost"} fill={e.status === "FAIL"} size="sm" aria-label={`Rớt: ${r.name}`} aria-pressed={e.status === "FAIL"} disabled={r.locked} onClick={() => set(r.entryId, { status: "FAIL" })}>
          Rớt
        </Button>
        <IconButton icon="x" label={`Xóa kết quả cân: ${r.name}`} size={30} disabled={r.locked} onClick={() => set(r.entryId, { status: null })} />
      </div></td>
      <td className="wg-state r">
        {badge}
        {over && <div><WarnChip>{overText}</WarnChip></div>}
        {r.locked && <div><WarnChip tone="grey" icon={false}>{lockText}</WarnChip></div>}
      </td>
    </Tr>
  );
}
