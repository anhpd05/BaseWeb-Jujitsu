import { create } from "zustand";

/** The event every BTC screen is scoped to ("giải đang làm việc"); "" until the user picks one (useCurrentEvent then falls back). */
type WorkspaceState = {
  eventId: string;
  setEventId: (id: string) => void;
};

export const useWorkspace = create<WorkspaceState>((set) => ({
  eventId: "",
  setEventId: (eventId) => set({ eventId }),
}));
