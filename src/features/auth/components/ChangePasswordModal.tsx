"use client";

import { useState } from "react";
import { Alert, Button, Field, Input, Modal } from "@/components/ui";
import { useChangePassword } from "../hooks";

/** Tài khoản nội bộ · Đổi mật khẩu. Validation errors show together after the first submit attempt. */
export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const change = useChangePassword();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);

  const errs: string[] = [];
  if (!cur) errs.push("Nhập mật khẩu hiện tại.");
  if (next.length < 8) errs.push("Mật khẩu mới tối thiểu 8 ký tự.");
  if (next !== again) errs.push("Nhập lại chưa khớp mật khẩu mới.");

  const submit = () => {
    if (errs.length) return setTried(true);
    change.mutate({ current: cur, next }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Tài khoản nội bộ"
      title="Đổi mật khẩu"
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={change.isPending} onClick={submit}>
            Đổi mật khẩu
          </Button>
        </>
      }
    >
      {tried && errs.length > 0 && (
        <Alert tone="err" icon={null}>
          {errs.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}
      <Field label="Mật khẩu hiện tại">
        <Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
      </Field>
      <Field label="Mật khẩu mới" hint={`tối thiểu 8 ký tự · ${next.length} ký tự`}>
        <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Field label="Nhập lại mật khẩu mới">
        <Input type="password" value={again} onChange={(e) => setAgain(e.target.value)} />
      </Field>
    </Modal>
  );
}
