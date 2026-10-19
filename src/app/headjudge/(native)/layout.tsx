import { AppShell } from "@/components/layout/AppShell";

// Shell for headjudge screens built on the new architecture.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell role="headjudge">{children}</AppShell>;
}
