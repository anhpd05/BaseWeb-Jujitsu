"use client";

import { Alert, Badge, Button, DocumentPreview, Help, KeyValue, Modal } from "@/components/ui";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";
import { registrationView } from "../model";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

/** Full check of one entry before approving: personal data, ID card images, team, other entries. */
export function ReviewModal({ registration: r, actions, onClose }: { registration: RegistrationDTO; actions: RegistrationActions; onClose: () => void }) {
  const v = registrationView(r);
  const approve = actions.approve;

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`Kiểm tra hồ sơ · Hồ sơ #${r.id}`}
      title={v.name}
      note="Duyệt chuyển hồ sơ sang CONFIRMED."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          {r.status === "PENDING" && (
            <Button
              variant="ok"
              fill
              icon="check"
              loading={approve.isPending}
              loadingText="Đang duyệt…"
              onClick={() => approve.mutate({ id: r.id, name: v.name }, { onSuccess: onClose })}
            >
              Xác nhận duyệt
            </Button>
          )}
        </>
      }
    >
      {v.warnings.length > 0 && (
        <Alert tone="warn">
          {v.warnings.map((w) => (
            <div key={w.text}>{w.text}</div>
          ))}
        </Alert>
      )}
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
          <Badge tone="ink">Đang duyệt</Badge>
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
