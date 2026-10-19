import { AppShell } from "@/components/layout/AppShell";

// Shell for BTC screens built on the new architecture.
export default function BtcLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="btc">{children}</AppShell>;
}
