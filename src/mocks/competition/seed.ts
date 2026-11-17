// @ts-nocheck -- generator ported verbatim from the design prototype (same seed => same data as the design
// screenshots). Only its output is typed (MockData). Temporary: delete together with mocks/ once the API exists.
// Only mocks/competition reads it (through ./store).
import type { MockData } from "@/types/domain";

export function buildMockData(): MockData {
  let s = 20261115;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const NOW = "2026-11-15T09:30";
  const units = [
    [1001, "CLB Jujitsu Hà Nội", "HN", "hanoi.jujitsu@vimma.vn", "Hà Nội", "Nguyễn Minh Tuấn", "0912 345 678", "#C2322B"],
    [1002, "CLB Jujitsu TP.HCM", "HCM", "hcm.jujitsu@vimma.vn", "TP.HCM", "Trần Quốc Bảo", "0903 112 233", "#2350A8"],
    [1003, "Trung tâm HLTT Đà Nẵng", "ĐN-HLTT", "danang.hltt@vimma.vn", "Đà Nẵng", "Lê Thị Hạnh", "0935 667 889", "#1F7A52"],
    [1004, "CLB Jujitsu Hải Phòng", "HP", "haiphong.jujitsu@vimma.vn", "Hải Phòng", "Phạm Văn Hưng", "0904 220 118", "#A8641C"],
    [1005, "CLB Võ thuật Cần Thơ", "CT", "cantho.vothuat@vimma.vn", "Cần Thơ", "Huỳnh Thanh Tâm", "0939 551 002", "#6A3FB5"],
    [1006, "CLB Jujitsu Huế", "HUE", "hue.jujitsu@vimma.vn", "Huế", "Hồ Đăng Khoa", "0914 776 330", "#16788A"],
    [1007, "Đội tuyển Jujitsu Bình Dương", "BD", "binhduong.jujitsu@vimma.vn", "Bình Dương", "Đỗ Thị Mai", "0918 009 445", "#9A2F8C"],
    [1008, "CLB Jujitsu Nghệ An", "NA", "nghean.jujitsu@vimma.vn", "Nghệ An", "Ngô Văn Lực", "0986 432 117", "#7A4A22"],
  ].map(([id, name, short_name, email, city, contact_name, contact_phone, color]) => ({
    id,
    name,
    short_name,
    email,
    city,
    contact_name,
    contact_phone,
    color,
    logo_url: null,
  }));

  const disciplines = [
    {
      id: 1,
      code: "NE_WAZA",
      name_vi: "Ne-Waza",
      short_code: "NW",
      description: "Thi đấu trên sàn: khống chế, khóa khớp, siết cổ",
      display_order: 1,
      is_active: true,
    },
    {
      id: 2,
      code: "FIGHTING",
      name_vi: "Fighting",
      short_code: "FS",
      description: "Đối kháng 3 phần: đánh, quật ngã, khống chế",
      display_order: 2,
      is_active: true,
    },
    {
      id: 3,
      code: "DUO_SYSTEM",
      name_vi: "Duo System",
      short_code: "DS",
      description: "Biểu diễn đôi theo chuỗi tấn công do trọng tài gọi",
      display_order: 3,
      is_active: true,
    },
  ];

  const events = [
    {
      id: "EV01",
      name: "Giải Vô địch Jujitsu Quốc gia 2026",
      start_time: "2026-11-14T08:00",
      location_name: "Nhà thi đấu Hà Nội",
      location_address: "Số 1 Trịnh Hoài Đức, Đống Đa, Hà Nội",
      poster_url: null,
      status: "LIVE",
      registration_open_at: "2026-10-01T08:00",
      registration_close_at: "2026-11-12T23:59",
      hiddenFromPublic: false,
      schedulePublishedAt: "2026-11-14T21:40",
      kanji: "JUJITSU",
    },
    {
      id: "EV02",
      name: "Giải Trẻ Jujitsu toàn quốc 2026",
      start_time: "2026-12-12T08:00",
      location_name: "Nhà thi đấu Phú Thọ",
      location_address: "1 Lữ Gia, Phường 15, Quận 11, TP.HCM",
      poster_url: null,
      status: "UPCOMING",
      registration_open_at: "2026-10-20T08:00",
      registration_close_at: "2026-11-20T23:59",
      hiddenFromPublic: false,
      schedulePublishedAt: null,
      kanji: "VĐV",
    },
    {
      id: "EV03",
      name: "Cúp các CLB Jujitsu mở rộng 2027",
      start_time: "2027-02-20T08:00",
      location_name: "Cung thể thao Tiên Sơn",
      location_address: "Phan Đăng Lưu, Hải Châu, Đà Nẵng",
      poster_url: null,
      status: "UPCOMING",
      registration_open_at: null,
      registration_close_at: null,
      hiddenFromPublic: false,
      schedulePublishedAt: null,
      kanji: "GIẢI ĐẤU",
    },
    {
      id: "EV04",
      name: "Giải Jujitsu Sinh viên 2027",
      start_time: "2027-01-09T08:00",
      location_name: "ĐH TDTT Bắc Ninh",
      location_address: "Trang Hạ, Từ Sơn, Bắc Ninh",
      poster_url: null,
      status: "UPCOMING",
      registration_open_at: "2026-12-01T08:00",
      registration_close_at: "2026-12-25T23:59",
      hiddenFromPublic: true,
      schedulePublishedAt: null,
      kanji: "VÕ ĐƯỜNG",
    },
    {
      id: "EV05",
      name: "Giải Vô địch Jujitsu Quốc gia 2025",
      start_time: "2025-11-08T08:00",
      location_name: "Nhà thi đấu Hà Nội",
      location_address: "Số 1 Trịnh Hoài Đức, Đống Đa, Hà Nội",
      poster_url: null,
      status: "ENDED",
      registration_open_at: "2025-09-15T08:00",
      registration_close_at: "2025-10-31T23:59",
      hiddenFromPublic: false,
      schedulePublishedAt: "2025-11-07T20:10",
      kanji: "KẾT QUẢ",
    },
  ];

  // presets theo wizard: U14/U16/U18/O18
  const PRE = {
    U14: [null, 13],
    U16: [14, 15],
    U18: [16, 17],
    O18: [18, null],
  };
  // [id, event, disc, gender, kg, preset, type, bracket_type, max, isLock, bracket, progress, nRegs]
  const spec = [
    ["c1", "EV01", "NW", "M", 60, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, true, "published", "finished", 8],
    ["c2", "EV01", "NW", "M", 66, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, true, "published", "live", 8],
    ["c3", "EV01", "NW", "M", 73, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, true, "published", "live", 11],
    ["c4", "EV01", "NW", "F", 52, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 12, true, "published", "finished", 6],
    ["c5", "EV01", "NW", "F", 57, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 12, true, "published", "live", 7],
    ["c6", "EV01", "NW", "F", 63, "O18", "INDIVIDUAL", "ROUND_ROBIN", 6, true, "published", "finished", 4],
    ["c7", "EV01", "FS", "M", 62, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, true, "published", "finished", 8],
    ["c8", "EV01", "FS", "M", 69, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, true, "draft", "none", 8],
    ["c9", "EV01", "FS", "F", 55, "O18", "INDIVIDUAL", "SINGLE_ELIMINATION", 12, true, "none", "none", 5],
    ["c10", "EV01", "NW", "M", 56, "U18", "INDIVIDUAL", "ROUND_ROBIN", 6, false, "none", "none", 7],
    ["c11", "EV01", "FS", "F", 48, "U16", "INDIVIDUAL", "SINGLE_ELIMINATION", 8, false, "none", "none", 4],
    ["c12", "EV01", "DS", null, null, "O18", "TEAM", "ROUND_ROBIN", 8, false, "none", "none", 4],
    ["d1", "EV02", "NW", "M", 50, "U16", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, false, "none", "none", 7],
    ["d2", "EV02", "NW", "F", 44, "U16", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, false, "none", "none", 4],
    ["d3", "EV02", "FS", "M", 55, "U18", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, false, "none", "none", 6],
    ["d4", "EV02", "FS", "F", 48, "U18", "INDIVIDUAL", "SINGLE_ELIMINATION", 12, true, "none", "none", 3],
    ["d5", "EV02", "DS", null, null, "U18", "TEAM", "ROUND_ROBIN", 8, false, "none", "none", 2],
    ["d6", "EV02", "NW", "M", 46, "U14", "INDIVIDUAL", "SINGLE_ELIMINATION", 16, false, "none", "none", 0],
  ];
  const disc = (sc) => disciplines.find((d) => d.short_code === sc);
  const cats = spec.map(([id, event_id, dsc, gender, kg, preset, type, bracket_type, max_participants, isLock, bracket, progress, n], i) => {
    const d = disc(dsc);
    const [age_min, age_max] = PRE[preset];
    const gl = gender === "M" ? "Nam" : gender === "F" ? "Nữ" : "Hỗn hợp";
    return {
      id,
      event_id,
      discipline_id: d.id,
      discipline: d,
      gender,
      kg,
      weight_class: kg ? String(kg) : null,
      age_min,
      age_max,
      type,
      bracket_type,
      max_participants,
      isLock,
      bracket,
      progress,
      nRegs: n,
      order: i,
      name: d.name_vi + " " + gl + (kg ? " " + kg + "kg" : "") + " " + preset,
      code: d.short_code + (gender === "M" ? "M" : gender === "F" ? "F" : "X") + (kg || ""),
      hidden: false,
    };
  });

  const FM = [
    "Văn An",
    "Đức Bình",
    "Văn Cường",
    "Minh Đức",
    "Minh Phong",
    "Trường Giang",
    "Văn Hùng",
    "Đăng Khôi",
    "Hải Long",
    "Quang Minh",
    "Hoài Nam",
    "Anh Quân",
    "Thái Sơn",
    "Minh Tâm",
    "Quốc Trung",
    "Quốc Việt",
    "Nhật Quang",
    "Hữu Phúc",
    "Tùng Lâm",
    "Gia Huy",
    "Bảo Khang",
    "Thành Đạt",
  ];
  const FW = [
    "Lan Anh",
    "Ngọc Bích",
    "Minh Chi",
    "Thùy Dung",
    "Thu Hà",
    "Thanh Hằng",
    "Mai Hoa",
    "Phương Lan",
    "Tuyết Mai",
    "Bảo Ngọc",
    "Yến Nhi",
    "Thu Phương",
    "Như Quỳnh",
    "Phương Thảo",
    "Thu Trang",
    "Khánh Vy",
    "Diệu Linh",
    "Hải Yến",
  ];
  const LN = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Trịnh", "Đinh"];
  const athletes = [];
  let aid = 2401;
  const p2 = (n) => String(n).padStart(2, "0");
  const mkAth = (unit, gender, year, extra) => {
    const full_name = pick(LN) + " " + pick(gender === "M" ? FM : FW);
    const a = Object.assign(
      {
        id: aid++,
        unit_id: unit.id,
        full_name,
        gender,
        dob: year + "-" + p2(1 + Math.floor(rnd() * 9)) + "-" + p2(1 + Math.floor(rnd() * 28)),
        cccd:
          "0" +
          p2(1 + Math.floor(rnd() * 95)) +
          (gender === "M" ? (year >= 2000 ? "2" : "0") : year >= 2000 ? "3" : "1") +
          String(year).slice(2) +
          String(Math.floor(rnd() * 899999) + 100000),
        cccd_front_url: "doc",
        cccd_back_url: "doc",
        avatar_url: rnd() > 0.55 ? "photo" : null,
        is_active: true,
        created_at: "2026-" + p2(8 + Math.floor(rnd() * 3)) + "-" + p2(1 + Math.floor(rnd() * 28)) + "T" + p2(8 + Math.floor(rnd() * 10)) + ":" + p2(Math.floor(rnd() * 60)),
      },
      extra || {},
    );
    athletes.push(a);
    return a;
  };
  const yearFor = (c) => {
    const ev = events.find((e) => e.id === c.event_id);
    const ey = +ev.start_time.slice(0, 4);
    const lo = c.age_min || 10,
      hi = c.age_max || 32;
    return ey - (lo + Math.floor(rnd() * (Math.min(hi, lo + 12) - lo + 1)));
  };

  const regs = [];
  let rid = 88001;
  const day = (m, d, h, mi) => "2026-" + p2(m) + "-" + p2(d) + "T" + p2(h) + ":" + p2(mi);
  const mkReg = (c, a, o) => {
    const r = Object.assign(
      {
        id: rid++,
        event_id: c.event_id,
        category_id: c.id,
        tttc_athlete_id: a.id,
        status: "CONFIRMED",
        is_lead: c.type === "TEAM" ? true : null,
        parent_id: null,
        isDeleted: false,
        deleted_by: null,
        deleted_reason: null,
        registered_at: day(c.event_id === "EV01" ? 10 : 11, 1 + Math.floor(rnd() * 27), 8 + Math.floor(rnd() * 12), Math.floor(rnd() * 60)),
        snapshot: null,
      },
      o || {},
    );
    regs.push(r);
    return r;
  };
  const HN = units[0];
  cats.forEach((c) => {
    for (let i = 0; i < c.nRegs; i++) {
      const u = i % 3 === 0 ? HN : units[1 + Math.floor(rnd() * 7)];
      const g = c.gender || (i % 2 ? "F" : "M");
      const a = mkAth(u, g, yearFor(c));
      let status = "CONFIRMED";
      if (!c.isLock) {
        const r = rnd();
        status = r < 0.55 ? "PENDING" : r < 0.85 ? "CONFIRMED" : "DISQUALIFIED";
      }
      const lead = mkReg(c, a, { status });
      if (c.type === "TEAM") {
        const m = mkAth(u, g === "M" ? "F" : "M", yearFor(c));
        const ch = mkReg(c, m, {
          status,
          is_lead: false,
          parent_id: lead.id,
          registered_at: lead.registered_at,
        });
        lead.children = [ch.id];
      }
    }
  });
  const rOf = (cid) => regs.filter((r) => r.category_id === cid && r.is_lead !== false);
  // one DISQUALIFIED in locked draft category
  rOf("c8")[5].status = "DISQUALIFIED";
  // dữ liệu cảnh báo: thiếu ngày sinh, vượt tuổi, nhiều nội dung
  const c10 = rOf("c10");
  c10[1].status = "PENDING";
  athletes.find((a) => a.id === c10[1].tttc_athlete_id).dob = null;
  c10[2].status = "PENDING";
  athletes.find((a) => a.id === c10[2].tttc_athlete_id).dob = "2008-03-11";
  c10[0].status = "PENDING";
  // VĐV ở 2 nội dung (c2 & c8)
  const multiA = rOf("c2")[1].tttc_athlete_id;
  mkReg(
    cats.find((c) => c.id === "c8"),
    athletes.find((a) => a.id === multiA),
    { status: "CONFIRMED" },
  );
  rOf("c8").length;
  // BTC gỡ hồ sơ (có lý do và không ghi lý do)
  const dl1 = rOf("c11")[0];
  dl1.isDeleted = true;
  dl1.deleted_by = "Ban tổ chức";
  dl1.deleted_reason = "Ảnh CCCD mặt sau không đọc được, đề nghị nộp lại.";
  dl1.status = "PENDING";
  const dl2 = rOf("d1")[0];
  dl2.isDeleted = true;
  dl2.deleted_by = "Ban tổ chức";
  dl2.deleted_reason = "-00";
  dl2.status = "CONFIRMED";
  const d1r = rOf("d1");
  d1r[3].status = "DISQUALIFIED";
  d1r[1].status = "PENDING";
  // EV02: VĐV HN đăng ký nhiều nội dung (d1 + d3 khác giới? cùng nam)
  const d1hn = d1r.find((r) => athletes.find((a) => a.id === r.tttc_athlete_id).unit_id === 1001 && !r.isDeleted);
  if (d1hn)
    mkReg(
      cats.find((c) => c.id === "d3"),
      athletes.find((a) => a.id === d1hn.tttc_athlete_id),
      { status: "PENDING" },
    );
  // thêm VĐV roster HN chưa đăng ký + ngừng hoạt động
  [
    ["M", 2005],
    ["F", 2009],
    ["M", 2012],
    ["F", 2001],
    ["M", 1999],
    ["F", 2011],
  ].forEach(([g, y], i) => mkAth(HN, g, y, { is_active: i !== 4 && i !== 1 ? true : false }));

  // ---------- brackets & matches ----------
  const REFS = ["Trần Văn Khải", "Lê Minh Châu", "Phạm Quốc Hưng", "Nguyễn Thị Thu", "Đỗ Hoàng Long", "Vũ Đức Thắng"];
  const METH = {
    SUBMISSION: ["Khóa tay (Armbar)", "Siết cổ sau (Rear naked choke)", "Siết tam giác (Triangle)", "Khóa vai (Kimura)", "Khóa gối (Kneebar)"],
    DECISION: ["Thắng điểm", "Thắng điểm ưu thế (Advantage)", "Quyết định trọng tài"],
  };
  const matches = [];
  let mid = 0;
  const hex = () => {
    let h = "";
    for (let i = 0; i < 6; i++) h += "0123456789abcdef"[Math.floor(rnd() * 16)];
    return h;
  };
  const roundName = (R, r) => {
    const d = R - r;
    return d === 0 ? "Chung kết" : d === 1 ? "Bán kết" : d === 2 ? "Tứ kết" : d === 3 ? "Vòng 1/8" : "Vòng " + r;
  };
  const finish = (m) => {
    const typ = rnd() < 0.62 ? "SUBMISSION" : "DECISION";
    const w = rnd() > 0.5 ? "RED" : "BLUE";
    m.status = "FINISHED";
    m.win_corner = w;
    m.result_type = typ;
    m.win_method_desc = pick(METH[typ]);
    m.finish_round = 1;
    const sec = typ === "SUBMISSION" ? 40 + Math.floor(rnd() * 200) : 300;
    m.finish_time = p2(Math.floor(sec / 60)) + ":" + p2(sec % 60);
    const hi = typ === "DECISION" ? 4 + Math.floor(rnd() * 8) : Math.floor(rnd() * 7),
      lo = Math.floor(rnd() * Math.max(1, hi));
    m.sr = w === "RED" ? hi : lo;
    m.sb = w === "RED" ? lo : hi;
  };
  const brackets = {};
  cats
    .filter((c) => c.bracket !== "none")
    .forEach((c) => {
      const part = rOf(c.id).filter((r) => r.status === "CONFIRMED" && !r.isDeleted);
      if (c.bracket_type === "ROUND_ROBIN") {
        const n = part.length,
          list = part.slice();
        if (n % 2) list.push(null);
        const rounds = [];
        for (let r = 0; r < list.length - 1; r++) {
          const ms = [];
          for (let i = 0; i < list.length / 2; i++) {
            const a = list[i],
              b = list[list.length - 1 - i];
            if (a && b) {
              const m = {
                id: "m_" + hex(),
                mid: mid++,
                cat: c,
                catId: c.id,
                event_id: c.event_id,
                round_number: r + 1,
                roundLabel: "Vòng " + (r + 1),
                roundSize: n,
                branchPosition: i,
                red: a,
                blue: b,
                status: "SCHEDULED",
                win_corner: null,
                result_type: null,
                win_method_desc: null,
                finish_round: null,
                finish_time: null,
                sr: 0,
                sb: 0,
                bout_number: null,
                rr: true,
              };
              ms.push(m);
              matches.push(m);
            }
          }
          rounds.push({ label: "Vòng " + (r + 1), matches: ms });
          list.splice(1, 0, list.pop());
        }
        if (c.progress === "finished") rounds.forEach((r) => r.matches.forEach(finish));
        brackets[c.id] = { type: "RR", rounds, participants: part };
        return;
      }
      let size = 2;
      while (size < part.length) size *= 2;
      const R = Math.log2(size);
      const byes = size - part.length;
      const pool = part.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const pairs = [];
      for (let i = 0; i < size / 2; i++) pairs.push(i < byes ? [pool.shift(), null] : [null, null]);
      pairs.forEach((p) => {
        if (!p[0]) p[0] = pool.shift();
        if (!p[1] && pairs.indexOf(p) >= byes) p[1] = pool.shift();
      });
      // dàn đều bye: xen kẽ
      const order = [];
      const bp = pairs.slice(0, byes),
        fp = pairs.slice(byes);
      while (bp.length || fp.length) {
        if (bp.length) order.push(bp.shift());
        if (fp.length) order.push(fp.shift());
      }
      const rounds = [];
      let prev = order.map((p, i) => ({
        id: "m_" + hex(),
        mid: mid++,
        cat: c,
        catId: c.id,
        event_id: c.event_id,
        round_number: 1,
        roundLabel: roundName(R, 1),
        roundSize: size,
        branchPosition: i,
        red: p[0],
        blue: p[1],
        bye: !p[1],
        status: p[1] ? "SCHEDULED" : "BYE",
        win_corner: p[1] ? null : "RED",
        result_type: null,
        win_method_desc: null,
        finish_round: null,
        finish_time: null,
        sr: 0,
        sb: 0,
        bout_number: null,
      }));
      rounds.push({ label: roundName(R, 1), matches: prev });
      for (let r = 2; r <= R; r++) {
        const cur = [];
        for (let i = 0; i < prev.length / 2; i++)
          cur.push({
            id: "m_" + hex(),
            mid: mid++,
            cat: c,
            catId: c.id,
            event_id: c.event_id,
            round_number: r,
            roundLabel: roundName(R, r),
            roundSize: size / Math.pow(2, r - 1),
            branchPosition: i,
            red: null,
            blue: null,
            redFeed: prev[i * 2],
            blueFeed: prev[i * 2 + 1],
            status: "SCHEDULED",
            win_corner: null,
            result_type: null,
            win_method_desc: null,
            finish_round: null,
            finish_time: null,
            sr: 0,
            sb: 0,
            bout_number: null,
          });
        rounds.push({ label: roundName(R, r), matches: cur });
        prev = cur;
      }
      const W = (m) => (m.win_corner === "RED" ? m.red : m.win_corner === "BLUE" ? m.blue : null);
      const prop = () =>
        rounds.forEach((rd, ri) => {
          if (ri === 0) return;
          rd.matches.forEach((m) => {
            m.red = W(m.redFeed);
            m.blue = W(m.blueFeed);
          });
        });
      if (c.progress === "finished") {
        rounds.forEach((rd) => {
          prop();
          rd.matches.forEach((m) => {
            if (!m.bye) finish(m);
          });
        });
        prop();
      } else if (c.progress === "live") {
        const real = rounds[0].matches.filter((m) => !m.bye);
        real.forEach((m, i) => {
          if (i < real.length - 1) finish(m);
          else {
            m.status = "FIGHTING";
            m.sr = 2 + Math.floor(rnd() * 4);
            m.sb = Math.floor(rnd() * 4);
          }
        });
        prop();
      }
      rounds.forEach((rd) =>
        rd.matches.forEach((m) => {
          if (!m.bye) matches.push(m);
        }),
      );
      brackets[c.id] = { type: "KO", rounds, participants: part, R };
    });

  // ---------- sàn-buổi & lịch ----------
  const days = [
    { day: 1, date: "2026-11-15" },
    { day: 2, date: "2026-11-16" },
  ];
  const slots = [
    {
      slotId: "S1-1",
      name: "Sàn 1",
      day: 1,
      startTime: "08:00",
      matchMin: 6,
      restMin: 2,
      delayMinutes: 0,
    },
    {
      slotId: "S1-2",
      name: "Sàn 2",
      day: 1,
      startTime: "08:00",
      matchMin: 6,
      restMin: 2,
      delayMinutes: 10,
    },
    {
      slotId: "S1-3",
      name: "Sàn 3",
      day: 1,
      startTime: "08:00",
      matchMin: 8,
      restMin: 2,
      delayMinutes: 0,
    },
    {
      slotId: "S2-1",
      name: "Sàn 1",
      day: 2,
      startTime: "08:00",
      matchMin: 6,
      restMin: 2,
      delayMinutes: 0,
    },
    {
      slotId: "S2-2",
      name: "Sàn 2",
      day: 2,
      startTime: "08:30",
      matchMin: 6,
      restMin: 2,
      delayMinutes: 0,
    },
  ].map((s) =>
    Object.assign(s, {
      queue: [],
      playedMatchIds: [],
      currentMatchId: null,
      maxMatches: 30,
    }),
  );
  const pubMatches = matches.filter((m) => m.cat.bracket === "published");
  const day1 = [],
    day2 = [];
  pubMatches.forEach((m) => {
    const c = m.cat;
    const R = brackets[c.id].R || 99;
    if (c.progress === "finished" || m.round_number === 1) day1.push(m);
    else if (c.id === "c3" && m.round_number === 2) day1.push(m);
    else if (m.round_number === R && c.id !== "c3") day2.push(m);
    else if (c.id !== "c3") day1.push(m);
    // c3 vòng 3-4 để trong pool (chưa xếp)
  });
  const live = day1.filter((m) => m.status === "FIGHTING");
  const fin1 = day1.filter((m) => m.status === "FINISHED"),
    sch1 = day1.filter((m) => m.status === "SCHEDULED");
  const d1s = slots.filter((s) => s.day === 1);
  fin1.forEach((m, i) => d1s[i % 3].queue.push(m));
  live.forEach((m, i) => {
    d1s[i % 3].queue.push(m);
    d1s[i % 3].currentMatchId = m.id;
  });
  sch1.forEach((m, i) => d1s[i % 3].queue.push(m));
  const d2s = slots.filter((s) => s.day === 2);
  day2.forEach((m, i) => d2s[i % 2].queue.push(m));
  let bout = 1;
  slots.forEach((s) =>
    s.queue.forEach((m) => {
      m.slotId = s.slotId;
      m.day = s.day;
    }),
  );
  [1, 2].forEach((dn) => {
    const ss = slots.filter((s) => s.day === dn);
    const mx = Math.max(...ss.map((s) => s.queue.length));
    for (let i = 0; i < mx; i++)
      ss.forEach((s) => {
        const m = s.queue[i];
        if (m) m.bout_number = bout++;
      });
  });
  matches.forEach((m) => {
    if (m.status === "FINISHED" || m.status === "FIGHTING") m.referee = pick(REFS);
  });
  slots.forEach((s) => {
    s.playedMatchIds = s.queue.filter((m) => m.status === "FINISHED").map((m) => m.id);
  });

  const announcements = [
    [
      1,
      "EV01",
      "SCHEDULE",
      "Lịch cân ngày thi đấu thứ 2",
      "2026-11-15T17:00",
      true,
      true,
      "Cân tại Phòng cân 1 từ 07:00–08:00 ngày 16/11 cho các nội dung Ne-Waza Nam 66kg, 73kg và Nữ 57kg. VĐV mang CCCD bản gốc.",
    ],
    [
      2,
      "EV01",
      "RESULT",
      "Kết quả ngày thi đấu thứ nhất",
      "2026-11-15T08:10",
      false,
      true,
      "Ne-Waza Nam 60kg, Nữ 52kg, Nữ 63kg và Fighting Nam 62kg đã có kết quả chung cuộc. Xem chi tiết ở mục Kết quả.",
    ],
    [3, "EV01", "GENERAL", "Họp chuyên môn trưởng đoàn", "2026-11-13T15:00", false, true, "Họp lúc 15:00 tại phòng họp tầng 2, Nhà thi đấu Hà Nội. Mỗi đoàn cử tối đa 2 người."],
    [
      4,
      "EV01",
      "RULE",
      "Điều lệ giải Vô địch Jujitsu Quốc gia 2026",
      "2026-10-01T09:00",
      true,
      true,
      "Quy định độ tuổi, hạng cân, võ phục và thể thức Ne-Waza, Fighting, Duo System. Bản PDF đính kèm trong ảnh.",
    ],
    [5, "EV01", "GENERAL", "Thông báo thay đổi sàn thi đấu (bản nháp)", "2026-11-15T09:05", false, false, "Sàn 2 lùi 10 phút do sự cố bảng điểm."],
    [6, "EV01", "SCHEDULE", "Sơ đồ chính thức đã công bố", "2026-11-14T21:40", true, true, ""],
    [
      7,
      "EV02",
      "RULE",
      "Điều lệ Giải Trẻ Jujitsu toàn quốc 2026",
      "2026-10-20T08:00",
      false,
      true,
      "Lứa U14, U16, U18. Hạn đăng ký 23:59 ngày 20/11/2026. Mỗi VĐV khuyến nghị đăng ký một nội dung.",
    ],
    [8, "EV02", "GENERAL", "Mở cổng đăng ký VĐV", "2026-10-20T08:00", false, true, "Các đơn vị đăng ký trên hệ thống, BTC duyệt trong 48 giờ."],
  ].map(([id, event_id, type, title, created_at, image, is_visible, body], i) => ({
    id,
    event_id,
    type,
    title,
    created_at,
    image: image ? "img" : null,
    is_visible,
    body,
    order: i,
  }));

  return {
    NOW,
    units,
    disciplines,
    events,
    cats,
    athletes,
    regs,
    matches,
    brackets,
    days,
    slots,
    announcements,
    REFS,
    PRE,
  } as unknown as MockData;
}
