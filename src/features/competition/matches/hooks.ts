"use client";

import { useQuery } from "@tanstack/react-query";
import { useCan } from "@/context/AuthContext";
import { useApiMutation } from "@/lib/query";
import { PERMS } from "@/lib/permissions";
import * as api from "@/api/competition/matches";
import * as scores from "@/api/scoring/scores";

export const matchKeys = {
  byEvent: (eventId: string, publishedOnly: boolean) => ["matches", eventId, publishedOnly] as const,
  one: (id: string) => ["matches", "one", id] as const,
  score: (eventId: string, bout: string) => ["matches", "score", eventId, bout] as const,
};

export const useMatches = (eventId: string, opts: { publishedOnly?: boolean } = {}) =>
  useQuery({
    queryKey: matchKeys.byEvent(eventId, !!opts.publishedOnly),
    queryFn: () => api.listMatches(eventId, opts),
    enabled: eventId !== "",
  });

// Chi tiết trận chỉ tải khi đã có mã trận.
export const useMatch = (id: string) => useQuery({ queryKey: matchKeys.one(id), queryFn: () => api.getMatch(id), enabled: !!id });

// Tra phiếu điểm khi đã chọn giải và nhập số trận.
export const useScoreLookup = (eventId: string, bout: string) =>
  useQuery({
    queryKey: matchKeys.score(eventId, bout),
    queryFn: () => scores.lookupScore(eventId, bout),
    enabled: !!eventId && !!bout,
  });

/** No toast on success: the dialog shows the bracket notices instead. */
export const useRecordResult = () => useApiMutation((v: { id: string; input: api.ResultInput }) => api.recordResult(v.id, v.input));

export const useExportScoreHistory = () =>
  useApiMutation((v: { eventId: string; day: number }) => scores.exportScoreHistory(v.eventId, v.day), {
    success: (v) => `Đã xuất lịch sử điểm ngày ${v.day} ra file Excel.`,
    invalidate: [],
  });

// Ngày thi đấu của giải; chờ có eventId (rỗng khi danh sách giải chưa tải xong) và quyền xem ngày.
export const useDays = (eventId: string) => {
  const canList = useCan(PERMS.SCHEDULES_DAYS);
  return useQuery({ queryKey: ["days", eventId], queryFn: () => api.listDays(eventId), enabled: eventId !== "" && canList });
};
