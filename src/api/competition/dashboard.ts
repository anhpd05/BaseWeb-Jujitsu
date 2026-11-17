// competition · tổng quan BTC của một giải.
import { competition } from "@/api/gateway";

export type DashboardSummary = {
  /** Distinct people (team members included) with any active registration. */
  athletes: number;
  approvedAthletes: number;
  clubs: number;
  /** Pending entries (a team counts once) and the people in them. */
  pendingEntries: number;
  pendingPeople: number;
  totalRegistrations: number;
};

export const getDashboardSummary = (eventId: string) => competition.get<DashboardSummary>(`/events/${eventId}/dashboard`);
