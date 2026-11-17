"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/athletes";

export const athleteKeys = { list: (unitId?: number) => ["athletes", unitId ?? "all"] as const };

/** Athletes of one club, or of every club when `unitId` is omitted. */
export const useAthletes = (unitId?: number) => useQuery({ queryKey: athleteKeys.list(unitId), queryFn: () => api.listAthletes(unitId) });

export const useSaveAthlete = () =>
  useApiMutation((v: { unitId: number; id: number | null; input: api.AthleteInput }) => api.saveAthlete(v.unitId, v.id, v.input), {
    success: (v) => (v.id ? "Đã lưu hồ sơ VĐV." : "Đã thêm VĐV vào CLB."),
  });

export const useDeleteAthlete = () => useApiMutation((v: { id: number; name: string }) => api.deleteAthlete(v.id), { success: (v) => `Đã xóa ${v.name}.` });
