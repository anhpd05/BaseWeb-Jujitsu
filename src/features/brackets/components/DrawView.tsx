"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, EmptyState, FilterBar, FilterItem, Icon, KpiStrip, PageHeader, SearchInput, Select, SignatureBand, Tabs, useToast, WarnChip } from "@/components/ui";
import { bracketBadge, categoryLabels, lockBadge, LockRequiredModal, progressBadge, stageOf, STAGES, useCategories, useDisciplines, type CategoryStage, type CategorySummary } from "@/features/categories";
import { useCurrentEvent } from "@/features/events";
import { useMatches } from "@/features/matches";
import { genderLabel } from "@/lib/format";
import { BracketGlyph } from "./BracketTree";

const ACTION: Record<CategoryStage, string> = {
  nolock: "Cần khóa danh sách",
  locked: "Cấu hình & tạo sơ đồ",
  draft: "Xem bản nháp",
  pub: "Xem sơ đồ công khai",
  live: "Xem sơ đồ · đang đấu",
  fin: "Xem kết quả sơ đồ",
};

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
              CLB & Tài khoản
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
        stats={STAGES.filter((s) => all(s.stage))
          .slice(0, 4)
          .map((s) => [s.label, all(s.stage)])}
        caption="Mỗi nội dung đi qua: khóa DS → cấu hình → nháp → công khai"
      />
      <KpiStrip
        items={[
          { label: "Tổng nội dung", value: cats.length },
          { label: "Đã có sơ đồ", value: cats.filter((c) => c.bracket !== "none").length, tone: "green" },
          { label: "Chưa tạo sơ đồ", value: cats.filter((c) => c.bracket === "none").length, tone: "amber" },
          { label: "Chưa khóa DS", value: cats.filter((c) => !c.isLocked).length, tone: "red" },
        ]}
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
      {cats.length === 0 && (
        <Card>
          <EmptyState title="Giải chưa có nội dung">Tạo nội dung ở Quản trị → Hạng cân & Nội dung.</EmptyState>
        </Card>
      )}
      {cats.length > 0 && list.length === 0 && (
        <Card>
          <EmptyState title="Không có nội dung ở trạng thái này">Đổi tab hoặc bộ lọc.</EmptyState>
        </Card>
      )}
      {[...groups].map(([title, cards]) => (
        <div key={title} className="stack" style={{ gap: 12 }}>
          <div className="row sb" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 6 }}>
            <span className="h2">{title}</span>
            <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>
              {cards.length} nội dung · {cards.reduce((n, c) => n + c.approved, 0)} hồ sơ đã duyệt
            </span>
          </div>
          <div className="grid-cards">
            {cards.map((c) => (
              <CategoryCard key={c.id} c={c} matchCount={matches.filter((m) => m.categoryId === c.id).length} onClick={() => open(c)} />
            ))}
          </div>
        </div>
      ))}
      {lockFor && <LockRequiredModal category={lockFor} onClose={() => setLockFor(null)} onLocked={() => router.push(`/btc/draw/${lockFor.id}/config`)} />}
    </>
  );
}

/** Category card with a belt, approved/capacity bar and stage badges. Shared with the CLB bracket list. */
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
              <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--red)" }}>{ACTION[s]}</span>
              <Icon name="chevron" />
            </div>
          </>
        )}
      </div>
    </button>
  );
}

