import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const getJson = vi.hoisted(() => vi.fn());
vi.mock("./public-events", () => ({ getJson }));

import { prefetchPublicPage } from "./public-prefetch";

const event = { id: 7, name: "Giải A", location_name: "Hà Nội", start_time: "2026-11-15T08:00:00Z", schedule_published_at: null, location_address: "", poster_url: null, status: "PUBLISHED", registration_open_at: null, registration_close_at: null, category_count: 0 };
const keys = (s: Awaited<ReturnType<typeof prefetchPublicPage>>) => s.queries.map((q) => q.queryKey.join("/")).sort();

beforeEach(() => getJson.mockReset());

describe("prefetchPublicPage", () => {
  it("seeds nothing when the BE is not reachable", async () => {
    getJson.mockResolvedValue(null);
    expect((await prefetchPublicPage("kq", null)).queries).toEqual([]);
  });

  it("seeds events and the first event's results for /ket-qua, shaped like the client query", async () => {
    const results = { category_count: 0, podiums: [], tally: [], unsupported: [], walkovers: [] };
    getJson.mockImplementation(async (path = "") =>
      path === "/public/events" ? [event] : path.endsWith("/results") ? results : path.endsWith("/categories") ? [] : null,
    );
    const state = await prefetchPublicPage("kq", null);
    expect(keys(state)).toEqual(["public/events", "public/results/7"]);
    expect(state.queries.find((q) => q.queryKey[1] === "results")?.state.data).toMatchObject({ groups: [], headlines: [], tally: [] });
  });

  it("seeds the named event and its schedule tree (only) for /lich-thi-dau", async () => {
    getJson.mockImplementation(async (path = "") => {
      if (path === "/public/events") return [event];
      if (path === "/public/events/7") return event;
      if (path.endsWith("/schedule")) return { event: { id: 7, name: "Giải A", start_time: event.start_time, status: "UPCOMING", schedule_published_at: null }, not_published: true, live_match_ids: [], days: [] };
      if (path.endsWith("/categories")) return [];
      return null;
    });
    expect(keys(await prefetchPublicPage("lich", "7"))).toEqual(["public/event/7", "public/events", "public/schedule/7"]);
  });

  it("does not seed an unknown or hidden event (client shows 'not found')", async () => {
    getJson.mockImplementation(async (path = "") => (path === "/public/events" ? [event] : null));
    expect(keys(await prefetchPublicPage("bd", "999"))).toEqual(["public/events"]);
  });
});
