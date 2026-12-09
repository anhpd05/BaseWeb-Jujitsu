// Type guard đặt tên rõ, dùng cho .filter(...) thay cho lambda `(x): x is T => !!x`.

/** True khi giá trị không phải null/undefined; `.filter(isDefined)` bỏ chúng và thu hẹp kiểu mảng. */
export const isDefined = <T>(value: T | null | undefined): value is T => value != null;

/** True khi là chuỗi không rỗng (sau khi bỏ khoảng trắng); loại cả null, undefined, false, "". */
export const isNonEmptyString = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
