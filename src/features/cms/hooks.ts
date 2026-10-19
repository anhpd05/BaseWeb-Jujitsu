"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "./api";

const q = <T,>(key: readonly unknown[], fn: () => Promise<T>) => useQuery({ queryKey: ["cms", ...key], queryFn: fn });

export const useVideos = () => q(["videos"], api.listVideos);
export const useProducts = () => q(["products"], api.listProducts);
export const useProduct = (id: number) => q(["product", id], () => api.getProduct(id));
export const useOrders = () => q(["orders"], api.listOrders);
export const useOrder = (code: string) => q(["order", code], () => api.getOrder(code));
export const useAdmins = () => q(["admins"], api.listAdmins);
export const useRoles = () => q(["roles"], api.listRoles);

type Id = number | null;

export const useSaveVideo = () => useApiMutation((v: { id: Id; input: api.VideoInput }) => api.saveVideo(v.id, v.input), { success: () => "Đã lưu video." });
export const useDeleteVideo = () => useApiMutation((id: number) => api.deleteVideo(id), { success: () => "Đã xóa video." });
export const useFetchVideoMetadata = () => useApiMutation((url: string) => api.fetchVideoMetadata(url), { invalidate: [] });
export const useUpdateProduct = () => useApiMutation((v: { id: number; input: { name: string; price: number; display: number } }) => api.updateProduct(v.id, v.input), { success: () => "Đã lưu." });
export const useAddVariant = () => useApiMutation((v: { id: number; input: { name: string; price: number; qty: number } }) => api.addVariant(v.id, v.input), { success: () => "Đã thêm biến thể." });
export const useUpdateVariant = () => useApiMutation((v: { id: number; name: string; input: { qty: number; price: number; active: boolean } }) => api.updateVariant(v.id, v.name, v.input), { success: () => "Đã cập nhật biến thể." });
export const useDeleteVariant = () => useApiMutation((v: { id: number; name: string }) => api.deleteVariant(v.id, v.name));
export const useCreateProduct = () =>
  useApiMutation((v: api.NewProductInput) => api.createProduct(v), {
    success: (_, r) => (r.failed.length ? `Đã tạo sản phẩm cha; ${r.failed.length} biến thể chưa tạo được — xem chi tiết.` : "Đã tạo sản phẩm và toàn bộ biến thể."),
  });
export const useAssignRole = () => useApiMutation((v: { username: string; role: string }) => api.assignRole(v.username, v.role), { success: (v) => `Đã gán vai ${v.role} cho ${v.username}.` });
export const useSaveRolePermissions = () => useApiMutation((v: { id: number; name: string; onIds: number[] }) => api.saveRolePermissions(v.id, v.onIds), { success: (v) => `Đã lưu quyền của ${v.name}.` });
export const useCreateRole = () => useApiMutation((name: string) => api.createRole(name), { success: () => "Đã tạo vai trò." });
