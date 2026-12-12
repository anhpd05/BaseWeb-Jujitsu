"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/referees";

export const refereeKeys = {
  event: (eventId: string) => ["referees", eventId] as const,
  catalog: (eventId: string) => ["referees", "catalog", eventId] as const,
  assignments: (id: string) => ["referees", "assignments", id] as const,
  profiles: ["referees", "profiles"] as const,
  profile: (id: number) => ["referees", "profile", id] as const,
};

// Lấy trọng tài tham gia giải khi đã chọn giải.
export const useEventReferees = (eventId: string) => useQuery({ queryKey: refereeKeys.event(eventId), queryFn: () => api.listEventReferees(eventId), enabled: !!eventId });
// Lấy danh mục kèm trạng thái tham gia của trọng tài trong giải.
export const useCatalog = (eventId: string) => useQuery({ queryKey: refereeKeys.catalog(eventId), queryFn: () => api.listCatalog(eventId), enabled: !!eventId });
// Kiểm tra ghế đã phân cho trọng tài trước khi gỡ khỏi giải.
export const useRefereeAssignments = (id: string) => useQuery({ queryKey: refereeKeys.assignments(id), queryFn: () => api.getAssignments(id), enabled: !!id });
export const useRefereeProfiles = () => useQuery({ queryKey: refereeKeys.profiles, queryFn: api.listRefereeProfiles });
// Lấy chi tiết hồ sơ khi đường dẫn có ID hợp lệ.
export const useRefereeProfile = (id: number) => useQuery({ queryKey: refereeKeys.profile(id), queryFn: () => api.getRefereeProfile(id), enabled: Number.isSafeInteger(id) && id > 0 });

export const useAddReferees = () =>
  useApiMutation((v: { eventId: string; picks: api.AddPick[] }) => api.addReferees(v.eventId, v.picks), {
    success: (_, r) => (r.added.length ? `Đã thêm ${r.added.length} trọng tài vào giải.` : ""),
  });

export const useCreateCatalogReferee = () =>
  useApiMutation((input: api.CatalogInput) => api.createCatalogReferee(input), {
    success: () => 'Đã tạo hồ sơ trọng tài hệ thống. Mở "Thêm trọng tài" để đưa vào giải.',
  });

export const useSetCatalogUnit = () =>
  useApiMutation((v: { refereeId: number; unitId: number; name: string }) => api.setCatalogUnit(v.refereeId, v.unitId), { success: (v) => `Đã gán đơn vị gốc cho ${v.name}.` });

export const useSaveRefereeProfile = () => useApiMutation((v: { id: number; input: api.RefereeProfileInput }) => api.saveRefereeProfile(v.id, v.input), { success: () => "Đã lưu hồ sơ trọng tài." });

export const useUpdateRefSnapshot = () =>
  useApiMutation((v: { id: string; input: api.SnapshotInput }) => api.updateSnapshot(v.id, v.input), {
    success: () => "Đã sửa bản chụp trọng tài trong giải. Hồ sơ hệ thống giữ nguyên.",
  });

export const useAcceptUnitDrift = () => useApiMutation((v: { id: string; unitName: string }) => api.acceptUnitDrift(v.id), { success: (v) => `Bản chụp đã dùng đơn vị mới: ${v.unitName}.` });

export const useRemoveEventReferee = () => useApiMutation((v: { id: string; name: string }) => api.removeEventReferee(v.id), { success: (v) => `Đã gỡ ${v.name} khỏi giải.` });
