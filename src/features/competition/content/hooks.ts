"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/competition/content";
import { useApiMutation } from "@/lib/query";

type Id = number | null;

export const useVideos = () => useQuery({ queryKey: ["content", "videos"], queryFn: api.listVideos });

export const useSaveVideo = () => useApiMutation((v: { id: Id; input: api.VideoInput }) => api.saveVideo(v.id, v.input), { success: () => "Đã lưu video." });
export const useDeleteVideo = () =>
  useApiMutation((id: number) => api.deleteVideo(id), {
    success: () => "Đã xóa video.",
  });
export const useFetchVideoMetadata = () =>
  useApiMutation((url: string) => api.fetchVideoMetadata(url), {
    invalidate: [],
  });
