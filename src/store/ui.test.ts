import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSidebarStore } from "./sidebar";
import { confirmLeave, useUnsavedGuard } from "./unsaved";

describe("sidebar store", () => {
  beforeEach(() => {
    localStorage.clear();
    useSidebarStore.setState({ collapsed: true, closedGroups: [] });
  });

  it("thu gọn, đóng/mở nhóm và lưu lại vào localStorage", () => {
    const s = useSidebarStore.getState();
    s.toggleCollapsed();
    s.toggleGroup("btc");
    s.toggleGroup("admin");
    s.toggleGroup("btc");
    expect(useSidebarStore.getState()).toMatchObject({ collapsed: false, closedGroups: ["admin"] });
    expect(JSON.parse(localStorage.getItem("vijj.sidebar")!)).toMatchObject({ collapsed: false, closedGroups: ["admin"] });
  });

  it("hydrate đọc trạng thái đã lưu, bỏ phần tử sai kiểu", () => {
    localStorage.setItem("vijj.sidebar", JSON.stringify({ collapsed: false, closedGroups: ["btc", 3] }));
    useSidebarStore.getState().hydrate();
    expect(useSidebarStore.getState()).toMatchObject({ collapsed: false, closedGroups: ["btc"] });
  });

  it.each([["không phải JSON"], [JSON.stringify({ collapsed: "yes", closedGroups: [] })]])("dữ liệu hỏng %j thì giữ mặc định", (raw) => {
    localStorage.setItem("vijj.sidebar", raw);
    useSidebarStore.getState().hydrate();
    expect(useSidebarStore.getState()).toMatchObject({ collapsed: true, closedGroups: [] });
  });
});

describe("unsaved guard", () => {
  afterEach(() => vi.restoreAllMocks());

  it("còn thay đổi thì hỏi trước khi rời; bấm Hủy thì chặn chuyển trang", () => {
    const view = renderHook(({ dirty }) => useUnsavedGuard(dirty, "Bỏ thay đổi?"), { initialProps: { dirty: true } });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const e = { preventDefault: vi.fn() };
    confirmLeave(e);
    expect(confirm).toHaveBeenCalledWith("Bỏ thay đổi?");
    expect(e.preventDefault).toHaveBeenCalled();

    // Lưu xong (dirty = false) thì không hỏi nữa.
    view.rerender({ dirty: false });
    const e2 = { preventDefault: vi.fn() };
    confirmLeave(e2);
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(e2.preventDefault).not.toHaveBeenCalled();
  });

  it("đóng tab khi còn thay đổi thì trình duyệt hỏi lại; rời màn thì gỡ", () => {
    const view = renderHook(() => useUnsavedGuard(true, "Bỏ?"));
    const before = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(before);
    expect(before.defaultPrevented).toBe(true);
    view.unmount();
    const after = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);
  });
});
