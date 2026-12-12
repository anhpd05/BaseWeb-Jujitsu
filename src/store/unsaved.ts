"use client";

import { useEffect } from "react";
import { create } from "zustand";

// Câu hỏi khi rời trang còn thay đổi chưa lưu; null = không có gì phải hỏi. Nằm ngoài cây component để link ở Sidebar
// (khác nhánh với màn đang sửa) đọc được.
const useUnsavedStore = create<{ message: string | null }>(() => ({ message: null }));

// Màn có bản nháp gọi hook này: khi `dirty` thì đóng tab/F5 bị trình duyệt hỏi lại (beforeunload), và link Sidebar hỏi
// bằng confirmLeave. Rời màn (unmount) thì tự gỡ.
export function useUnsavedGuard(dirty: boolean, message: string) {
  useEffect(() => {
    if (!dirty) return;
    useUnsavedStore.setState({ message });
    // Trình duyệt tự hiện câu hỏi mặc định của nó; nội dung câu không tùy chỉnh được.
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      useUnsavedStore.setState({ message: null });
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [dirty, message]);
}

// Dùng ở onNavigate của <Link>: còn thay đổi chưa lưu mà người dùng bấm Hủy ở hộp hỏi thì chặn chuyển trang.
export function confirmLeave(e: { preventDefault: () => void }) {
  const { message } = useUnsavedStore.getState();
  if (message && !window.confirm(message)) e.preventDefault();
}
