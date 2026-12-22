import { describe, expect, it } from "vitest";
import type { Banner } from "@/api/competition/banners";
import { BANNER_LINK } from "@/api/competition/banners";
import { bannerState } from "./model";

const base: Banner = { id: "b1", title: "A", imageUrl: "https://x/a.jpg", linkUrl: null, order: 0, active: true, startsAt: null, endsAt: null };
const now = new Date("2027-03-10T12:00");

describe("bannerState", () => {
  it("bật và không đặt thời gian thì đang hiện", () => {
    expect(bannerState(base, now)).toMatchObject({ label: "Đang hiện", live: true });
  });
  it("tắt thì không hiện dù trong thời gian", () => {
    expect(bannerState({ ...base, active: false }, now)).toMatchObject({ label: "Đã tắt", live: false });
  });
  it("chưa tới giờ bắt đầu / đã qua giờ kết thúc thì không hiện", () => {
    expect(bannerState({ ...base, startsAt: "2027-03-11T00:00" }, now)).toMatchObject({ label: "Chưa tới giờ", live: false });
    expect(bannerState({ ...base, endsAt: "2027-03-10T12:00" }, now)).toMatchObject({ label: "Hết hạn", live: false });
  });
});

describe("BANNER_LINK", () => {
  it("nhận link https và đường dẫn trong app mà BE nhận", () => {
    for (const ok of ["https://vimma.vn/a", "/giai/9", "/vdv/12", "/cua-hang", "/video"]) expect(BANNER_LINK.test(ok)).toBe(true);
    for (const bad of ["http://a.vn", "/giai/abc", "/khac", "giai/9"]) expect(BANNER_LINK.test(bad)).toBe(false);
  });
});
