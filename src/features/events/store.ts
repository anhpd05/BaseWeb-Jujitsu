import { create } from "zustand";

/** The event every BTC/CLB screen is scoped to ("giải đang làm việc"). */
type WorkspaceState = {
  eventId: string;
  setEventId: (id: string) => void;
};

export const useWorkspace = create<WorkspaceState>((set) => ({
  eventId: "EV01",
  setEventId: (eventId) => set({ eventId }),
}));
