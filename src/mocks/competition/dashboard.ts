import { route } from "../http";
import type { DashboardSummary } from "@/api/competition/dashboard";
import { getCompetitionDb } from "./store";

// GET /events/:id/dashboard
async function getDashboardSummary(eventId: string): Promise<DashboardSummary> {
  const db = getCompetitionDb();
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

export const dashboardRoutes = [route("GET /events/:id/dashboard", ({ params }) => getDashboardSummary(params.id))];
