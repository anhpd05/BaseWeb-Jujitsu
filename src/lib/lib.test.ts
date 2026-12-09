import { afterEach, describe, expect, it, vi } from "vitest";
import { daysUntil, NOW } from "./clock";
import { downloadCsv } from "./csv";
import type { ISessionUser } from "@/types/identity.auth";
import { hasPermission, isSuperAdmin, PERMS, SUPER_ADMIN_ROLE } from "./permissions";
import { publicPageList, publicPageMetadata, publicPageSeo } from "./seo";

const user = (over: Partial<ISessionUser>): ISessionUser => ({ roles: [], permissions: [], ...over }) as ISessionUser;

describe("permissions", () => {
  it("allows when no permission is required, denies without a session", () => {
    expect(hasPermission(null, undefined)).toBe(true);
    expect(hasPermission(null, "MISSIONS_LIST")).toBe(false);
  });

  it("checks the user's permission list; SUPER_ADMIN passes everything", () => {
    expect(hasPermission(user({ permissions: ["MISSIONS_LIST"] }), "MISSIONS_LIST")).toBe(true);
    expect(hasPermission(user({ permissions: [] }), "MISSIONS_LIST")).toBe(false);
    expect(hasPermission(user({ roles: [SUPER_ADMIN_ROLE] }), "PRO_EVENTS_LIST")).toBe(true);
    expect(isSuperAdmin(user({ roles: [SUPER_ADMIN_ROLE] }))).toBe(true);
    expect(isSuperAdmin(null)).toBe(false);
  });

  it("keeps catalog keys equal to their codes", () => {
    for (const [key, value] of Object.entries(PERMS)) expect(value).toBe(key);
  });
});

describe("clock", () => {
  it("counts whole days, rounded up", () => {
    expect(daysUntil("2026-11-16T09:30", NOW)).toBe(1);
    expect(daysUntil("2026-11-16T10:30", NOW)).toBe(2);
    expect(daysUntil("2026-11-14T09:30", NOW)).toBe(-1);
  });
});

describe("seo", () => {
  it("has an entry for every public page and throws for an unknown one", () => {
    expect(publicPageList().map((p) => p.path)).toEqual(["/lich-thi-dau", "/bang-dau", "/ket-qua"]);
    expect(() => publicPageSeo("/khong-co")).toThrow();
  });

  it("builds metadata with a canonical path and Open Graph", () => {
    const meta = publicPageMetadata("/ket-qua");
    expect(meta.alternates?.canonical).toBe("/ket-qua");
    expect(meta.openGraph).toMatchObject({ locale: "vi_VN", url: "/ket-qua" });
  });
});

describe("downloadCsv", () => {
  afterEach(() => vi.restoreAllMocks());

  it("writes a BOM, escapes separators and quotes, and clicks a download link", async () => {
    let blob: Blob | undefined;
    URL.createObjectURL = vi.fn((b: Blob | MediaSource) => ((blob = b as Blob), "blob:x"));
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    downloadCsv("kq", [["Tên", "Ghi chú"], ["An, B", 'nói "ok"'], [null, 3]]);
    expect(click).toHaveBeenCalledTimes(1);
    const bytes = new Uint8Array(await blob!.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); // UTF-8 BOM, để Excel đọc đúng tiếng Việt
    const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
    expect(text).toContain('"An, B","nói ""ok"""');
    expect(text).toContain(",3");
  });
});
