import type { Account, RoleDTO } from "@/api/identity/accounts";

// Data owned by identity (identity_db): internal accounts, roles, the permission catalog, refresh tokens.
// VĐV, CLB and HLV have no account (BTC enters their data); fans are identity users too but never use this web app.

export type IdentityStore = {
  admins: Account[];
  roles: RoleDTO[];
  passwords: Record<string, string>;
};

let store: IdentityStore | null = null;

export function getIdentityStore(): IdentityStore {
  if (store) return store;
  // Internal accounts (Docs identity `users` + `user_roles`). Fans are identity users too but never use the CMS.
  const admins: Account[] = (
    [
      ["root", "Quản trị gốc", "SUPER_ADMIN", "Toàn quyền — vai gốc, không sửa quyền", true, "2024-12-01"],
      ["btc.admin", "Ban tổ chức", "ADMIN", "Tổ chức giải, nội dung, thương mại", true, "2025-02-11"],
      ["can.do", "Nhân viên cân đo", "STAFF", "Hồ sơ VĐV, chốt cân", true, "2025-06-03"],
      ["soat.ve", "Nhân viên soát vé", "STAFF", "Soát vé QR", true, "2025-07-19"],
      ["trongtai.chinh", "Trọng tài chính", "HEAD_REFEREE", "Mở trận, cấp PIN giám định", true, "2026-01-05"],
    ] as const
  ).map(([username, full_name, role, desc, active, created], i) => ({
    username,
    full_name,
    role,
    desc,
    active,
    created,
    email: `${username}@vimma.vn`,
    invited: false,
    lastLogin: i < 3 ? `2026-11-1${5 - i}T${String(8 + i).padStart(2, "0")}:${String(20 + i * 7).padStart(2, "0")}` : null,
  }));
  // Shared permission catalog (Docs 05 `libs/contracts/permissions`): id, method, grouped by owning service.
  // Announcements/videos are the content module of competition (Docs D14).
  const MOD: Record<string, [id: string, method: string][]> = {
    identity: [
      ["ACCOUNT_READ", "GET"],
      ["ACCOUNT_ASSIGN_ROLE", "PUT"],
      ["ROLE_READ", "GET"],
      ["ROLE_UPDATE", "PUT"],
    ],
    competition: [
      ["EVENT_READ", "GET"],
      ["EVENT_UPDATE", "PUT"],
      ["CLUB_UPDATE", "PUT"],
      ["ATHLETE_READ", "GET"],
      ["ATHLETE_CREATE", "POST"],
      ["ATHLETE_DELETE", "DELETE"],
      ["REGISTRATION_CREATE", "POST"],
      ["REGISTRATION_CONFIRM", "POST"],
      ["WEIGHIN_COMMIT", "POST"],
      ["BRACKET_UPDATE", "PUT"],
      ["SCHEDULE_PUBLISH", "POST"],
      ["REFEREE_ASSIGN", "PUT"],
      ["RESULT_RESOLVE", "POST"],
      ["CONTENT_UPDATE", "PUT"],
    ],
    scoring: [
      ["MATCH_OPEN", "POST"],
      ["MATCH_SCORE_READ", "GET"],
      ["JUDGE_PIN_ISSUE", "POST"],
    ],
    commerce: [
      ["PRODUCT_READ", "GET"],
      ["PRODUCT_UPDATE", "PUT"],
      ["ORDER_READ", "GET"],
      ["TICKET_TYPE_UPDATE", "PUT"],
      ["TICKET_CHECKIN", "POST"],
      ["TICKET_REFUND", "POST"],
    ],
  };
  let permId = 100;
  /** `grants`: whole modules or single permission ids switched on for the role. */
  const mkRole = (id: number, name: string, grants: string[], extra?: Partial<RoleDTO>): RoleDTO => ({
    id,
    name,
    perms: Object.keys(MOD).map((m) => ({
      mod: m,
      items: MOD[m].map(([p, method]) => ({
        id: permId++,
        name: p,
        method,
        on: grants.includes(m) || grants.includes(p),
      })),
    })),
    ...extra,
  });
  // Docs 02 `roles`: SUPER_ADMIN, ADMIN (BTC), STAFF (cân đo, soát vé), HEAD_REFEREE, FAN.
  const roles = [
    mkRole(1, "SUPER_ADMIN", Object.keys(MOD), { root: true, system: true }),
    mkRole(2, "ADMIN", ["competition", "commerce", "ACCOUNT_READ", "MATCH_SCORE_READ"], { system: true }),
    mkRole(3, "STAFF", ["ATHLETE_READ", "ATHLETE_CREATE", "WEIGHIN_COMMIT", "TICKET_CHECKIN"], { system: true }),
    mkRole(4, "HEAD_REFEREE", ["EVENT_READ", "MATCH_OPEN", "MATCH_SCORE_READ", "JUDGE_PIN_ISSUE"], { system: true }),
    mkRole(5, "FAN", [], { system: true }),
  ];
  // Demo accounts: every password is "vijj2026" (bcrypt on the real identity service).
  const passwords = Object.fromEntries(admins.map((a) => [a.username, "vijj2026"]));
  store = { admins, roles, passwords };
  return store;
}
