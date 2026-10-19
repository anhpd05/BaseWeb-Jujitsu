// Domain model of the tournament system. Field names follow the backend (snake_case).

export type ISODateTime = string; // "2026-11-14T08:00"
export type ISODate = string; // "2026-11-14"

export type Gender = "M" | "F";
export type EventStatus = "LIVE" | "UPCOMING" | "ENDED";
export type RegistrationStatus = "PENDING" | "CONFIRMED" | "DISQUALIFIED";
export type CategoryType = "INDIVIDUAL" | "TEAM";
export type BracketType = "SINGLE_ELIMINATION" | "ROUND_ROBIN";
export type BracketState = "none" | "draft" | "published";
export type CategoryProgress = "none" | "live" | "finished";
export type MatchStatus = "SCHEDULED" | "FIGHTING" | "FINISHED" | "BYE";
export type Corner = "RED" | "BLUE";
export type AgePreset = "U14" | "U16" | "U18" | "O18";

export interface Unit {
  id: number;
  name: string;
  short_name: string;
  /** Optional contact email (not a login). Empty string = none. */
  email: string;
  city: string;
  contact_name: string;
  contact_phone: string;
  color: string;
  logo_url: string | null;
}

export interface Discipline {
  id: number;
  code: string;
  name_vi: string;
  short_code: string;
  description: string;
  display_order: number;
  is_active: boolean;
}

export interface TournamentEvent {
  id: string;
  name: string;
  start_time: ISODateTime;
  location_name: string;
  location_address: string;
  poster_url: string | null;
  status: EventStatus;
  registration_open_at: ISODateTime | null;
  registration_close_at: ISODateTime | null;
  /** Hidden from the public pages (/lich-thi-dau, /ket-qua). */
  hiddenFromPublic: boolean;
  schedulePublishedAt: ISODateTime | null;
  /** Big vertical word on the event poster. */
  kanji: string;
}

export interface Category {
  id: string;
  event_id: string;
  discipline_id: number;
  discipline: Discipline;
  gender: Gender | null;
  kg: number | null;
  weight_class: string | null;
  age_min: number | null;
  age_max: number | null;
  type: CategoryType;
  bracket_type: BracketType;
  max_participants: number;
  isLock: boolean;
  bracket: BracketState;
  progress: CategoryProgress;
  nRegs: number;
  order: number;
  name: string;
  code: string;
  hidden: boolean;
}

export interface Athlete {
  id: number;
  unit_id: number;
  full_name: string;
  gender: Gender;
  dob: ISODate | null;
  cccd: string;
  cccd_front_url: string | null;
  cccd_back_url: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: ISODateTime;
}

/** Athlete fields a registration can override without touching the athlete's own record. */
export type AthleteSnapshot = Partial<Pick<Athlete, "full_name" | "dob" | "gender" | "cccd" | "cccd_front_url" | "cccd_back_url" | "avatar_url">>;

export interface Registration {
  id: number;
  event_id: string;
  category_id: string;
  tttc_athlete_id: number;
  status: RegistrationStatus;
  /** Team categories: true for the team lead, false for members, null for individual categories. */
  is_lead: boolean | null;
  parent_id: number | null;
  children?: number[];
  isDeleted: boolean;
  deleted_by: string | null;
  /** "-00" means removed without a reason. */
  deleted_reason: string | null;
  registered_at: ISODateTime;
  snapshot: AthleteSnapshot | null;
}

export interface Match {
  id: string;
  mid: number;
  cat: Category;
  catId: string;
  event_id: string;
  round_number: number;
  roundLabel: string;
  roundSize: number;
  branchPosition: number;
  red: Registration | null;
  blue: Registration | null;
  redFeed?: Match;
  blueFeed?: Match;
  bye?: boolean;
  rr?: boolean;
  status: MatchStatus;
  win_corner: Corner | "DRAW" | null;
  result_type: string | null;
  win_method_desc: string | null;
  finish_round: number | null;
  finish_time: string | null;
  sr: number;
  sb: number;
  bout_number: number | null;
  slotId?: string;
  day?: number;
  referee?: string;
  /** Fixed roles for the match (mat chief, video check). Referee ids of the event. */
  fixed?: Record<FixedRole, string | null>;
  /** Scoring seats (3 judges + center referee). */
  seats?: Record<SeatRole, Seat>;
}

export type SeatRole = "J1" | "J2" | "J3" | "REF";
export type FixedRole = "MAT" | "VAR";

export interface Seat {
  /** Event referee id, null = empty seat. */
  rid: string | null;
  /** Who filled it: the proposal engine or BTC by hand. */
  src: "auto" | "manual";
  /** Officially approved (visible to the scoring screens). */
  ok: boolean;
  /** The referee's unit changed after the seat was set. */
  drift: boolean;
}

/** Referee in the system catalog (across events). */
export interface CatalogReferee {
  id: number;
  full_name: string;
  avatar_url: string | null;
  birth_year: number | null;
  level: string;
  nationality: string;
  unit_id: number | null;
  status: "ACTIVE";
  /** Already in another active event (cannot be added). */
  busyElsewhere?: boolean;
}

/** A referee added to an event, with the snapshot taken at that time. */
export interface EventReferee {
  id: string;
  referee_id: number;
  event_id: string;
  referee_snapshot: {
    full_name: string;
    level: string;
    birth_year: number | null;
    nationality: string;
    unit_id: number;
    unit_name: string;
    unit_short: string;
    captured_at: string;
  };
  is_neutral: boolean;
  note: string;
  created_at: string;
}

export interface BracketRound {
  label: string;
  matches: Match[];
}

export interface Bracket {
  type: "KO" | "RR";
  rounds: BracketRound[];
  participants: Registration[];
  R?: number;
}

export interface CompetitionDay {
  day: number;
  date: ISODate;
}

/** One mat on one competition day. */
export interface MatSlot {
  slotId: string;
  name: string;
  day: number;
  startTime: string;
  matchMin: number;
  restMin: number;
  delayMinutes: number;
  queue: Match[];
  /** Referees working this mat; seats can only use them. */
  roster?: { members: string[]; approved: boolean; stale: string[] };
  playedMatchIds: string[];
  currentMatchId: string | null;
  maxMatches: number;
}

export type AnnouncementType = "SCHEDULE" | "RESULT" | "GENERAL" | "RULE";

export interface Announcement {
  id: number;
  event_id: string;
  type: AnnouncementType;
  title: string;
  created_at: ISODateTime;
  image: string | null;
  is_visible: boolean;
  body: string;
  order: number;
}

/** Whole in-memory dataset (stand-in for the backend). */
export interface MockData {
  NOW: ISODateTime;
  units: Unit[];
  disciplines: Discipline[];
  events: TournamentEvent[];
  cats: Category[];
  athletes: Athlete[];
  regs: Registration[];
  matches: Match[];
  brackets: Record<string, Bracket>;
  days: CompetitionDay[];
  slots: MatSlot[];
  announcements: Announcement[];
  REFS: string[];
  PRE: Record<AgePreset, [number | null, number | null]>;
  refCatalog?: CatalogReferee[];
  eventRefs?: EventReferee[];
}
