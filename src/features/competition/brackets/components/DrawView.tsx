"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, EmptyState, FilterBar, FilterItem, Icon, PageHeader, SearchInput, Select, SignatureBand, Tabs, WarnChip } from "@/components/ui";
import { useToast } from "@/store/toast";
import { bracketBadge, categoryLabels, lockBadge, LockRequiredModal, progressBadge, stageOf, STAGES, useCategories, useDisciplines, type CategoryStage, type CategorySummary } from "@/features/competition/categories";
import { useCurrentEvent } from "@/features/competition/events";
import { MatchDialogs, useMatchDialogs, useMatches } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { useBracket } from "../hooks";
import { genderLabel } from "@/lib/format";
import { BracketGlyph, KnockoutTree, RoundRobinRounds } from "./BracketTree";

const ACTION: Record<CategoryStage, string> = {
  nolock: "Cần khóa danh sách",
  locked: "Cấu hình & tạo sơ đồ",
  draft: "Xem bản nháp",
  pub: "Xem sơ đồ công khai",
  live: "Xem sơ đồ · đang đấu",
  fin: "Xem kết quả sơ đồ",
};

const STAGE_DOT: Record<CategoryStage, string> = { fin: "var(--green)", live: "var(--red)", pub: "var(--blue)", draft: "var(--amber)", locked: "var(--ink)", nolock: "var(--ghost)" };
const STAGE_SHORT: Record<CategoryStage, string> = { fin: "Xong", live: "Đang đấu", pub: "Công khai", draft: "Nháp", locked: "Đã khóa", nolock: "Chưa khóa" };
const STEPS = ["Khóa DS", "Cấu hình", "Nháp", "Công khai", "Thi đấu", "Kết thúc"];
const STEP_OF: Record<CategoryStage, number> = { nolock: -1, locked: 0, draft: 2, pub: 3, live: 4, fin: 5 };

/** Right-hand side of the draw screen: the selected category's stage strip and its bracket. */
function CategoryBracket({ c, matchCount, onAction }: { c: CategorySummary; matchCount: number; onAction: () => void }) {
  const st = stageOf(c);
  const { data: b } = useBracket(c.bracket !== "none" ? c.id : undefined);
  const dialogs = useMatchDialogs();
  const prog = progressBadge(c);
  const l = categoryLabels(c);
  const done = STEP_OF[st];
  return (
    <div className="stack" style={{ gap: 18 }}>
      <section className="panel" style={{ padding: 18 }}>
        <div className="row sb" style={{ alignItems: "flex-start" }}>
          <div className="stack" style={{ gap: 6 }}>
            <div className="row" style={{ gap: 8 }}>
              {prog ? <Badge tone={prog.tone}>{prog.label}</Badge> : <Badge tone={bracketBadge(c).tone}>{bracketBadge(c).label}</Badge>}
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                {l.formatLabel} · {c.approved} VĐV · {matchCount} trận
              </span>
            </div>
            <div className="h1" style={{ fontSize: 38 }}>
              {c.name}
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {c.bracket !== "none" && (
              <Button icon="monitor" href={`/bang-dau?eventId=${c.eventId}`}>
                Màn khán giả
              </Button>
            )}
            <Button variant={st === "nolock" || st === "locked" || st === "draft" ? "primary" : "default"} icon="chevron" onClick={onAction}>
              {ACTION[st]}
            </Button>
          </div>
        </div>
        <div className="stagebar">
          {STEPS.map((label, i) => (
            <div key={label} className={cn(i < done && "done", i === done && "now")}>
              <i />
              <span>{label}</span>
            </div>
          ))}
        </div>
        {st === "nolock" && c.pending > 0 && (
          <div style={{ marginTop: 12 }}>
            <WarnChip>{c.pending} hồ sơ còn chờ duyệt</WarnChip>
          </div>
        )}
      </section>
      <section className="panel">
        {!b ? (
          <EmptyState title={c.bracket === "none" ? "Chưa có sơ đồ" : "Đang tải sơ đồ"}>
            {c.bracket === "none" ? (st === "nolock" ? "Khóa danh sách nội dung này trước khi tạo sơ đồ." : "Cấu hình và bốc thăm để tạo sơ đồ.") : "…"}
          </EmptyState>
        ) : b.type === "KO" ? (
          <KnockoutTree bracket={b} onMatchClick={(m) => dialogs.open("detail", m)} />
        ) : (
          <RoundRobinRounds bracket={b} onMatchClick={(m) => dialogs.open("detail", m)} />
        )}
      </section>
      <MatchDialogs eventId={c.eventId} state={dialogs} />
    </div>
  );
}

/** Route of the next step for a category, by stage. */
export const bracketRoute = (c: Pick<CategorySummary, "id">, stage: CategoryStage) =>
  stage === "locked" ? `/btc/draw/${c.id}/config` : stage === "draft" ? `/btc/draw/${c.id}/confirm` : `/btc/draw/${c.id}`;

/** OPS-01 · Sơ đồ thi đấu (overview of every category's bracket stage) */
export function DrawView() {
  const router = useRouter();
  const toast = useToast();
  const { eventId } = useCurrentEvent();
  const { data: cats = [], refetch } = useCategories(eventId);
  const { data: discs = [] } = useDisciplines();
  const { data: matches = [] } = useMatches(eventId);
  const [f, setF] = useState({ q: "", disc: "all", g: "all", kg: "all" });
  const [stage, setStage] = useState<CategoryStage | "all">("all");
  const [lockFor, setLockFor] = useState<CategorySummary | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const q = f.q.trim().toLowerCase();
  const pre = cats.filter(
    (c) => (!q || c.name.toLowerCase().includes(q)) && (f.disc === "all" || String(c.disciplineId) === f.disc) && (f.g === "all" || String(c.gender) === f.g) && (f.kg === "all" || String(c.kg) === f.kg),
  );
  const list = pre.filter((c) => stage === "all" || stageOf(c) === stage);
  const count = (s: CategoryStage) => pre.filter((c) => stageOf(c) === s).length;
  const all = (s: CategoryStage) => cats.filter((c) => stageOf(c) === s).length;
  const groups = new Map<string, CategorySummary[]>();
  list.forEach((c) => {
    const k = `${c.disciplineName} · ${c.ageGroup}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  });

  const sel = list.find((c) => c.id === selId) ?? list.find((c) => stageOf(c) === "live") ?? list[0];

  const open = (c: CategorySummary) => {
    const s = stageOf(c);
    if (s === "nolock") setLockFor(c);
    else router.push(bracketRoute(c, s));
  };

  return (
    <>
      <PageHeader
        tag="SƠ ĐỒ"
        eyebrow="Sắp xếp & Thi đấu"
        title="Sơ đồ thi đấu"
        subtitle="Quy trình mỗi nội dung: khóa danh sách → cấu hình → bản nháp → công khai. Khóa danh sách và công khai sơ đồ là hai bước khác nhau."
        actions={
          <>
            <Button variant="ghost" icon="users" onClick={() => router.push("/btc/clubs")}>
              CLB
            </Button>
            <Button variant="ghost" icon="refresh" onClick={() => refetch().then(() => toast("Đã làm mới tình trạng sơ đồ."))}>
              Làm mới
            </Button>
          </>
        }
      />
      <SignatureBand
        kind="bracket"
        visual={<BracketGlyph n={8} done={2} />}
        stats={[
          ["Tổng nội dung", cats.length, "ink"],
          ["Đã có sơ đồ", cats.filter((c) => c.bracket !== "none").length, "green"],
          ["Chưa tạo sơ đồ", cats.filter((c) => c.bracket === "none").length, "amber"],
          ["Chưa khóa DS", cats.filter((c) => !c.isLocked).length, "red"],
          ["Đang đấu", all("live"), "red"],
        ]}
        caption="Mỗi nội dung đi qua: khóa DS → cấu hình → nháp → công khai"
      />
      <FilterBar>
        <FilterItem label="Tên nội dung" width="lg">
          <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tìm nội dung" />
        </FilterItem>
        <FilterItem label="Loại hình">
          <Select value={f.disc} onChange={(e) => set("disc")(e.target.value)} options={[{ value: "all", label: "Mọi loại hình" }, ...discs.map((d) => ({ value: String(d.id), label: d.name }))]} />
        </FilterItem>
        <FilterItem label="Giới tính">
          <Select
            value={f.g}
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
            onChange={(e) => set("kg")(e.target.value)}
            options={[{ value: "all", label: "Mọi hạng cân" }, ...[...new Set(cats.flatMap((c) => (c.kg ? [c.kg] : [])))].sort((a, b) => a - b).map((k) => ({ value: String(k), label: `${k} kg` }))]}
          />
        </FilterItem>
      </FilterBar>
      <Tabs<CategoryStage | "all">
        value={stage}
        onChange={setStage}
        items={[
          { value: "all", label: "Tất cả", count: pre.length },
          { value: "nolock", label: "DS chưa khóa", count: count("nolock") },
          { value: "locked", label: "Khóa, chưa tạo", count: count("locked") },
          { value: "draft", label: "Bản nháp", count: count("draft") },
          { value: "pub", label: "Công khai", count: count("pub") },
          { value: "live", label: "Đang thi đấu", count: count("live") },
          { value: "fin", label: "Kết thúc", count: count("fin") },
        ]}
      />
      {cats.length === 0 ? (
        <Card>
          <EmptyState title="Giải chưa có nội dung">Tạo nội dung ở Quản trị → Hạng cân & Nội dung.</EmptyState>
        </Card>
      ) : (
        <div className="mdv side">
          <section className="panel catlist">
            {list.length === 0 && <div className="empty">Không có nội dung ở trạng thái này.</div>}
            {[...groups].map(([title, items]) => (
              <div key={title} className="cl-g">
                <span className="cl-gh">{title}</span>
                {items.map((c) => {
                  const st = stageOf(c);
                  return (
                    <button key={c.id} type="button" className={cn("cl-i", sel?.id === c.id && "on")} onClick={() => setSelId(c.id)} title={c.name}>
                      <i style={{ background: STAGE_DOT[st] }} />
                      <span className="ell">
                        {genderLabel(c.gender)} {categoryLabels(c).kgLabel}
                      </span>
                      <small>{STAGE_SHORT[st]}</small>
                    </button>
                  );
                })}
              </div>
            ))}
          </section>
          {sel && <CategoryBracket c={sel} matchCount={matches.filter((m) => m.categoryId === sel.id && !m.bye).length} onAction={() => open(sel)} />}
        </div>
      )}
      {lockFor && <LockRequiredModal category={lockFor} onClose={() => setLockFor(null)} onLocked={() => router.push(`/btc/draw/${lockFor.id}/config`)} />}
    </>
  );
}

/** Category card with a belt, approved/capacity bar and stage badges. */
export function CategoryCard({ c, matchCount, onClick, hoverClass = "scp-hover-0", meta, nameLineHeight = 1.3, children }: {
  c: CategorySummary;
  matchCount: number;
  /** Replaces the grey line under the name. */
  meta?: React.ReactNode;
  nameLineHeight?: number | string;
  onClick: () => void;
  hoverClass?: string;
  children?: React.ReactNode;
}) {
  const l = categoryLabels(c);
  const s = stageOf(c);
  const prog = progressBadge(c);
  const pct = c.maxParticipants ? Math.min(100, Math.round((c.approved / c.maxParticipants) * 100)) : 0;
  return (
    <button type="button" className={`cat-card ${hoverClass}`} onClick={onClick}>
      <div className="top">
        <div className="t">
          <div className="e">
            {c.disciplineName} · {genderLabel(c.gender)} · {c.ageGroup}
          </div>
          <div className="kg">{l.kgLabel}</div>
        </div>
        <div className="belt">
          <i />
          <i />
          <i />
        </div>
        <div style={{ width: 12 }} />
      </div>
      <div className="bd">
        <div style={{ fontWeight: 600, lineHeight: nameLineHeight }}>
          {c.name}
          <div style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 500 }}>
            {meta ?? `${l.typeLabel} · ${l.formatLabel} · ${matchCount ? `${matchCount} trận` : "Chưa có trận"}`}
          </div>
        </div>
        {children ?? (
          <>
            <div className="stack" style={{ gap: 5 }}>
              <div className="row sb" style={{ fontSize: 11.5, color: "var(--ink2)" }}>
                <span>VĐV đã duyệt / sức chứa</span>
                <b>
                  {c.approved}/{c.maxParticipants}
                </b>
              </div>
              <div className="prog">
                <i style={{ width: `${pct}%`, background: s === "live" ? "var(--red)" : s === "nolock" ? "var(--amber)" : "var(--ink)" }} />
              </div>
            </div>
            <div className="flags">
              <Badge tone={lockBadge(c).tone}>{lockBadge(c).label}</Badge>
              <Badge tone={bracketBadge(c).tone}>{bracketBadge(c).label}</Badge>
              {prog && <Badge tone={prog.tone}>{prog.label}</Badge>}
            </div>
            {s === "nolock" && c.pending > 0 && <WarnChip>{c.pending} hồ sơ còn chờ duyệt</WarnChip>}
            <div className="go">
              <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--redTx)" }}>{ACTION[s]}</span>
              <Icon name="chevron" />
            </div>
          </>
        )}
      </div>
    </button>
  );
}

