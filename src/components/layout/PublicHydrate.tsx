"use client";

import { HydrationBoundary, type DehydratedState } from "@tanstack/react-query";
import { Suspense, type ReactNode } from "react";

/** Đưa dữ liệu server đã lấy sẵn vào TanStack Query của trình duyệt, bọc Suspense vì màn con đọc ?eventId. */
export function PublicHydrate({ state, children }: { state: DehydratedState; children: ReactNode }) {
  return (
    <HydrationBoundary state={state}>
      <Suspense>{children}</Suspense>
    </HydrationBoundary>
  );
}
