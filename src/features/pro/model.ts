import type { BadgeTone } from "@/components/ui";
import type { BoutMethod, BoutResult, LeagueKind, ProEventStatus } from "@/api/competition/pro";

// Display labels of the PRO screens (pure, no React).

export const LEAGUE_KIND: Record<LeagueKind, { label: string; pro: boolean; detail: string }> = {
  PRO_EVENT: { label: "PRO · Event đơn ngày", pro: true, detail: "Event đơn ngày" },
  PRO_ROAD: { label: "PRO · Road to", pro: true, detail: "Road to" },
  AMATEUR_MULTI: { label: "Phong trào · nhiều ngày", pro: false, detail: "Nhiều ngày" },
  AMATEUR_REGION: { label: "Phong trào · khu vực", pro: false, detail: "Khu vực" },
};

export const EVENT_STATUS: Record<ProEventStatus, { label: string; tone: BadgeTone }> = {
  UPCOMING: { label: "Sắp tới", tone: "blue" },
  LIVE: { label: "Đang diễn ra", tone: "live" },
  ENDED: { label: "Đã kết thúc", tone: "neutral" },
};

export const METHOD: Record<BoutMethod, string> = { DECISION: "Thắng điểm", SUBMISSION: "Khóa siết", KO: "KO", TKO: "TKO", DRAW: "Hòa" };

export const resultLabel = (r: BoutResult | null, red: string, blue: string) =>
  !r ? "Chưa có kết quả" : r.winner === "DRAW" ? "Hòa" : `${r.winner === "RED" ? red : blue} thắng · ${METHOD[r.method]}`;
