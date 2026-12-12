import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as AthletesApi from "@/api/competition/athletes";
import type { AthleteDTO } from "@/api/competition/athletes";
import { deleteAthlete, listAthletes } from "@/api/competition/athletes";
import type * as ClubsApi from "@/api/competition/clubs";
import { listClubs } from "@/api/competition/clubs";
import { ApiError } from "@/lib/http/errors";
import { AthletesView } from "./AthletesView";

// Màn VĐV thật (TanStack Query + useApiMutation) với tầng gọi REST bị thay bằng mock: kiểm luồng tải, lọc, xóa.
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/context/AuthContext", () => ({ useCan: () => true, useIsSuperAdmin: () => false }));
vi.mock("@/api/competition/athletes", async (importOriginal) => ({
  ...(await importOriginal<typeof AthletesApi>()),
  listAthletes: vi.fn(),
  deleteAthlete: vi.fn(),
}));
vi.mock("@/api/competition/clubs", async (importOriginal) => ({
  ...(await importOriginal<typeof ClubsApi>()),
  listClubs: vi.fn(),
}));

const athlete = (id: number, fullName: string, over: Partial<AthleteDTO> = {}): AthleteDTO => ({
  id,
  unitId: 1,
  unitName: "CLB Hà Nội",
  fullName,
  gender: "M",
  dob: "2005-03-02",
  cccd: "001205000123",
  cccdFront: null,
  cccdBack: null,
  avatar: null,
  isActive: true,
  createdAt: "2026-11-01T08:00",
  ...over,
});

const ATHLETES = [athlete(1, "Nguyễn Văn An"), athlete(2, "Trần Thị Bình", { gender: "F", dob: null }), athlete(3, "Lê Văn Cường", { isActive: false })];

function renderView() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AthletesView />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.mocked(listAthletes).mockReset().mockResolvedValue(ATHLETES);
  vi.mocked(listClubs).mockReset().mockResolvedValue([]);
  vi.mocked(deleteAthlete).mockReset();
});

describe("AthletesView", () => {
  it("shows the athletes returned by the API once loaded", async () => {
    renderView();
    expect(await screen.findByText("Nguyễn Văn An")).toBeInTheDocument();
    expect(screen.getByText("Trần Thị Bình")).toBeInTheDocument();
    expect(screen.getByText("Lê Văn Cường")).toBeInTheDocument();
    expect(within(screen.getByText("Trần Thị Bình").closest("tr")!).getByText("Thiếu ngày sinh")).toBeInTheDocument();
    expect(listAthletes).toHaveBeenCalledTimes(1);
  });

  it("filters by name as the user types, and clears the filter from the empty state", async () => {
    const user = userEvent.setup();
    renderView();
    await screen.findByText("Nguyễn Văn An");

    await user.type(screen.getByRole("textbox", { name: "Tìm tên VĐV" }), "bình");
    expect(screen.getByText("Trần Thị Bình")).toBeInTheDocument();
    expect(screen.queryByText("Nguyễn Văn An")).not.toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Tìm tên VĐV" }), "xyz");
    expect(screen.getByText("Không có VĐV phù hợp")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Xóa bộ lọc" }));
    expect(screen.getByText("Nguyễn Văn An")).toBeInTheDocument();
  });

  it("deletes after confirmation, then reloads the list from the API", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteAthlete).mockResolvedValue(undefined);
    renderView();
    const row = (await screen.findByText("Lê Văn Cường")).closest("tr")!;

    await user.click(within(row).getByRole("button", { name: "Xóa Lê Văn Cường" }));
    await user.click(screen.getByRole("button", { name: "Xóa VĐV" }));

    expect(deleteAthlete).toHaveBeenCalledWith(3);
    await vi.waitFor(() => expect(listAthletes).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the dialog open when the API refuses the delete (409)", async () => {
    const user = userEvent.setup();
    vi.mocked(deleteAthlete).mockImplementation(async () => {
      throw new ApiError("VĐV đã có hồ sơ đăng ký, không xóa được.", 409);
    });
    renderView();
    const row = (await screen.findByText("Nguyễn Văn An")).closest("tr")!;

    await user.click(within(row).getByRole("button", { name: "Xóa Nguyễn Văn An" }));
    await user.click(screen.getByRole("button", { name: "Xóa VĐV" }));

    await vi.waitFor(() => expect(deleteAthlete).toHaveBeenCalledWith(1));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
