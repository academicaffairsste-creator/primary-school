"use client";
/**
 * Phiên đăng nhập GIẢ LẬP (US-13): không gửi gì đi đâu, chỉ ghi một dòng vào bộ nhớ trình duyệt.
 * "Ghi nhớ đăng nhập" → localStorage; không ghi nhớ → sessionStorage (đóng trình duyệt là mất).
 * M7 sẽ thay bằng đăng nhập thật.
 */
import { useMemo } from "react";
import { readStorage, useStorageValue, writeStorage } from "./storage-store";

export const SESSION_KEY = "sprout.session";

export interface DemoSession {
  identifier: string;
  loggedInAt: string;
  remember: boolean;
}

export function parseSession(raw: string | null | undefined): DemoSession | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<DemoSession>;
    if (typeof v.identifier === "string" && typeof v.loggedInAt === "string") {
      return { identifier: v.identifier, loggedInAt: v.loggedInAt, remember: Boolean(v.remember) };
    }
  } catch {
    /* hỏng → coi như chưa đăng nhập */
  }
  return null;
}

/** Kiểm tra form đăng nhập giả lập. Trả về câu lỗi hoặc null. */
export function validateLoginInput(identifier: string, password: string): string | null {
  const id = identifier.trim();
  if (!id || !password) return "Cô/thầy nhập email (hoặc mã giáo viên) và mật khẩu giúp nhé.";
  if (id.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) return "Email chưa đúng định dạng. Cô/thầy kiểm tra lại giúp nhé.";
  if (!id.includes("@") && !/^[A-Za-z0-9._-]{3,}$/.test(id)) return "Mã giáo viên gồm ít nhất 3 chữ hoặc số, không dấu cách.";
  return null;
}

export function signIn(identifier: string, remember: boolean, now: Date) {
  const session: DemoSession = { identifier: identifier.trim(), loggedInAt: now.toISOString(), remember };
  writeStorage(SESSION_KEY, JSON.stringify(session), remember ? "local" : "session");
}

/** Tài khoản demo dùng chung cho đăng nhập demo và nút "Vào xem thử". */
export const GUEST_IDENTIFIER = "demo@sprout.vn";

/** "Vào xem thử, không cần tài khoản": cùng cơ chế phiên với đăng nhập demo (không gửi gì đi đâu). */
export function signInAsGuest(now: Date) {
  signIn(GUEST_IDENTIFIER, true, now);
}

export function signOut() {
  writeStorage(SESSION_KEY, null);
}

export function getSession(): DemoSession | null {
  return parseSession(readStorage(SESSION_KEY));
}

/** `undefined` = đang kiểm tra (trước hydrate), `null` = chưa đăng nhập. */
export function useSession(): DemoSession | null | undefined {
  const raw = useStorageValue(SESSION_KEY);
  return useMemo(() => (raw === undefined ? undefined : parseSession(raw)), [raw]);
}
