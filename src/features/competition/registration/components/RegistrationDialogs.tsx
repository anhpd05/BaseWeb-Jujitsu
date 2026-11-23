"use client";

import { useState } from "react";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";
import { DisqualifyModal } from "./DisqualifyModal";
import { RemoveModal } from "./RemoveModal";
import { ReviewModal } from "./ReviewModal";
import { SnapshotEditModal } from "./SnapshotEditModal";

export type RegistrationDialog = { kind: "review" | "remove" | "disqualify" | "snapshot"; registrationId: number };

/** Which per-row dialog is open. Keeps the id (not the row) so the dialog shows fresh data after refetch. */
export function useRegistrationDialog() {
  const [dialog, setDialog] = useState<RegistrationDialog | null>(null);
  return { dialog, open: (kind: RegistrationDialog["kind"], registrationId: number) => setDialog({ kind, registrationId }), close: () => setDialog(null) };
}

export function RegistrationDialogs({ dialog, rows, actions, onClose, order, onOpen }: {
  dialog: RegistrationDialog | null;
  rows: RegistrationDTO[];
  actions: RegistrationActions;
  onClose: () => void;
  /** Ids of the list the review was opened from, in display order: enables Trước / Sau and moving on after a decision. */
  order?: number[];
  /** Opens another dialog (the hook's `open`): lets the review switch to snapshot / disqualify / remove, or to the next entry. */
  onOpen?: (kind: RegistrationDialog["kind"], registrationId: number) => void;
}) {
  const registration = dialog && rows.find((r) => r.id === dialog.registrationId);
  if (!dialog || !registration) return null;
  const props = { registration, actions, onClose };
  switch (dialog.kind) {
    case "review": {
      const i = order ? order.indexOf(registration.id) : -1;
      const go = (id: number | undefined) => (id !== undefined && onOpen ? () => onOpen("review", id) : undefined);
      const prevId = i > 0 ? order![i - 1] : undefined;
      const nextId = i >= 0 && i < order!.length - 1 ? order![i + 1] : undefined;
      return (
        <ReviewModal
          {...props}
          nav={i >= 0 ? { pos: i + 1, total: order!.length, prev: go(prevId), next: go(nextId) } : undefined}
          // After approving / rejecting, move on to the next entry of the list (or close at the end).
          onDone={nextId !== undefined && onOpen ? () => onOpen("review", nextId) : onClose}
          onOpen={onOpen ? (kind) => onOpen(kind, registration.id) : undefined}
        />
      );
    }
    case "remove":
      return <RemoveModal {...props} />;
    case "disqualify":
      return <DisqualifyModal {...props} />;
    case "snapshot":
      return <SnapshotEditModal {...props} />;
  }
}
