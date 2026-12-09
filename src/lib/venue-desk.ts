"use client";

import { useSyncExternalStore } from "react";
import type { ISessionUser } from "@/types/identity.auth";
import { getDeskToken, subscribeDeskToken, VENUE_MODE } from "./venue-mode";
import type { Role } from "./navigation";

// Bàn trọng tài chính ở chế độ venue: khu headjudge dùng token bàn (POST /desk/login của laptop) thay cho phiên cloud.

/** Khu này đăng nhập bằng mã bàn của laptop (chế độ venue và đúng khu trọng tài chính). */
export const isVenueDesk = (area: Role) => VENUE_MODE && area === "headjudge";

/**
 * Token bàn của tab. undefined: chưa biết (server render, lần hydrate đầu) — chưa được coi là "không có token" để
 * không đẩy nhầm về /login trước khi đọc sessionStorage.
 */
export const useDeskToken = () => useSyncExternalStore<string | null | undefined>(subscribeDeskToken, getDeskToken, () => undefined);

/** Tài khoản giả lập của bàn cho Sidebar, Topbar, kiểm quyền: menu khu trọng tài chính không cần quyền riêng. */
export const DESK_USER: ISessionUser = {
  id: "venue-desk",
  email: "",
  fullName: "Trọng tài chính",
  roles: ["HEAD_REFEREE"],
  permissions: [],
};
