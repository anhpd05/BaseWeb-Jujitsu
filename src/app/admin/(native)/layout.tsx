import { AppLayout } from "@/components/layout/AppLayout";

// Shell for the admin area: commerce, content (announcements, videos) and system (internal accounts, roles).
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppLayout role="admin">{children}</AppLayout>;
}
