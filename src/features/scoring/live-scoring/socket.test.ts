import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dismissToast } from "@/store/toast";
import { connectVenue, getJudgeSession, leaveJudgeSeat, sendVenueAck, setJudgeSession, useVenueStatus } from "./socket";
import { useLive } from "./store";

// Socket giả: ghi lại các handler `on` và trả ack đặt sẵn cho mọi lệnh.
const fake = vi.hoisted(() => {
  const state = { ack: { ok: true } as Record<string, unknown>, handlers: {} as Record<string, (...args: unknown[]) => void> };
  const socket = {
    connected: true,
    on: (event: string, handler: (...args: unknown[]) => void) => void (state.handlers[event] = handler),
    disconnect: () => undefined,
    timeout: () => ({ emitWithAck: async () => state.ack }),
  };
  return { state, socket };
});

vi.mock("socket.io-client", () => ({ io: () => fake.socket }));
vi.mock("@/lib/venue-mode", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/venue-mode")>()),
  VENUE_URL: "http://localhost:3006/api/venue",
  VENUE_MODE: true,
}));

let release: () => void;

beforeEach(() => {
  fake.state.handlers = {};
  sessionStorage.clear();
  setJudgeSession({ judgeId: "j1", pos: "J2" });
  useLive.setState({ pair: "approved" });
  useVenueStatus.setState({ link: "online", outbox: null });
  release = connectVenue("judge", "j1");
});

afterEach(() => {
  release();
  dismissToast();
});

describe("máy giám định mất ghế", () => {
  it("JUDGE_NOT_SEATED khi chấm điểm: bỏ phiên ghế, link denied và pair về idle để màn đăng nhập nhận PIN mới", async () => {
    fake.state.ack = { ok: false, code: "JUDGE_NOT_SEATED" };

    const ack = await sendVenueAck("judge", "score_update", {});

    expect(ack).toMatchObject({ ok: false, code: "JUDGE_NOT_SEATED" });
    expect(getJudgeSession()).toBeNull();
    expect(useVenueStatus.getState().link).toBe("denied");
    expect(useLive.getState().pair).toBe("idle");
  });

  it("judge_removed do bàn gỡ ghế cũng đưa pair về idle", () => {
    fake.state.handlers.judge_removed();

    expect(getJudgeSession()).toBeNull();
    expect(useVenueStatus.getState().link).toBe("denied");
    expect(useLive.getState().pair).toBe("idle");
  });

  it("nút Thoát: bỏ phiên ghế và đưa pair về idle, không để màn đăng nhập tự đẩy về bảng chấm", () => {
    leaveJudgeSeat();

    expect(getJudgeSession()).toBeNull();
    expect(useLive.getState().pair).toBe("idle");
  });

  it("lệnh bị từ chối vì lý do khác không đụng tới phiên ghế", async () => {
    fake.state.ack = { ok: false, code: "STALE_COMMAND" };

    await sendVenueAck("judge", "score_update", {});

    expect(getJudgeSession()).toEqual({ judgeId: "j1", pos: "J2" });
    expect(useLive.getState().pair).toBe("approved");
  });
});
