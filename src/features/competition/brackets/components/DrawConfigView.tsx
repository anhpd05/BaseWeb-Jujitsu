"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, EmptyState, Help, Icon, Modal, PageHeader } from "@/components/ui";
import { categoryLabels, lockBadge, useCategory } from "@/features/competition/categories";
import { useMatches } from "@/features/competition/matches";
import { initials, pad2 } from "@/lib/format";
import type { BracketType } from "@/types/domain";
import { useBracketSetup, useCreateBracket } from "../hooks";
import { BracketBand } from "./BracketBand";
import { DrawLoadError } from "./DrawLoadError";

/** OPS-02 · Step 1/2: choose the format and draw a draft bracket. */
export function DrawConfigView({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const { data: c, isError: cErr } = useCategory(categoryId);
  const { data: setup, isError: sErr } = useBracketSetup(categoryId);
  const { data: matches = [] } = useMatches(c?.eventId ?? "");
  const create = useCreateBracket();
  const [type, setType] = useState<BracketType | null>(null);
  const [avoid, setAvoid] = useState(true);
  const [violations, setViolations] = useState<string[] | null>(null);
  if (cErr || sErr) return <DrawLoadError />;
  if (!c || !setup) return null;

  const format = type ?? c.bracketType;
  const n = setup.participants.length;
  let size = 2;
  while (size < n) size *= 2;
  const formats: { value: BracketType | "DOUBLE"; label: string; desc: string; disabled?: boolean }[] = [
    { value: "SINGLE_ELIMINATION", label: "Loại trực tiếp", desc: `KO · ${size} slot · ${size - n} bye · ${n - 1} trận` },
    { value: "ROUND_ROBIN", label: "Vòng tròn", desc: `RR · ${(n * (n - 1)) / 2} trận · ${n % 2 ? n : n - 1} vòng` },
    { value: "DOUBLE", label: "Loại kép", desc: "Có trong contract nhưng chưa hỗ trợ toàn luồng hiển thị/thi đấu", disabled: true },
  ];
  const back = () => router.push("/btc/draw");

  const submit = (force: boolean) => {
    if (!n) return;
    if (setup.violations.length && !force) return setViolations(setup.violations);
    create.mutate({ categoryId, input: { type: format, avoidSameClub: avoid } }, { onSuccess: () => router.push(`/btc/draw/${categoryId}/confirm`) });
  };

  return (
    <>
      <button type="button" className="back" onClick={back}>
        <Icon name="back" />
        {" Tổng quan sơ đồ"}
      </button>
      <PageHeader
        tag="SƠ ĐỒ"
        eyebrow="Bước 1/2 · Cấu hình sơ đồ"
        title={c.name}
        subtitle={`${categoryLabels(c).meta} · ${n} VĐV đã duyệt · ${setup.clubCount} đơn vị`}
        actions={<Badge tone={lockBadge(c).tone}>{lockBadge(c).label}</Badge>}
      />
      <BracketBand category={c} athletes={c.approved} matches={matches.filter((m) => m.categoryId === c.id)} />
      <div className="split">
        <Card>
          <CardHeader title="VĐV tham gia" count={<span style={{ color: "var(--muted)" }}>{n} hồ sơ CONFIRMED</span>} />
          {n === 0 && <EmptyState title="Chưa có VĐV đã duyệt">Duyệt hồ sơ trước khi tạo sơ đồ.</EmptyState>}
          {setup.participants.map((p, i) => (
            <div key={p.entryId} className="lrow">
              <span style={{ fontFamily: "var(--f-display)", fontSize: 18, color: "var(--faint)", width: 28, fontWeight: 700 }}>{pad2(i + 1)}</span>
              <div className="av" style={{ background: p.color }}>
                {initials(p.name)}
              </div>
              <div className="grow">
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                  {p.year} · {p.unit}
                </div>
              </div>
            </div>
          ))}
        </Card>
        <div className="stack">
          <Card>
            <CardHeader title="Thể thức" />
            <div className="card-b stack">
              {formats.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className={`chip ${o.value === format ? "on" : ""} ${o.disabled ? "dis" : ""}`}
                  style={{ textAlign: "left", padding: "12px 14px", display: "flex", flexDirection: "column", gap: 3 }}
                  onClick={() => !o.disabled && setType(o.value as BracketType)}
                >
                  <b style={{ fontSize: 13 }}>{o.label}</b>
                  <span style={{ fontSize: 11.5, fontWeight: 500, opacity: 0.85 }}>{o.desc}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Quy tắc ghép cặp" />
            <div className="card-b stack">
              <label className="check">
                <input type="checkbox" checked={avoid} onChange={(e) => setAvoid(e.target.checked)} />
                Tránh VĐV cùng CLB gặp nhau ở vòng đầu nếu có thể
              </label>
              <Help>Bye được bố trí tự động, không có hai Bye trong cùng một cặp.</Help>
            </div>
          </Card>
          <Card>
            <div className="mf" style={{ position: "static" }}>
              <Button variant="ghost" onClick={back}>
                Hủy
              </Button>
              <Button variant="primary" icon="shuffle" disabled={n < 2} loading={create.isPending && !violations} loadingText="Đang tạo…" onClick={() => submit(false)}>
                Tạo sơ đồ
              </Button>
            </div>
          </Card>
        </div>
      </div>
      {violations && (
        <Modal
          open
          onClose={() => setViolations(null)}
          eyebrow="Điều kiện tạo sơ đồ"
          title={c.name}
          note="Ngưỡng do máy chủ trả về."
          actions={
            <>
              <Button variant="ghost" onClick={() => setViolations(null)}>
                Chờ bổ sung
              </Button>
              <Button variant="danger" fill loading={create.isPending} loadingText="Đang tạo…" onClick={() => submit(true)}>
                Vẫn tạo sơ đồ
              </Button>
            </>
          }
        >
          <Alert tone="warn">
            <b>Danh sách chưa đạt điều kiện:</b>
            <ul>
              {violations.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </Alert>
        </Modal>
      )}
    </>
  );
}
