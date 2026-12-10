"use client";

import { useEffect, useRef } from "react";
import { mainRemaining, type LiveState } from "./model";
import { nowMs } from "./socket";

// Âm báo của bàn và Tablet (màn chiếu không phát), cùng cơ chế Web Audio của MMA (useMatchSounds, useTimerCues):
// một AudioContext được mở khóa bằng cú chạm/phím đầu tiên, file decode sẵn thành AudioBuffer nên phát tức thì,
// kể cả khi cue đến từ socket mà không có cú chạm nào gần đó (HTMLAudio bị iOS chặn trong trường hợp này).

const SOURCES = {
  bell: "/sounds/boxing-bell.wav",
  warn10: "/sounds/10sCuoi.wav",
  takedownEnd: "/sounds/het20s.wav",
} as const;
type SoundKey = keyof typeof SOURCES;

// Chuông bắt đầu và chuông hết hiệp dùng chung một file; hai trigger cùng lúc (StrictMode, hai tab) không kêu đôi.
const DEDUP_MS = 1500;
// Bù độ trễ loa Bluetooth: cue 10 giây bắn sớm 0,1 giây (như MMA).
const WARN_10S_AT = 10 + 0.1;
// Dung sai trễ broadcast và lệch đồng hồ khi xét "đã chạm mốc hết giờ".
const DEADLINE_SLACK_MS = 250;

let ctx: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();
const lastPlayedAt: Partial<Record<SoundKey, number>> = {};
let started = false;

// Trình duyệt hỗ trợ của dự án đều có AudioContext chuẩn; tạo một lần dùng chung cả tab.
function audioContext() {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

// Mở khóa bằng mọi cú chạm/phím (listener sống mãi vì iOS có thể đưa context về "interrupted" khi khóa màn hình);
// phát một buffer 1 mẫu câm ngay trong cử chỉ để Safari cũ chịu mở.
function unlock() {
  const c = audioContext();
  if (!c || c.state === "running") return;
  void c.resume().catch(() => undefined);
  const node = c.createBufferSource();
  node.buffer = c.createBuffer(1, 1, 22050);
  node.connect(c.destination);
  node.start();
}

// Cài listener mở khóa và tải sẵn mọi file một lần cho cả tab; lỗi tải chỉ cảnh báo vì thiếu âm không chặn trận.
function setup() {
  if (started) return;
  started = true;
  const c = audioContext();
  if (!c) return;
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && void c.resume().catch(() => undefined));
  for (const src of new Set(Object.values(SOURCES)))
    fetch(src)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data) => c.decodeAudioData(data))
      .then((buf) => void buffers.set(src, buf))
      .catch((err) => console.warn(`Không tải được âm báo ${src}`, err));
}

/**
 * Phát một âm; bỏ qua nếu cùng âm vừa kêu trong 1,5 giây, file chưa tải xong, hoặc âm thanh chưa được mở khóa (tab mới
 * tải lại chưa ai chạm): không xếp hàng cue quá hạn để rồi phát dồn ở cú chạm sau.
 */
function play(key: SoundKey) {
  const c = audioContext();
  const buf = buffers.get(SOURCES[key]);
  const now = Date.now();
  if (!c || c.state !== "running" || !buf || now - (lastPlayedAt[key] ?? 0) < DEDUP_MS) return;
  lastPlayedAt[key] = now;
  const node = c.createBufferSource();
  node.buffer = buf;
  node.connect(c.destination);
  node.start();
}

/** Chuông bắt đầu hiệp: gọi sau khi venue nhận lệnh bắt đầu từ IDLE (cú bấm đã mở khóa âm thanh). */
export const playBell = () => play("bell");

/**
 * Âm báo theo mốc thời gian của bàn và Tablet:
 * - đồng hồ chính còn 10 giây: ba tiếng gõ, một lần mỗi lượt chạy;
 * - hết hiệp tự nhiên (đồng hồ sang STOPPED, hoặc sang hiệp kế ở hiệp chính chưa cuối): chuông. Bấm tạm dừng, kể cả
 *   khi còn dưới một giây, thì im;
 * - takedown hết 20 giây (venue tự đặt lại về đủ 20 giây khi đã chạm mốc): het20s. Bấm `stop` (popup đứng số) hay
 *   `close` trước mốc thì im.
 * Mọi mốc gắn với trận: đổi trận (sang trận kế, nối lại sau khi máy khác đã chuyển trận) chỉ đặt lại, không kêu.
 * Nghỉ và y tế không có âm. Mốc hết giờ tính từ `t0 + rem` do venue gửi nên không phụ thuộc nhịp vẽ lại.
 */
export function useTimerCues(l: LiveState, now: number) {
  useEffect(setup, []);

  const mainRun = useRef<{ matchId: string | null; round: number } | null>(null);
  const prevRem = useRef<number | null>(null);
  const warned = useRef(false);
  const running = l.status === "RUNNING" && l.t0 !== null;
  const timerRound = l.timerRound ?? l.round;
  const rem = mainRemaining(l, now);
  useEffect(() => {
    if (running) {
      mainRun.current = { matchId: l.matchId, round: timerRound };
      const prev = prevRem.current;
      prevRem.current = rem;
      if (prev !== null && prev > WARN_10S_AT && rem <= WARN_10S_AT && !warned.current) {
        warned.current = true;
        play("warn10");
      }
      return;
    }
    warned.current = false;
    prevRem.current = null;
    const run = mainRun.current;
    mainRun.current = null;
    if (!run || run.matchId !== l.matchId) return;
    if (l.status === "STOPPED" || timerRound > run.round) play("bell");
  }, [running, rem, timerRound, l.status, l.matchId]);

  const takedownRun = useRef<{ matchId: string | null; deadline: number } | null>(null);
  const tdOn = l.td.on && l.td.t0 !== null;
  const tdReset = !l.td.on && l.td.rem >= l.td.base;
  useEffect(() => {
    if (tdOn) {
      takedownRun.current = { matchId: l.matchId, deadline: l.td.t0! + l.td.rem * 1000 };
      return;
    }
    const run = takedownRun.current;
    takedownRun.current = null;
    if (!run || run.matchId !== l.matchId || !tdReset) return;
    if (nowMs() >= run.deadline - DEADLINE_SLACK_MS) play("takedownEnd");
  }, [tdOn, tdReset, l.td.t0, l.td.rem, l.matchId]);
}
