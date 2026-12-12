"use client";

import { useState } from "react";
import { Button, Field, Input, Modal } from "@/components/ui";
import { useChangePassword } from "../hooks";

// Đổi mật khẩu tài khoản nội bộ; lỗi hiện dưới từng ô sau lần bấm đầu.
export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const change = useChangePassword();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [tried, setTried] = useState(false);

  const errors = {
    cur: cur ? null : "Nhập mật khẩu hiện tại.",
    next: next.length < 8 ? "Mật khẩu mới tối thiểu 8 ký tự." : null,
    again: next !== again ? "Nhập lại chưa khớp mật khẩu mới." : null,
  };
  const shown = tried ? errors : { cur: null, next: null, again: null };

  const submit = () => {
    if (errors.cur || errors.next || errors.again) return setTried(true);
    change.mutate({ current: cur, next }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Tài khoản nội bộ"
      title="Đổi mật khẩu"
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
      <Field label="Mật khẩu hiện tại" error={shown.cur}>
        <Input type="password" autoComplete="current-password" invalid={!!shown.cur} value={cur} onChange={(e) => setCur(e.target.value)} />
      </Field>
      <Field label="Mật khẩu mới" hint="8 ký tự trở lên" error={shown.next}>
        <Input type="password" autoComplete="new-password" invalid={!!shown.next} value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Field label="Nhập lại mật khẩu mới" error={shown.again}>
        <Input type="password" autoComplete="new-password" invalid={!!shown.again} value={again} onChange={(e) => setAgain(e.target.value)} />
      </Field>
    </Modal>
  );
}
