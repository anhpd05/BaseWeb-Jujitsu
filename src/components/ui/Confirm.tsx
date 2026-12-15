"use client";

import type { ReactNode } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

/** Yes/no dialog. `danger` makes the confirm button solid red; `cancelLabel` defaults to "Hủy". */
export function ConfirmDialog({ open = true, title, eyebrow, body, confirmLabel, cancelLabel, closeLabel, danger, loading, onConfirm, onClose }: {
  open?: boolean;
  title: ReactNode;
  eyebrow?: ReactNode;
  /** Paragraphs. */
  body: ReactNode[];
  confirmLabel: string;
  /** Cancel button text, default "Hủy" (English screens pass "Cancel"). */
  cancelLabel?: string;
  /** Accessible name of the ✕ button, default "Đóng" as in Modal. */
  closeLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      closeLabel={closeLabel}
      eyebrow={eyebrow}
      title={title}
      size="sm"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            {cancelLabel ?? "Hủy"}
          </Button>
          <Button variant={danger ? "danger" : "dark"} fill={danger} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {body.map((p, i) => (
        <p key={i} className="confirm-p">
          {p}
        </p>
      ))}
    </Modal>
  );
}
