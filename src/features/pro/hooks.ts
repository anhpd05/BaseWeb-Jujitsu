"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/competition/pro";
import { useApiMutation } from "@/lib/query";

const PRO: unknown[][] = [["pro"]];
const useProMutation = <V, R = void>(fn: (v: V) => Promise<R>, success: (v: V, r: R) => string) => useApiMutation(fn, { success, invalidate: PRO });

export const useLeagues = () => useQuery({ queryKey: ["pro", "leagues"], queryFn: api.listLeagues });
export const useProEvents = () => useQuery({ queryKey: ["pro", "events"], queryFn: api.listProEvents });
export const useFighters = () => useQuery({ queryKey: ["pro", "fighters"], queryFn: api.listFighters });
export const useRankings = () => useQuery({ queryKey: ["pro", "rankings"], queryFn: api.listRankings });
export const usePointRules = () => useQuery({ queryKey: ["pro", "point-rules"], queryFn: api.getPointRules });

export const useSaveLeague = () => useProMutation((v: { id: string | null; input: api.LeagueInput }) => api.saveLeague(v.id, v.input), (v) => (v.id ? `Đã lưu ${v.input.name}.` : `Đã thêm hệ thống ${v.input.name}.`));
export const useDeleteLeague = () => useProMutation((v: { id: string; name: string }) => api.deleteLeague(v.id), (v) => `Đã xóa ${v.name}.`);

export const useSaveProEvent = () => useProMutation((v: { id: string | null; input: api.ProEventInput }) => api.saveProEvent(v.id, v.input), (v) => (v.id ? `Đã lưu ${v.input.name}.` : `Đã tạo event ${v.input.name}.`));
export const useDeleteProEvent = () => useProMutation((v: { id: string; name: string }) => api.deleteProEvent(v.id), (v) => `Đã xóa ${v.name}.`);
export const useAddBout = () => useProMutation((v: { eventId: string; redId: string; blueId: string; mainEvent: boolean }) => api.addBout(v.eventId, v), () => "Đã thêm trận vào thẻ đấu.");
export const useDeleteBout = () => useProMutation((v: { eventId: string; boutId: string }) => api.deleteBout(v.eventId, v.boutId), () => "Đã gỡ trận khỏi thẻ đấu.");
export const useMoveBout = () => useApiMutation((v: { eventId: string; boutId: string; dir: -1 | 1 }) => api.moveBout(v.eventId, v.boutId, v.dir), { invalidate: PRO });
export const useSetBoutResult = () => useProMutation((v: { eventId: string; boutId: string; result: api.BoutResult | null }) => api.setBoutResult(v.eventId, v.boutId, v.result), (v) => (v.result ? "Đã ghi kết quả — thành tích võ sĩ đã cập nhật." : "Đã xóa kết quả."));

export const useSaveFighter = () => useProMutation((v: { id: string | null; input: api.ProFighterInput }) => api.saveFighter(v.id, v.input), (v) => (v.id ? `Đã lưu hồ sơ ${v.input.name}.` : `Đã thêm võ sĩ ${v.input.name}.`));
export const useDeleteFighter = () => useProMutation((v: { id: string; name: string }) => api.deleteFighter(v.id), (v) => `Đã xóa ${v.name}.`);

export const useRecalculateRanking = () => useProMutation((v: { id: string; label: string }) => api.recalculateRanking(v.id), (v, r) => (r.counted ? `${v.label}: đã tính thêm ${r.counted} trận và sắp xếp lại.` : `${v.label}: không có kết quả mới — đã sắp xếp lại theo điểm.`));
export const usePublishRanking = () => useProMutation((v: { id: string; label: string; published: boolean }) => api.publishRanking(v.id, v.published), (v) => (v.published ? `Đã công khai bảng ${v.label}.` : `Đã gỡ công khai bảng ${v.label}.`));
export const useSetRankPoints = () => useProMutation((v: { id: string; rowId: string; name: string; points: number }) => api.setRankPoints(v.id, v.rowId, v.points), (v) => `Đã đặt ${v.points} điểm cho ${v.name}.`);
export const useAddRankRow = () => useProMutation((v: { id: string; fighterId: string }) => api.addRankRow(v.id, v.fighterId), () => "Đã thêm võ sĩ vào bảng.");
export const useRemoveRankRow = () => useProMutation((v: { id: string; rowId: string; name: string }) => api.removeRankRow(v.id, v.rowId), (v) => `Đã gỡ ${v.name} khỏi bảng.`);
// Tạo bảng xếp hạng rỗng theo mã + tên; mã trùng thì BE trả 409 RANK_TABLE_CODE_EXISTS.
export const useCreateRanking = () => useProMutation((v: { code: string; label: string }) => api.createRanking(v), (v) => `Đã tạo bảng ${v.label}.`);
