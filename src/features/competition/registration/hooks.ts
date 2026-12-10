"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/store/toast";
import type { AthleteSnapshot } from "@/types/domain";
import * as api from "@/api/competition/registrations";
import { breakdownRegistrations, summarizeRegistrations } from "@/api/competition/dashboard";

export const registrationKeys = {
  all: ["registrations"] as const,
  byEvent: (eventId: string) => ["registrations", eventId] as const,
};

/** Disabled until the working event is known (empty id = not loaded yet). */
export const useRegistrations = (eventId: string) =>
  useQuery({ queryKey: registrationKeys.byEvent(eventId), queryFn: () => api.listRegistrations(eventId), enabled: eventId !== "" });

/**
 * Số liệu tổng quan (VĐV đã duyệt, hồ sơ chờ duyệt…) tính từ cùng cache danh sách hồ sơ. `enabled` = false khi tài
 * khoản không có quyền REGISTRATIONS_LIST, để không gọi route sẽ trả 403.
 */
export const useRegistrationSummary = (eventId: string, enabled: boolean) =>
  useQuery({
    queryKey: registrationKeys.byEvent(eventId),
    queryFn: () => api.listRegistrations(eventId),
    enabled: enabled && eventId !== "",
    select: summarizeRegistrations,
  });

/** Người đã duyệt theo giới tính và top đơn vị, cùng cache và cùng điều kiện quyền như useRegistrationSummary. */
export const useRegistrationBreakdown = (eventId: string, enabled: boolean) =>
  useQuery({
    queryKey: registrationKeys.byEvent(eventId),
    queryFn: () => api.listRegistrations(eventId),
    enabled: enabled && eventId !== "",
    select: breakdownRegistrations,
  });

/**
 * A registration mutation with the design's feedback: success toast, server message as an error toast,
 * then a refetch of everything that shows registration counts.
 */
function useRegistrationMutation<V, R = void>(fn: (v: V) => Promise<R>, success: (v: V, out: R) => string) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (out, v) => toast(success(v, out)),
    onError: (e) => toast(e.message, "err"),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: registrationKeys.all });
      // Category lists show total / approved / pending counted by the BE.
      qc.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

type Target = { id: number; name: string };

export function useRegistrationActions() {
  return {
    approve: useRegistrationMutation((v: Target) => api.approveRegistration(v.id), (v) => `Đã duyệt hồ sơ ${v.name}.`),
    reject: useRegistrationMutation(
      (v: Target) => api.rejectRegistration(v.id),
      (v) => `Đã từ chối hồ sơ ${v.name} — chuyển sang trạng thái Loại.`,
    ),
    disqualify: useRegistrationMutation(
      (v: Target & { category: string }) => api.disqualifyRegistration(v.id),
      (v) => `${v.name} đã bị loại khỏi ${v.category}. Hồ sơ vẫn được giữ và có thể duyệt lại.`,
    ),
    remove: useRegistrationMutation(
      (v: { id: number; reason: string }) => api.removeRegistration(v.id, v.reason),
      () => "Đã gỡ hồ sơ. Đơn vị sẽ thấy hồ sơ bị BTC gỡ kèm lý do.",
    ),
    approveAll: useRegistrationMutation(
      (eventId: string) => api.approveAllPending(eventId),
      (_, { approved, total }) =>
        approved === total
          ? `Đã duyệt toàn bộ ${approved} hồ sơ chờ duyệt.`
          : `Duyệt được ${approved}/${total} hồ sơ. ${total - approved} hồ sơ thuộc nội dung đã khóa bị từ chối.`,
    ),
    updateSnapshot: useRegistrationMutation(
      (v: { id: number; snapshot: AthleteSnapshot }) => api.updateSnapshot(v.id, v.snapshot),
      () => "Đã cập nhật bản chụp đăng ký. Hồ sơ gốc của VĐV giữ nguyên.",
    ),
  };
}

export type RegistrationActions = ReturnType<typeof useRegistrationActions>;
