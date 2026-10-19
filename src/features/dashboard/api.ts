import { getMockDb, latency } from "@/lib/mock-db";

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

// GET /events/:id/dashboard
export async function getDashboardSummary(eventId: string): Promise<DashboardSummary> {
  await latency(150);
  const db = getMockDb();
  const regs = db.regs.filter((r) => r.event_id === eventId && !r.isDeleted);
  const unitOf = (athleteId: number) => db.athletes.find((a) => a.id === athleteId)!.unit_id;
  return {
    athletes: new Set(regs.map((r) => r.tttc_athlete_id)).size,
    approvedAthletes: new Set(regs.filter((r) => r.status === "CONFIRMED").map((r) => r.tttc_athlete_id)).size,
    clubs: new Set(regs.map((r) => unitOf(r.tttc_athlete_id))).size,
    pendingEntries: regs.filter((r) => r.status === "PENDING" && r.is_lead !== false).length,
    pendingPeople: regs.filter((r) => r.status === "PENDING").length,
    totalRegistrations: regs.length,
  };
}
