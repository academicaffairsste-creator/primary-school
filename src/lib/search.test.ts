import { describe, expect, it } from "vitest";
import { buildSampleData } from "./db/seed";
import type { AppData } from "./db/types";
import { DROPDOWN_LIMIT, dropdownHits, makeSnippet, matchRanges, nameMatches, normalizeWithMap, queryTokens, searchAll, splitByRanges, textMatches } from "./search";

const NOW = new Date(2026, 11, 2, 9, 15);
const data = (): AppData => buildSampleData(NOW);
const find = (d: AppData, q: string, masked = false) => searchAll(d, q, { masked });

describe("chuẩn hoá và tô sáng", () => {
  it("bỏ dấu, hoa/thường, đ → d; bản đồ vị trí về chữ gốc", () => {
    const n = normalizeWithMap("Đặng Phương Nhi");
    expect(n.norm).toBe("dang phuong nhi");
    expect(n.map).toHaveLength(n.norm.length);
    expect(queryTokens("  NGUYỄN   khang ")).toEqual(["nguyen", "khang"]);
  });
  it("tô sáng phần khớp trên chữ CÓ dấu, kể cả khi chữ gốc là dạng tổ hợp (NFD)", () => {
    const text = "Nguyễn Minh Khang";
    const parts = splitByRanges(text, matchRanges(text, ["khang"]));
    expect(parts).toEqual([{ text: "Nguyễn Minh ", hit: false }, { text: "Khang", hit: true }]);
    const nfd = "Nguye\u0302\u0303n Minh Khang".normalize("NFD");
    const p2 = splitByRanges(nfd, matchRanges(nfd, ["nguyen"]));
    expect(p2[0]).toEqual({ text: nfd.slice(0, nfd.indexOf(" ")), hit: true });
    // khớp "gia khanh" không bị lệch vì dấu
    const t3 = "Hoàng Gia Khánh";
    expect(splitByRanges(t3, matchRanges(t3, ["gia", "khanh"])).filter((x) => x.hit).map((x) => x.text)).toEqual(["Gia", "Khánh"]);
  });
  it("gộp các đoạn chồng nhau", () => {
    expect(matchRanges("khang khang", ["kha", "hang"])).toEqual([{ start: 0, end: 5 }, { start: 6, end: 11 }]);
  });
});

describe("khớp tên", () => {
  it("cụm nằm nguyên trong tên hoặc mọi từ là phần đầu của một từ (không cần đúng thứ tự)", () => {
    const t = (q: string) => queryTokens(q);
    expect(nameMatches("Nguyễn Minh Khang", t("khang"))).toBe(true);
    expect(nameMatches("Nguyễn Minh Khang", t("nguyen khang"))).toBe(true);
    expect(nameMatches("Nguyễn Minh Khang", t("khang nguyen"))).toBe(true);
    expect(nameMatches("Nguyễn Minh Khang", t("minh kha"))).toBe(true);
    expect(nameMatches("Nguyễn Minh Khang", t("guyen"))).toBe(true);
    expect(nameMatches("Nguyễn Minh Khang", t("nguyen al"))).toBe(false);
    expect(nameMatches("Nguyễn Minh Khang", [])).toBe(false);
  });
  it("văn bản dài: mọi từ gõ phải có mặt ở đâu đó", () => {
    expect(textMatches("Bài 26: Hình thang. Diện tích hình thang", queryTokens("dien tich thang"))).toBe(true);
    expect(textMatches("Bài 26: Hình thang", queryTokens("tam giac"))).toBe(false);
  });
});

describe("tìm toàn app trên dữ liệu mẫu", () => {
  it("gõ không dấu ra học sinh có dấu; chuyển đi vẫn tìm được và có nhãn; đang học xếp trước", () => {
    const d = data();
    const r = find(d, "khang");
    expect(r.tooShort).toBe(false);
    const names = r.students.map((h) => h.title);
    expect(names).toContain("Nguyễn Minh Khang");
    expect(names).toContain("Phùng Gia Khang");
    expect(names.indexOf("Nguyễn Minh Khang")).toBeLessThan(names.indexOf("Phùng Gia Khang"));
    const left = r.students.find((h) => h.title === "Phùng Gia Khang")!;
    expect(left.studentLeft).toBe(true);
    expect(left.leftLabel).toMatch(/^Đã chuyển đi \d\d\/\d\d\/\d{4}$/);
    expect(left.sub).toContain("Hồ sơ chỉ xem");
    const active = r.students.find((h) => h.title === "Nguyễn Minh Khang")!;
    expect(active.href).toBe("/lop/5a/hoc-sinh/5a-001");
    expect(active.sub).toBe("Lớp 5A · STT 01 · Mã HS 5A-001 · Tổ 1");
    expect(active.titleRanges.length).toBeGreaterThan(0);
  });

  it("tìm theo mã học sinh", () => {
    const r = find(data(), "5a-001");
    expect(r.students.map((h) => h.id)).toEqual(["5a-001"]);
  });

  it("dưới 2 ký tự: không tìm", () => {
    expect(find(data(), "k").tooShort).toBe(true);
    expect(find(data(), "  ").total).toBe(0);
    expect(find(data(), "k").students).toEqual([]);
  });

  it("không có kết quả → mọi nhóm rỗng, total = 0", () => {
    const r = find(data(), "zzzxyq");
    expect(r.total).toBe(0);
    expect(r.students).toEqual([]);
    expect(r.plans).toEqual([]);
  });

  it("giáo án, học liệu, bài tập khớp theo tên (không dấu) và mở đúng trang", () => {
    const d = data();
    const plan = d.lessonPlans[0];
    const word = plan.title.split(/\s+/).find((w) => w.length > 3) ?? plan.title;
    const rp = find(d, word);
    expect(rp.plans.some((h) => h.id === plan.id && h.href === `/giao-an/${plan.id}`)).toBe(true);

    const rr = find(d, "hinh thang");
    expect(rr.resources.length).toBeGreaterThan(0);
    expect(rr.resources[0].href).toMatch(/^\/hoc-lieu\?tim=/);
    expect(rr.resources[0].group).toBe("resources");

    const ra = find(d, "dien tich hinh thang");
    const as = ra.assignments.find((h) => h.id === "bt-mau-1");
    expect(as?.href).toBe("/bai-tap?cham=bt-mau-1");
    const draft = find(d, "bai doc mo rong");
    expect(draft.assignments[0].href).toBe("/bai-tap");
    expect(draft.assignments[0].statusLabel).toBe("Nháp");
  });

  it("đoạn trích giáo án chỉ từ chữ giáo viên viết; có tô sáng", () => {
    const d = data();
    const plan = d.lessonPlans[0];
    plan.periods[0].objectives = "Học sinh nhận biết hình thang vuông và tính diện tích mảnh vườn.";
    const r = find(d, "manh vuon");
    const hit = r.plans.find((h) => h.id === plan.id)!;
    expect(hit.snippet?.where).toBe("Yêu cầu cần đạt");
    expect(hit.snippet?.text).toContain("mảnh vườn");
    expect(hit.snippet!.ranges.length).toBeGreaterThan(0);
  });
});

describe("an toàn khi chiếu màn hình (Che kết quả)", () => {
  it("không bao giờ khớp nhận xét, thẻ, cờ, lý do vắng, SĐT, kết quả chấm", () => {
    const d = data();
    d.comments[0].text = "Zkqnhanxet bí mật";
    d.students[0].tags = ["Zkqthe"];
    d.students[0].flagReason = "Zkqco bí mật";
    d.students[0].guardian = { name: "Người Giám Hộ Kín", relation: "Mẹ", phone: "0123456789" };
    d.submissions[0].comment = "Zkqcham bí mật";
    d.results[0].subjects.toan = { level: "T", comment: "Zkqketqua bí mật" };
    for (const q of ["zkqnhanxet", "zkqthe", "zkqco", "zkqcham", "zkqketqua", "Giam Ho Kin", "0123456789"]) {
      for (const masked of [false, true]) {
        const r = find(d, q, masked);
        expect(r.total, `${q}/${masked}`).toBe(0);
      }
    }
  });

  it("đang che: không tìm trong phần 'Điều chỉnh sau bài dạy'; không che: tìm được và đoạn trích ghi đúng mục", () => {
    const d = data();
    const plan = d.lessonPlans[0];
    plan.periods[0].reflection = "Em Khôi chưa theo kịp phần cuối, cần hỗ trợ thêm.";
    const open = find(d, "khoi chua theo kip", false).plans.find((h) => h.id === plan.id);
    expect(open?.snippet?.where).toBe("Điều chỉnh sau bài dạy");
    const masked = find(d, "khoi chua theo kip", true).plans.find((h) => h.id === plan.id);
    expect(masked).toBeUndefined();
    expect(JSON.stringify(find(d, "khoi", true))).not.toContain("theo kịp");
  });

  it("kết quả không chứa mức/điểm: đối tượng kết quả chỉ có các trường hành chính", () => {
    const r = find(data(), "khang");
    for (const h of r.students) expect(Object.keys(h).sort()).toEqual(["className", "classId", "group", "href", "id", "leftLabel", "studentLeft", "sub", "title", "titleRanges"].filter((k) => k in h).sort());
  });
});

describe("nhóm, giới hạn, tên gần giống", () => {
  it("dropdown: nhóm theo thứ tự Học sinh → Giáo án → Học liệu → Bài tập, tối đa 8 dòng", () => {
    const d = data();
    const r = find(d, "an");
    const hits = dropdownHits(r);
    expect(hits.length).toBeLessThanOrEqual(DROPDOWN_LIMIT);
    const order = ["students", "plans", "resources", "assignments"];
    const idx = hits.map((h) => order.indexOf(h.group));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(r.totals.students).toBeGreaterThan(8);
  });
  it("giới hạn mỗi nhóm nhưng vẫn báo tổng", () => {
    const r = searchAll(data(), "nguyen", { masked: false, limit: 3 });
    expect(r.students).toHaveLength(3);
    expect(r.totals.students).toBeGreaterThan(3);
  });
  it("tên gần giống chỉ khi ít kết quả, sai 1 ký tự", () => {
    const d = data();
    const r = find(d, "khanng");
    expect(r.students).toEqual([]);
    expect(r.similar.map((h) => h.title)).toEqual(expect.arrayContaining(["Nguyễn Minh Khang"]));
    expect(find(d, "nguyen").similar).toEqual([]);
  });
  it("tìm từ không phải tên (Khoa học) không gợi ý tên gần giống vô nghĩa (QA N-05)", () => {
    const d = data();
    expect(find(d, "khoa hoc").similar).toEqual([]);
    expect(find(d, "khoa").similar.every((h) => /khoa/i.test(h.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "")))).toBe(true);
  });
  it("snippet cắt không giữa từ và thêm dấu …", () => {
    const text = "Một hai ba bốn năm sáu bảy tám chín mười mười-một mười-hai mười-ba mười-bốn mười-lăm mười-sáu mười-bảy cuối";
    const s = makeSnippet("Mục", text, ["muoi-ba"], 20)!;
    expect(s.text.startsWith("…")).toBe(true);
    expect(s.text.endsWith("…")).toBe(true);
    expect(splitByRanges(s.text, s.ranges).find((p) => p.hit)?.text).toBe("mười-ba");
  });
});
