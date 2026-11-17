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

export function RegistrationDialogs({ dialog, rows, actions, onClose }: {
  dialog: RegistrationDialog | null;
  rows: RegistrationDTO[];
  actions: RegistrationActions;
  onClose: () => void;
}) {
  const registration = dialog && rows.find((r) => r.id === dialog.registrationId);
  if (!dialog || !registration) return null;
  const props = { registration, actions, onClose };
  switch (dialog.kind) {
    case "review":
      return <ReviewModal {...props} />;
    case "remove":
      return <RemoveModal {...props} />;
    case "disqualify":
      return <DisqualifyModal {...props} />;
    case "snapshot":
      return <SnapshotEditModal {...props} />;
  }
}
