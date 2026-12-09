import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "../http";

const call = async (spec: string, ctx: Partial<Ctx> = {}) => {
  const { missionRoutes } = await import("./missions");
  const [method, path] = spec.split(" ");
  const found = missionRoutes.find((r) => r.method === method && r.path === path);
  if (!found) throw new Error(`no route ${spec}`);
  return found.handler({ params: {}, body: {}, ...ctx } as Ctx);
};
const input = { code: "NEW_ONE", title: "Mới", icon: "star", reward: 5, target: 2, period: "DAILY", action: "LOGIN", tracking: "SYSTEM", display_order: 9, is_active: true };

beforeEach(() => vi.resetModules());

describe("mock /admin/missions", () => {
  it("lists the six seeded missions in display order", async () => {
    const list = (await call("GET /admin/missions")) as { code: string }[];
    expect(list).toHaveLength(6);
    expect(list[0].code).toBe("DAILY_LOGIN");
  });

  it("creates a mission with an upper-cased code and rejects a duplicate", async () => {
    const created = (await call("POST /admin/missions", { body: { ...input, code: "new_one" } })) as { code: string };
    expect(created.code).toBe("NEW_ONE");
    await expect(call("POST /admin/missions", { body: input })).rejects.toMatchObject({ status: 409, code: "MISSION_CODE_EXISTS" });
  });

  it("validates fields", async () => {
    await expect(call("POST /admin/missions", { body: { ...input, title: " " } })).rejects.toMatchObject({ name: "HttpError", status: 400 });
    await expect(call("POST /admin/missions", { body: { ...input, code: "bad code" } })).rejects.toMatchObject({ name: "HttpError", status: 400 });
    await expect(call("POST /admin/missions", { body: { ...input, reward: 0 } })).rejects.toMatchObject({ name: "HttpError", status: 400 });
  });

  it("updates but keeps the code, and 404s for an unknown id", async () => {
    const updated = (await call("PATCH /admin/missions/:id", { params: { id: "2" }, body: { ...input, title: "Đổi tên" } })) as { code: string; title: string };
    expect(updated).toMatchObject({ code: "WATCH_VIDEO_3", title: "Đổi tên" });
    await expect(call("PATCH /admin/missions/:id", { params: { id: "999" }, body: input })).rejects.toMatchObject({ status: 404 });
  });

  it("deletes a mission, but refuses the one that already has claims", async () => {
    await call("DELETE /admin/missions/:id", { params: { id: "6" } });
    expect(((await call("GET /admin/missions")) as unknown[]).length).toBe(5);
    await expect(call("DELETE /admin/missions/:id", { params: { id: "1" } })).rejects.toMatchObject({ status: 409, code: "MISSION_IN_USE" });
  });
});
