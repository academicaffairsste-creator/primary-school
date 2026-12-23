import { describe, expect, it } from "vitest";
import type { LessonPlanRecord, ResourceRecord } from "./db/types";
import {
  EMPTY_FILTER,
  applyFilter,
  attachedResources,
  buildResource,
  checkFile,
  checkLink,
  countByKind,
  filesUsedBytes,
  findDuplicateLink,
  formatBytes,
  linkServiceOf,
  plansUsing,
  suggestResources,
  toggleResourceInPlan,
  validateResourceForm,
  weeksOf,
  type ResourceForm,
} from "./resources";

const NOW = new Date(2026, 11, 2, 9, 0);

const res = (o: Partial<ResourceRecord> & { id: string }): ResourceRecord => ({
  title: "Học liệu",
  kind: "slide",
  source: "link",
  url: "https://example.com/a",
  subjectId: "toan",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...o,
});

describe("checkLink", () => {
  it("nhận http(s), thêm https:// khi thiếu, nhận ra Google Drive và YouTube", () => {
    expect(checkLink("https://drive.google.com/file/d/abc/view")).toMatchObject({ ok: true, service: "Google Drive", host: "drive.google.com" });
    expect(checkLink("youtu.be/xyz")).toMatchObject({ ok: true, url: "https://youtu.be/xyz", service: "YouTube" });
    expect(checkLink("  http://www.truong.edu.vn/bai  ")).toMatchObject({ ok: true, host: "truong.edu.vn", service: "Trang web" });
    expect(linkServiceOf("docs.google.com")).toBe("Google Drive");
    expect(linkServiceOf("m.youtube.com")).toBe("YouTube");
  });
  it("từ chối javascript:, data:, file:, ftp:, mailto:, khoảng trắng, rỗng, tên đăng nhập trong link", () => {
    for (const bad of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,<b>x</b>", "file:///C:/a.txt", "ftp://x.com/a", "mailto:a@b.com", "https://a b.com", "", "   ", "https://user:pw@x.com/a", "https://localhost/a", "https://x..", "ba ba"]) {
      expect(checkLink(bad), bad).toMatchObject({ ok: false });
    }
  });
});

describe("checkFile", () => {
  const used = (n: number) => [res({ id: "x", source: "file", file: { name: "a.pdf", size: n, mime: "application/pdf" } })];
  it("nhận tệp nhỏ đúng đuôi", () => {
    expect(checkFile({ name: "phieu.pdf", size: 400_000 }, [])).toBeNull();
    expect(checkFile({ name: "Bai.DOCX", size: 1000 }, [])).toBeNull();
  });
  it("từ chối tệp quá 5 MB, tệp chạy được, tệp trống", () => {
    expect(checkFile({ name: "bai-giang.pptx", size: 8.4 * 1024 * 1024 }, [])).toMatch(/vượt mức 5,0 MB/);
    expect(checkFile({ name: "setup.exe", size: 100 }, [])).toMatch(/chưa được hỗ trợ/);
    expect(checkFile({ name: "trang.html", size: 100 }, [])).toMatch(/chưa được hỗ trợ/);
    expect(checkFile({ name: "hinh.svg", size: 100 }, [])).toMatch(/chưa được hỗ trợ/);
    expect(checkFile({ name: "khong-duoi", size: 100 }, [])).toMatch(/chưa được hỗ trợ/);
    expect(checkFile({ name: "a.pdf", size: 0 }, [])).toMatch(/trống/);
  });
  it("tổng 50 MB: tính cả tệp đã có, bỏ tệp đang được thay", () => {
    expect(filesUsedBytes(used(10))).toBe(10);
    expect(filesUsedBytes(used(10), "x")).toBe(0);
    const full = used(49 * 1024 * 1024);
    expect(checkFile({ name: "b.pdf", size: 2 * 1024 * 1024 }, full)).toMatch(/tối đa 50,0 MB/);
    expect(checkFile({ name: "b.pdf", size: 2 * 1024 * 1024 }, full, "x")).toBeNull(); // thay chính tệp đó
  });
  it("định dạng dung lượng", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(420 * 1024)).toBe("420 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5,0 MB");
  });
});

describe("validateResourceForm / buildResource", () => {
  const base: ResourceForm = { title: "Phiếu", kind: "worksheet", source: "link", url: "https://example.com/p", note: "", file: null, subjectId: "toan", week: 13, lessonId: "" };
  it("hợp lệ không báo lỗi", () => {
    expect(validateResourceForm(base)).toEqual({});
  });
  it("báo lỗi từng trường theo nguồn", () => {
    expect(validateResourceForm({ ...base, title: "  " }).title).toBeDefined();
    expect(validateResourceForm({ ...base, title: "x".repeat(121) }).title).toBeDefined();
    expect(validateResourceForm({ ...base, url: "javascript:x" }).url).toBeDefined();
    expect(validateResourceForm({ ...base, kind: "la" }).kind).toBeDefined();
    expect(validateResourceForm({ ...base, week: 36 }).week).toBeDefined();
    expect(validateResourceForm({ ...base, source: "note", note: " " }).note).toBeDefined();
    expect(validateResourceForm({ ...base, source: "note", note: "x".repeat(5001) }).note).toBeDefined();
    expect(validateResourceForm({ ...base, source: "file", file: null }).file).toBeDefined();
    expect(validateResourceForm({ ...base, source: "file", file: { name: "a.pdf", size: 5, mime: "application/pdf" } })).toEqual({});
  });
  it("tạo bản ghi: chuẩn hoá link, không để trường thừa; sửa giữ ngày tạo và cờ mẫu", () => {
    const r = buildResource({ ...base, url: "example.com/p", title: "  Phiếu  " }, NOW, "hl-1");
    expect(r).toMatchObject({ id: "hl-1", title: "Phiếu", url: "https://example.com/p", week: 13, source: "link" });
    expect(r).not.toHaveProperty("note");
    expect(r).not.toHaveProperty("file");
    expect(r).not.toHaveProperty("lessonId");
    const old = res({ id: "hl-1", createdAt: "2026-01-01T00:00:00.000Z", isSample: true });
    const edited = buildResource({ ...base, week: null }, NOW, "hl-1", old);
    expect(edited.createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(edited.isSample).toBe(true);
    expect(edited).not.toHaveProperty("week");
  });
});

describe("lọc và tìm", () => {
  const list = [
    res({ id: "1", title: "Hình thang – nhận biết", kind: "slide", subjectId: "toan", week: 13, updatedAt: "2026-12-03T00:00:00.000Z" }),
    res({ id: "2", title: "Phiếu diện tích hình tam giác", kind: "worksheet", source: "note", note: "Năm câu", subjectId: "toan", week: 12, updatedAt: "2026-12-02T00:00:00.000Z" }),
    res({ id: "3", title: "Dế Mèn phiêu lưu kí", kind: "slide", subjectId: "tieng-viet", week: 13, url: "https://drive.google.com/x", updatedAt: "2026-12-01T00:00:00.000Z" }),
    res({ id: "4", title: "Ảnh tham khảo", kind: "reference", subjectId: "khac", updatedAt: "2026-11-01T00:00:00.000Z" }),
  ];
  it("tìm không phân biệt dấu, theo tên, ghi chú, môn, loại", () => {
    expect(applyFilter(list, { ...EMPTY_FILTER, query: "hinh thang" }).map((r) => r.id)).toEqual(["1"]);
    expect(applyFilter(list, { ...EMPTY_FILTER, query: "NAM CAU" }).map((r) => r.id)).toEqual(["2"]);
    expect(applyFilter(list, { ...EMPTY_FILTER, query: "tieng viet" }).map((r) => r.id)).toEqual(["3"]);
    expect(applyFilter(list, { ...EMPTY_FILTER, query: "phieu bai tap" }).map((r) => r.id)).toEqual(["2"]);
    expect(applyFilter(list, { ...EMPTY_FILTER, query: "drive.google" }).map((r) => r.id)).toEqual(["3"]); // tìm theo tên miền
    expect(applyFilter(list, { ...EMPTY_FILTER, query: "khong co gi" })).toEqual([]);
  });
  it("lọc theo loại, môn, tuần; sắp mới cập nhật trước; đếm theo loại không phụ thuộc bộ lọc loại", () => {
    expect(applyFilter(list, EMPTY_FILTER).map((r) => r.id)).toEqual(["1", "2", "3", "4"]);
    expect(applyFilter(list, { ...EMPTY_FILTER, kind: "slide" }).map((r) => r.id)).toEqual(["1", "3"]);
    expect(applyFilter(list, { ...EMPTY_FILTER, subjectId: "toan", week: 13 }).map((r) => r.id)).toEqual(["1"]);
    expect(applyFilter(list, { ...EMPTY_FILTER, subjectId: "khac" }).map((r) => r.id)).toEqual(["4"]);
    expect(countByKind(list, { ...EMPTY_FILTER, kind: "slide", subjectId: "toan" })).toMatchObject({ "": 2, slide: 1, worksheet: 1, game: 0, reference: 0 });
    expect(weeksOf(list)).toEqual([12, 13]);
  });
});

describe("gắn vào giáo án và gợi ý", () => {
  const plan = (o: Partial<LessonPlanRecord> = {}): Pick<LessonPlanRecord, "subjectId" | "lessonId" | "week" | "resourceIds"> => ({ subjectId: "toan", lessonId: "toan5-b26", week: 13, ...o });
  it("gợi ý: cùng môn, chưa gắn, trùng bài trước trùng tuần; không bịa", () => {
    const list = [
      res({ id: "a", subjectId: "toan", week: 13 }),
      res({ id: "b", subjectId: "toan", lessonId: "toan5-b26", week: 5 }),
      res({ id: "c", subjectId: "tieng-viet", week: 13 }),
      res({ id: "d", subjectId: "toan", week: 2 }),
      res({ id: "e", subjectId: "toan", week: 13 }),
    ];
    expect(suggestResources(list, plan()).map((r) => r.id)).toEqual(["b", "a", "e"]);
    expect(suggestResources(list, plan({ resourceIds: ["b"] })).map((r) => r.id)).toEqual(["a", "e"]);
    expect(suggestResources([], plan())).toEqual([]);
    expect(suggestResources(list, plan(), 1)).toHaveLength(1);
  });
  it("gắn/bỏ không trùng, giữ thứ tự; bỏ hết thì bỏ trường", () => {
    let p: Pick<LessonPlanRecord, "resourceIds"> = {};
    p = toggleResourceInPlan(p, "a", true);
    p = toggleResourceInPlan(p, "b", true);
    p = toggleResourceInPlan(p, "a", true);
    expect(p.resourceIds).toEqual(["a", "b"]);
    p = toggleResourceInPlan(p, "a", false);
    expect(p.resourceIds).toEqual(["b"]);
    p = toggleResourceInPlan(p, "b", false);
    expect(p.resourceIds).toBeUndefined();
  });
  it("danh sách đã gắn bỏ qua học liệu không còn; đếm số giáo án đang dùng; phát hiện link trùng", () => {
    const list = [res({ id: "a", url: "https://example.com/a" }), res({ id: "b", url: "https://example.com/b" })];
    expect(attachedResources(list, { resourceIds: ["b", "zzz", "a"] }).map((r) => r.id)).toEqual(["b", "a"]);
    expect(plansUsing([{ resourceIds: ["a"] }, { resourceIds: ["a", "b"] }, {}], "a")).toBe(2);
    expect(findDuplicateLink(list, "example.com/a")?.id).toBe("a");
    expect(findDuplicateLink(list, "example.com/a", "a")).toBeUndefined();
    expect(findDuplicateLink(list, "javascript:x")).toBeUndefined();
  });
});
