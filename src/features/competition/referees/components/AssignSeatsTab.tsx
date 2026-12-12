"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, CardFooter, CardHeader, EmptyState, Icon, KpiStrip, LinkButton, LoadingState, Table, Tabs, WarnChip } from "@/components/ui";
import { useToast } from "@/store/toast";
import { cn } from "@/lib/cn";
import type { SeatRole } from "@/types/domain";
import { ROLE_LABEL, SEAT_ROLES, sameClubWarning, type AssignMatch, type ProposalMode } from "@/api/competition/assignments";
import { useApproveProposal, useSaveSeats } from "../assign-hooks";
import { rosterReady, type AssignState } from "./AssignView";

const MODES: { code: ProposalMode; label: string; desc: string }[] = [
  { code: "fill_empty", label: "Chỉ điền ghế trống", desc: "Giữ mọi ghế đã có người" },
  { code: "keep_manual", label: "Xếp lại ghế máy, giữ ghế tay", desc: "Ghế do máy xếp trước đó được tính lại" },
  { code: "reassign_all", label: "Xếp lại toàn bộ ghế chấm", desc: "Mọi ghế J1–J3 và TT đài được tính lại" },
];

const MISSING_TEXT = {
  NO_CANDIDATES: "Không có ứng viên trong danh sách trọng tài",
  INSUFFICIENT_REFEREES: "Thiếu người sau khi loại cùng đơn vị/trùng giờ",
  SEARCH_LIMIT: "Chạm giới hạn tìm kiếm — chưa chắc thiếu người",
};

const JOB = {
  idle: { label: "Chưa chạy", tone: "outline" },
  running: { label: "Đang tính", tone: "live" },
  completed: { label: "Hoàn tất", tone: "ok" },
} as const;

type Cell = { rid: string | null; src: string; ok: boolean; draft: boolean; drift: boolean; newTag: string; miss: string };

/** Tab phân ghế: chỉnh bản nháp, tạo và duyệt đề xuất phân công trọng tài. */
export function SeatsTab({ s }: { s: AssignState }) {
  const toast = useToast();
  const sl = s.slot;
  const saveSeats = useSaveSeats();
  const approve = useApproveProposal();
  const [pick, setPick] = useState<string[]>(s.slots.map((x) => x.slotId));
  const [mode, setMode] = useState<ProposalMode | "">("");
  const [pTab, setPTab] = useState<"grid" | "warn" | "load">("grid");
  const p = s.proposal && s.proposal.day === s.day ? s.proposal : null;
  const lockWrite = !rosterReady(sl);
  const draftN = Object.keys(s.seatDraft).length;
  const blocked = s.slots.filter((x) => pick.includes(x.slotId) && !rosterReady(x));
  const busy = s.job === "running";

  const cell = (m: AssignMatch, k: SeatRole): Cell => {
    const d = s.seatDraft[m.id];
    let c: Cell = d && k in d ? { rid: d[k]!, src: "manual", ok: false, draft: true, drift: false, newTag: "", miss: "" } : { ...m.seats[k], draft: false, newTag: "", miss: "" };
    if (p) {
      const key = m.id + k;
      const a = p.assign[m.id]?.[k];
      if (key in s.overrides) c = { rid: s.overrides[key], src: "manual", ok: false, draft: true, drift: false, newTag: "", miss: "" };
      else if (a) c = { rid: a.rid, src: a.kind === "kept" ? "kept" : "auto", ok: false, draft: false, drift: false, newTag: a.kind === "new" ? "Mới" : "Giữ", miss: "" };
      const missing = p.missing.find((x) => x.matchId === m.id && x.role === k);
      c.miss = missing ? MISSING_TEXT[missing.reason] : "";
    }
    return c;
  };

  const saveDrafts = () => saveSeats.mutate(s.seatDraft, { onSuccess: () => s.setSeatDraft({}) });

  const loads = new Map<string, { j: number; r: number; mat: number; var: number }>();
  if (p) {
    const L = (id: string) => loads.get(id) ?? (loads.set(id, { j: 0, r: 0, mat: 0, var: 0 }), loads.get(id)!);
    Object.entries(p.assign).forEach(([mid, seats]) =>
      (Object.keys(seats) as SeatRole[]).forEach((k) => {
        const rid = mid + k in s.overrides ? s.overrides[mid + k] : seats[k]!.rid;
        if (rid) L(rid)[k === "REF" ? "r" : "j"]++;
      }),
    );
    s.slots
      .filter((x) => p.slots.includes(x.slotId))
      .forEach((x) =>
        x.matches.forEach((m) => {
          if (m.fixed.MAT) L(m.fixed.MAT).mat++;
          if (m.fixed.VAR) L(m.fixed.VAR).var++;
        }),
      );
  }

  return (
    <>
      {lockWrite && (
        <Alert tone="warn" icon="lockSm">
          Danh sách trọng tài của {sl.name} chưa duyệt hoặc cần xác nhận lại. Duyệt danh sách trước khi lưu phân công.
        </Alert>
      )}
      <div className="as-split is-seats">
        <div className="stack">
          {p && (
            <>
              <Card className="as-proposal">
                <CardHeader title={`Đề xuất · ${MODES.find((m) => m.code === p.mode)?.label}`} actions={
                  <Badge tone="pending">Chưa chính thức</Badge>
                } />
                <div className="as-proposal-kpis">
                  <KpiStrip items={[
                    { label: "Trận được xếp", value: `${p.matched}/${p.total}` },
                    { label: "Ghế mới", value: p.newSeats },
                    { label: "Ghế giữ nguyên", value: p.keptSeats },
                    { label: "Ghế trống", value: p.missing.length },
                    { label: "Trận bỏ qua", value: p.skipped.length },
                  ]} />
                </div>
                <div className="card-b row sb">
                  <Tabs value={pTab} onChange={setPTab} items={[
                    { value: "grid", label: "Phân công" },
                    { value: "warn", label: "Cảnh báo", count: p.warnings.length + p.missing.length },
                    { value: "load", label: "Lượt làm mỗi trọng tài" },
                  ]} />
                  <div className="row">
                    <Button
                      variant="ghost"
                      onClick={() => {
                        s.setProposal(null);
                        toast("Đã bỏ đề xuất. Phân công đã lưu giữ nguyên.");
                      }}
                    >
                      Bỏ đề xuất
                    </Button>
                    <Button variant="ok" fill icon="check" loading={approve.isPending} onClick={() => approve.mutate({ proposal: p, overrides: s.overrides }, { onSuccess: () => s.setProposal(null) })}>
                      Duyệt đề xuất vào bản nháp
                    </Button>
                  </div>
                </div>
              </Card>
              {pTab === "warn" && (
                <Card>
                  <CardHeader title="Ghế trống & cảnh báo" />
                  {!p.missing.length && !p.warnings.length && <EmptyState title="Không có cảnh báo">Mọi ghế trong đề xuất đã có người.</EmptyState>}
                  {p.missing.map((x) => (
                    <div key={x.matchId + x.role} className="lrow">
                      <b className="as-boutno">{x.bout}</b>
                      <span className="tag">{ROLE_LABEL[x.role]}</span>
                      <span className="grow as-cell">{MISSING_TEXT[x.reason]}</span>
                    </div>
                  ))}
                  {p.warnings.map((w) => (
                    <div key={w} className="lrow">
                      <WarnChip>Cảnh báo</WarnChip>
                      <span className="grow as-cell">{w}</span>
                    </div>
                  ))}
                  <CardFooter>Trận bỏ qua (đã/đang chấm): {p.skipped.join(", ") || "Không có"}</CardFooter>
                </Card>
              )}
              {pTab === "load" && (
                <Card>
                  <Table minWidth={600}>
                      <thead>
                        <tr>
                          <th>Trọng tài</th>
                          <th className="c">Giám định</th>
                          <th className="c">TT đài</th>
                          <th className="c">Trưởng sàn</th>
                          <th className="c">Checkvar</th>
                          <th className="c">Tổng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...loads]
                          .map(([id, l]) => ({ id, ...l, t: l.j + l.r + l.mat + l.var }))
                          .sort((a, b) => b.t - a.t)
                          .map((x) => (
                            <tr key={x.id}>
                              <td>
                                <b>{s.name(x.id)}</b>
                              </td>
                              <td className="c num">{x.j}</td>
                              <td className="c num">{x.r}</td>
                              <td className="c num">{x.mat}</td>
                              <td className="c num">{x.var}</td>
                              <td className="c num c-red">
                                {x.t}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </Table>
                </Card>
              )}
            </>
          )}
          {!p && (
            <div className="row sb">
              <div className="row">
                <h2 className="h3">Ghế đã lưu · {sl.name}</h2>
                <Badge tone="pending">Bản nháp · chưa duyệt chính thức với ô chưa khóa</Badge>
              </div>
              {draftN > 0 && (
                <div className="row">
                  <Badge tone="red-outline">{draftN} trận sửa chưa lưu</Badge>
                  <Button variant="ghost" size="sm" onClick={() => s.setSeatDraft({})}>
                    Hủy nháp
                  </Button>
                  <Button variant="dark" size="sm" loading={saveSeats.isPending} onClick={saveDrafts}>
                    Lưu ghế
                  </Button>
                </div>
              )}
            </div>
          )}
          {(!p || pTab === "grid") && (
            <Card>
              <Table minWidth={1000} className="seatgrid">
                  <thead>
                    <tr>
                      <th>Trận</th>
                      <th>Nội dung · võ sĩ</th>
                      <th>J1</th>
                      <th>J2</th>
                      <th>J3</th>
                      <th>TT đài</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sl.matches.map((m) => (
                      <tr key={m.id}>
                        <td className="nw">
                          <b className="num as-bout">{m.bout ? `#${m.bout}` : "—"}</b>
                          <div className="as-meta">
                            {m.time} · {m.roundLabel}
                          </div>
                          {m.locked && (
                            <Badge tone="outline" className="as-guard">
                              <Icon name="lockSm" />
                              Bảo vệ
                            </Badge>
                          )}
                        </td>
                        <td className="as-fighters">
                          <b>{m.categoryName}</b>
                          <div>
                            <i className="dot r" />
                            {m.red.name} <span className="as-dim">{m.red.unitShort}</span>
                          </div>
                          <div>
                            <i className="dot b" />
                            {m.blue.name} <span className="as-dim">{m.blue.unitShort}</span>
                          </div>
                          <div className="as-meta">Trưởng sàn: {m.fixed.MAT ? s.name(m.fixed.MAT) : "—"}</div>
                        </td>
                        {SEAT_ROLES.map((k) => {
                          const c = cell(m, k);
                          const warn = c.rid ? sameClubWarning(m, s.refs.get(c.rid)) : "";
                          const label = `Ghế ${ROLE_LABEL[k]} trận ${m.bout ? `#${m.bout}` : "chưa đánh số"}: ${c.rid ? s.name(c.rid) : "trống"}${c.draft ? ", nháp chưa lưu" : ""}${warn ? `, cảnh báo: ${warn}` : ""}`;
                          return (
                            <td key={k} className="seatc">
                              <button type="button" className={cn("seat", c.draft && "draft", !c.rid && "empty", warn && "warn", m.locked && "prot", c.ok && "ok")} aria-label={label} onClick={() => s.openSeat(m, k)} title={c.miss}>
                                <b>{c.rid ? s.name(c.rid) : "Ghế trống"}</b>
                                <span className="sm">
                                  {c.rid && ({ auto: "Máy", manual: "Tay", kept: "Giữ" } as Record<string, string>)[c.src] && (
                                    <i className="tag">{({ auto: "Máy", manual: "Tay", kept: "Giữ" } as Record<string, string>)[c.src]}</i>
                                  )}
                                  {c.newTag && <i className="tag">{c.newTag}</i>}
                                  {c.ok && <Icon name="lockSm" />}
                                  {c.draft && <i className="tag as-draft">nháp</i>}
                                </span>
                                {warn && <WarnChip icon={false}>{warn}</WarnChip>}
                                {c.drift && <WarnChip icon={false} tone="grey">Lệch sàn/ngày</WarnChip>}
                                {c.miss && <WarnChip icon={false} tone="red">{c.miss}</WarnChip>}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              <CardFooter>
                <div className="legend">
                  <span>
                    <span className="seatkey ok" />
                    Đã duyệt chính thức
                  </span>
                  <span>
                    <span className="seatkey draft" />
                    Nháp chưa lưu
                  </span>
                  <span>
                    <span className="seatkey empty" />
                    Ghế trống
                  </span>
                  <span>
                    <span className="seatkey warn" />
                    Cảnh báo (vẫn chọn được)
                  </span>
                </div>
              </CardFooter>
            </Card>
          )}
        </div>
        <div className="stack">
          <Card>
            <CardHeader title="Tạo đề xuất" actions={<Badge tone={JOB[s.job].tone}>{JOB[s.job].label}</Badge>} />
            <div className="card-b stack as-form">
              <div className="row sb">
                <span className="lbl">Sàn-buổi cần xếp</span>
                <LinkButton onClick={() => setPick(s.slots.map((x) => x.slotId))}>Cả ngày</LinkButton>
              </div>
              {s.slots.map((x) => (
                <label key={x.slotId} className="check">
                  <input type="checkbox" checked={pick.includes(x.slotId)} onChange={() => setPick(pick.includes(x.slotId) ? pick.filter((z) => z !== x.slotId) : [...pick, x.slotId])} />
                  {x.name} · {x.matches.length} trận
                  {!rosterReady(x) && <WarnChip tone="red">{x.roster.stale.length ? "Danh sách cần xác nhận" : "Danh sách chưa duyệt"}</WarnChip>}
                </label>
              ))}
              <span className="lbl">
                {"Cách xử lý ghế "}
                <span className="req">* bắt buộc chọn</span>
              </span>
              <div role="group" aria-label="Cách xử lý ghế" className="as-modes">
                {MODES.map((o) => (
                  <button key={o.code} type="button" className={cn("chip as-mode", mode === o.code && "on")} aria-pressed={mode === o.code} onClick={() => setMode(o.code)}>
                    <b>{o.label}</b>
                    <small>{o.desc}</small>
                  </button>
                ))}
              </div>
              <div className="fhelp">
                Trưởng sàn/Checkvar giữ nguyên ở cả ba chế độ. Luật: khác đơn vị trừ trung lập · tránh trùng giờ · một người một vai/trận · cân bằng tải ở mức tốt nhất có thể · bỏ trận đã bắt đầu.
              </div>
              {blocked.length > 0 && <WarnChip tone="red">Chưa duyệt danh sách trọng tài: {blocked.map((x) => x.name).join(", ")}</WarnChip>}
              {busy && <LoadingState label="Đang tính đề xuất…" />}
              <Button variant="dark" icon="wand" disabled={!pick.length || !mode || busy || blocked.length > 0} onClick={() => mode && s.runProposal(pick, mode)}>
                Tạo đề xuất
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
