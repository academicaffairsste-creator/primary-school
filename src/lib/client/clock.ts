"use client";
/**
 * Đồng hồ dùng chung (theo phút) cho chế độ ngày/đêm, lời chào, "tiết đang dạy".
 * - Tick đúng đầu mỗi phút (nên đổi cảnh đúng 06:00 / 18:00), và hẹn thêm đúng mốc chuyển kế tiếp.
 * - Kiểm tra lại khi tab được mở lại (visibilitychange) — phòng máy ngủ.
 * - Trước hydrate trả `null` (không đọc đồng hồ khi prerender).
 */
import { useMemo, useSyncExternalStore } from "react";
import { msUntilNextBoundary, resolveDaypart, type BannerMode, type Daypart, type DaypartMode } from "@/lib/daypart";

const listeners = new Set<() => void>();
let minuteTimer: ReturnType<typeof setTimeout> | undefined;
let boundaryTimer: ReturnType<typeof setTimeout> | undefined;
let cachedMinute: number | null = null;

function currentMinute() {
  return Math.floor(Date.now() / 60_000);
}

function emit() {
  const m = currentMinute();
  if (m !== cachedMinute) {
    cachedMinute = m;
    listeners.forEach((l) => l());
  }
}

function schedule() {
  clearTimeout(minuteTimer);
  clearTimeout(boundaryTimer);
  const now = Date.now();
  minuteTimer = setTimeout(() => {
    emit();
    schedule();
  }, 60_000 - (now % 60_000) + 50);
  // Hẹn đúng mốc 06:00/18:00 (dư 50ms cho chắc)
  boundaryTimer = setTimeout(() => {
    emit();
    schedule();
  }, msUntilNextBoundary(new Date(now)) + 50);
}

function onVisible() {
  if (document.visibilityState === "visible") {
    emit();
    schedule();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    cachedMinute = currentMinute();
    schedule();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearTimeout(minuteTimer);
      clearTimeout(boundaryTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    }
  };
}

function getSnapshot() {
  if (cachedMinute === null) cachedMinute = currentMinute();
  return cachedMinute;
}

/** Thời điểm hiện tại (làm tròn theo phút), `null` trước khi hydrate. */
export function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribe, getSnapshot, () => null);
  return useMemo(() => (minute === null ? null : new Date(minute * 60_000)), [minute]);
}

export function useDaypart(mode: DaypartMode | BannerMode): Daypart | null {
  const now = useNow();
  return now ? resolveDaypart(mode, now) : null;
}
