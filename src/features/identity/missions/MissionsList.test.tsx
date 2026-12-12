import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IMission } from "@/api/identity/missions";
import { MissionsList } from "./components/MissionsList";

const mission = (over: Partial<IMission>): IMission => ({
  id: 1,
  code: "DAILY_LOGIN",
  title: "Đăng nhập hôm nay",
  icon: "log-in",
  reward: 10,
  target: 1,
  period: "DAILY",
  action: "LOGIN",
  tracking: "SYSTEM",
  display_order: 1,
  is_active: true,
  ...over,
});

const state = vi.hoisted(() => ({ missions: [] as IMission[], loading: false, error: false, can: true, del: vi.fn() }));

vi.mock("./hooks", () => ({
  useMissions: () => ({ data: state.missions, isLoading: state.loading, isError: state.error, refetch: vi.fn() }),
  useSaveMission: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteMission: () => ({ mutate: state.del }),
}));
vi.mock("@/context/AuthContext", () => ({ useCan: () => state.can, useIsSuperAdmin: () => false }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));

beforeEach(() => {
  state.missions = [mission({}), mission({ id: 2, code: "READ_RULES", title: "Đọc luật", period: "WEEKLY", reward: 20, is_active: false })];
  state.loading = false;
  state.error = false;
  state.can = true;
  state.del = vi.fn();
});

describe("MissionsList", () => {
  it("lists missions with their period, reward and status", () => {
    render(<MissionsList />);
    expect(screen.getByText("Đăng nhập hôm nay")).toBeInTheDocument();
    expect(screen.getByText("Đọc luật")).toBeInTheDocument();
    // "Đang bật" cũng là nhãn ô thống kê, nên đếm trong hàng của bảng.
    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByText("Đang bật")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Đang tắt")).toBeInTheDocument();
  });

  it("filters by search text", async () => {
    render(<MissionsList />);
    await userEvent.type(screen.getByRole("textbox", { name: "Tìm nhiệm vụ" }), "luật");
    expect(screen.queryByText("Đăng nhập hôm nay")).not.toBeInTheDocument();
    expect(screen.getByText("Đọc luật")).toBeInTheDocument();
  });

  it("deletes after confirmation", async () => {
    render(<MissionsList />);
    await userEvent.click(screen.getByRole("button", { name: "Xóa nhiệm vụ “Đọc luật”" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Xóa nhiệm vụ" }));
    expect(state.del).toHaveBeenCalledWith({ id: 2, title: "Đọc luật" }, expect.objectContaining({ onSettled: expect.any(Function) }));
  });

  it("shows the 403 screen without MISSIONS_LIST", () => {
    state.can = false;
    render(<MissionsList />);
    expect(screen.queryByText("Đăng nhập hôm nay")).not.toBeInTheDocument();
  });
});
