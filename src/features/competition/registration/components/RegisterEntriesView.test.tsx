import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listEvents } from "@/api/competition/events";
import { listClubEntries, listAthleteEntries } from "@/api/competition/entries";
import { ApiError } from "@/lib/http/errors";
import { RegisterEntriesView } from "./RegisterEntriesView";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("unitId=1"), useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/context/AuthContext", () => ({ useCan: () => true, useIsSuperAdmin: () => false }));
vi.mock("@/api/competition/events", () => ({ listEvents: vi.fn() }));
vi.mock("@/api/competition/clubs", () => ({ listClubs: vi.fn().mockResolvedValue([{ id: 1, name: "CLB Hà Nội" }]) }));
vi.mock("@/api/competition/athletes", () => ({ listAthletes: vi.fn().mockResolvedValue([]) }));
vi.mock("@/api/competition/entries", () => ({ listClubEntries: vi.fn(), listAthleteEntries: vi.fn() }));

function renderView() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RegisterEntriesView />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(listEvents).mockReset().mockResolvedValue([]);
  vi.mocked(listClubEntries).mockReset();
  vi.mocked(listAthleteEntries).mockReset();
});

describe("RegisterEntriesView", () => {
  it("keeps the page visible and offers event creation when no event exists, even with a preselected club", async () => {
    renderView();
    expect(screen.getByRole("heading", { name: "Nhập đăng ký", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải giải đấu");
    expect(await screen.findByText("Chưa có giải đấu")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tạo giải" })).toHaveAttribute("href", "/btc/events/new");
    expect(listClubEntries).not.toHaveBeenCalled();
    expect(listAthleteEntries).not.toHaveBeenCalled();
  });

  it("shows a retryable error, not an empty list, when the event request fails", async () => {
    vi.mocked(listEvents).mockRejectedValueOnce(new ApiError("Mất kết nối"));
    renderView();

    expect(await screen.findByRole("alert")).toHaveTextContent("Không tải được danh sách giải");
    expect(screen.getByRole("heading", { name: "Nhập đăng ký", level: 1 })).toBeInTheDocument();
    expect(screen.queryByText("Chưa có giải đấu")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(await screen.findByText("Chưa có giải đấu")).toBeInTheDocument();
  });
});
