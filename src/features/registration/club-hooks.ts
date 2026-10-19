"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "./club-api";

export const clubEntryKeys = {
  entries: (eventId: string, unitId: number) => ["registrations", eventId, "unit", unitId] as const,
  athleteEntries: (eventId: string, unitId: number) => ["registrations", eventId, "unit", unitId, "athletes"] as const,
};

export const useClubEntries = (eventId: string, unitId: number) => useQuery({ queryKey: clubEntryKeys.entries(eventId, unitId), queryFn: () => api.listClubEntries(eventId, unitId) });

export const useAthleteEntries = (eventId: string, unitId: number) =>
  useQuery({ queryKey: clubEntryKeys.athleteEntries(eventId, unitId), queryFn: () => api.listAthleteEntries(eventId, unitId) });

export const useRegisterIndividual = () =>
  useApiMutation((v: { eventId: string; categoryId: string; athleteId: number; athleteName: string; categoryName: string }) => api.registerIndividual(v.eventId, v.categoryId, v.athleteId), {
    success: (v) => `Đã gửi hồ sơ ${v.athleteName} vào ${v.categoryName}. Chờ BTC duyệt.`,
  });

export const useRegisterTeam = () =>
  useApiMutation((v: { eventId: string; categoryId: string; leadId: number; memberIds: number[] }) => api.registerTeam(v.eventId, v.categoryId, v.leadId, v.memberIds), {
    success: () => "Đã gửi đăng ký đội. Chờ BTC duyệt.",
  });

export const useCancelEntry = () => useApiMutation((id: number) => api.cancelEntry(id), { success: () => "Đã hủy hồ sơ đăng ký." });

export const useClubEntryCounts = (unitId: number) => useQuery({ queryKey: ["registrations", "unit", unitId, "counts"], queryFn: () => api.countClubEntries(unitId) });
