"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/assignments";

export const assignKeys = { day: (eventId: string, day: number) => ["assignment", eventId, day] as const };

// Tải phân công theo ngày khi đã chọn giải.
export const useAssignment = (eventId: string, day: number) => useQuery({ queryKey: assignKeys.day(eventId, day), queryFn: () => api.getAssignment(eventId, day), enabled: !!eventId });

export const useSaveRoster = () =>
  useApiMutation((v: { slotId: string; name: string; members: string[] }) => api.saveRoster(v.slotId, v.members), {
    success: (v) => `Đã lưu và duyệt danh sách trọng tài của ${v.name} (${v.members.length} người).`,
  });

/** The dialog shows the per-match result, so no success toast. */
export const useApplyFixed = () => useApiMutation((v: { eventId: string; slotId: string; input: api.FixedInput }) => api.applyFixed(v.eventId, v.slotId, v.input));

export const useSaveSeats = () =>
  useApiMutation((drafts: api.SeatDrafts) => api.saveSeats(drafts), {
    success: (_, n) => `Đã lưu ${n} trận vào bản nháp phân công. Ghế đã sửa chuyển về chưa duyệt chính thức.`,
  });

export const useApproveProposal = () =>
  useApiMutation((v: { proposal: api.Proposal; overrides: Record<string, string | null> }) => api.approveProposal(v.proposal, v.overrides), {
    success: () => 'Đã duyệt đề xuất vào bản nháp đã lưu. Cần "Duyệt chính thức" để có hiệu lực.',
  });

export const useApproveOfficial = () => useApiMutation((slotIds: string[]) => api.approveOfficial(slotIds), { success: (_, r) => `Đã duyệt chính thức ${r.approved} ghế.` });
