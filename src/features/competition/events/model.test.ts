import { describe, expect, it } from "vitest";
import { registrationWindow } from "./model";

const NOW = "2026-11-15T09:30";

describe("registrationWindow", () => {
  it("accepts registrations any time when no dates are set", () => {
    expect(registrationWindow({ registrationOpenAt: null, registrationCloseAt: null }, NOW).kind).toBe("nolimit");
  });

  it("is not open before the opening time and closed after the closing time", () => {
    expect(registrationWindow({ registrationOpenAt: "2026-11-16T08:00", registrationCloseAt: null }, NOW).kind).toBe("soon");
    expect(registrationWindow({ registrationOpenAt: null, registrationCloseAt: "2026-11-15T09:00" }, NOW).kind).toBe("closed");
  });

  it("is open at the closing minute itself (closed only strictly after it)", () => {
    expect(registrationWindow({ registrationOpenAt: null, registrationCloseAt: NOW }, NOW)).toMatchObject({ kind: "open", daysLeft: 0, closingSoon: true });
  });

  it("warns only in the last 7 days and counts whole days left", () => {
    const sevenDays = registrationWindow({ registrationOpenAt: null, registrationCloseAt: "2026-11-22T09:30" }, NOW);
    expect(sevenDays).toMatchObject({ kind: "open", daysLeft: 7, closingSoon: true });
    const later = registrationWindow({ registrationOpenAt: "2026-11-01T00:00", registrationCloseAt: "2026-11-25T21:30" }, NOW);
    expect(later).toMatchObject({ kind: "open", daysLeft: 10, closingSoon: false });
    expect(later.text).toContain("còn 10 ngày 12 giờ");
  });
});
