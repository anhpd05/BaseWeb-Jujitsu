"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, FilterBar, FilterItem, LoadingState, PageHeader, SearchInput, Select, SignatureBand, Tabs, WarnChip } from "@/components/ui";
import { useToast } from "@/store/toast";
import { bracketBadge, categoryLabels, LockRequiredModal, progressBadge, stageOf, STAGES, useCategories, useDisciplines, type CategoryStage, type CategorySummary } from "@/features/competition/categories";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { MatchDialogs, useMatchDialogs, useMatches } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { useBracket } from "../hooks";
import { genderLabel } from "@/lib/format";
import { KnockoutTree, RoundRobinRounds } from "./BracketTree";

const ACTION: Record<CategoryStage, string> = {
  nolock: "Cần khóa danh sách",
  locked: "Cấu hình & tạo sơ đồ",
  draft: "Xem bản nháp",
  pub: "Xem sơ đồ công khai",
  live: "Xem sơ đồ · đang đấu",
  fin: "Xem kết quả sơ đồ",
};

/** The six steps every category goes through; `step` of a stage (see STAGES) is the one it is in now. */
const STEPS = ["Khóa danh sách", "Cấu hình", "Nháp", "Công khai", "Thi đấu", "Kết thúc"];

/** Tabs and lists show the stages in workflow order; STAGES itself is ordered for the dashboard belt. */
const FLOW = [...STAGES].reverse();
const META = Object.fromEntries(STAGES.map((s) => [s.stage, s])) as Record<CategoryStage, (typeof STAGES)[number]>;

const PANEL_ID = "dr-panel";
/** Same breakpoint as `.mdv` collapsing to one column: the list sits above the bracket panel. */
const NARROW = "(max-width:1100px)";

/** Right-hand side of the draw screen: the selected category's stage strip and its bracket. */
function CategoryBracket({ c, matchCount, onAction }: { c: CategorySummary; matchCount: number; onAction: () => void }) {
  const st = stageOf(c);
  const bracketQ = useBracket(c.bracket !== "none" ? c.id : undefined);
  const b = bracketQ.data;
  const dialogs = useMatchDialogs();
  const prog = progressBadge(c);
  const badge = prog ?? bracketBadge(c);
  const l = categoryLabels(c);
  const now = META[st].step;
  return (
    <div className="stack dr-panel" id={PANEL_ID}>
      <Card className="dr-head">
        <div className="dr-head-row">
          <div className="dr-head-tx">
            <div className="dr-meta">
              <Badge tone={badge.tone}>{badge.label}</Badge>
              <span>
                {l.formatLabel} · {c.approved} VĐV · {matchCount} trận
              </span>
            </div>
            <h2 className="dr-title">{c.name}</h2>
          </div>
          <div className="dr-acts">
            {c.bracket !== "none" && (
              <Button icon="monitor" href={`/bang-dau?eventId=${c.eventId}`}>
                Mở màn khán giả
              </Button>
            )}
            <Button variant={st === "nolock" || st === "locked" || st === "draft" ? "primary" : "default"} icon="chevron" onClick={onAction}>
              {ACTION[st]}
            </Button>
          </div>
        </div>
        <div className="stagebar">
          {STEPS.map((label, i) => (
            <div key={label} className={cn(i < now && "done", i === now && "now")} aria-current={i === now ? "step" : undefined}>
              <i />
              <span>
                {label}
                <b className="sr-only"> ({i < now ? "đã xong" : i === now ? "hiện tại" : "chưa tới"})</b>
              </span>
            </div>
          ))}
        </div>
        {st === "nolock" && c.pending > 0 && (
          <div className="dr-warn">
            <WarnChip>{c.pending} hồ sơ còn chờ duyệt</WarnChip>
          </div>
        )}
      </Card>
      {bracketQ.isError ? (
        <ErrorState what="sơ đồ của nội dung này" onRetry={() => bracketQ.refetch()} />
      ) : (
        <Card>
          {c.bracket !== "none" && bracketQ.isPending ? (
            <LoadingState label="Đang tải sơ đồ…" />
          ) : !b ? (
            <EmptyState title="Chưa có sơ đồ">
              {st === "nolock" ? "Khóa danh sách nội dung này trước khi tạo sơ đồ." : "Cấu hình và bốc thăm để tạo sơ đồ."}
            </EmptyState>
          ) : b.type === "KO" ? (
            <KnockoutTree bracket={b} onMatchClick={(m) => dialogs.open("detail", m)} />
          ) : (
            <RoundRobinRounds bracket={b} onMatchClick={(m) => dialogs.open("detail", m)} />
          )}
        </Card>
      )}
      <MatchDialogs eventId={c.eventId} state={dialogs} />
    </div>
  );
}

/** Route of the next step for a category, by stage. */
const bracketRoute = (c: Pick<CategorySummary, "id">, stage: CategoryStage) =>
  stage === "locked" ? `/btc/draw/${c.id}/config` : stage === "draft" ? `/btc/draw/${c.id}/confirm` : `/btc/draw/${c.id}`;

const NO_FILTER = { q: "", disc: "all", g: "all", kg: "all" };

/** Tổng quan tình trạng sơ đồ theo nội dung, từ khóa danh sách đến khi có kết quả. */
export function DrawView() {
  const router = useRouter();
  const pathname = usePathname();
  const selId = useSearchParams().get("cat");
  const toast = useToast();
  const ev = useCurrentEvent();
  const { eventId } = ev;
  const catsQ = useCategories(eventId);
  const discsQ = useDisciplines();
  const matchesQ = useMatches(eventId);
  const [f, setF] = useState(NO_FILTER);
  const [stage, setStage] = useState<CategoryStage | "all">("all");
  const [lockFor, setLockFor] = useState<CategorySummary | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const failed = catsQ.isError || discsQ.isError || matchesQ.isError;
  const ready = !!ev.event && !ev.isError && !failed && !!catsQ.data && !!discsQ.data && !!matchesQ.data;
  const header = (
    <PageHeader
      eyebrow={ev.event ? `Tổ chức giải · ${ev.event.name}` : "Tổ chức giải"}
      title="Sơ đồ thi đấu"
      subtitle="Quy trình mỗi nội dung: khóa danh sách → cấu hình → bản nháp → công khai. Khóa danh sách và công khai sơ đồ là hai bước khác nhau."
      actions={ready && (
        <Button variant="ghost" icon="refresh" onClick={async () => {
          const result = await catsQ.refetch();
          if (!result.isError) toast("Đã làm mới tình trạng sơ đồ.");
        }}>
          Làm mới
        </Button>
      )}
    />
  );
  if (!ready) {
    return (
      <>
        {header}
        <EventBoundary ev={ev}>
          {failed ? (
            <ErrorState what="danh sách nội dung" onRetry={() => {
              if (catsQ.isError) catsQ.refetch();
              if (discsQ.isError) discsQ.refetch();
              if (matchesQ.isError) matchesQ.refetch();
            }} />
          ) : (
            <Card><LoadingState /></Card>
          )}
        </EventBoundary>
      </>
    );
  }
  const cats = catsQ.data;
  const discs = discsQ.data;
  const matches = matchesQ.data;
  const q = f.q.trim().toLowerCase();
  const pre = cats.filter(
    (c) => (!q || c.name.toLowerCase().includes(q)) && (f.disc === "all" || String(c.disciplineId) === f.disc) && (f.g === "all" || String(c.gender) === f.g) && (f.kg === "all" || String(c.kg) === f.kg),
  );
  const list = pre.filter((c) => stage === "all" || stageOf(c) === stage);
  const all = (s: CategoryStage) => cats.filter((c) => stageOf(c) === s).length;
  const groups = new Map<string, CategorySummary[]>();
  list.forEach((c) => {
    const k = `${c.disciplineName} · ${c.ageGroup}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  });
  const filtering = stage !== "all" || f.q.trim() !== "" || f.disc !== "all" || f.g !== "all" || f.kg !== "all";
  const clear = () => {
    setF(NO_FILTER);
    setStage("all");
  };

  const sel = list.find((c) => c.id === selId) ?? list.find((c) => stageOf(c) === "live") ?? list[0];

  const open = (c: CategorySummary) => {
    const s = stageOf(c);
    if (s === "nolock") setLockFor(c);
    else router.push(bracketRoute(c, s));
  };

  /** The chosen category lives in the URL (?cat=), so Back from its detail returns to it; on a narrow screen the bracket is far below the list, so bring it into view. */
  const select = (c: CategorySummary) => {
    router.replace(`${pathname}?cat=${encodeURIComponent(c.id)}`, { scroll: false });
    if (window.matchMedia(NARROW).matches) document.getElementById(PANEL_ID)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {header}
      <SignatureBand
        kind="belt"
        stats={[
          ["Chưa khóa danh sách", all("nolock"), "red"],
          ["Chờ tạo sơ đồ", all("locked"), "amber"],
          ["Đã có sơ đồ", cats.filter((c) => c.bracket !== "none").length, "green"],
          ["Đang đấu", all("live"), "red"],
        ]}
      />
      <Tabs<CategoryStage | "all">
        value={stage}
        onChange={setStage}
        items={[{ value: "all", label: "Tất cả", count: pre.length }, ...FLOW.map((s) => ({ value: s.stage, label: s.label, count: pre.filter((c) => stageOf(c) === s.stage).length }))]}
      />
      <FilterBar>
        <FilterItem label="Tên nội dung" width="lg">
          <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tìm nội dung" aria-label="Tên nội dung" />
        </FilterItem>
        <FilterItem label="Loại hình">
          <Select value={f.disc} aria-label="Loại hình" onChange={(e) => set("disc")(e.target.value)} options={[{ value: "all", label: "Mọi loại hình" }, ...discs.map((d) => ({ value: String(d.id), label: d.name }))]} />
        </FilterItem>
        <FilterItem label="Giới tính">
          <Select
            value={f.g}
            aria-label="Giới tính"
            onChange={(e) => set("g")(e.target.value)}
            options={[
              { value: "all", label: "Mọi giới tính" },
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
              { value: "null", label: "Hỗn hợp" },
            ]}
          />
        </FilterItem>
        <FilterItem label="Hạng cân">
          <Select
            value={f.kg}
            aria-label="Hạng cân"
            onChange={(e) => set("kg")(e.target.value)}
            options={[{ value: "all", label: "Mọi hạng cân" }, ...[...new Set(cats.flatMap((c) => (c.kg ? [c.kg] : [])))].sort((a, b) => a - b).map((k) => ({ value: String(k), label: `${k} kg` }))]}
          />
        </FilterItem>
        {filtering && (
          <FilterItem width="auto">
            <Button variant="ghost" icon="x" onClick={clear}>
              Xóa bộ lọc
            </Button>
          </FilterItem>
        )}
      </FilterBar>
      {cats.length === 0 ? (
        <Card>
          <EmptyState title="Giải chưa có nội dung">
            Tạo nội dung thi đấu trước, rồi quay lại đây để tạo sơ đồ.
            <Button variant="primary" href="/btc/weights">
              Hạng cân & Nội dung
            </Button>
          </EmptyState>
        </Card>
      ) : list.length === 0 ? (
        <Card>
          <EmptyState title={f.q.trim() ? `Không có nội dung khớp “${f.q.trim()}”` : "Không có nội dung phù hợp bộ lọc"}>
            Đổi từ khóa, bộ lọc hoặc trạng thái.
            <Button variant="ghost" onClick={clear}>
              Xóa bộ lọc
            </Button>
          </EmptyState>
        </Card>
      ) : (
        <div className="mdv side">
          <Card className="catlist">
            <CardHeader title="Danh sách nội dung" count={list.length} />
            {[...groups].map(([title, items]) => (
              <div key={title} className="cl-g">
                <span className="cl-gh">{title}</span>
                {items.map((c) => {
                  const st = stageOf(c);
                  return (
                    <button key={c.id} type="button" className={cn("cl-i", sel?.id === c.id && "on")} aria-pressed={sel?.id === c.id} onClick={() => select(c)} title={c.name}>
                      <i className={cn("dr-dot", `is-${st}`)} style={{ "--dot": META[st].color } as CSSProperties} aria-hidden="true" />
                      <span className="ell">
                        {genderLabel(c.gender)} {categoryLabels(c).kgLabel}
                      </span>
                      <small>{META[st].short}</small>
                    </button>
                  );
                })}
              </div>
            ))}
          </Card>
          {sel && <CategoryBracket c={sel} matchCount={matches.filter((m) => m.categoryId === sel.id && !m.bye).length} onAction={() => open(sel)} />}
        </div>
      )}
      {lockFor && <LockRequiredModal category={lockFor} onClose={() => setLockFor(null)} onLocked={() => router.push(`/btc/draw/${lockFor.id}/config`)} />}
    </>
  );
}
