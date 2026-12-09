import { AppLayout } from "@/components/layout/AppLayout";

// Shell for headjudge screens built on the new architecture.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppLayout role="headjudge">{children}</AppLayout>;
}
