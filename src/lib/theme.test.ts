import { describe, expect, it } from "vitest";
import { resolveTheme, themeInitScript, THEME_COLOR } from "./theme";

const at = (h: number, m = 0) => new Date(2026, 11, 2, h, m);

describe("resolveTheme — chế độ × giờ", () => {
  it.each([
    ["auto", 5, 59, "dark"],
    ["auto", 6, 0, "light"],
    ["auto", 12, 0, "light"],
    ["auto", 17, 59, "light"],
    ["auto", 18, 0, "dark"],
    ["auto", 23, 30, "dark"],
    ["auto", 0, 0, "dark"],
    ["day", 2, 0, "light"],
    ["day", 20, 0, "light"],
    ["night", 9, 0, "dark"],
    ["night", 15, 0, "dark"],
  ] as const)("%s lúc %i:%i → %s", (mode, h, m, expected) => {
    expect(resolveTheme(mode, at(h, m))).toBe(expected);
  });
});

/** Chạy script <head> với `document`/`localStorage`/`Date` giả để kiểm tra đúng quy tắc. */
function runInit(stored: string | null, hour: number) {
  const attrs: Record<string, string> = {};
  const meta = { content: "", setAttribute(_: string, v: string) { this.content = v; } };
  const doc = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) }, querySelector: () => meta };
  const ls = { getItem: () => stored };
  class FakeDate { getHours() { return hour; } }
  new Function("document", "localStorage", "Date", themeInitScript("sprout.bannerMode"))(doc, ls, FakeDate);
  return { theme: attrs["data-theme"], color: meta.content };
}

describe("themeInitScript (chạy trước khi vẽ)", () => {
  it("tự động: ban đêm → tối, ban ngày → sáng", () => {
    expect(runInit(null, 22).theme).toBe("dark");
    expect(runInit(null, 3).theme).toBe("dark");
    expect(runInit(null, 10).theme).toBe("light");
  });
  it("chọn Đêm/Ngày thắng giờ máy", () => {
    expect(runInit("night", 10).theme).toBe("dark");
    expect(runInit("day", 22).theme).toBe("light");
  });
  it("giá trị lạ coi như tự động; cập nhật theme-color", () => {
    expect(runInit("xyz", 20).theme).toBe("dark");
    expect(runInit("night", 10).color).toBe(THEME_COLOR.dark);
    expect(runInit("day", 10).color).toBe(THEME_COLOR.light);
  });
});
