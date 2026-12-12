import { isNonEmptyString } from "@/lib/guards";

/** Dữ liệu form đăng ký tài khoản fan. */
export interface IRegisterForm {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  again: string;
  consent: boolean;
}

/** Lỗi theo từng ô của form đăng ký; ô hợp lệ thì không có khóa. */
export type IRegisterErrors = Partial<Record<keyof IRegisterForm, string>>;

// Email đủ dạng a@b.c: cùng luật cho đăng ký và đăng nhập, BE mới là nơi kiểm cuối.
export const isEmail = (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

// Kiểm form đăng ký theo luật của BE (CreateUserDto): trả lỗi theo từng ô, object rỗng nghĩa là hợp lệ.
export function validateRegister(form: IRegisterForm): IRegisterErrors {
  const errors: IRegisterErrors = {};
  if (!isNonEmptyString(form.fullName) || form.fullName.trim().length > 100) errors.fullName = "Họ tên 1–100 ký tự.";
  if (!isEmail(form.email.trim()) || form.email.trim().length > 254) errors.email = "Email không hợp lệ.";
  if (form.phone.trim() && !/^\+?[0-9]{8,15}$/.test(form.phone.trim())) errors.phone = "Số điện thoại 8–15 chữ số, có thể bắt đầu bằng +.";
  // Bcrypt giới hạn theo byte, không phải theo ký tự.
  if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) errors.password = "Mật khẩu 8 ký tự trở lên, tối đa 72 byte.";
  if (form.password !== form.again) errors.again = "Nhập lại chưa khớp mật khẩu.";
  if (!form.consent) errors.consent = "Cần đồng ý cho hệ thống xử lý dữ liệu cá nhân để đăng ký.";
  return errors;
}
