import { describe, expect, it } from "vitest";
import { toPublicVideos } from "./public-content";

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
