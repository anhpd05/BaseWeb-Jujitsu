"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "./api";

const q = <T,>(key: readonly unknown[], fn: () => Promise<T>) => useQuery({ queryKey: ["cms", ...key], queryFn: fn });

export const useProAthletes = () => q(["athletes"], api.listProAthletes);
export const useProAthlete = (id: number) => q(["athlete", id], () => api.getProAthlete(id));
export const useLeagues = () => q(["leagues"], api.listLeagues);
export const useLeague = (id: number) => q(["league", id], () => api.getLeague(id));
export const useProEvents = () => q(["events"], api.listProEvents);
export const useProEvent = (id: number) => q(["event", id], () => api.getProEvent(id));
export const useProMatch = (eventId: number, matchId: string) => q(["match", eventId, matchId], () => api.getProMatch(eventId, matchId));
export const useCatalogReferees = () => q(["referees"], api.listCatalogReferees);
export const useCatalogReferee = (id: number) => q(["referee", id], () => api.getCatalogReferee(id));
export const useVideos = () => q(["videos"], api.listVideos);
export const useProducts = () => q(["products"], api.listProducts);
export const useProduct = (id: number) => q(["product", id], () => api.getProduct(id));
export const useOrders = () => q(["orders"], api.listOrders);
export const useOrder = (code: string) => q(["order", code], () => api.getOrder(code));
export const useAdmins = () => q(["admins"], api.listAdmins);
export const useRoles = () => q(["roles"], api.listRoles);
export const useRankings = () => q(["rankings"], api.listRankings);

type Id = number | null;

export const useSaveProAthlete = () => useApiMutation((v: { id: Id; input: Partial<api.ProAthleteInput> }) => api.saveProAthlete(v.id, v.input), { success: (v) => (v.id ? "Đã lưu hồ sơ." : "Đã thêm VĐV PRO.") });
export const useDeleteProAthlete = () => useApiMutation((id: number) => api.deleteProAthlete(id), { success: () => "Đã xóa." });
export const useSaveLeague = () => useApiMutation((v: { id: Id; name: string }) => api.saveLeague(v.id, v.name), { success: (v) => (v.id ? "Đã lưu." : "Đã tạo league.") });
export const useDeleteLeague = () => useApiMutation((id: number) => api.deleteLeague(id), { success: () => "Đã xóa league." });
export const useUpdateProEvent = () => useApiMutation((v: { id: number; input: { name: string; location: string; address: string } }) => api.updateProEvent(v.id, v.input), { success: () => "Đã lưu event." });
export const useMoveProMatch = () => useApiMutation((v: { eventId: number; matchId: string; dir: -1 | 1 }) => api.moveProMatch(v.eventId, v.matchId, v.dir));
export const useSaveProMatchResult = () =>
  useApiMutation((v: { eventId: number; matchId: string; input: { win: "RED" | "BLUE" | "DRAW"; method: string } }) => api.saveProMatchResult(v.eventId, v.matchId, v.input), { success: () => "Đã lưu kết quả trận PRO." });
export const useSaveCatalogReferee = () => useApiMutation((v: { id: number; input: { full_name: string; level: string; nationality: string } }) => api.saveCatalogReferee(v.id, v.input), { success: () => "Đã lưu." });
export const useSaveVideo = () => useApiMutation((v: { id: Id; input: api.VideoInput }) => api.saveVideo(v.id, v.input), { success: () => "Đã lưu video." });
export const useDeleteVideo = () => useApiMutation((id: number) => api.deleteVideo(id), { success: () => "Đã xóa video." });
export const useFetchVideoMetadata = () => useApiMutation((url: string) => api.fetchVideoMetadata(url), { invalidate: [] });
export const useUpdateProduct = () => useApiMutation((v: { id: number; input: { name: string; price: number; display: number } }) => api.updateProduct(v.id, v.input), { success: () => "Đã lưu." });
export const useAddVariant = () => useApiMutation((v: { id: number; input: { name: string; price: number; qty: number } }) => api.addVariant(v.id, v.input), { success: () => "Đã thêm biến thể." });
export const useUpdateVariant = () => useApiMutation((v: { id: number; name: string; input: { qty: number; price: number; active: boolean } }) => api.updateVariant(v.id, v.name, v.input), { success: () => "Đã cập nhật biến thể." });
export const useDeleteVariant = () => useApiMutation((v: { id: number; name: string }) => api.deleteVariant(v.id, v.name));
export const useCreateProduct = () =>
  useApiMutation((v: api.NewProductInput) => api.createProduct(v), {
    success: (_, r) => (r.failed.length ? `Đã tạo sản phẩm cha; ${r.failed.length} biến thể chưa tạo được — xem chi tiết.` : "Đã tạo sản phẩm và toàn bộ biến thể."),
  });
export const useTransitionOrder = () => useApiMutation((v: { code: string; to: string; label: string }) => api.transitionOrder(v.code, v.to), { success: (v) => `Đã chuyển ${v.code} sang ${v.label}.` });
export const useAssignRole = () => useApiMutation((v: { username: string; role: string }) => api.assignRole(v.username, v.role), { success: (v) => `Đã gán vai ${v.role} cho ${v.username}.` });
export const useSaveRolePermissions = () => useApiMutation((v: { id: number; name: string; onIds: number[] }) => api.saveRolePermissions(v.id, v.onIds), { success: (v) => `Đã lưu quyền của ${v.name}.` });
export const useCreateRole = () => useApiMutation((name: string) => api.createRole(name), { success: () => "Đã tạo vai trò." });
export const useSaveRanking = () => useApiMutation((v: { wc: string; list: number[]; unranked: number[] }) => api.saveRanking(v.wc, v.list, v.unranked), { success: (v) => `Đã lưu xếp hạng ${v.wc}.` });
