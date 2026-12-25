import { beforeEach, describe, expect, it } from "vitest";
import { getSession, GUEST_IDENTIFIER, signInAsGuest, signOut } from "./session";

/** Môi trường node không có window: dựng bộ nhớ giả tối thiểu. */
function fakeStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() };
}
const local = fakeStorage();
const session = fakeStorage();
Object.assign(globalThis, { window: { localStorage: local, sessionStorage: session, dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {} } });

describe("signInAsGuest (Vào xem thử)", () => {
  beforeEach(() => {
    local.clear();
    session.clear();
  });
  it("tạo phiên demo giống đăng nhập demo@sprout.vn", () => {
    const now = new Date(2026, 11, 2, 9, 0);
    signInAsGuest(now);
    const s = getSession();
    expect(s?.identifier).toBe(GUEST_IDENTIFIER);
    expect(GUEST_IDENTIFIER).toBe("demo@sprout.vn");
    expect(s?.loggedInAt).toBe(now.toISOString());
  });
  it("đăng xuất xoá phiên", () => {
    signInAsGuest(new Date());
    signOut();
    expect(getSession()).toBeNull();
  });
});
