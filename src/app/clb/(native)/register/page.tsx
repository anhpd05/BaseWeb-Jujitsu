import type { Metadata } from "next";
import { ClubRegisterView } from "@/features/registration";
import { ROLE_INFO } from "@/lib/navigation";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "Đăng ký VĐV · CLB" };

export default function Page() {
  return <ClubRegisterView unitId={CLUB_SESSION.unitId} unitName={ROLE_INFO.clb.label} />;
}
