"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/commerce/shop";
import { useApiMutation } from "@/lib/query";

export const shopKeys = { all: ["commerce"] as const };
const q = <T>(key: readonly unknown[], fn: () => Promise<T>) => useQuery({ queryKey: ["commerce", ...key], queryFn: fn });

export const useProducts = () => q(["products"], api.listProducts);
export const useProduct = (id: number) => q(["product", id], () => api.getProduct(id));
export const useOrders = () => q(["orders"], api.listOrders);
export const useOrder = (code: string) => q(["order", code], () => api.getOrder(code));

export const useUpdateProduct = () =>
  useApiMutation((v: { id: number; input: { name: string; price: number; display: number; active: boolean } }) => api.updateProduct(v.id, v.input), { success: () => "Đã lưu." });
export const useAddVariant = () =>
  useApiMutation((v: { id: number; input: { name: string; price: number; qty: number } }) => api.addVariant(v.id, v.input), { success: () => "Đã thêm biến thể." });
export const useUpdateVariant = () =>
  useApiMutation((v: { id: number; name: string; input: { qty: number; price: number; active: boolean } }) => api.updateVariant(v.id, v.name, v.input), {
    success: () => "Đã cập nhật biến thể.",
  });
export const useDeleteVariant = () => useApiMutation((v: { id: number; name: string }) => api.deleteVariant(v.id, v.name));
export const useCreateProduct = () =>
  useApiMutation((v: api.NewProductInput) => api.createProduct(v), {
    success: (_, r) => (r.failed.length ? `Đã tạo sản phẩm cha; ${r.failed.length} biến thể chưa tạo được — xem chi tiết.` : "Đã tạo sản phẩm và toàn bộ biến thể."),
  });
