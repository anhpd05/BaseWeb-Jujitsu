import type { Route } from "../http";
import { bracketRoutes } from "./brackets";
import { dashboardRoutes } from "./dashboard";
import { entryRoutes } from "./entries";
import { matchRoutes } from "./matches";
import { registrationRoutes } from "./registrations";
import { resultRoutes } from "./results";
import { scheduleRoutes } from "./schedule";
import { proRoutes } from "./pro";

/** Every route of the competition service, as mounted under /api/competition on the gateway. */
export const competitionRoutes: Route[] = [
  ...dashboardRoutes,
  ...registrationRoutes,
  ...entryRoutes,
  ...bracketRoutes,
  ...scheduleRoutes,
  ...matchRoutes,
  ...resultRoutes,
  ...proRoutes,
];
