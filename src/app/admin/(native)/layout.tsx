import { AppShell } from "@/components/layout/AppShell";

// Shell for the admin area: commerce, content (announcements, videos) and system (internal accounts, roles).
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell role="admin">{children}</AppShell>;
}
