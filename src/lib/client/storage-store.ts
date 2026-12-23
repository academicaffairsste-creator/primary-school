"use client";
/**
 * Kho nhỏ đọc/ghi localStorage + sessionStorage, dùng với useSyncExternalStore.
 * Chỉ để lưu phiên đăng nhập giả lập và tuỳ chọn giao diện — KHÔNG lưu dữ liệu học sinh ở đây.
 */
import { useSyncExternalStore } from "react";

const EVENT = "sprout-storage";

function safeGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  return safeGet(window.localStorage, key) ?? safeGet(window.sessionStorage, key);
}

export function writeStorage(key: string, value: string | null, where: "local" | "session" = "local") {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
    if (value !== null) (where === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    /* bộ nhớ bị chặn (ẩn danh) — bỏ qua */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

/** Trả về `undefined` khi chưa hydrate (server/prerender), `null` khi chưa có giá trị. */
export function useStorageValue(key: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => readStorage(key),
    () => undefined,
  );
}
