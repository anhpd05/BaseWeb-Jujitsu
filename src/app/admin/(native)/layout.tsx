import { AppShell } from "@/components/layout/AppShell";

// Shell for admin (legacy CMS) screens built on the new architecture.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell role="admin">{children}</AppShell>;
}
