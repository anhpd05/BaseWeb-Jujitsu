"use client";

import { useState, type ReactNode } from "react";
import { deskLogin } from "@/api/scoring/venue";
import { Button, Card, CardBody, Field, Input, PageHeader } from "@/components/ui";
import { useApiMutation } from "@/lib/query";
import { setDeskToken, VENUE_MODE } from "@/lib/venue-mode";
import { useDeskToken } from "../hooks";

/**
 * Chế độ venue: màn bàn trọng tài chính chỉ mở khi tab đã nhập mã bàn của laptop (token lưu sessionStorage, 24 giờ).
 * Không dùng tài khoản cloud để mất Internet vẫn vào được. Không bật venue thì cho qua (proxy.ts đã kiểm đăng nhập).
 */
export function DeskGate({ children }: { children: ReactNode }) {
  const token = useDeskToken();
  const [code, setCode] = useState("");
  const login = useApiMutation((deskCode: string) => deskLogin(deskCode), {
    toastError: false,
    invalidate: [],
    networkMode: "always",
  });
  if (!VENUE_MODE || token) return <>{children}</>;

  return (
    <div style={{ display: "grid", gap: 22, width: "100%", maxWidth: 480, margin: "8vh auto", padding: "0 16px" }}>
      <PageHeader eyebrow="Laptop sân" title="Vào bàn trọng tài chính" subtitle="Nhập mã bàn được giao cho trọng tài chính của sàn." />
      <Card>
        <CardBody>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              login.mutate(code.trim(), { onSuccess: ({ token: issued }) => setDeskToken(issued) });
            }}
          >
            <Field label="Mã bàn" error={login.error?.message}>
              <Input type="password" autoFocus autoComplete="off" value={code} invalid={!!login.error} onChange={(e) => setCode(e.target.value)} />
            </Field>
            <Button type="submit" variant="primary" loading={login.isPending} disabled={code.trim() === ""} style={{ marginTop: 16 }}>
              Vào bàn
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
