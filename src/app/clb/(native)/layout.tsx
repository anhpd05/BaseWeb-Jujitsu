import { AppShell } from "@/components/layout/AppShell";

// Shell for club screens built on the new architecture.
export default function ClubLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="clb">{children}</AppShell>;
}
