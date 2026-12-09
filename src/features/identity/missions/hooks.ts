"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/identity/missions";
import { useApiMutation } from "@/lib/query";

// Danh sách nhiệm vụ của CMS (queryKey ["missions"]).
export const useMissions = () => useQuery({ queryKey: ["missions"], queryFn: api.listMissions });

// Thêm/sửa nhiệm vụ rồi tải lại danh sách.
export const useSaveMission = () =>
  useApiMutation((v: { id: number | null; input: api.MissionInput }) => api.saveMission(v.id, v.input), {
    success: (v) => (v.id ? `Đã lưu ${v.input.title}.` : `Đã thêm nhiệm vụ ${v.input.title}.`),
    invalidate: [["missions"]],
  });

// Xóa nhiệm vụ; BE từ chối (409 MISSION_IN_USE) khi đã có fan nhận thưởng.
export const useDeleteMission = () =>
  useApiMutation((v: { id: number; title: string }) => api.deleteMission(v.id), {
    success: (v) => `Đã xóa ${v.title}.`,
    invalidate: [["missions"]],
  });
