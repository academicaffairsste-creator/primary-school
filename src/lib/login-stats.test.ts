import { describe, expect, it } from "vitest";
import { SCHOOL_RULES } from "@/config/school-rules";
import miThuat from "@/data/curriculum/curriculum-mi-thuat-5.json";
import tiengViet from "@/data/curriculum/curriculum-tieng-viet-5.json";
import toan from "@/data/curriculum/curriculum-toan-5.json";
import { buildLoginStats } from "./login-stats";

/** Đếm độc lập trực tiếp từ JSON (không qua lib/curriculum) để đối chiếu. */
const count = (c: { topics: { lessons: unknown[] }[] }) => c.topics.reduce((n, t) => n + t.lessons.length, 0);

describe("Thanh số liệu trang đăng nhập (QĐ 22)", () => {
  const stats = Object.fromEntries(buildLoginStats().map((s) => [s.key, s.value]));

  it("số lấy từ cấu hình và dữ liệu chương trình, không gõ tay", () => {
    expect(stats["si-so"]).toBe(SCHOOL_RULES.maxClassSize);
    expect(stats["toan"]).toBe(count(toan));
    expect(stats["tieng-viet"]).toBe(count(tiengViet));
    expect(stats["mi-thuat"]).toBe(count(miThuat));
  });

  it("khớp số liệu đã chốt: 35 HS/lớp, Toán 75, Tiếng Việt 66, Mĩ thuật 32", () => {
    expect(stats).toEqual({ "si-so": 35, toan: 75, "tieng-viet": 66, "mi-thuat": 32 });
  });
});
