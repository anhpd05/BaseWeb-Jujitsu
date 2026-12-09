import { route } from "../http";

// scoring behind the gateway: the score lookup (/admin/events/:id/scores) always goes to the real BE, so only the
// score-history export is mocked here.

export const scoringRoutes = [
  route("POST /events/:id/scores/export", ({ body }) => body.day as number),
];
