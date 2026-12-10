"use client";

import { QRCodeSVG } from "qrcode.react";
import { Button, Modal } from "@/components/ui";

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
      title="Quét QR để vào trang giám định"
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
        <small>Mã PIN giám định</small>
        <b className="ss-pinqr-pin mono">{creating ? "Đang tạo…" : (pin ?? "------")}</b>
        <a className="ss-pinqr-link mono" href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
        {local && <p className="ss-pinqr-warn">Bàn đang mở bằng localhost nên điện thoại quét không vào được: mở bàn bằng IP LAN của laptop (ví dụ http://192.168.50.10:3010).</p>}
      </div>
    </Modal>
  );
}
