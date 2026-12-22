import { describe, expect, it } from "vitest";
import { toPublicAnnouncement, toPublicVideos } from "./public-content";

const video = { id: "a", title: "Chung kết", category: "Full fight", youtube_id: "AvdSXJvzz5Y", thumbnail_url: "https://i.ytimg.com/vi/AvdSXJvzz5Y/hqdefault.jpg", match_label: "#12 · Nam 62kg" };

describe("toPublicVideos", () => {
  it("bỏ video không có id YouTube; BE chưa trả match_label thì coi là không gắn trận", () => {
    const { match_label: _label, ...withoutLabel } = video;
    expect(toPublicVideos([video, { ...video, id: "b", youtube_id: null }, { ...withoutLabel, id: "c" }]).map((v) => [v.id, v.matchLabel])).toEqual([
      ["a", "#12 · Nam 62kg"],
      ["c", null],
    ]);
  });
});

it("giờ đăng thông báo đổi sang giờ Việt Nam, kể cả khi qua ngày mới, không phụ thuộc múi giờ của máy", () => {
  const at = (created_at: string) => toPublicAnnouncement({ id: "a", type: "RESULT", title: "", body: "", image_url: null, created_at }).createdAt;
  expect(at("2026-12-05T01:00:00.000Z")).toBe("2026-12-05T08:00");
  expect(at("2026-12-31T17:30:00.000Z")).toBe("2027-01-01T00:30");
});
