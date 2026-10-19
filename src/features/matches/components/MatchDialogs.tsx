"use client";

import { useState } from "react";
import { EditResultModal } from "./EditResultModal";
import { MatchDetailModal } from "./MatchDetailModal";
import { ScoreLookupModal } from "./ScoreLookupModal";

export type MatchDialog = { kind: "detail" | "edit" | "score"; matchId: string; bout?: number | null };

/** Detail / edit result / score lookup dialogs, chained the way the design does (detail → edit, detail → score). */
export function useMatchDialogs() {
  const [dialog, setDialog] = useState<MatchDialog | null>(null);
  return {
    dialog,
    open: (kind: MatchDialog["kind"], m: { id: string; bout: number | null }) => setDialog({ kind, matchId: m.id, bout: m.bout }),
    set: setDialog,
    close: () => setDialog(null),
  };
}

export function MatchDialogs({ eventId, state, canEdit = true }: { eventId: string; state: ReturnType<typeof useMatchDialogs>; canEdit?: boolean }) {
  const d = state.dialog;
  if (!d) return null;
  if (d.kind === "detail")
    return (
      <MatchDetailModal
        matchId={d.matchId}
        canEdit={canEdit}
        onClose={state.close}
        onEdit={() => state.set({ ...d, kind: "edit" })}
        onScore={() => state.set({ ...d, kind: "score" })}
      />
    );
  if (d.kind === "edit") return <EditResultModal matchId={d.matchId} onClose={state.close} />;
  return <ScoreLookupModal eventId={eventId} initialBout={d.bout ? String(d.bout) : ""} onClose={state.close} />;
}
