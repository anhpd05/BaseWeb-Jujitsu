"use client";

import type { ReactNode } from "react";
import { Button } from "./Button";
import { Modal } from "./Modal";

/** Yes/no dialog. `danger` makes the confirm button solid red. */
export function ConfirmDialog({ open = true, title, eyebrow, body, confirmLabel, danger, loading, onConfirm, onClose }: {
  open?: boolean;
  title: ReactNode;
  eyebrow?: ReactNode;
  /** Paragraphs. */
  body: ReactNode[];
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={eyebrow}
      title={title}
      size="sm"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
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
