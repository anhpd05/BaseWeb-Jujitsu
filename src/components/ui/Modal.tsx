"use client";

import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";

type Props = {
  open: boolean;
  onClose: () => void;
  eyebrow?: ReactNode;
  title: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  /** Footer: optional leading button, note, then right-aligned actions. */
  footerStart?: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

/** Dialog with the design's hard ink shadow. Closes on backdrop click and Escape. */
export function Modal({ open, onClose, eyebrow, title, size, footerStart, note, actions, children }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="mwrap">
      <div className="mbd" onClick={onClose} />
      <div className={cn("modal", size)} role="dialog" aria-modal="true">
        <div className="mh">
          <div style={{ minWidth: 0 }}>
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <div className="h2">{title}</div>
          </div>
          <IconButton icon="xl" label="Đóng" onClick={onClose} />
        </div>
        <div className="mb">{children}</div>
        {(note !== undefined || actions) && (
          <div className="mf">
            {footerStart}
            <span className="note">{note}</span>
            <div className="row">{actions}</div>
          </div>
        )}
      </div>
    </div>
  );
}
