"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Alert, Badge, Button, Card, CardBody, CardFooter, CardHeader, EmptyState, Help, Modal, PageHeader, Switch } from "@/components/ui";
import { categoryLabels, lockBadge, useCategory } from "@/features/competition/categories";
import { useMatches } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { initials, pad2 } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { BracketType } from "@/types/domain";
import { useBracketSetup, useCreateBracket } from "../hooks";
import { BracketBand } from "./BracketBand";
import { DrawLoadError, DrawLoading } from "./DrawLoadError";

/** OPS-02 · Step 1/2: choose the format and draw a draft bracket. Cần quyền xem thông tin trước khi bốc thăm. */
export function DrawConfigView({ categoryId }: { categoryId: string }) {
  return (
    <Access perm={PERMS.BRACKETS_SETUP}>
      <DrawConfigBody categoryId={categoryId} />
    </Access>
  );
}

function DrawConfigBody({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const { data: c, isError: cErr, refetch: refetchCategory } = useCategory(categoryId);
  const { data: setup, isError: sErr, refetch: refetchSetup } = useBracketSetup(categoryId);
  const matchesQ = useMatches(c?.eventId ?? "");
  const matches = matchesQ.data;
  const create = useCreateBracket();
  const [type, setType] = useState<BracketType | null>(null);
  const [avoid, setAvoid] = useState(true);
  const [violations, setViolations] = useState<string[] | null>(null);
  if (cErr || sErr || matchesQ.isError)
    return (
      <DrawLoadError
        title="Cấu hình sơ đồ"
        onRetry={() => {
          if (cErr) refetchCategory();
          if (sErr) refetchSetup();
          if (matchesQ.isError) matchesQ.refetch();
        }}
      />
    );
  if (!c || !setup) return <DrawLoading title="Cấu hình sơ đồ" />;

  const format = type ?? c.bracketType;
  const n = setup.participants.length;
  const enough = n >= 2;
  let size = 2;
  while (size < n) size *= 2;
  const need = "Cần ít nhất 2 VĐV";
  const formats: { value: BracketType; label: string; desc: string }[] = [
    { value: "SINGLE_ELIMINATION", label: "Loại trực tiếp", desc: enough ? `${size} suất · ${size - n} suất miễn đấu · ${n - 1} trận` : need },
    { value: "ROUND_ROBIN", label: "Vòng tròn", desc: enough ? `${(n * (n - 1)) / 2} trận · ${n % 2 ? n : n - 1} vòng` : need },
  ];
  const back = () => router.push(`/btc/draw?cat=${encodeURIComponent(categoryId)}`);
  // Sơ đồ đã công khai thì BE không cho bốc lại từ đây (409); bản nháp thì bốc lại sẽ thay bản nháp đang có.
  const published = c.bracket === "published";

  const submit = (force: boolean) => {
    if (!enough) return;
    if (setup.violations.length && !force) return setViolations(setup.violations);
    create.mutate({ categoryId, input: { type: format, avoidSameClub: avoid } }, { onSuccess: () => router.push(`/btc/draw/${categoryId}/confirm`) });
  };

  return (
    <>
      <PageHeader
        back={{ label: "Tổng quan sơ đồ", onClick: back }}
        eyebrow={`Tổ chức giải · ${c.name}`}
        title="Cấu hình sơ đồ"
        subtitle={`${categoryLabels(c).meta} · ${setup.clubCount} đơn vị`}
        actions={<Badge tone={lockBadge(c).tone}>{lockBadge(c).label}</Badge>}
      />
      {matches && <BracketBand athletes={n} matches={matches.filter((m) => m.categoryId === c.id)} />}
      {published ? (
        <Alert
          action={
            <Button size="sm" variant="ghost" href={`/btc/draw/${categoryId}/confirm`}>
              Mở sơ đồ
            </Button>
          }
        >
          Sơ đồ của nội dung này đã công khai nên không tạo lại ở đây được. Muốn bốc lại: mở sơ đồ và dùng “Bốc thăm lại” (chỉ
          làm được khi chưa có trận đấu và chưa xếp sàn).
        </Alert>
      ) : (
        c.bracket === "draft" && (
          <Alert
            action={
              <Button size="sm" variant="ghost" href={`/btc/draw/${categoryId}/confirm`}>
                Xem bản nháp
              </Button>
            }
          >
            Nội dung đã có bản nháp. Tạo sơ đồ lần nữa sẽ thay bản nháp đang có.
          </Alert>
        )
      )}
      <div className="split">
        <Card>
          <CardHeader title="VĐV tham gia" count={`${n} VĐV đã duyệt`} />
          {n === 0 && <EmptyState title="Chưa có VĐV đã duyệt">Duyệt hồ sơ trước khi tạo sơ đồ.</EmptyState>}
          {setup.participants.map((p, i) => (
            <div key={p.entryId} className="lrow">
              <span className="dr-idx">{pad2(i + 1)}</span>
              <div className="av" style={{ background: p.color }} aria-hidden="true">
                {initials(p.name)}
              </div>
              <div className="grow dr-name">
                <b>{p.name}</b>
                <small>
                  {p.year} · {p.unit}
                </small>
              </div>
            </div>
          ))}
        </Card>
        <div className="stack">
          <Card>
            <CardHeader title="Thể thức" />
            <CardBody>
              <div role="radiogroup" aria-label="Thể thức thi đấu" className="stack">
                {formats.map((o) => (
                  <label key={o.value} className={cn("dr-fmt", o.value === format && "is-on")}>
                    <input type="radio" name="format" checked={o.value === format} onChange={() => setType(o.value)} />
                    <b>{o.label}</b>
                    <span>{o.desc}</span>
                  </label>
                ))}
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Quy tắc ghép cặp" />
            <CardBody className="stack">
              <Switch on={avoid} label="Tránh VĐV cùng CLB gặp nhau ở vòng đầu nếu có thể" onToggle={() => setAvoid(!avoid)} />
              <Help>Suất miễn đấu được bố trí tự động, không ghép hai suất miễn đấu vào cùng một cặp.</Help>
            </CardBody>
          </Card>
          <Card>
            <CardFooter>
              {n === 1 ? <Help>Cần ít nhất 2 VĐV đã duyệt để tạo sơ đồ.</Help> : <span />}
              <div className="dr-acts">
                <Button variant="ghost" onClick={back}>
                  Hủy
                </Button>
                <Access perm={PERMS.BRACKETS_CREATE} hide>
                  <Button variant="primary" icon="shuffle" disabled={!enough || published} loading={create.isPending && !violations} loadingText="Đang tạo…" onClick={() => submit(false)}>
                    Tạo sơ đồ
                  </Button>
                </Access>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>
      {violations && (
        <Modal
          open
          onClose={() => setViolations(null)}
          eyebrow={c.name}
          title="Tạo sơ đồ khi chưa đủ điều kiện"
          actions={
            <>
              <Button variant="ghost" onClick={() => setViolations(null)}>
                Chờ bổ sung
              </Button>
              <Button variant="primary" loading={create.isPending} loadingText="Đang tạo…" onClick={() => submit(true)}>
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
