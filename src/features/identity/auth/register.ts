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

// Kiểm form đăng ký theo luật của BE (CreateUserDto): trả danh sách lỗi, rỗng nghĩa là hợp lệ.
export function validateRegister(form: IRegisterForm): string[] {
  const errors: string[] = [];
  if (!isNonEmptyString(form.fullName) || form.fullName.trim().length > 100) errors.push("Họ tên 1–100 ký tự.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim()) || form.email.trim().length > 254) errors.push("Email không hợp lệ.");
  if (form.phone.trim() && !/^\+?[0-9]{8,15}$/.test(form.phone.trim())) errors.push("Số điện thoại 8–15 chữ số, có thể bắt đầu bằng +.");
  // BE giới hạn 72 byte (bcrypt), không phải 72 ký tự.
  if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) errors.push("Mật khẩu 8 ký tự trở lên, tối đa 72 byte.");
  if (form.password !== form.again) errors.push("Nhập lại chưa khớp mật khẩu.");
  if (!form.consent) errors.push("Cần đồng ý cho hệ thống xử lý dữ liệu cá nhân để đăng ký.");
  return errors;
}
