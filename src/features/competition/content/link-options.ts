import type { AthleteDTO } from "@/api/competition/athletes";
import type { MatchDTO } from "@/api/competition/matches";

type Option = { value: string; label: string };

// Mục đang gắn mà không có trong danh sách (đang tải, hoặc trận đã bị xóa do bốc thăm lại) vẫn phải hiện để BTC biết và bỏ
// gắn được; không có dòng này thì ô chọn hiện nhầm thành "Không gắn".
const withSelected = (options: Option[], selected: string, label: string): Option[] =>
  !selected || options.some((o) => o.value === selected) ? options : [{ value: selected, label }, ...options];

/** Lựa chọn trận của giải: chỉ trận đã đánh số, cộng trận đang gắn. */
export function matchOptions(matches: MatchDTO[], selected: string): Option[] {
  const options = matches.filter((m) => m.bout != null || m.id === selected).map((m) => ({ value: m.id, label: m.bout == null ? m.categoryName : `#${m.bout} · ${m.categoryName}` }));
  return [{ value: "", label: "Không gắn trận" }, ...withSelected(options, selected, "Trận đang gắn")];
}

/** Lựa chọn VĐV: đã chọn trận thì chỉ còn hai VĐV của trận đó, cộng VĐV đang gắn. */
export function athleteOptions(athletes: AthleteDTO[], match: MatchDTO | undefined, selected: string): Option[] {
  const choices = match ? athletes.filter((a) => a.id === match.redAthleteId || a.id === match.blueAthleteId || String(a.id) === selected) : athletes;
  const options = choices.map((a) => ({ value: String(a.id), label: `${a.fullName} · ${a.unitName}` }));
  return [{ value: "", label: "Không gắn VĐV" }, ...withSelected(options, selected, "VĐV đang gắn")];
}
