import type { Route } from "../http";
import { announcementRoutes } from "./announcements";
import { assignmentRoutes } from "./assignments";
import { athleteRoutes } from "./athletes";
import { bracketRoutes } from "./brackets";
import { categoryRoutes } from "./categories";
import { clubRoutes } from "./clubs";
import { contentRoutes } from "./content";
import { dashboardRoutes } from "./dashboard";
import { entryRoutes } from "./entries";
import { eventRoutes } from "./events";
import { matchRoutes } from "./matches";
import { publicRoutes } from "./public";
import { refereeRoutes } from "./referees";
import { registrationRoutes } from "./registrations";
import { resultRoutes } from "./results";
import { scheduleRoutes } from "./schedule";
import { weighRoutes } from "./weigh-in";
import { proRoutes } from "./pro";

/** Every route of the competition service, as mounted under /api/competition on the gateway. */
export const competitionRoutes: Route[] = [
  ...publicRoutes,
  ...eventRoutes,
  ...dashboardRoutes,
  ...categoryRoutes,
  ...clubRoutes,
  ...athleteRoutes,
  ...registrationRoutes,
  ...entryRoutes,
  ...weighRoutes,
  ...bracketRoutes,
  ...scheduleRoutes,
  ...matchRoutes,
  ...resultRoutes,
  ...refereeRoutes,
  ...assignmentRoutes,
  ...announcementRoutes,
  ...contentRoutes,
  ...proRoutes,
];
