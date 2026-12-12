"use client";

import { QRCodeSVG } from "qrcode.react";
import { Alert, Button, LoadingState, Modal } from "@/components/ui";

type Props = { pin: string | undefined; creating: boolean; onNewPin: () => void; onClose: () => void };

// Popup ghép giám định (AuthenticationWebAppButton của MMA): QR chỉ mở trang đăng nhập giám định, PIN hiện số để giám
// định tự gõ; link bên dưới để mở luôn trên laptop. Chỉ render sau khi bàn bấm "Tạo PIN" nên đọc window được.
export function JudgePinQrModal({ pin, creating, onNewPin, onClose }: Props) {
  // Theo địa chỉ trang bàn đang mở: bàn mở bằng IP LAN của laptop thì điện thoại quét vào đúng laptop.
  const url = `${window.location.origin}/judge/login`;
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Ghép giám định"
      title="Kết nối máy giám định"
      note="PIN dùng một lần, hết hạn sau 5 phút"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Button variant="primary" disabled={creating} onClick={onNewPin}>
            Tạo PIN mới
          </Button>
        </>
      }
    >
      <div className="ss-pinqr">
        <div className="ss-pinqr-code">
          <QRCodeSVG value={url} size={260} title="QR mở trang đăng nhập giám định" />
        </div>
        {creating ? <LoadingState label="Đang tạo mã PIN…" /> : pin ? (
          <>
            <small>Mã PIN giám định</small>
            <b className="ss-pinqr-pin">{pin}</b>
          </>
        ) : <span>Chưa tạo được PIN. Bấm Tạo PIN mới để thử lại.</span>}
        <a className="ss-pinqr-link" href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
        {local && <Alert tone="warn">Kết nối điện thoại và laptop sân vào cùng mạng. Mở Bàn điều khiển bằng địa chỉ mạng của laptop rồi tạo lại mã QR.</Alert>}
      </div>
    </Modal>
  );
}
