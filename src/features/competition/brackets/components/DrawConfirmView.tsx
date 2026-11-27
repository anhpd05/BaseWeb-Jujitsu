"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, CardHeader, ConfirmDialog, EmptyState, PageHeader } from "@/components/ui";
import { useCategory } from "@/features/competition/categories";
import { MatchDialogs, useMatchDialogs, useMatches } from "@/features/competition/matches";
import { useBracket, usePublishBracket, useRedrawBracket } from "../hooks";
import { BracketBand } from "./BracketBand";
import { DrawLoadError } from "./DrawLoadError";
import { KnockoutTree, RoundRobinRounds } from "./BracketTree";
import { ManualKnockoutModal, ManualRoundRobinModal } from "./ManualDrawModals";

/** OPS-03 · Step 2/2: review the draft, adjust by hand or redraw, then publish. */
export function DrawConfirmView({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const { data: c, isError: cErr, refetch: refetchCategory } = useCategory(categoryId);
  const { data: b, isError: bErr, refetch: refetchBracket } = useBracket(categoryId);
  const { data: matches = [] } = useMatches(c?.eventId ?? "");
  const publish = usePublishBracket();
  const redraw = useRedrawBracket();
  const dialogs = useMatchDialogs();
  const [dialog, setDialog] = useState<"manual" | "redraw" | null>(null);
  if (cErr || bErr)
    return (
      <DrawLoadError
        onRetry={() => {
          refetchCategory();
          refetchBracket();
        }}
      />
    );
  if (!c || b === undefined) return null;
  const back = { label: "Tổng quan sơ đồ", onClick: () => router.push(`/btc/draw?cat=${encodeURIComponent(categoryId)}`) };
  if (!b)
    return (
      <>
        <PageHeader back={back} tag="SƠ ĐỒ" eyebrow="Bước 2/2 · Xác nhận bản nháp" title={c.name} />
        <Card>
          <EmptyState title="Chưa có bản nháp">
            {c.name} chưa được tạo sơ đồ.
            <Button variant="primary" href={`/btc/draw/${categoryId}/config`}>
              Cấu hình & tạo sơ đồ
            </Button>
          </EmptyState>
        </Card>
      </>
    );

  return (
    <>
      <PageHeader
        back={back}
        tag="SƠ ĐỒ"
        eyebrow="Bước 2/2 · Xác nhận bản nháp"
        title={c.name}
        subtitle={`${b.type === "KO" ? "Loại trực tiếp" : "Vòng tròn"} · ${b.rounds.length} vòng`}
        actions={
          <>
            <Button variant="ghost" icon="back" onClick={() => router.push(`/btc/draw/${categoryId}/config`)}>
              Về cấu hình
            </Button>
            <Button
              variant="primary"
              icon="check"
              disabled={!b.rounds.length}
              loading={publish.isPending}
              loadingText="Đang công khai…"
              onClick={() => publish.mutate({ categoryId, name: c.name }, { onSuccess: () => router.push(`/btc/draw/${categoryId}`) })}
            >
              Xác nhận & công khai
            </Button>
          </>
        }
      />
      <BracketBand athletes={b.participants.length} matches={matches.filter((m) => m.categoryId === c.id)} />
      {b.sameClubPairs.length > 0 && (
        <Alert tone="warn">
          <b>{b.sameClubPairs.length} cặp cùng đơn vị ở vòng đầu.</b>
          <ul>
            {b.sameClubPairs.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Alert>
      )}
      <Card>
        <CardHeader
          title="Bản nháp sơ đồ"
          actions={
            <div className="dr-acts">
              <Button variant="ghost" icon="hand" onClick={() => setDialog("manual")}>
                Xếp tay
              </Button>
              <Button variant="ghost" icon="shuffle" onClick={() => setDialog("redraw")}>
                Bốc thăm lại
              </Button>
            </div>
          }
        />
        {b.type === "KO" ? <KnockoutTree bracket={b} /> : <RoundRobinRounds bracket={b} onMatchClick={(m) => dialogs.open("detail", m)} />}
      </Card>
      <MatchDialogs eventId={c.eventId} state={dialogs} />
      {dialog === "manual" &&
        (b.type === "KO" ? (
          <ManualKnockoutModal categoryId={categoryId} name={c.name} bracket={b} onClose={() => setDialog(null)} />
        ) : (
          <ManualRoundRobinModal categoryId={categoryId} name={c.name} bracket={b} onClose={() => setDialog(null)} />
        ))}
      {dialog === "redraw" && (
        <ConfirmDialog
          title="Bốc thăm lại"
          eyebrow={c.name}
          body={[
            "Tạo lại toàn bộ cặp đấu từ danh sách đã duyệt; các điều chỉnh xếp tay sẽ mất.",
            "Nếu sơ đồ đã công khai, trạng thái công khai bị đặt lại — cần công khai lại trước khi trận hiện ở danh sách BTC.",
          ]}
          confirmLabel="Bốc thăm lại"
          loading={redraw.isPending}
          onConfirm={() => redraw.mutate({ categoryId, name: c.name }, { onSuccess: () => setDialog(null) })}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
