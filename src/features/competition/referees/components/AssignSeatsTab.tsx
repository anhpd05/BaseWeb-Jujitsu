"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Icon, LinkButton } from "@/components/ui";
import { useToast } from "@/store/toast";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { NOW } from "@/lib/clock";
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
  NO_CANDIDATES: "Không có ứng viên trong roster",
  INSUFFICIENT_REFEREES: "Thiếu người sau khi loại cùng đơn vị/trùng giờ",
  SEARCH_LIMIT: "Chạm giới hạn tìm kiếm — chưa chắc thiếu người",
};

const JOB = {
  idle: { label: "Chưa chạy", cls: "b-line" },
  queued: { label: "Đang xếp hàng (queued)", cls: "b-blue" },
  running: { label: "Đang tính (running)", cls: "b-live live" },
  completed: { label: "Hoàn tất (completed)", cls: "b-ok" },
};

type Cell = { rid: string | null; src: string; ok: boolean; draft: boolean; drift: boolean; newTag: string; miss: string };

/** Tab 2: seat grid (hand edits as a draft), proposal job and its review. */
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
  const busy = s.job.phase === "queued" || s.job.phase === "running";

  const cell = (m: AssignMatch, k: SeatRole): Cell => {
    const d = s.seatDraft[m.id];
    let c: Cell = d && k in d ? { rid: d[k]!, src: "manual", ok: false, draft: true, drift: false, newTag: "", miss: "" } : { ...m.seats[k], draft: false, newTag: "", miss: "" };
    if (p) {
      const key = m.id + k;
      const a = p.assign[m.id]?.[k];
      if (key in s.overrides) c = { rid: s.overrides[key], src: "manual", ok: false, draft: true, drift: false, newTag: "", miss: "" };
      else if (a) c = { rid: a.rid, src: a.kind === "kept" ? "kept" : "auto", ok: false, draft: false, drift: false, newTag: a.kind === "new" ? "Mới" : "Giữ", miss: "" };
      c.miss = p.missing.find((x) => x.matchId === m.id && x.role === k)?.reason ?? "";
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
          Roster {sl.name} chưa duyệt hoặc cần xác nhận lại — lưới vẫn xem được nhưng <b>khóa ghi</b>.
        </Alert>
      )}
      <div className="split" style={{ gridTemplateColumns: "minmax(0,1fr) 340px" }}>
        <div className="stack">
          {p && (
            <>
              <Card style={{ borderColor: "var(--amber)" }}>
                <div className="card-h">
                  <div className="row">
                    <div className="h3">Đề xuất · {p.mode}</div>
                    <Badge tone="pending">Chưa chính thức</Badge>
                  </div>
                  <span className="fhelp">
                    Tính lúc {formatDateTime(`${NOW.slice(0, 14)}${p.minute}`)} · kiểm tra lúc {formatDateTime(`${NOW.slice(0, 14)}${p.minute}`)}
                  </span>
                </div>
                <div className="kpis" style={{ borderTop: 0 }}>
                  {(
                    [
                      ["Trận được xếp", `${p.matched}/${p.total}`],
                      ["Ghế mới", p.newSeats],
                      ["Ghế giữ nguyên", p.keptSeats],
                      ["Ghế trống", p.missing.length],
                      ["Trận bỏ qua", p.skipped.length],
                    ] as const
                  ).map(([l, v]) => (
                    <div key={l} className="kpi">
                      <span className="kl">{l}</span>
                      <span className="kval" style={{ fontSize: 34 }}>
                        {v}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="card-b row sb">
                  <div className="tabs" style={{ border: 0 }}>
                    {(
                      [
                        ["grid", "Phân công", undefined],
                        ["warn", "Cảnh báo", p.warnings.length + p.missing.length],
                        ["load", "Lượt làm mỗi trọng tài", undefined],
                      ] as const
                    ).map(([k, l, n]) => (
                      <button key={k} type="button" className={cn("tab", pTab === k && "on")} onClick={() => setPTab(k)}>
                        {l}
                        <span className="n">{n ?? ""}</span>
                      </button>
                    ))}
                  </div>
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
                  <div className="card-h">
                    <div className="h3">Ghế trống & cảnh báo</div>
                  </div>
                  {p.missing.map((x) => (
                    <div key={x.matchId + x.role} className="lrow">
                      <b style={{ width: 56 }}>{x.bout}</b>
                      <span className="tag">{ROLE_LABEL[x.role]}</span>
                      <span className="grow" style={{ fontSize: 12.5 }}>
                        {MISSING_TEXT[x.reason]}
                      </span>
                      <span className="mono">{x.reason}</span>
                    </div>
                  ))}
                  {p.warnings.map((w) => (
                    <div key={w} className="lrow">
                      <span className="wchip">
                        <Icon name="alert" />
                        Cảnh báo
                      </span>
                      <span className="grow" style={{ fontSize: 12.5 }}>
                        {w}
                      </span>
                    </div>
                  ))}
                  <div className="card-f">Trận bỏ qua (đã/đang chấm): {p.skipped.join(", ") || "Không có"}</div>
                </Card>
              )}
              {pTab === "load" && (
                <Card>
                  <div className="tw">
                    <table className="tbl">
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
                              <td className="c num" style={{ color: "var(--redTx)" }}>
                                {x.t}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </>
          )}
          {!p && (
            <div className="row sb">
              <div className="row">
                <span className="h3">Ghế đã lưu · {sl.name}</span>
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
              <div className="tw">
                <table className="tbl seatgrid" style={{ minWidth: 1000 }}>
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
                          <b className="num" style={{ fontSize: 17 }}>
                            {m.bout ? `#${m.bout}` : "—"}
                          </b>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>
                            {m.time} · {m.roundLabel}
                          </div>
                          {m.locked && (
                            <span className="badge" style={{ marginTop: 3 }}>
                              <Icon name="lockSm" />
                              Bảo vệ
                            </span>
                          )}
                        </td>
                        <td style={{ fontSize: 12, minWidth: 200 }}>
                          <b>{m.categoryName}</b>
                          <div>
                            <i className="dot r" />
                            {m.red.name} <span style={{ color: "var(--muted)" }}>{m.red.unitShort}</span>
                          </div>
                          <div>
                            <i className="dot b" />
                            {m.blue.name} <span style={{ color: "var(--muted)" }}>{m.blue.unitShort}</span>
                          </div>
                          <div style={{ fontSize: 10.5, color: "var(--muted)" }}>Trưởng sàn: {m.fixed.MAT ? s.name(m.fixed.MAT) : "—"}</div>
                        </td>
                        {SEAT_ROLES.map((k) => {
                          const c = cell(m, k);
                          const warn = c.rid ? sameClubWarning(m, s.refs.get(c.rid)) : "";
                          return (
                            <td key={k} className="seatc">
                              <button
                                type="button"
                                className={cn("seat", c.draft && "draft", !c.rid && "empty", warn && "warn", m.locked && "prot", c.ok && "ok")}
                                onClick={() => s.openSeat(m, k)}
                                title={c.miss}
                              >
                                <b>{c.rid ? s.name(c.rid) : "Ghế trống"}</b>
                                <span className="sm">
                                  {c.rid && ({ auto: "Máy", manual: "Tay", kept: "Giữ" } as Record<string, string>)[c.src] && (
                                    <i className="tag">{({ auto: "Máy", manual: "Tay", kept: "Giữ" } as Record<string, string>)[c.src]}</i>
                                  )}
                                  {c.newTag && <i className="tag">{c.newTag}</i>}
                                  {c.ok && <Icon name="lockSm" />}
                                  {c.draft && (
                                    <i className="tag" style={{ color: "var(--redTx)", borderColor: "var(--red)" }}>
                                      nháp
                                    </i>
                                  )}
                                </span>
                                {warn && <span className="wchip">{warn}</span>}
                                {c.drift && <span className="wchip grey">Lệch sàn/ngày</span>}
                                {c.miss && <span className="wchip red">{c.miss}</span>}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card-f">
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
              </div>
            </Card>
          )}
        </div>
        <div className="stack">
          <Card>
            <div className="card-h">
              <div className="h3">Tạo đề xuất</div>
              <span className={`badge ${JOB[s.job.phase].cls}`}>{JOB[s.job.phase].label}</span>
            </div>
            <div className="card-b stack" style={{ gap: 10 }}>
              <div className="row sb">
                <span className="lbl">Sàn-buổi cần xếp</span>
                <LinkButton onClick={() => setPick(s.slots.map((x) => x.slotId))}>Cả ngày</LinkButton>
              </div>
              {s.slots.map((x) => (
                <label key={x.slotId} className="check">
                  <input type="checkbox" checked={pick.includes(x.slotId)} onChange={() => setPick(pick.includes(x.slotId) ? pick.filter((z) => z !== x.slotId) : [...pick, x.slotId])} />
                  {x.name} · {x.matches.length} trận
                  {!rosterReady(x) && <span className="wchip red">{x.roster.stale.length ? "Roster cần xác nhận" : "Roster chưa duyệt"}</span>}
                </label>
              ))}
              <span className="lbl">
                {"Cách xử lý ghế "}
                <span className="req">* bắt buộc chọn</span>
              </span>
              {MODES.map((o) => (
                <button key={o.code} type="button" className={cn("chip", mode === o.code && "on")} style={{ textAlign: "left", display: "flex", flexDirection: "column", gap: 2, padding: "9px 11px" }} onClick={() => setMode(o.code)}>
                  <b style={{ fontSize: 12.5 }}>{o.label}</b>
                  <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.8 }}>
                    {o.desc} ·{" "}
                    <span className="mono" style={{ color: "inherit" }}>
                      {o.code}
                    </span>
                  </span>
                </button>
              ))}
              <div className="fhelp">
                Trưởng sàn/Checkvar giữ nguyên ở cả ba chế độ. Luật: khác đơn vị trừ trung lập · tránh trùng giờ · một người một vai/trận · cân bằng tải best effort · bỏ trận đã bắt đầu.
              </div>
              {blocked.length > 0 && <div className="wchip red">Roster chưa sẵn sàng: {blocked.map((x) => x.name).join(", ")}</div>}
              {busy && (
                <>
                  <div className="prog" style={{ height: 8 }}>
                    <i style={{ width: `${s.job.pct}%`, background: "var(--red)" }} />
                  </div>
                  <div className="fhelp">Đang chạy {s.job.elapsed} · kết quả giữ 1 giờ theo tài khoản · không có nút hủy job.</div>
                </>
              )}
              <Button variant="primary" icon="wand" disabled={!pick.length || !mode || busy || blocked.length > 0} onClick={() => mode && s.runProposal(pick, mode)}>
                Tạo đề xuất
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
