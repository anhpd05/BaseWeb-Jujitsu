"use client";

import { useState } from "react";
import { Alert, Badge, Button, EmptyState, Input, Modal } from "@/components/ui";
import { useScoreLookup } from "../hooks";

/** Per-judge score sheet by bout number. Read-only. */
export function ScoreLookupModal({ eventId, initialBout, onClose }: { eventId: string; initialBout: string; onClose: () => void }) {
  const [bout, setBout] = useState(initialBout);
  const q = bout.replace("#", "").trim();
  const { data, isError } = useScoreLookup(eventId, q);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow="Truy xuất điểm"
      title="Tra điểm theo số trận"
      note="Chỉ xem — không chỉnh điểm tại bảng tra cứu."
      actions={
        <Button variant="dark" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="row" style={{ flexWrap: "nowrap", maxWidth: 360 }}>
        <span className="lbl" style={{ whiteSpace: "nowrap" }}>
          Số trận
        </span>
        <Input value={bout} onChange={(e) => setBout(e.target.value)} placeholder="VD: 12" />
      </div>
      {!q && (
        <EmptyState title="Trận chưa có số">Nhập số trận đã chốt để tra điểm. Trận chưa có số không tra được.</EmptyState>
      )}
      {q && isError && <Alert tone="err">Không tải được phiếu điểm.</Alert>}
      {q && data?.state === "notfound" && <Alert tone="err">Không tìm thấy trận #{q} trong giải đang chọn.</Alert>}
      {q && data?.state === "nopoints" && (
        <Alert tone="info">
          <b>Trận #{q}</b> · {data.match.category} — chưa có điểm đã duyệt (source: none).
        </Alert>
      )}
      {q && data?.state === "ok" && (
        <>
          <div className="row sb">
            <div style={{ fontSize: 13 }}>
              <b>Trận #{q}</b> · {data.match.category} · {data.match.round}
              <div>
                <i className="dot r" />
                {data.match.red}
                {"   "}
                <i className="dot b" />
                {data.match.blue}
              </div>
            </div>
            <Badge tone={data.source === "live" ? "live" : "teal"}>source: {data.source === "live" ? "live · trận đang diễn ra" : "archive · trận đã có kết quả"}</Badge>
          </div>
          {data.rounds.map((r) => (
            <div key={r.round}>
              <div className="lbl">Hiệp {r.round} · điểm theo giám định</div>
              <div className="jgrid">
                {r.judges.map((j) => (
                  <div key={j.judge} className="jbox">
                    <div className="row sb">
                      <span className="hd">{j.judge}</span>
                      <Badge tone={j.approved ? "ok" : "pending"}>{j.approved ? "Đã duyệt" : "Chưa duyệt"}</Badge>
                    </div>
                    <div className="sc" style={{ fontWeight: 700 }}>
                      <span className="c-red">Đỏ</span>
                      <span className="c-blue">Xanh</span>
                    </div>
                    {(
                      [
                        ["Kỹ thuật", "tech"],
                        ["Winning", "win"],
                        ["Phạt", "pen"],
                        ["Kết thúc", "fin"],
                      ] as const
                    ).map(([label, k]) => (
                      <div key={k} className="sc">
                        <span>
                          {label} {j.red[k]}
                        </span>
                        <span>{j.blue[k]}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </Modal>
  );
}

