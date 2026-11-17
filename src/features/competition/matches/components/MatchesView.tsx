"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardFooter, EmptyState, FilterBar, FilterItem, Icon, IconButton, Input, KpiStrip, PageHeader, Pager, SearchInput, Select, Table, usePagination } from "@/components/ui";
import { useCurrentEvent } from "@/features/competition/events";
import { formatDate, genderLabel } from "@/lib/format";
import type { MatchStatus } from "@/types/domain";
import type { MatchDTO } from "@/api/competition/matches";
import { useDays, useMatches } from "../hooks";
import { dayLabel, MATCH_STATUS, scoreLabel } from "../model";
import { Corner } from "./Corner";
import { ExportScoreModal } from "./ExportScoreModal";
import { LiveTicker } from "./LiveTicker";
import { MatchDialogs, useMatchDialogs } from "./MatchDialogs";

type Sort = "bout" | "time" | "cat" | "status";
const EMPTY = { q: "", cat: "all", status: "all", day: "all", t1: "", t2: "", sort: "bout" as Sort };

const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const SORT_KEY: Record<Sort, (m: MatchDTO) => number> = {
  bout: (m) => m.bout ?? 1e6,
  time: (m) => (m.day ?? 9) * 1e5 + (m.time ? toMin(m.time) : 99999),
  cat: (m) => m.categoryOrder * 100 + m.roundNumber,
  status: (m) => ({ FIGHTING: 0, SCHEDULED: 1, FINISHED: 2, BYE: 3 })[m.status] * 1e6 + (m.bout ?? 99999),
};

/** OPS-06 · Trận đấu (matches of published brackets) */
export function MatchesView() {
  const router = useRouter();
  const { eventId } = useCurrentEvent();
  const { data: all = [] } = useMatches(eventId, { publishedOnly: true });
  const { data: days = [] } = useDays();
  const dialogs = useMatchDialogs();
  const [exporting, setExporting] = useState(false);
  const [f, setF] = useState(EMPTY);
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const q = f.q.trim().toLowerCase();
  const rows = all
    .filter(
      (m) =>
        (!q || `${m.red.known ? m.red.name : ""} ${m.blue.known ? m.blue.name : ""}`.toLowerCase().includes(q)) &&
        (f.cat === "all" || m.categoryId === f.cat) &&
        (f.status === "all" || m.status === f.status) &&
        (f.day === "all" || (f.day === "none" ? !m.day : String(m.day) === f.day)) &&
        (!f.t1 || (m.time && m.time >= f.t1)) &&
        (!f.t2 || (m.time && m.time <= f.t2)),
    )
    .sort((a, b) => SORT_KEY[f.sort](a) - SORT_KEY[f.sort](b));
  const page = usePagination(rows, 12, JSON.stringify(f));
  const count = (s: MatchStatus) => all.filter((m) => m.status === s).length;
  const categories = [...new Map(all.map((m) => [m.categoryId, m.categoryName])).entries()].sort((a, b) => {
    const oa = all.find((m) => m.categoryId === a[0])!.categoryOrder;
    const ob = all.find((m) => m.categoryId === b[0])!.categoryOrder;
    return oa - ob;
  });

  return (
    <>
      <PageHeader
        tag="TRẬN ĐẤU"
        eyebrow="Sắp xếp & Thi đấu"
        title="Trận đấu"
        subtitle="Chỉ gồm trận của nội dung đã công khai sơ đồ. Số trận có thể trống hoặc được đánh lại khi chốt lịch."
        actions={
          <Button variant="ghost" icon="download" onClick={() => setExporting(true)}>
            Xuất lịch sử điểm theo ngày
          </Button>
        }
      />
      <LiveTicker matches={all} />
      <KpiStrip
        items={[
          { label: "Trận công khai", value: all.length },
          { label: "Đang đấu", value: count("FIGHTING"), tone: "red" },
          { label: "Chưa diễn ra", value: count("SCHEDULED"), tone: "blue" },
          { label: "Đã kết thúc", value: count("FINISHED"), tone: "muted" },
          { label: "Chưa có số trận", value: all.filter((m) => !m.bout).length, tone: "amber" },
        ]}
      />
      <FilterBar>
        <FilterItem label="Tìm VĐV" width="lg">
          <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tên VĐV góc đỏ hoặc xanh" />
        </FilterItem>
        <FilterItem label="Nội dung" width="lg">
          <Select value={f.cat} onChange={(e) => set("cat")(e.target.value)} options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map(([value, label]) => ({ value, label }))]} />
        </FilterItem>
        <FilterItem label="Trạng thái">
          <Select
            value={f.status}
            onChange={(e) => set("status")(e.target.value)}
            options={[
              { value: "all", label: "Mọi trạng thái" },
              { value: "FIGHTING", label: "Đang đấu" },
              { value: "SCHEDULED", label: "Chưa diễn ra" },
              { value: "FINISHED", label: "Đã kết thúc" },
            ]}
          />
        </FilterItem>
        <FilterItem label="Ngày thi đấu">
          <Select
            value={f.day}
            onChange={(e) => set("day")(e.target.value)}
            options={[{ value: "all", label: "Mọi ngày" }, ...days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` })), { value: "none", label: "Chưa xếp ngày" }]}
          />
        </FilterItem>
        <FilterItem label="Từ giờ">
          <Input type="time" value={f.t1} onChange={(e) => set("t1")(e.target.value)} />
        </FilterItem>
        <FilterItem label="Đến giờ">
          <Input type="time" value={f.t2} onChange={(e) => set("t2")(e.target.value)} />
        </FilterItem>
        <FilterItem label="Sắp xếp">
          <Select
            value={f.sort}
            onChange={(e) => set("sort")(e.target.value as Sort)}
            options={[
              { value: "bout", label: "Sắp theo số trận" },
              { value: "time", label: "Sắp theo giờ" },
              { value: "cat", label: "Sắp theo nội dung" },
              { value: "status", label: "Sắp theo trạng thái" },
            ]}
          />
        </FilterItem>
        <FilterItem width="auto">
          <Button variant="ghost" icon="refresh" onClick={() => setF(EMPTY)}>
            Đặt lại
          </Button>
        </FilterItem>
      </FilterBar>
      <Card>
        {all.length === 0 && (
          <EmptyState title="Chưa có trận công khai">
            Công khai sơ đồ của ít nhất một nội dung để trận xuất hiện ở đây.
            <Button variant="primary" onClick={() => router.push("/btc/draw")}>
              Đi tới Sơ đồ thi đấu
            </Button>
          </EmptyState>
        )}
        {all.length > 0 && rows.length === 0 && <EmptyState title="Không khớp bộ lọc">Bấm Đặt lại để xem toàn bộ trận.</EmptyState>}
        {rows.length > 0 && (
          <>
            <Table className="inv" minWidth={1200}>
              <thead>
                <tr>
                  <th>Trận</th>
                  <th>Nội dung</th>
                  <th>Giờ</th>
                  <th>Góc đỏ</th>
                  <th>Góc xanh</th>
                  <th>Kết quả</th>
                  <th>Trạng thái</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((m) => (
                  <tr key={m.id} className="hov">
                    <td className="nw">
                      {m.bout ? (
                        <span className="num" style={{ fontSize: 24 }}>
                          {m.bout}
                        </span>
                      ) : (
                        <span className="tbd">Chưa có</span>
                      )}
                    </td>
                    <td style={{ minWidth: 200 }}>
                      <div style={{ fontWeight: 600 }}>{m.categoryName}</div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--muted)" }}>
                        {genderLabel(m.categoryGender)} · {m.roundLabel}
                      </div>
                    </td>
                    <td className="nw">
                      <b>{m.time ?? "Chưa chốt giờ"}</b>
                      <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                        {dayLabel(m)} · {m.slotName ?? "—"}
                      </div>
                    </td>
                    <td>
                      <Corner corner="red" side={m.red} />
                    </td>
                    <td>
                      <Corner corner="blue" side={m.blue} />
                    </td>
                    <td style={{ minWidth: 180 }}>
                      <div className="num" style={{ fontSize: 18 }}>
                        {scoreLabel(m)}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {m.winText}
                        {m.winText && " · "}
                        {m.resultText}
                      </div>
                      {m.winMethod && <div style={{ fontSize: 11, color: "var(--ink2)" }}>{m.winMethod}</div>}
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
            <CardFooter>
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
              <Pager p={page} always />
            </CardFooter>
          </>
        )}
      </Card>
      <MatchDialogs eventId={eventId} state={dialogs} />
      {exporting && <ExportScoreModal eventId={eventId} onClose={() => setExporting(false)} />}
    </>
  );
}
