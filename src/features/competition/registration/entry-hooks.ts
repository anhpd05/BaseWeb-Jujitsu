"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/entries";

export const entryKeys = {
  entries: (eventId: string, unitId: number) => ["registrations", eventId, "unit", unitId] as const,
  athleteEntries: (eventId: string, unitId: number) => ["registrations", eventId, "unit", unitId, "athletes"] as const,
};

/** Entries of one club in an event. Disabled until a club is chosen (`unitId` null). */
export const useClubEntries = (eventId: string, unitId: number | null) =>
  useQuery({ queryKey: entryKeys.entries(eventId, unitId ?? 0), queryFn: () => api.listClubEntries(eventId, unitId!), enabled: unitId !== null });

/** Person-level entries of one club's athletes in an event (team members included). Disabled until a club is chosen. */
export const useAthleteEntries = (eventId: string, unitId: number | null) =>
  useQuery({ queryKey: entryKeys.athleteEntries(eventId, unitId ?? 0), queryFn: () => api.listAthleteEntries(eventId, unitId!), enabled: unitId !== null });

export const useRegisterIndividual = () =>
  useApiMutation((v: { eventId: string; categoryId: string; athleteId: number; athleteName: string; categoryName: string }) => api.registerIndividual(v.eventId, v.categoryId, v.athleteId), {
    success: (v) => `Đã nhập hồ sơ ${v.athleteName} vào ${v.categoryName}. Chờ xác nhận ở màn Xác nhận đăng ký.`,
  });

export const useRegisterTeam = () =>
  useApiMutation((v: { eventId: string; categoryId: string; leadId: number; memberIds: number[] }) => api.registerTeam(v.eventId, v.categoryId, v.leadId, v.memberIds), {
    success: () => "Đã nhập đăng ký đội. Chờ xác nhận ở màn Xác nhận đăng ký.",
  });

export const useCancelEntry = () => useApiMutation((id: number) => api.cancelEntry(id), { success: () => "Đã hủy hồ sơ đăng ký." });
