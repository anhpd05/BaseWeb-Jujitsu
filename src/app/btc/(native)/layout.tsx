import { AppLayout } from "@/components/layout/AppLayout";

// Shell for BTC screens built on the new architecture.
export default function BtcLayout({ children }: { children: React.ReactNode }) {
  return <AppLayout role="btc">{children}</AppLayout>;
}
