"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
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
  });

export const useMatch = (id: string) => useQuery({ queryKey: matchKeys.one(id), queryFn: () => api.getMatch(id) });

export const useScoreLookup = (eventId: string, bout: string) =>
  useQuery({
    queryKey: matchKeys.score(eventId, bout),
    queryFn: () => scores.lookupScore(eventId, bout),
    enabled: !!bout,
  });

/** No toast on success: the dialog shows the bracket notices instead. */
export const useRecordResult = () => useApiMutation((v: { id: string; input: api.ResultInput }) => api.recordResult(v.id, v.input));

export const useExportScoreHistory = () =>
  useApiMutation((v: { eventId: string; day: number }) => scores.exportScoreHistory(v.eventId, v.day), {
    success: (v) => `Đã tạo file lịch sử điểm ngày ${v.day}. Bản prototype không tải file xuống được.`,
    invalidate: [],
  });

export const useDays = () => useQuery({ queryKey: ["days"], queryFn: api.listDays });
