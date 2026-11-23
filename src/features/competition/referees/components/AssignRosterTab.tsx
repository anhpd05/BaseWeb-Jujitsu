"use client";

import { Fragment, useState } from "react";
import { Alert, Badge, Button, Card, Icon, LinkButton, SearchInput, Select } from "@/components/ui";
import { useToast } from "@/store/toast";
import { cn } from "@/lib/cn";
import type { FixedRole } from "@/types/domain";
import { ROLE_LABEL, sameClubWarning, type FixedResult } from "@/api/competition/assignments";
import { useApplyFixed, useSaveRoster } from "../assign-hooks";
import { MATCH_STATUS_BADGE } from "./assignShared";
import { rosterReady, type AssignState } from "./AssignView";

/** Tab 1: the mat's referee roster, fixed roles (mat chief / video check) and the match list. */
export function RosterTab({ s }: { s: AssignState }) {
  const toast = useToast();
  const sl = s.slot;
  const base = sl.roster.members;
  const roster = s.rosterDraft[sl.slotId] ?? base;
  const save = useSaveRoster();
  const apply = useApplyFixed();
  const [rq, setRq] = useState("");
  const [onlyNeutral, setOnlyNeutral] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [fx, setFx] = useState({ role: "MAT" as FixedRole, who: roster[0] ?? "", from: "0", to: String(sl.matches.length - 1), whole: true });
  const [fxRes, setFxRes] = useState<(FixedResult & { role: string; who: string }) | null>(null);

  const added = roster.filter((x) => !base.includes(x));
  const removed = base.filter((x) => !roster.includes(x));
  const q = rq.toLowerCase();
  const refs = [...s.refs.values()].filter((r) => (!q || `${r.name} ${r.unitName}`.toLowerCase().includes(q)) && (!onlyNeutral || r.neutral));
  const bouts = sl.matches.map((m, i) => ({ value: String(i), label: `#${m.bout ?? "?"} · ${m.time}` }));

  const runFixed = (clear: boolean) => {
    if (!rosterReady(sl)) return toast("Cần lưu và duyệt roster sàn trước khi chỉ định cố định.", "err");
    apply.mutate(
      { eventId: s.eventId, slotId: sl.slotId, input: { role: fx.role, who: fx.who, whole: fx.whole, from: +fx.from, to: +fx.to, clear } },
      { onSuccess: (r) => setFxRes({ ...r, role: ROLE_LABEL[fx.role], who: clear ? "—" : s.name(fx.who) }) },
    );
  };

  return (
    <>
      {sl.roster.stale.length > 0 && (
        <Alert tone="err">
          <b>Roster {sl.name} cần xác nhận lại</b> sau khi lịch được chốt lại. Đề nghị cũ ({sl.roster.stale.map(s.name).join(", ")}) chưa phải roster có hiệu lực — ghi phân công bị khóa tới khi lưu & duyệt lại.
        </Alert>
      )}
      <div className="split side" style={{ gridTemplateColumns: "320px minmax(0,1fr)" }}>
        <Card>
          <div className="card-h">
            <div className="h3">Roster {sl.name}</div>
            <Badge tone={rosterReady(sl) ? "ok" : "pending"}>{roster.length} người</Badge>
          </div>
          <div className="card-b stack" style={{ gap: 8 }}>
            <SearchInput value={rq} onChange={(e) => setRq(e.target.value)} placeholder="Tên hoặc đơn vị" />
            <button type="button" className={cn("chip", onlyNeutral && "on")} style={{ alignSelf: "flex-start" }} onClick={() => setOnlyNeutral(!onlyNeutral)}>
              Chỉ trung lập
            </button>
            <div style={{ maxHeight: 360, overflowY: "auto", border: "1px solid var(--line)" }}>
              {refs.map((r) => {
                const on = roster.includes(r.id);
                const chg = on !== base.includes(r.id) ? (on ? "+ thêm" : "− bỏ") : "";
                return (
                  <label key={r.id} className="lrow check" style={{ cursor: "pointer", padding: "8px 10px" }}>
                    <input type="checkbox" checked={on} onChange={() => s.setRosterDraft(sl.slotId, on ? roster.filter((x) => x !== r.id) : [...roster, r.id])} />
                    <span className="grow">
                      <b style={{ fontSize: 13 }}>{r.name}</b>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {r.unitShort}
                        {r.neutral && " · trung lập"}
                      </div>
                    </span>
                    {chg && <span className="wchip">{chg}</span>}
                  </label>
                );
              })}
            </div>
            {added.length + removed.length > 0 && (
              <div className="fhelp">
                Chưa lưu: +{added.length} / −{removed.length} người.
              </div>
            )}
            <div className="row">
              <Button variant="ghost" size="sm" onClick={() => s.setRosterDraft(sl.slotId, null)}>
                Hoàn tác
              </Button>
              <Button variant="dark" size="sm" icon="check" loading={save.isPending} onClick={() => save.mutate({ slotId: sl.slotId, name: sl.name, members: roster }, { onSuccess: () => s.setRosterDraft(sl.slotId, null) })}>
                Lưu & duyệt danh sách
              </Button>
            </div>
          </div>
        </Card>
        <div className="stack">
          <Card>
            <div className="card-h">
              <div className="h3">Chỉ định cố định</div>
              <span className="fhelp">Trưởng sàn/Checkvar có phạm vi đoạn trận, không nhất thiết cả giải</span>
            </div>
            <div className="card-b filters" style={{ border: 0, padding: 0, background: "none" }}>
              <div className="f">
                <span className="lbl">Vai</span>
                <Select
                  value={fx.role}
                  onChange={(e) => setFx({ ...fx, role: e.target.value as FixedRole })}
                  options={[
                    { value: "MAT", label: "Trưởng sàn" },
                    { value: "VAR", label: "Checkvar" },
                  ]}
                />
              </div>
              <div className="f w2">
                <span className="lbl">Người (từ roster)</span>
                <Select value={fx.who} onChange={(e) => setFx({ ...fx, who: e.target.value })} options={roster.map((id) => ({ value: id, label: s.name(id) }))} />
              </div>
              <div className="f">
                <span className="lbl">Từ trận</span>
                <Select value={fx.from} onChange={(e) => setFx({ ...fx, from: e.target.value })} options={bouts} />
              </div>
              <div className="f">
                <span className="lbl">Đến trận</span>
                <Select value={fx.to} onChange={(e) => setFx({ ...fx, to: e.target.value })} options={bouts} />
              </div>
              <label className="check f auto">
                <input type="checkbox" checked={fx.whole} onChange={(e) => setFx({ ...fx, whole: e.target.checked })} />
                Cả sàn
              </label>
              <div className="f auto row">
                <Button variant="danger" size="sm" onClick={() => runFixed(true)}>
                  Bỏ chỉ định
                </Button>
                <Button variant="dark" size="sm" loading={apply.isPending} onClick={() => runFixed(false)}>
                  Áp dụng
                </Button>
              </div>
            </div>
            {fxRes && (
              <div className="card-b" style={{ borderTop: "1px solid var(--line)" }}>
                <div className="row sb">
                  <b>
                    Kết quả ghi · {fxRes.role} → {fxRes.who}
                  </b>
                  <LinkButton onClick={() => setFxRes(null)}>Đóng</LinkButton>
                </div>
                <dl className="kv" style={{ marginTop: 8 }}>
                  <dt>Trận đổi ({fxRes.changed.length})</dt>
                  <dd>{fxRes.changed.join(", ") || "—"}</dd>
                  <dt>Bỏ qua ({fxRes.skipped.length})</dt>
                  <dd>{fxRes.skipped.join(", ") || "—"}</dd>
                  <dt>Không đổi ({fxRes.same.length})</dt>
                  <dd>{fxRes.same.join(", ") || "—"}</dd>
                </dl>
                {fxRes.warns.map((w) => (
                  <div key={w} className="wchip" style={{ marginTop: 4 }}>
                    {w}
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <div className="tw">
              <table className="tbl" style={{ minWidth: 880 }}>
                <thead>
                  <tr>
                    <th>Trận</th>
                    <th>Nội dung</th>
                    <th>Đỏ / Xanh</th>
                    <th>Trưởng sàn</th>
                    <th>Checkvar</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {sl.matches.map((m) => {
                    const isOpen = open.has(m.id);
                    const fixed = (k: FixedRole) => {
                      const id = m.fixed[k];
                      return { name: id ? s.name(id) : "Chưa chỉ định", cls: id ? "" : "tbd", warn: id ? sameClubWarning(m, s.refs.get(id)) : "" };
                    };
                    const mat = fixed("MAT");
                    const vr = fixed("VAR");
                    return (
                      <Fragment key={m.id}>
                        <tr className="hov">
                          <td className="nw">
                            <b className="num" style={{ fontSize: 18 }}>
                              {m.bout ? `#${m.bout}` : "—"}
                            </b>
                            <div style={{ fontSize: 11, color: "var(--muted)" }}>
                              {m.time} · {m.roundLabel}
                            </div>
                          </td>
                          <td style={{ fontSize: 12.5 }}>
                            {m.categoryName}
                            <div>
                              <LinkButton
                                icon={isOpen ? "chevU" : "chevD"}
                                style={{ fontSize: 11 }}
                                onClick={() =>
                                  setOpen((o) => {
                                    const n = new Set(o);
                                    if (n.has(m.id)) n.delete(m.id);
                                    else n.add(m.id);
                                    return n;
                                  })
                                }
                              >
                                Thông tin trận
                              </LinkButton>
                            </div>
                          </td>
                          <td style={{ fontSize: 12.5 }}>
                            <div className={m.red.state}>
                              <i className="dot r" />
                              {m.red.name}
                            </div>
                            <div className={m.blue.state}>
                              <i className="dot b" />
                              {m.blue.name}
                            </div>
                          </td>
                          <td>
                            <span className={mat.cls}>{mat.name}</span>
                            {mat.warn && <div className="wchip">{mat.warn}</div>}
                          </td>
                          <td>
                            <span>{vr.name}</span>
                            {vr.warn && <div className="wchip">{vr.warn}</div>}
                          </td>
                          <td>
                            {m.locked ? (
                              <span className={`badge ${MATCH_STATUS_BADGE[m.status]?.cls ?? ""}`}>
                                <Icon name="lockSm" />
                                {MATCH_STATUS_BADGE[m.status]?.label}
                              </span>
                            ) : (
                              <Badge tone="blue">Chưa diễn ra</Badge>
                            )}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="sub">
                            <td colSpan={6} style={{ fontSize: 12 }}>
                              {m.info} · Đỏ: {m.red.name} ({m.red.unit}) · Xanh: {m.blue.name} ({m.blue.unit})
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
