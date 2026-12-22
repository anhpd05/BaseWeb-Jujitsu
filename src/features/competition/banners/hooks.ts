"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/competition/banners";
import { useApiMutation } from "@/lib/query";

const KEY = ["content", "banners"];

export const useBanners = () => useQuery({ queryKey: KEY, queryFn: api.listBanners });

export const useSaveBanner = () => useApiMutation((v: { id: string | null; input: api.BannerInput }) => api.saveBanner(v.id, v.input), { success: () => "Đã lưu banner.", invalidate: [KEY] });
export const useToggleBanner = () =>
  useApiMutation((v: { id: string; active: boolean }) => api.setBannerActive(v.id, v.active), {
    success: (v) => (v.active ? "Đã bật banner." : "Đã tắt banner."),
    invalidate: [KEY],
  });
export const useMoveBanner = () => useApiMutation((v: { id: string; position: number }) => api.moveBanner(v.id, v.position), { invalidate: [KEY] });
export const useDeleteBanner = () => useApiMutation((id: string) => api.deleteBanner(id), { success: () => "Đã xóa banner.", invalidate: [KEY] });
