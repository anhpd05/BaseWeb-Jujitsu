"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/clubs";

export const clubKeys = { all: ["clubs"] as const };

export const useClubs = () => useQuery({ queryKey: clubKeys.all, queryFn: api.listClubs });

export const useSaveClub = () =>
  useApiMutation((v: { id: number | null; input: api.ClubInput }) => api.saveClub(v.id, v.input), {
    success: (v) => (v.id ? "Đã lưu CLB." : "Đã tạo CLB."),
  });

export const useDeleteClub = () => useApiMutation((v: { id: number; name: string }) => api.deleteClub(v.id), { success: (v) => `Đã xóa ${v.name}.` });
