import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const addVideoView = vi.hoisted(() => vi.fn());
vi.mock("@/api/competition/public", () => ({ addVideoView }));

import { EventVideos } from "./EventVideos";

const video = { id: "v1", title: "Chung kết Nam 62kg", category: "Full fight", youtubeId: "AvdSXJvzz5Y", thumbnailUrl: null, matchLabel: "#12 · Nam 62kg" };

beforeEach(() => {
  addVideoView.mockReset();
});

it("bấm video thì mở player nhúng và cộng đúng một lượt xem, kể cả khi gọi BE lỗi", async () => {
  addVideoView.mockRejectedValue(new Error("mất mạng"));
  render(<EventVideos items={[video]} />);
  expect(screen.queryByTitle(video.title)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Chung kết Nam 62kg/ }));
  expect(screen.getByTitle(video.title).getAttribute("src")).toContain("youtube-nocookie.com/embed/AvdSXJvzz5Y");
  expect(addVideoView).toHaveBeenCalledTimes(1);
  expect(addVideoView).toHaveBeenCalledWith("v1");
  fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
  expect(screen.queryByTitle(video.title)).toBeNull();
});
