"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Alert, Button, Card, CardHeader, ConfirmDialog, EmptyState, PageHeader } from "@/components/ui";
import { useCategory } from "@/features/competition/categories";
import { MatchDialogs, useMatchDialogs, useMatches } from "@/features/competition/matches";
import { PERMS } from "@/lib/permissions";
import { useBracket, usePublishBracket, useRedrawBracket } from "../hooks";
import { BracketBand } from "./BracketBand";
import { DrawLoadError, DrawLoading } from "./DrawLoadError";
import { KnockoutTree, RoundRobinRounds } from "./BracketTree";
import { ManualKnockoutModal, ManualRoundRobinModal } from "./ManualDrawModals";

/** Xem bản nháp, điều chỉnh cặp đấu, bốc thăm lại và xác nhận công khai. */
export function DrawConfirmView({ categoryId }: { categoryId: string }) {
  const router = useRouter();
  const { data: c, isError: cErr, refetch: refetchCategory } = useCategory(categoryId);
  const { data: b, isError: bErr, refetch: refetchBracket } = useBracket(categoryId);
  const matchesQ = useMatches(c?.eventId ?? "");
  const publish = usePublishBracket();
  const redraw = useRedrawBracket();
  const dialogs = useMatchDialogs();
  const [dialog, setDialog] = useState<"manual" | "redraw" | null>(null);
  if (cErr || bErr || matchesQ.isError)
    return (
      <DrawLoadError
        title="Xác nhận bản nháp"
        onRetry={() => {
          if (cErr) refetchCategory();
          if (bErr) refetchBracket();
          if (matchesQ.isError) matchesQ.refetch();
        }}
      />
    );
  if (!c || b === undefined || !matchesQ.data) return <DrawLoading title="Xác nhận bản nháp" />;
  const back = { label: "Tổng quan sơ đồ", onClick: () => router.push(`/btc/draw?cat=${encodeURIComponent(categoryId)}`) };
  if (!b)
    return (
      <>
        <PageHeader back={back} eyebrow={`Tổ chức giải · ${c.name}`} title="Xác nhận bản nháp" />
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

  const published = c.bracket === "published";
  const catMatches = matchesQ.data.filter((m) => m.categoryId === c.id);
  // BE chặn bốc lại (cả KO lẫn vòng tròn) và xếp tay KO (409) khi đã có trận đấu hoặc trận đã xếp sàn; xếp tay KO còn
  // chỉ làm được trên bản nháp. Đổi góc vòng tròn thì BE kiểm từng trận. Báo trước thay vì để BTC bấm rồi lỗi.
  // Trận chỉ nằm trong bảng xếp sàn nháp FE không thấy được: trường hợp đó BE trả BRACKET_SCHEDULED và hiện toast.
  const ko = b.type === "KO";
  const what = ko ? "bốc thăm lại hay xếp tay" : "bốc thăm lại";
  const frozen = catMatches.some((m) => m.status === "FINISHED" || m.status === "FIGHTING")
    ? `Đã có trận đấu nên không ${what} được nữa.`
    : catMatches.some((m) => m.slotId)
      ? `Trận của nội dung này đã được xếp sàn: gỡ khỏi lịch rồi mới ${what}.`
      : null;
  const notice = frozen ?? (ko && published ? "Sơ đồ đã công khai: muốn đổi cặp thì bốc thăm lại (sơ đồ về bản nháp), rồi xếp tay và công khai lại." : null);
  const manualOff = ko && (!!frozen || published);
  return (
    <>
      <PageHeader
        back={back}
        eyebrow={`Tổ chức giải · ${c.name}`}
        title={published ? "Sơ đồ đã công khai" : "Xác nhận bản nháp"}
        subtitle={`${b.type === "KO" ? "Loại trực tiếp" : "Vòng tròn"} · ${b.rounds.length} vòng`}
        actions={
          <>
            <Access perm={PERMS.BRACKETS_SETUP} hide>
              <Button variant="ghost" icon="back" onClick={() => router.push(`/btc/draw/${categoryId}/config`)}>
                Về cấu hình
              </Button>
            </Access>
            {!published && (
              <Access perm={PERMS.BRACKETS_PUBLISH} hide>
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
              </Access>
            )}
          </>
        }
      />
      <BracketBand athletes={b.participants.length} matches={catMatches} />
      {notice && <Alert>{notice}</Alert>}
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
          title={published ? "Sơ đồ đã công khai" : "Bản nháp sơ đồ"}
          actions={
            <div className="dr-acts">
              <Access perm={b.type === "KO" ? PERMS.BRACKETS_UPDATE_SLOTS : PERMS.BRACKETS_SWAP_CORNERS} hide>
                <Button variant="ghost" icon="hand" disabled={manualOff} onClick={() => setDialog("manual")}>
                  Xếp tay
                </Button>
              </Access>
              <Access perm={PERMS.BRACKETS_REDRAW} hide>
                <Button variant="ghost" icon="shuffle" disabled={!!frozen} onClick={() => setDialog("redraw")}>
                  Bốc thăm lại
                </Button>
              </Access>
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
          danger
          loading={redraw.isPending}
          onConfirm={() => redraw.mutate({ categoryId, name: c.name }, { onSuccess: () => setDialog(null) })}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
