import type { Metadata } from "next";
import { AccountsList } from "@/features/identity/accounts";

export const metadata: Metadata = {
  title: "Tài khoản nội bộ · Quản trị hệ thống",
};

export default function Page() {
  return <AccountsList />;
}
