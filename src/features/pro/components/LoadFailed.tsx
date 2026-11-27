"use client";

import { Alert, Button, Card, PageHeader } from "@/components/ui";

/** Whole-page error of a PRO screen whose main list could not be loaded: title kept, one retry action. */
export function LoadFailed({ eyebrow, title, what, onRetry }: { eyebrow: string; title: string; what: string; onRetry: () => void }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} />
      <Card>
        <Alert
          tone="err"
          action={
            <Button size="sm" onClick={onRetry}>
              Thử lại
            </Button>
          }
        >
          Không tải được {what}.
        </Alert>
      </Card>
    </>
  );
}
