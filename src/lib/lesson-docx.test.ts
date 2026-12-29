import { describe, expect, it } from "vitest";
import { buildSampleData } from "./db/seed";
import { buildDocx, para, table } from "./docx";
import { lessonDocx, lessonDocxName } from "./lesson-docx";
import { printPages } from "./lesson-plans";

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

describe("xuất Word", () => {
  it("gói đủ các phần và thoát ký tự đặc biệt", () => {
    const out = text(buildDocx([para('a < b & "c"\u0001\nd'), table([1000], [[{ paragraphs: [] }]])]));
    expect(out.slice(0, 2)).toBe("PK");
    for (const name of ["[Content_Types].xml", "_rels/.rels", "word/styles.xml", "word/document.xml"]) expect(out).toContain(name);
    expect(out).toContain("a &lt; b &amp; &quot;c&quot;</w:t><w:br/>");
    expect(out).not.toContain("&quot;\u0001");
    // Ô bảng rỗng vẫn phải có một đoạn, nếu không Word báo file hỏng
    expect(out).toContain(`</w:tcPr>${para("")}</w:tc>`);
  });

  it("giáo án cả tuần: mỗi tiết một trang, đủ bốn mục và tên bài", () => {
    const data = buildSampleData(new Date("2026-12-02T08:00:00"));
    const plan = data.lessonPlans[0];
    const pages = printPages(data.lessonPlans, plan, 0, "week");
    const out = text(lessonDocx(pages, data, { showLines: true, showSign: true }));
    expect(out.match(/<w:pageBreakBefore\/>/g)?.length ?? 0).toBe(pages.length - 1);
    for (const h of ["I. YÊU CẦU CẦN ĐẠT", "II. ĐỒ DÙNG DẠY HỌC", "III. CÁC HOẠT ĐỘNG", "IV. ĐIỀU CHỈNH SAU BÀI DẠY", "Người soạn"]) expect(out).toContain(h);
    expect(out).toContain(plan.title);
  });

  it("tên file không dấu", () => {
    expect(lessonDocxName(16, ["Tiếng Việt", "5A"])).toBe("giao-an-tuan-16-tieng-viet-5a.docx");
    expect(lessonDocxName(3, ["Đạo đức"])).toBe("giao-an-tuan-3-dao-duc.docx");
  });
});
