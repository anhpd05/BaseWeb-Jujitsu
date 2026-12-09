"use client";

import { Access } from "@/components/layout/Access";
import { Alert, Badge, Button, DocumentPreview, Help, IconButton, KeyValue, Modal } from "@/components/ui";
import { PERMS } from "@/lib/permissions";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";
import { registrationView } from "../model";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

/** Position of this entry in the list the user opened it from, to step through entries without closing. */
export type ReviewNav = { pos: number; total: number; prev?: () => void; next?: () => void };

/**
 * Everything about one entry and every decision on it: personal data, ID card images, team, other entries;
 * approve / reject (pending), edit snapshot / disqualify (confirmed), approve again (disqualified), remove.
 * `onDone` runs after approve / reject succeeds (the list view moves on to the next entry).
 */
export function ReviewModal({ registration: r, actions, onClose, nav, onDone, onOpen }: {
  registration: RegistrationDTO;
  actions: RegistrationActions;
  onClose: () => void;
  nav?: ReviewNav;
  onDone?: () => void;
  /** Opens another dialog on this entry (snapshot, disqualify, remove). */
  onOpen?: (kind: "snapshot" | "disqualify" | "remove") => void;
}) {
  const v = registrationView(r);
  const target = { id: r.id, name: v.name };
  const done = { onSuccess: onDone ?? onClose };
  const busy = actions.approve.isPending || actions.reject.isPending;

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`Hồ sơ #${r.id} · ${v.unit}`}
      title={v.name}
      footerStart={
        <div className="row" style={{ gap: 6 }}>
          {nav && (
            <>
              <IconButton icon="back" label="Hồ sơ trước" onClick={nav.prev} disabled={!nav.prev} />
              <span className="lbl" style={{ minWidth: 48, justifyContent: "center" }}>
                {nav.pos} / {nav.total}
              </span>
              <IconButton icon="chevron" label="Hồ sơ sau" onClick={nav.next} disabled={!nav.next} />
            </>
          )}
          {onOpen && (
            <Access perm={PERMS.REGISTRATIONS_DELETE} hide>
              <IconButton icon="trash" label="Gỡ hồ sơ khỏi giải" tone="red" onClick={() => onOpen("remove")} />
            </Access>
          )}
        </div>
      }
      note=""
      actions={
        <>
          {r.status === "PENDING" && (
            <>
              <Access perm={PERMS.REGISTRATIONS_REJECT} hide>
                <Button variant="danger" loading={actions.reject.isPending} loadingText="Đang từ chối…" disabled={busy} onClick={() => actions.reject.mutate(target, done)}>
                  Từ chối
                </Button>
              </Access>
              <Access perm={PERMS.REGISTRATIONS_APPROVE} hide>
                <Button variant="primary" icon="check" loading={actions.approve.isPending} loadingText="Đang duyệt…" disabled={busy} onClick={() => actions.approve.mutate(target, done)}>
                  Duyệt
                </Button>
              </Access>
            </>
          )}
          {r.status === "CONFIRMED" && onOpen && (
            <>
              <Access perm={PERMS.REGISTRATIONS_UPDATE_SNAPSHOT} hide>
                <Button variant="ghost" icon="edit" onClick={() => onOpen("snapshot")}>
                  Sửa bản chụp
                </Button>
              </Access>
              <Access perm={PERMS.REGISTRATIONS_DISQUALIFY} hide>
                <Button variant="danger" icon="flagSm" onClick={() => onOpen("disqualify")}>
                  Loại
                </Button>
              </Access>
            </>
          )}
          {r.status === "DISQUALIFIED" && (
            <Access perm={PERMS.REGISTRATIONS_APPROVE} hide>
              <Button variant="primary" icon="check" loading={actions.approve.isPending} loadingText="Đang duyệt…" onClick={() => actions.approve.mutate(target, done)}>
                Duyệt lại
              </Button>
            </Access>
          )}
        </>
      }
    >
      {v.warnings.map((w) => (
        <Alert key={w.text} tone={w.severe ? "err" : "warn"}>
          {w.text}
        </Alert>
      ))}
      <div className="split" style={{ gridTemplateColumns: "minmax(0,1fr) 150px" }}>
        <KeyValue
          items={[
            ["Họ tên", <b key="n">{v.name}</b>],
            ["Ngày sinh", `${v.dob} · ${v.age} tuổi tại giải`],
            ["Giới tính", v.gender],
            ["CCCD", v.cccdFull, "mono"],
            ["Đơn vị", v.unit],
            [
              "Nội dung",
              <>
                <b>{v.category}</b>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{v.categoryMeta}</div>
              </>,
            ],
            ["Ngày nộp", v.submitted],
            ["Trạng thái", <RegistrationStatusBadge key="s" status={r.status} />],
          ]}
        />
        <div className="stack" style={{ gap: 6 }}>
          <span className="lbl">Ảnh 3×4</span>
          <DocumentPreview shape="r34" present={!!r.athlete.avatar} label="ẢNH 3×4" />
        </div>
      </div>
      <div className="fgrid">
        <div className="field">
          <span className="lbl">CCCD mặt trước</span>
          <DocumentPreview present={!!r.athlete.cccdFront} label="MẶT TRƯỚC" />
        </div>
        <div className="field">
          <span className="lbl">CCCD mặt sau</span>
          <DocumentPreview present={!!r.athlete.cccdBack} label="MẶT SAU" />
        </div>
      </div>
      {r.isTeam && (
        <div className="stack" style={{ gap: 6 }}>
          <span className="lbl">Thành viên đội</span>
          {v.members.map((m, i) => (
            <div key={i} className="row" style={{ fontSize: 13 }}>
              <b>{m.name}</b>
              <span style={{ color: "var(--muted)" }}>
                {m.gender} · {m.year} · CCCD {m.cccd}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="stack" style={{ gap: 6 }}>
        <span className="lbl">Nội dung đăng ký trong giải</span>
        <div className="row" style={{ fontSize: 13 }}>
          <Badge tone="ink">Đang xem</Badge>
          <b>{v.category}</b>
        </div>
        {r.otherEntries.map((o, i) => (
          <div key={i} className="row" style={{ fontSize: 13 }}>
            <RegistrationStatusBadge status={o.status} />
            {o.categoryName}
          </div>
        ))}
        {r.otherEntries.length === 0 && <Help>VĐV chỉ đăng ký một nội dung.</Help>}
      </div>
    </Modal>
  );
}
