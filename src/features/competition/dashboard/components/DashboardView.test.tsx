import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardView } from "./DashboardView";

// Màn Tổng quan với các hook dữ liệu bị thay: kiểm 3 trạng thái trước khi có dữ liệu (đang tải, lỗi mạng, chưa có giải);
// tiêu đề trang luôn còn, chỉ khối nội dung đổi theo trạng thái.
const state = vi.hoisted(() => ({ events: { isPending: false, isError: false, error: null as unknown } }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: null }), useCan: () => true, useIsSuperAdmin: () => false }));
vi.mock("@/features/competition/events", async () => {
  const { EventBoundary } = await import("@/features/competition/events/components/EventBoundary");
  return { EventBoundary, useCurrentEvent: () => ({ event: undefined, eventId: "", refetch: vi.fn(), ...state.events }) };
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
    state.events = { isPending: false, isError: false, error: null };
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("hệ thống chưa có giải thì báo rõ, giữ tiêu đề trang", () => {
    render(<DashboardView />);
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Chưa có giải đấu")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tạo giải" })).toHaveAttribute("href", "/btc/events/new");
  });

  it("đang tải danh sách giải thì hiện khung chờ", () => {
    state.events.isPending = true;
    render(<DashboardView />);
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải giải đấu…");
  });

  it("mất mạng thì hiện thông báo lỗi có nút Thử lại", () => {
    state.events.isError = true;
    state.events.error = new Error("Network Error");
    render(<DashboardView />);
    expect(screen.getByRole("alert")).toHaveTextContent("Không tải được danh sách giải");
    expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
  });
});
