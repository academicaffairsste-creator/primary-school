"use client";
/** Tuỳ chọn giao diện (không phải dữ liệu học sinh) — lưu localStorage. */
import type { BannerMode, DaypartMode } from "@/lib/daypart";
import { THEME_MODE_KEY } from "@/lib/theme";
import { useStorageValue, writeStorage } from "./storage-store";

export const LOGIN_MODE_KEY = "sprout.loginMode";
export const BANNER_MODE_KEY = THEME_MODE_KEY;
export const SAMPLE_BANNER_KEY = "sprout.sampleBannerHidden"; // sessionStorage: ẩn trong phiên

export function useLoginMode(): DaypartMode {
  const raw = useStorageValue(LOGIN_MODE_KEY);
  return raw === "day" || raw === "night" ? raw : "auto";
}
export function setLoginMode(mode: DaypartMode) {
  writeStorage(LOGIN_MODE_KEY, mode === "auto" ? null : mode);
}

export function useBannerMode(): BannerMode {
  const raw = useStorageValue(BANNER_MODE_KEY);
  return raw === "day" || raw === "night" ? raw : "auto";
}
export function setBannerMode(mode: BannerMode) {
  writeStorage(BANNER_MODE_KEY, mode === "auto" ? null : mode);
}

export function useSampleBannerHidden(): boolean {
  return useStorageValue(SAMPLE_BANNER_KEY) === "1";
}
export function hideSampleBanner() {
  writeStorage(SAMPLE_BANNER_KEY, "1", "session");
}

/** "Che kết quả khi chiếu màn hình": che SĐT, nhận xét, thẻ, cờ, lý do vắng. Lưu trên máy này, nhớ qua lần tải lại. */
export const MASK_KEY = "sprout.maskResults";
export function useMaskResults(): boolean {
  return useStorageValue(MASK_KEY) === "1";
}
export function setMaskResults(on: boolean) {
  writeStorage(MASK_KEY, on ? "1" : null);
}
