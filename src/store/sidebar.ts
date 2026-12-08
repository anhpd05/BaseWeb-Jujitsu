import { create } from "zustand";
import type { ISidebarState } from "@/types/web.ui";

// Trạng thái thanh menu bên trái (zustand): thu gọn cả thanh và đóng/mở từng nhóm, lưu vào localStorage để lần sau mở
// lại vẫn giữ. Dữ liệu chỉ là giao diện, không nhạy cảm nên dùng localStorage (khác toast dùng sessionStorage).

const STORAGE_KEY = "vijj.sidebar";

// Phần được lưu của state.
type Saved = Pick<ISidebarState, "collapsed" | "closedGroups">;

// Ghi trạng thái; storage bị chặn thì chỉ sống trong bộ nhớ, không làm hỏng việc bấm nút.
function writeSaved(saved: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Storage bị chặn: bỏ qua.
  }
}

// Đọc trạng thái đã lưu; dữ liệu hỏng, sai kiểu hoặc storage bị chặn thì trả null (dùng mặc định: thu gọn, mở hết nhóm).
function readSaved(): Saved | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Saved> | null;
    if (!raw || typeof raw.collapsed !== "boolean" || !Array.isArray(raw.closedGroups)) return null;
    return { collapsed: raw.collapsed, closedGroups: raw.closedGroups.filter((key): key is string => typeof key === "string") };
  } catch {
    return null;
  }
}

/** Store thanh menu: mặc định thu gọn (chỉ icon), mọi nhóm đang mở; người dùng mở rộng thì được nhớ lại. */
export const useSidebarStore = create<ISidebarState>((set, get) => ({
  collapsed: true,
  closedGroups: [],
  toggleCollapsed: () => {
    set({ collapsed: !get().collapsed });
    writeSaved(get());
  },
  toggleGroup: (groupKey) => {
    const { closedGroups } = get();
    set({ closedGroups: closedGroups.includes(groupKey) ? closedGroups.filter((key) => key !== groupKey) : [...closedGroups, groupKey] });
    writeSaved(get());
  },
  hydrate: () => {
    const saved = readSaved();
    if (saved) set(saved);
  },
}));
