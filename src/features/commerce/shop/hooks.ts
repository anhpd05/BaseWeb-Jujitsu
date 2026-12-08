"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/commerce/shop";
import { useCan } from "@/context/AuthContext";
import { useApiMutation } from "@/lib/query";

// Query của cửa hàng: khóa chung tiền tố "commerce"; enabled=false khi tài khoản không có quyền xem (tránh gọi 403).
const q = <T>(key: readonly unknown[], fn: () => Promise<T>, enabled = true) => useQuery({ queryKey: ["commerce", ...key], queryFn: fn, enabled });

// Danh sách sản phẩm (cần PRODUCTS_LIST).
export const useProducts = () => q(["products"], api.listProducts, useCan("PRODUCTS_LIST"));
// Chi tiết sản phẩm (cần PRODUCTS_DETAIL).
export const useProduct = (id: number) => q(["product", id], () => api.getProduct(id), useCan("PRODUCTS_DETAIL"));
// Danh sách đơn (cần ORDERS_LIST); Sidebar dùng cùng khóa để đếm đơn chờ thanh toán.
export const useOrders = () => q(["orders"], api.listOrders, useCan("ORDERS_LIST"));
// Chi tiết đơn (cần ORDERS_DETAIL).
export const useOrder = (code: string) => q(["order", code], () => api.getOrder(code), useCan("ORDERS_DETAIL"));

// Sửa thông tin sản phẩm.
export const useUpdateProduct = () =>
  useApiMutation((v: { id: number; input: { name: string; price: number; display: number; active: boolean } }) => api.updateProduct(v.id, v.input), { success: () => "Đã lưu." });
// Thêm biến thể.
export const useAddVariant = () =>
  useApiMutation((v: { id: number; input: { name: string; price: number; qty: number } }) => api.addVariant(v.id, v.input), { success: () => "Đã thêm biến thể." });
// Sửa biến thể (tồn kho, giá, đang bán).
export const useUpdateVariant = () =>
  useApiMutation((v: { variantId: number; input: { qty: number; price: number; active: boolean } }) => api.updateVariant(v.variantId, v.input), {
    success: () => "Đã cập nhật biến thể.",
  });
// Xóa biến thể chưa bán.
export const useDeleteVariant = () => useApiMutation((variantId: number) => api.deleteVariant(variantId), { success: () => "Đã xóa biến thể." });
// Tạo sản phẩm cùng biến thể (một lần, lỗi thì không tạo gì).
export const useCreateProduct = () => useApiMutation((v: api.NewProductInput) => api.createProduct(v), { success: (_, p) => `Đã tạo sản phẩm “${p.name}”.` });
// Chạy một bước xử lý đơn (duyệt, giao, đã giao, hoàn tất, hủy, hoàn tiền).
export const useOrderAction = () =>
  useApiMutation((v: { code: string; action: api.OrderAction; note?: string }) => api.runOrderAction(v.code, v.action, v.note), {
    success: (_, o) => `Đơn ${o.code}: ${o.status === "REFUND_PENDING" ? "đã hủy, chờ hoàn tiền" : "đã cập nhật"}.`,
  });
