import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardView } from "./DashboardView";

// Màn Tổng quan với các hook dữ liệu bị thay: kiểm 3 trạng thái trước khi có dữ liệu (đang tải, lỗi mạng, chưa có giải).
const state = vi.hoisted(() => ({ events: { isLoading: false, isError: false, error: null as unknown } }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: null }), useCan: () => true, useIsSuperAdmin: () => false }));
vi.mock("@/features/competition/events", async () => {
  const { NoEventState } = await import("@/features/competition/events/components/NoEventState");
  return { NoEventState, useCurrentEvent: () => ({ event: undefined, eventId: "", refetch: vi.fn(), ...state.events }) };
});
vi.mock("@/features/competition/categories", () => ({
  stageOf: () => "nolock",
  useCategories: () => ({ data: undefined, isLoading: false, isError: false, error: null, refetch: vi.fn() }),
}));
vi.mock("@/features/competition/matches", () => ({
  FightRow: () => null,
  kgOf: () => "",
  useMatches: () => ({ data: undefined, isLoading: false, isError: false, error: null, refetch: vi.fn() }),
}));
vi.mock("@/features/competition/registration", () => ({ useRegistrationSummary: () => ({ data: undefined }) }));

describe("DashboardView", () => {
  beforeEach(() => {
    state.events = { isLoading: false, isError: false, error: null };
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("hệ thống chưa có giải thì báo rõ, không trang trắng", () => {
    render(<DashboardView />);
    expect(screen.getByText("Chưa có giải đấu nào")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Danh sách giải" })).toHaveAttribute("href", "/btc/events");
  });

  it("đang tải danh sách giải thì hiện khung chờ", () => {
    state.events.isLoading = true;
    render(<DashboardView />);
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải trang…");
  });

  it("mất mạng thì hiện màn lỗi có nút Thử lại", () => {
    state.events.isError = true;
    state.events.error = new Error("Network Error");
    render(<DashboardView />);
    expect(screen.getByRole("alert")).toHaveTextContent("Màn hình đang gặp lỗi");
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
  });
});
