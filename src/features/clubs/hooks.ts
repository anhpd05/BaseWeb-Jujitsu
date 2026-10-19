"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "./api";

export const clubKeys = { all: ["clubs"] as const, athletes: (id: number) => ["clubs", id, "athletes"] as const };

export const useClubs = () => useQuery({ queryKey: clubKeys.all, queryFn: api.listClubs });
export const useClubAthletes = (id: number) => useQuery({ queryKey: clubKeys.athletes(id), queryFn: () => api.listClubAthletes(id) });

export const useSaveClub = () =>
  useApiMutation((v: { id: number | null; input: api.ClubInput }) => api.saveClub(v.id, v.input), {
    success: (v) => (v.id ? "Đã lưu đơn vị." : "Đã tạo đơn vị và tài khoản đăng nhập."),
  });

/** Errors stay in the dialog (no toast), so the form can show them inline. */
export const useChangeClubEmail = () =>
  useApiMutation((v: { id: number; name: string; email: string }) => api.changeClubEmail(v.id, v.email), {
    success: (v) => `Đã đổi email đăng nhập của ${v.name}.`,
    toastError: false,
  });

export const useResetClubPassword = () => useApiMutation((id: number) => api.resetClubPassword(id), { invalidate: [] });

export const useSetClubLocked = () =>
  useApiMutation((v: { id: number; name: string; locked: boolean }) => api.setClubLocked(v.id, v.locked), {
    success: (v) => (v.locked ? `Đã khóa tài khoản ${v.name}.` : `Đã mở khóa ${v.name}.`),
  });

export const useDeleteClub = () => useApiMutation((v: { id: number; name: string }) => api.deleteClub(v.id), { success: (v) => `Đã xóa ${v.name}.` });
