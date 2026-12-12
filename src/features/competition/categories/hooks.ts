"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/categories";
import { listApproved, listCategories, listDisciplines, setCategoryLocked } from "@/api/competition/categories";

export const categoryKeys = {
  byEvent: (eventId: string) => ["categories", eventId] as const,
  approved: (categoryId: string) => ["categories", "approved", categoryId] as const,
  disciplines: ["disciplines"] as const,
};

// Hạng mục của một giải; chưa có giải (eventId rỗng lúc trang mới mở) thì chưa gọi API để khỏi nhận 400.
export const useCategories = (eventId: string) =>
  useQuery({ queryKey: categoryKeys.byEvent(eventId), queryFn: () => listCategories(eventId), enabled: eventId !== "" });

export const useDisciplines = () => useQuery({ queryKey: categoryKeys.disciplines, queryFn: listDisciplines });

// Danh sách đã duyệt chỉ tải khi có mã nội dung.
export const useApprovedList = (categoryId: string) => useQuery({ queryKey: categoryKeys.approved(categoryId), queryFn: () => listApproved(categoryId), enabled: !!categoryId });

export const useSetLocked = () =>
  useApiMutation((v: { id: string; name: string; locked: boolean }) => setCategoryLocked(v.id, v.locked), {
    success: (v) => (v.locked ? `Đã khóa ${v.name}. Ngừng thêm/sửa đăng ký cho tới khi BTC mở khóa.` : `Đã mở khóa ${v.name}. Có thể thêm/sửa đăng ký lại.`),
  });

export const useUpdateCategory = () =>
  useApiMutation((v: { id: string; input: api.CategoryInput }) => api.updateCategory(v.id, v.input), { success: (v) => `Đã lưu nội dung ${v.input.name}.` });

export const useDeleteCategory = () => useApiMutation((v: { id: string; name: string }) => api.deleteCategory(v.id), { success: (v) => `Đã xóa nội dung ${v.name}.` });

export const useCreateCategories = () =>
  useApiMutation(
    (v: { eventId: string; spec: Parameters<typeof api.createCategories>[1]; rows: api.NewCategory[] }) => api.createCategories(v.eventId, v.spec, v.rows),
    { success: (_, r) => (r.failed.length ? `Tạo được ${r.created} nội dung, ${r.failed.length} dòng lỗi được giữ lại để sửa.` : `Đã tạo ${r.created} nội dung.`) },
  );

export const useSaveDiscipline = () =>
  useApiMutation((v: { id: number | null; input: api.DisciplineInput }) => api.saveDiscipline(v.id, v.input), { success: (v) => `Đã lưu loại hình ${v.input.name}.` });

export const useSetDisciplineActive = () => useApiMutation((v: { id: number; active: boolean }) => api.setDisciplineActive(v.id, v.active));

export const useDeleteDiscipline = () =>
  useApiMutation((v: { id: number; name: string }) => api.deleteDiscipline(v.id), { success: (v) => `Đã xóa loại hình ${v.name}.` });

/** Quick lock toggle from the categories table (no confirmation, like the design). */
export const useToggleRegistration = () =>
  useApiMutation((v: { id: string; name: string; locked: boolean }) => setCategoryLocked(v.id, v.locked), {
    success: (v) => `${v.locked ? "Đã khóa đăng ký" : "Đã mở đăng ký"} ${v.name}.`,
  });

// Chi tiết nội dung chỉ tải khi có mã nội dung.
export const useCategory = (id: string) => useQuery({ queryKey: ["categories", "one", id], queryFn: () => api.getCategory(id), enabled: !!id });
