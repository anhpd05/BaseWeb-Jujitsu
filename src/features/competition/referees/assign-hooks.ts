"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/assignments";

export const assignKeys = { day: (eventId: string, day: number) => ["assignment", eventId, day] as const };

// Màn phân công một ngày của giải (sàn, trận kèm ghế); chỉ tải khi đã chọn giải.
export const useAssignment = (eventId: string, day: number) => useQuery({ queryKey: assignKeys.day(eventId, day), queryFn: () => api.getAssignment(eventId, day), enabled: !!eventId });

// Bốc thăm và ghi ba giám định cho một trận; xong thì màn tải lại ghế.
export const useDrawJudges = () => useApiMutation((v: { matchId: string; refereeId: string }) => api.drawJudges(v.matchId, v.refereeId), { success: () => "Đã bốc thăm và lưu ba giám định." });
