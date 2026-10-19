// @ts-nocheck -- seed generator ported from the design prototype; only the resulting data is typed (types/domain.ts).
// Referee catalog, event referees with snapshots, mat rosters, fixed roles and scoring seats.
import { pad2 } from "@/lib/format";
import type { MockData } from "@/types/domain";

/** Seeds referee data into the dataset once (idempotent). */
export function ensureReferees(D: MockData) {
  if (D.refCatalog) return;
  let s = 4242;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const LN = ["Nguyễn", "Trần", "Lê", "Phạm", "Vũ", "Đỗ", "Bùi", "Hoàng", "Phan", "Đặng", "Trịnh", "Lương"];
  const FN = [
    "Văn Khải",
    "Minh Châu",
    "Quốc Hưng",
    "Thị Thu",
    "Hoàng Long",
    "Đức Thắng",
    "Thanh Bình",
    "Ngọc Lan",
    "Hải Đăng",
    "Kim Oanh",
    "Tuấn Anh",
    "Mạnh Cường",
    "Bích Ngọc",
    "Gia Bảo",
    "Quang Vinh",
    "Thu Hiền",
  ];
  const LV = ["Quốc tế", "Quốc gia", "Cấp 1", "Cấp 2"];
  const cat = [];
  for (let i = 0; i < 36; i++) {
    const u = i === 9 || i === 22 || i === 31 ? null : D.units[i % D.units.length];
    cat.push({
      id: 501 + i,
      full_name: pick(LN) + " " + pick(FN),
      avatar_url: null,
      birth_year: 1965 + Math.floor(rnd() * 30),
      level: pick(LV),
      nationality: i === 7 ? "Nhật Bản" : i === 19 ? "Thái Lan" : "Việt Nam",
      unit_id: u ? u.id : null,
      status: "ACTIVE",
      busyElsewhere: i === 20,
    });
  }
  D.REFS.forEach((n, i) => (cat[i].full_name = n));
  const notes = ["Trưởng ban trọng tài", "", "Chỉ làm ngày 1", "", "Trọng tài khách mời", "", "", "Ưu tiên Ne-Waza", "", ""];
  const er = [];
  cat
    .filter((c) => c.unit_id)
    .slice(0, 18)
    .forEach((c, i) => {
      const u = D.units.find((x) => x.id === c.unit_id);
      er.push({
        id: "ER" + (i + 1),
        referee_id: c.id,
        event_id: "EV01",
        referee_snapshot: {
          full_name: c.full_name,
          level: c.level,
          birth_year: c.birth_year,
          nationality: c.nationality,
          unit_id: u.id,
          unit_name: u.name,
          unit_short: u.short_name,
          captured_at: "2026-11-0" + (1 + (i % 9)) + "T09:" + pad2(10 + i),
        },
        is_neutral: i === 3 || i === 11 || i === 16,
        note: notes[i % notes.length],
        created_at: "2026-11-0" + (1 + (i % 9)) + "T09:" + pad2(10 + i),
      });
    });
  // drift: hồ sơ hệ thống đổi đơn vị sau khi chụp snapshot
  cat.find((c) => c.id === er[5].referee_id).unit_id = D.units[6].id;
  cat.find((c) => c.id === er[13].referee_id).unit_id = D.units[2].id;
  D.refCatalog = cat;
  D.eventRefs = er;
  // roster sàn
  const ids = er.map((x) => x.id);
  D.slots.forEach((sl, i) => {
    sl.roster = { members: ids.slice((i * 4) % 12, ((i * 4) % 12) + 7), approved: sl.day === 1, stale: [] };
  });
  const s21 = D.slots.find((x) => x.slotId === "S2-1");
  if (s21) {
    s21.roster.approved = true;
    s21.roster.stale = ["ER15", "ER16"];
  }
  // vai fixed + ghế chấm
  D.slots.forEach((sl) => {
    const m = sl.roster.members;
    const half = Math.ceil(sl.queue.length / 2);
    sl.queue.forEach((mt, i) => {
      mt.fixed = sl.day === 1 ? { MAT: i < half ? m[0] : m[1], VAR: m[2] } : i < 3 ? { MAT: m[0], VAR: null } : { MAT: null, VAR: null };
      const prot = mt.status !== "SCHEDULED";
      const seat = (rid, src, ok) => ({ rid, src, ok, drift: false });
      if (sl.day === 1)
        mt.seats = {
          J1: seat(m[3], "auto", true),
          J2: seat(m[4], "auto", true),
          J3: seat(m[5], prot ? "auto" : "manual", true),
          REF: seat(m[6] || m[3], "manual", true),
        };
      else
        mt.seats = {
          J1: seat(i % 3 ? m[2] : null, "auto", false),
          J2: seat(i % 2 ? m[3] : null, "manual", false),
          J3: seat(null, "auto", false),
          REF: seat(i < 2 ? m[4] : null, "manual", false),
        };
    });
  });
  const s12 = D.slots.find((x) => x.slotId === "S1-2");
  if (s12 && s12.queue[3]) s12.queue[3].seats.J2.drift = true;
}
