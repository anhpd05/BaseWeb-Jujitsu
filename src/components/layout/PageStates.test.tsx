import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/http";
import { queryGate, type IQueryState } from "./PageStates";

const q = (over: Partial<IQueryState> = {}): IQueryState => ({ isLoading: false, isError: false, error: null, refetch: vi.fn(), ...over });

describe("queryGate", () => {
  it("mọi query đã có dữ liệu thì trả null để màn vẽ tiếp", () => {
    expect(queryGate(q(), q())).toBeNull();
  });

  it("còn query đang tải thì hiện khung chờ, không phải trang trắng hay số 0", () => {
    render(<>{queryGate(q(), q({ isLoading: true }))}</>);
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải trang…");
  });

  it("mất mạng thì báo lỗi; Thử lại chỉ gọi lại query bị lỗi", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ok = q();
    const failed = q({ isError: true, error: new ApiError("Không kết nối được máy chủ.", 0) });
    render(<>{queryGate(ok, failed)}</>);
    expect(screen.getByRole("alert")).toHaveTextContent("Không kết nối được máy chủ.");
    await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(failed.refetch).toHaveBeenCalledOnce();
    expect(ok.refetch).not.toHaveBeenCalled();
  });

  it("lỗi ưu tiên hơn đang tải", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<>{queryGate(q({ isLoading: true }), q({ isError: true, error: new Error("x") }))}</>);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
