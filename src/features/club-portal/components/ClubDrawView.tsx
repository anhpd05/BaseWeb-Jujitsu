"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Card, Chips, EmptyState, FilterBar, FilterItem, Icon, PageHeader, SearchInput, Select, SignatureBand } from "@/components/ui";
import { BracketGlyph, CategoryCard } from "@/features/brackets";
import { categoryLabels, progressBadge, useCategories, useDisciplines } from "@/features/categories";
import { useCurrentEvent } from "@/features/events";
import { useMatches } from "@/features/matches";
import { useAthleteEntries, useClubEntries } from "@/features/registration";

/** CLB · Bảng đấu: categories whose bracket BTC has published; the club's own athletes are counted per card. */
export function ClubDrawView({ unitId }: { unitId: number }) {
  const router = useRouter();
  const { eventId } = useCurrentEvent({ forClub: true });
  const { data: categories = [] } = useCategories(eventId);
  const { data: disciplines = [] } = useDisciplines();
  const { data: matches = [] } = useMatches(eventId);
  const { data: entries = [] } = useClubEntries(eventId, unitId);
  const { data: athleteEntries = [] } = useAthleteEntries(eventId, unitId);
  const [q, setQ] = useState("");
  const [gender, setGender] = useState("all");
  const [discipline, setDiscipline] = useState("all");
  const [scope, setScope] = useState<"all" | "mine">("all");

  const published = categories.filter((c) => c.bracket === "published");
  const mineOf = (id: string) => athleteEntries.filter((e) => e.categoryId === id && e.status === "CONFIRMED" && !e.removed).length;
  const query = q.trim().toLowerCase();
  const rows = published.filter(
    (c) => (!query || c.name.toLowerCase().includes(query)) && (gender === "all" || String(c.gender) === gender) && (discipline === "all" || String(c.disciplineId) === discipline) && (scope === "all" || mineOf(c.id) > 0),
  );
  const joined = entries.some((r) => !r.removed);

  return (
    <>
      <PageHeader tag="SƠ ĐỒ" eyebrow="Thi đấu" title="Bảng đấu" subtitle={`Chỉ hiển thị nội dung BTC đã công khai sơ đồ. ${categories.length - published.length} nội dung chưa công khai.`} />
      <SignatureBand
        kind="bracket"
        visual={<BracketGlyph n={8} done={3} />}
        stats={[
          ["Sơ đồ công khai", published.length],
          ["Đang đấu", published.filter((c) => c.progress === "live").length],
        ]}
        caption="Chỉ nội dung BTC đã công khai"
      />
      <FilterBar>
        <FilterItem label="Tên nội dung" width="lg">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm nội dung" />
        </FilterItem>
        <FilterItem label="Loại hình">
          <Select value={discipline} onChange={(e) => setDiscipline(e.target.value)} options={[{ value: "all", label: "Mọi loại hình" }, ...disciplines.map((d) => ({ value: String(d.id), label: d.name }))]} />
        </FilterItem>
        <FilterItem label="Giới tính">
          <Select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            options={[
              { value: "all", label: "Mọi giới tính" },
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
              { value: "null", label: "Hỗn hợp" },
            ]}
          />
        </FilterItem>
        <FilterItem label="Phạm vi" width="auto">
          <Chips
            value={scope}
            onChange={setScope}
            options={[
              { value: "all", label: "Tất cả nội dung" },
              { value: "mine", label: "Có VĐV của tôi" },
            ]}
          />
        </FilterItem>
      </FilterBar>
      {!joined && (
        <Card>
          <EmptyState title="Đơn vị chưa tham gia giải này">Đăng ký VĐV ở mục Giải đấu để theo dõi bảng đấu.</EmptyState>
        </Card>
      )}
      {joined && published.length === 0 && (
        <Card>
          <EmptyState title="Chưa có sơ đồ công khai">BTC chưa công khai sơ đồ nào của giải.</EmptyState>
        </Card>
      )}
      {joined && published.length > 0 && rows.length === 0 && (
        <Card>
          <EmptyState title="Không khớp bộ lọc" />
        </Card>
      )}
      <div className="grid-cards">
        {rows.map((c) => {
          const l = categoryLabels(c);
          const prog = progressBadge(c);
          const mine = mineOf(c.id);
          const nm = matches.filter((m) => m.categoryId === c.id).length;
          return (
            <CategoryCard key={c.id} c={c} matchCount={nm} hoverClass="scp-hover-2" nameLineHeight="normal" meta={`${l.formatLabel} · ${c.approved} VĐV · ${nm} trận`} onClick={() => router.push(`/clb/clbDraw/${c.id}`)}>
              <div className="flags">
                <Badge tone="teal">Sơ đồ công khai</Badge>
                {prog && <Badge tone={prog.tone}>{prog.label}</Badge>}
                {mine > 0 && <Badge tone="red-outline">{`${mine} VĐV của tôi`}</Badge>}
              </div>
              <div className="go">
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--red)" }}>Xem chi tiết sơ đồ</span>
                <Icon name="chevron" />
              </div>
            </CategoryCard>
          );
        })}
      </div>
    </>
  );
}
