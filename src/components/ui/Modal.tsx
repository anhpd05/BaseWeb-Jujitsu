"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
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
  /** Accessible name of the ✕ button, default "Đóng" (English screens pass "Close" to match their buttons). */
  closeLabel?: string;
  children: ReactNode;
};

// Các hộp thoại đang mở, cái mở sau cùng ở cuối: Escape và Tab chỉ xử lý ở hộp thoại trên cùng, để ConfirmDialog mở đè
// lên một Modal khác không đóng luôn cả hai.
const openDialogs: symbol[] = [];

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Dialog with the design's hard ink shadow. Closes on backdrop click and Escape; keeps Tab inside and gives focus back
 *  to the opener when it closes. Title = the action ("Sửa hồ sơ"), eyebrow = the entity it acts on. */
export function Modal({ open, onClose, eyebrow, title, size, footerStart, note, actions, closeLabel = "Đóng", children }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const me = Symbol("dialog");
    openDialogs.push(me);
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    // Ô có autoFocus đã nhận focus lúc mount thì giữ nguyên; không thì đưa focus vào hộp thoại.
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== me || !dialog) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return e.preventDefault();
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      openDialogs.splice(openDialogs.indexOf(me), 1);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="mwrap">
      <div className="mbd" onClick={onClose} />
      <div ref={dialogRef} className={cn("modal", size)} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <div className="mh">
          <div className="mh-t">
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h2 className="h2" id={titleId}>
              {title}
            </h2>
          </div>
          <IconButton icon="xl" label={closeLabel} onClick={onClose} />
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
