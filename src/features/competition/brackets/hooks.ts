"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/brackets";

export const bracketKeys = {
  one: (categoryId: string) => ["brackets", categoryId] as const,
  setup: (categoryId: string) => ["brackets", categoryId, "setup"] as const,
  medals: (categoryId: string) => ["brackets", categoryId, "medals"] as const,
};

// Điều chỉnh huy chương đã lưu của hạng mục, để mở form với giá trị cũ.
export const useMedalAdjustments = (categoryId: string) =>
  useQuery({ queryKey: bracketKeys.medals(categoryId), queryFn: () => api.getMedalAdjustments(categoryId), enabled: !!categoryId });

export const useBracket = (categoryId: string | undefined) =>
  useQuery({ queryKey: bracketKeys.one(categoryId ?? ""), queryFn: () => api.getBracket(categoryId!), enabled: !!categoryId });

// Lấy danh sách VĐV và điều kiện bốc thăm khi có mã nội dung.
export const useBracketSetup = (categoryId: string) => useQuery({ queryKey: bracketKeys.setup(categoryId), queryFn: () => api.getBracketSetup(categoryId), enabled: !!categoryId });

export const useCreateBracket = () =>
  useApiMutation((v: { categoryId: string; input: Parameters<typeof api.createBracket>[1] }) => api.createBracket(v.categoryId, v.input), {
    success: () => "Đã tạo sơ đồ nháp. Kiểm tra rồi xác nhận công khai.",
  });

export const useRedrawBracket = () => useApiMutation((v: { categoryId: string; name: string }) => api.redrawBracket(v.categoryId), { success: (v) => `Đã bốc thăm lại ${v.name}.` });

export const usePublishBracket = () =>
  useApiMutation((v: { categoryId: string; name: string }) => api.publishBracket(v.categoryId), {
    success: (v) => `Đã công khai sơ đồ ${v.name}. Các trận xuất hiện ở Lịch thi đấu (chưa xếp) và danh sách Trận đấu.`,
  });

export const useSaveKnockoutSlots = () =>
  useApiMutation((v: { categoryId: string; name: string; slots: (number | null)[] }) => api.saveKnockoutSlots(v.categoryId, v.slots), {
    success: (v) => `Đã áp dụng thứ tự xếp tay cho ${v.name}.`,
  });

export const useSwapCorners = () =>
  useApiMutation((v: { categoryId: string; matchIds: string[] }) => api.swapRoundRobinCorners(v.categoryId, v.matchIds), { success: () => "Đã lưu thứ tự vòng tròn." });

export const useSaveMedals = () =>
  useApiMutation((v: { categoryId: string; name: string; rows: api.MedalAdjustment[] }) => api.saveMedalAdjustments(v.categoryId, v.rows), {
    success: (v) => `Đã lưu điều chỉnh HC/phân hạng cho ${v.name}.`,
  });
