/**
 * Sinh dữ liệu mẫu HƯ CẤU (lớp 5A 35 HS + 5B, 5C GV dạy Khoa học).
 * Hàm thuần: cùng `now` → cùng dữ liệu (PRNG cố định), để test và demo ổn định.
 */
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { SCHOOL_RULES } from "@/config/school-rules";
import { lessonsForWeek } from "@/lib/curriculum";
import { indexResults } from "@/lib/assessment";
import { applyHandoverPatch, newSheet, prefillFor } from "@/lib/handover";
import { NAME_POOL, STUDENTS_5A } from "@/data/sample/students-5a";
import { addDays, isWeekend, parseISODate, schoolWeekNumber, toISODate } from "@/lib/date";
import { buildSamplePlans } from "@/lib/lesson-plans";
import { OTHER_SUBJECT_ID } from "@/lib/schedule";
import {
  SCHEMA_VERSION,
  type AppData,
  type AssignmentRecord,
  type AttendanceMark,
  type AttendanceRecord,
  type ClassRecord,
  type CommentRecord,
  type ExemptionRecord,
  type HandoverRecord,
  type HomeroomNoteRecord,
  type HomeworkLevelCode,
  type LessonPlanRecord,
  type ResourceRecord,
  type ResultRecord,
  type SubjectResult,
  type ScheduleSlot,
  type SettingsRecord,
  type StudentRecord,
  type SubmissionRecord,
  type TeacherRecord,
} from "./types";

export const DEFAULT_SETTINGS: SettingsRecord = {
  key: "settings",
  schoolYear: "2026-2027",
  semester: 1,
  week1Start: "2026-09-07",
  periodTimes: ["07:30", "08:10", "09:00", "09:40", "14:00", "14:40", "15:20"],
  periodMinutes: 35,
  concernAbsenceThreshold: 3,
  maxClassSize: SCHOOL_RULES.maxClassSize,
};

export const DEFAULT_TEACHER: TeacherRecord = {
  id: "me",
  honorific: "Cô",
  displayName: "Lan Anh",
  fullName: "Trần Lan Anh",
  email: "demo@sprout.vn",
  homeroomClassId: "5a",
};

/** mulberry32 — PRNG nhỏ, có seed. */
export function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad3 = (n: number) => String(n).padStart(3, "0");
/** Số giả, đầu số 0123 đã ngừng dùng → không trùng số thật. */
const fakePhone = (classIdx: number, n: number) => `0123${classIdx}${pad3(n)}${String((n * 37) % 100).padStart(2, "0")}`;

function buildClasses(): ClassRecord[] {
  return [
    { id: "5a", name: "5A", grade: 5, schoolYear: "2026-2027", role: "homeroom", room: "Phòng 201", isSample: true },
    { id: "5b", name: "5B", grade: 5, schoolYear: "2026-2027", role: "subject", subjectId: "khoa-hoc", room: "Phòng 203", isSample: true },
    { id: "5c", name: "5C", grade: 5, schoolYear: "2026-2027", role: "subject", subjectId: "khoa-hoc", room: "Phòng 204", isSample: true },
  ];
}

function buildStudents5A(): StudentRecord[] {
  return STUDENTS_5A.map((s, i) => {
    const order = i + 1;
    const month = (i % 12) + 1;
    const day = ((i * 7) % 28) + 1;
    const phone = fakePhone(1, order);
    return {
      id: `5a-${pad3(order)}`,
      classId: "5a",
      code: `5A-${pad3(order)}`,
      order,
      familyName: s.familyName,
      middleName: s.middleName,
      givenName: s.givenName,
      dob: `2015-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      gender: s.gender,
      group: Math.floor(i / 9) + 1,
      tags: s.tags ?? [],
      flagged: s.flagged ?? false,
      flagReason: s.flagReason,
      guardian: { ...s.guardian, phone, zalo: phone },
      isSample: true,
      // Đặng Phương Nhi (STT 35) chuyển đến giữa năm
      ...(order === 35 ? { joinedAt: "2026-10-05", transferredIn: true, fromSchool: "Trường Tiểu học Sao Mai" } : {}),
    };
  });
}

/** Em đã chuyển đi trong năm (hư cấu): minh hoạ bộ lọc "Đã chuyển đi", không tính sĩ số. */
function buildLeftStudent5A(): StudentRecord {
  return {
    id: "5a-036",
    classId: "5a",
    code: "5A-036",
    order: 36,
    familyName: "Phùng",
    middleName: "Gia",
    givenName: "Khang",
    dob: "2015-06-15",
    gender: "nam",
    group: 4,
    tags: [],
    flagged: false,
    guardian: { name: "Phùng Thị Lan", relation: "Mẹ", phone: fakePhone(1, 36), zalo: fakePhone(1, 36) },
    isSample: true,
    leftAt: "2026-10-02",
    toSchool: "Trường Tiểu học Ánh Dương",
  };
}

function buildGeneratedStudents(classId: string, className: string, count: number, classIdx: number, rng: () => number): StudentRecord[] {
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  const list: StudentRecord[] = [];
  for (let i = 0; i < count; i++) {
    const male = rng() < 0.5;
    const familyName = pick(NAME_POOL.family);
    const order = i + 1;
    const phone = fakePhone(classIdx, order);
    const motherFamily = pick(NAME_POOL.family);
    list.push({
      id: `${classId}-${pad3(order)}`,
      classId,
      code: `${className}-${pad3(order)}`,
      order,
      familyName,
      middleName: pick(male ? NAME_POOL.middleMale : NAME_POOL.middleFemale),
      givenName: pick(male ? NAME_POOL.givenMale : NAME_POOL.givenFemale),
      dob: `2015-${String((i % 12) + 1).padStart(2, "0")}-${String(((i * 5) % 28) + 1).padStart(2, "0")}`,
      gender: male ? "nam" : "nu",
      group: Math.floor(i / Math.ceil(count / 4)) + 1,
      tags: [],
      flagged: false,
      guardian:
        rng() < 0.7
          ? { name: `${motherFamily} ${pick(NAME_POOL.guardianFemale)}`, relation: "Mẹ", phone, zalo: phone }
          : { name: `${familyName} ${pick(NAME_POOL.guardianMale)}`, relation: "Bố", phone, zalo: phone },
      isSample: true,
    });
  }
  return list;
}

/** Thời khoá biểu của GV (lớp chủ nhiệm 5A + Khoa học ở 5B, 5C). Thứ Tư khớp ví dụ trong design. */
function buildSchedule(): ScheduleSlot[] {
  const rows: [number, number, string, string, string?][] = [
    // [thứ, tiết, lớp, môn, ghi chú]
    [1, 1, "5a", "hdtn", "Chào cờ"],
    [1, 2, "5a", "tieng-viet"],
    [1, 3, "5a", "toan"],
    [1, 4, "5a", "tieng-viet"],
    [1, 5, "5b", "khoa-hoc"],
    [1, 6, "5a", "dao-duc"],
    [2, 1, "5a", "toan"],
    [2, 2, "5a", "tieng-viet"],
    [2, 3, "5a", "khoa-hoc"],
    [2, 5, "5a", "ls-dl"],
    [2, 6, "5c", "khoa-hoc"],
    [3, 1, "5a", "toan"],
    [3, 2, "5a", "tieng-viet"],
    [3, 3, "5b", "khoa-hoc"],
    [3, 4, "5a", "hdtn", "Sinh hoạt lớp"],
    [3, 5, "5a", "mi-thuat"],
    [4, 1, "5a", "tieng-viet"],
    [4, 2, "5a", "toan"],
    [4, 3, "5a", "tieng-viet"],
    [4, 4, "5c", "khoa-hoc"],
    [4, 5, "5a", "ls-dl"],
    [4, 6, "5a", "khoa-hoc"],
    [5, 1, "5a", "toan"],
    [5, 2, "5a", "tieng-viet"],
    [5, 3, "5b", "khoa-hoc"],
    [5, 5, "5c", "khoa-hoc"],
    [5, 6, "5a", "hdtn", "Sinh hoạt lớp"],
  ];
  // Họp tổ chuyên môn: việc không thuộc lớp nào, lặp hằng tuần
  const meeting: ScheduleSlot = { id: "viec-t5-p7", weekday: 5, period: 7, subjectId: OTHER_SUBJECT_ID, room: "Phòng họp", note: "Họp tổ chuyên môn", fromWeek: 1, isSample: true };
  const rooms: Record<string, string> = { "5a": "Phòng 201", "5b": "Phòng 203", "5c": "Phòng 204" };
  const slots: ScheduleSlot[] = rows.map(([weekday, period, classId, subjectId, note]) => ({
    id: `${classId}-t${weekday}-p${period}`,
    classId,
    weekday,
    period,
    subjectId,
    room: rooms[classId],
    ...(note ? { note } : {}),
    fromWeek: 1,
    isSample: true,
  }));
  return [...slots, meeting];
}

/**
 * Điểm danh mẫu cho 5A từ tuần 1 tới hôm nay.
 * - Tháng trước: rải rác 0–2 em vắng mỗi ngày.
 * - Phạm Đức Anh (5a-004) vắng 3 ngày học gần nhất (P, P, K) + hôm nay (K). Em này cũng được GV gắn cờ,
 *   nên luôn nằm trong "Cần quan tâm"; lý do "Vắng ≥ 3 buổi trong tháng" hiện khi các ngày vắng rơi vào cùng tháng.
 * - Tháng hiện tại: các em khác vắng tối đa 1 buổi (để không vượt ngưỡng ngoài ý muốn).
 * - Hôm nay (ngày thường, sau 07:32): đã điểm danh 33/35 có mặt (1 có phép, 1 không phép, 1 đi muộn tính là có mặt).
 */
function buildAttendance(students: StudentRecord[], settings: SettingsRecord, now: Date, rng: () => number): AttendanceRecord[] {
  const result: AttendanceRecord[] = [];
  const today = toISODate(now);
  const monthKey = today.slice(0, 7);
  const ids = students.map((s) => s.id);
  const joinedAt = new Map(students.filter((s) => s.joinedAt).map((s) => [s.id, s.joinedAt as string]));
  const others = ids.filter((id) => id !== "5a-004" && id !== "5a-003");
  const monthCount = new Map<string, number>();

  const schoolDays: Date[] = [];
  for (let d = parseISODate(settings.week1Start); toISODate(d) < today; d = addDays(d, 1)) {
    if (!isWeekend(d)) schoolDays.push(d);
  }
  const ducAnhDays = schoolDays.slice(-3).map(toISODate);

  for (const d of schoolDays) {
    const iso = toISODate(d);
    const records: Record<string, AttendanceMark> = {};
    const reasons: Record<string, string> = {};
    if (iso.slice(0, 7) === monthKey) {
      if (rng() < 0.35) {
        const id = others[Math.floor(rng() * others.length)];
        if ((monthCount.get(id) ?? 0) < 1) {
          records[id] = "P";
          reasons[id] = "Việc gia đình";
          monthCount.set(id, 1);
        }
      }
    } else {
      const n = Math.floor(rng() * 3);
      for (let k = 0; k < n; k++) {
        const id = ids[Math.floor(rng() * ids.length)];
        records[id] = rng() < 0.8 ? "P" : "K";
        if (records[id] === "P") reasons[id] = rng() < 0.6 ? "Ốm" : "Việc gia đình";
      }
    }
    // Em chuyển đến giữa năm: không có điểm danh trước ngày vào lớp
    for (const id of Object.keys(records)) {
      const j = joinedAt.get(id);
      if (j && iso < j) {
        delete records[id];
        delete reasons[id];
      }
    }
    // Vài ngày cố định để hồ sơ Nguyễn Minh Khang có đủ trạng thái (15/10 vắng có phép, 19/11 đi muộn)
    if (iso === "2026-10-15") {
      records["5a-001"] = "P";
      reasons["5a-001"] = "Ốm";
    } else if (iso === "2026-11-19") {
      records["5a-001"] = "M";
    } else if (iso.slice(0, 7) !== monthKey) {
      delete records["5a-001"]; // tránh ngày vắng ngẫu nhiên lệch với hồ sơ mẫu
      delete reasons["5a-001"];
    }
    const k = ducAnhDays.indexOf(iso);
    if (k >= 0) {
      records["5a-004"] = k === 2 ? "K" : "P";
      if (k < 2) reasons["5a-004"] = "Ốm";
      else delete reasons["5a-004"];
    } else if (records["5a-004"] && iso.slice(0, 7) === monthKey) {
      delete records["5a-004"];
      delete reasons["5a-004"];
    }
    if (iso === toISODate(schoolDays[schoolDays.length - 1])) {
      // Ngày học liền trước hôm nay: Huỳnh Bảo Châu vắng có phép
      records["5a-017"] = "P";
      reasons["5a-017"] = "Việc gia đình";
    }
    const saved = new Date(d.getTime());
    saved.setHours(7, 20 + Math.floor(rng() * 15), 0, 0);
    result.push({ id: `5a_${iso}`, classId: "5a", date: iso, records, reasons, savedAt: saved.toISOString(), isSample: true });
  }

  const takenAt = new Date(now.getTime());
  takenAt.setHours(7, 32, 0, 0);
  if (!isWeekend(now) && now.getTime() >= takenAt.getTime()) {
    result.push({
      id: `5a_${today}`,
      classId: "5a",
      date: today,
      records: { "5a-003": "P", "5a-004": "K", "5a-022": "M" },
      reasons: { "5a-003": "Ốm" },
      savedAt: takenAt.toISOString(),
      isSample: true,
    });
  }
  return result;
}

function buildComments(now: Date): CommentRecord[] {
  const day = (n: number) => toISODate(addDays(now, -n));
  const items: [string, number, string][] = [
    ["5a-001", 4, "Hoàn thành tốt phiếu Toán, giải toán có lời văn nhanh và trình bày gọn."],
    ["5a-001", 18, "Đọc còn chậm ở bài dài, cần luyện đọc thêm 10 phút mỗi tối."],
    ["5a-001", 30, "Tích cực giúp bạn cùng nhóm làm thí nghiệm Khoa học."],
    ["5a-004", 2, "Em nghỉ ốm mấy hôm, đã nhắn hỏi thăm phụ huynh và gửi bài để em ôn ở nhà."],
    ["5a-004", 9, "Cần ôn lại phép chia số thập phân."],
    ["5a-012", 6, "Còn nhầm khi đặt tính, cô hướng dẫn thêm giờ ra chơi."],
    ["5a-025", 5, "Em đã mạnh dạn phát biểu một lần trong giờ Tiếng Việt."],
  ];
  return items.map(([studentId, ago, text], i) => ({
    id: `c-${studentId}-${i + 1}`,
    studentId,
    date: day(ago),
    text,
    createdAt: addDays(now, -ago).toISOString(),
    isSample: true,
  }));
}

/** Ghi chép chủ nhiệm mẫu của 5A (tương đối so với hôm nay, giống mockup). */
function buildHomeroomNotes(now: Date): HomeroomNoteRecord[] {
  const day = (n: number) => toISODate(addDays(now, -n));
  const items: [number | string, HomeroomNoteRecord["kind"], string | undefined, string][] = [
    [10, "other", undefined, "Lớp làm thiệp tri ân thầy cô ngày Nhà giáo Việt Nam."],
    [25, "incident", "5a-004", "Trao đổi riêng với phụ huynh em Phạm Đức Anh về việc hay quên bài."],
    ["2026-10-05", "other", undefined, "Tiếp nhận em Đặng Phương Nhi chuyển đến; phân vào Tổ 4."],
    [75, "meeting", undefined, "Họp phụ huynh đầu năm; bầu Ban đại diện cha mẹ học sinh lớp."],
  ];
  return items.map(([ago, kind, studentId, text], i) => ({
    id: `hn-mau-${i + 1}`,
    classId: "5a",
    // Ghi chép gắn với một sự kiện cố định (em Nhi vào lớp 05/10) dùng ngày tuyệt đối để luôn khớp hồ sơ em.
    date: typeof ago === "string" ? ago : day(ago),
    kind,
    studentId,
    text,
    createdAt: typeof ago === "string" ? new Date(`${ago}T09:00:00`).toISOString() : addDays(now, -ago).toISOString(),
    isSample: true,
  }));
}

const SAMPLE_COMMENTS: Record<string, string[]> = {
  toan: ["Giải toán có lời văn nhanh.", "Trình bày đẹp.", "Cần ôn thêm phân số.", "Tính nhẩm tốt.", "Cần cẩn thận hơn khi đặt tính."],
  "tieng-viet": ["Đọc diễn cảm.", "Viết đoạn văn mạch lạc.", "Cần chú ý lỗi chính tả."],
};

/**
 * Kết quả mẫu HƯ CẤU: giữa HK1 cho 5A (mọi môn có mức; Toán, Tiếng Việt có điểm), phẩm chất, năng lực, một em "Miễn" Ngoại ngữ 1.
 * Cố ý để vài ô trống (Toán: 1 em thiếu mức + điểm, 1 em thiếu điểm) để minh hoạ "Việc cần bổ sung". Không xếp hạng.
 * Cuối HK1 chưa có gì (kỳ chưa đến). Dùng PRNG riêng nên không làm đổi dữ liệu mẫu khác.
 */
function buildResultsAndExemptions(students: StudentRecord[], now: Date): { results: ResultRecord[]; exemptions: ExemptionRecord[] } {
  const config = ACTIVE_ASSESSMENT_CONFIG;
  const rng = createRng(20261223);
  const iso = now.toISOString();
  const results: ResultRecord[] = [];
  const exemptions: ExemptionRecord[] = [];
  const pickLevel = () => {
    const r = rng();
    return r < 0.4 ? "T" : r < 0.96 ? "H" : "C";
  };
  const scoreFor = (level: string) => {
    const r = rng();
    return level === "T" ? 9 + Math.floor(r * 2) : level === "H" ? 6 + Math.floor(r * 3) : 3 + Math.floor(r * 2);
  };
  const pickQuality = () => {
    const r = rng();
    return r < 0.5 ? "T" : r < 0.985 ? "Đ" : "C";
  };
  for (const classId of ["5a", "5b", "5c"]) {
    const list = students.filter((s) => s.classId === classId && !s.leftAt).sort((a, b) => a.order - b.order);
    const homeroom = classId === "5a";
    const subjects = homeroom ? config.subjects : config.subjects.filter((s) => s.id === "khoa-hoc");
    for (const st of list) {
      const rec: ResultRecord = { id: `${st.id}_gk1`, classId, studentId: st.id, periodId: "gk1", subjects: {}, qualities: {}, competencies: {}, updatedAt: iso, isSample: true };
      for (const sub of subjects) {
        if (homeroom && st.order === 9 && sub.id === "ngoai-ngu-1") continue; // em được miễn
        const res: SubjectResult = {};
        const level = pickLevel();
        const hasTest = sub.tests.includes("gk1");
        const missingBoth = homeroom && sub.id === "toan" && st.order === 5;
        const missingScore = homeroom && sub.id === "toan" && st.order === 17;
        if (!missingBoth) res.level = level;
        if (hasTest && !missingBoth && !missingScore) res.score = scoreFor(level);
        const notes = SAMPLE_COMMENTS[sub.id];
        if (notes && (st.order + (sub.id === "toan" ? 0 : 2)) % 5 === 0 && res.level !== undefined) res.comment = notes[st.order % notes.length];
        if (Object.keys(res).length > 0) rec.subjects[sub.id] = res;
      }
      if (homeroom) {
        config.qualities.items.forEach((item) => {
          if (st.order === 4 && item === "Trách nhiệm") return; // thiếu 1 ô
          rec.qualities[item] = pickQuality();
        });
        for (const g of config.competencyGroups) {
          for (const item of g.items) {
            if (st.order === 12 && item === "Công nghệ") continue;
            rec.competencies[item] = pickQuality();
          }
        }
      }
      results.push(rec);
    }
  }
  const exempt = students.find((s) => s.classId === "5a" && s.order === 9);
  if (exempt) {
    exemptions.push({ id: `${exempt.id}_ngoai-ngu-1`, classId: "5a", studentId: exempt.id, subjectId: "ngoai-ngu-1", note: "Theo kế hoạch giáo dục cá nhân", createdAt: iso, isSample: true });
  }
  return { results, exemptions };
}

/**
 * Thư viện học liệu + bài tập MẪU HƯ CẤU (tên minh hoạ, không chép SGK). Link mẫu trỏ tới example.com (tên miền dành riêng, không có nội dung).
 * Phiếu bài tập mẫu dạng ghi chú (không có tệp thật). Một vài học liệu gắn vào giáo án Toán của tuần này.
 */
function buildResourcesAndHomework(now: Date, week: number, students: StudentRecord[], plans: LessonPlanRecord[]): { resources: ResourceRecord[]; assignments: AssignmentRecord[]; submissions: SubmissionRecord[]; plans: LessonPlanRecord[] } {
  const w = week > 0 ? Math.min(week, 35) : 1;
  const iso = now.toISOString();
  const day = (n: number) => toISODate(addDays(now, -n));
  const ago = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
  const toanLesson = lessonsForWeek("toan", w)[0]?.id;
  const tvLesson = lessonsForWeek("tieng-viet", w)[0]?.id;
  const link = (n: string) => `https://example.com/hoc-lieu-mau/${n}`;
  type R = Omit<ResourceRecord, "createdAt" | "updatedAt" | "isSample">;
  const list: [R, number][] = [
    [{ id: "hl-mau-1", title: "Hình thang – nhận biết và tính diện tích", kind: "slide", source: "link", url: link("slide-hinh-thang"), subjectId: "toan", week: w, lessonId: toanLesson }, 120],
    [{ id: "hl-mau-2", title: "Phiếu luyện tập diện tích hình thang", kind: "worksheet", source: "note", note: "Phiếu 8 câu (ví dụ do giáo viên tự soạn): 4 câu nhận biết hình thang, 4 câu tính diện tích. Cho làm cá nhân 15 phút, đổi vở chữa chéo.", subjectId: "toan", week: w, lessonId: toanLesson }, 100],
    [{ id: "hl-mau-3", title: "Ai nhanh – Ai đúng: nhận dạng hình", kind: "game", source: "link", url: link("tro-choi-nhan-dang-hinh"), subjectId: "toan", week: w }, 90],
    [{ id: "hl-mau-4", title: "Giới thiệu sách Dế Mèn phiêu lưu kí", kind: "slide", source: "link", url: link("slide-de-men"), subjectId: "tieng-viet", week: w, lessonId: tvLesson }, 80],
    [{ id: "hl-mau-5", title: "Phiếu luyện tập về dấu gạch ngang", kind: "worksheet", source: "note", note: "Phiếu 6 câu (ví dụ): đặt dấu gạch ngang vào đoạn hội thoại, nêu tác dụng. Làm theo cặp 10 phút.", subjectId: "tieng-viet", week: w }, 70],
    [{ id: "hl-mau-6", title: "Hình ảnh hoạt động ở trường (tham khảo)", kind: "reference", source: "link", url: link("hinh-anh-hoat-dong"), subjectId: "mi-thuat", week: w }, 60],
    [{ id: "hl-mau-7", title: "Slide Khoa học (mẫu): Vật chất và năng lượng", kind: "slide", source: "link", url: link("slide-khoa-hoc"), subjectId: "khoa-hoc", week: Math.max(1, w - 1) }, 50],
    [{ id: "hl-mau-8", title: "Phiếu diện tích hình tam giác", kind: "worksheet", source: "note", note: "Phiếu ví dụ: 5 bài tính diện tích hình tam giác từ độ dài đáy và chiều cao cho trước.", subjectId: "toan", week: Math.max(1, w - 1) }, 40],
  ];
  const resources: ResourceRecord[] = list.map(([r, h]) => {
    const rec: ResourceRecord = { ...r, createdAt: ago(h), updatedAt: ago(h), isSample: true };
    if (rec.week === undefined) delete rec.week;
    if (!rec.lessonId) delete rec.lessonId;
    return rec;
  });

  // Gắn 2 học liệu Toán vào giáo án Toán của tuần này (nếu có)
  const toanPlan = plans.find((p) => p.classId === "5a" && p.subjectId === "toan" && p.week === w);
  const nextPlans = plans.map((p) => (toanPlan && p.id === toanPlan.id ? { ...p, resourceIds: ["hl-mau-1", "hl-mau-2"] } : p));
  const tvPlan = plans.find((p) => p.classId === "5a" && p.subjectId === "tieng-viet" && p.week === w);

  const mk = (a: Omit<AssignmentRecord, "createdAt" | "updatedAt" | "isSample">, h: number): AssignmentRecord => {
    const rec: AssignmentRecord = { ...a, createdAt: ago(h), updatedAt: ago(h), isSample: true };
    for (const k of ["lessonPlanId", "lessonTitle", "resourceId", "doneAt", "collectedAt", "description"] as const) if (rec[k] === undefined) delete rec[k];
    return rec;
  };
  const assignments: AssignmentRecord[] = [
    mk({ id: "bt-mau-1", classId: "5a", title: "Phiếu luyện tập diện tích hình thang", subjectId: "toan", status: "assigned", assignedAt: day(3), dueDate: day(1), lessonPlanId: toanPlan?.id, lessonTitle: toanPlan?.title, resourceId: "hl-mau-2", description: "Làm vào vở bài tập, nộp lại đầu giờ." }, 72),
    mk({ id: "bt-mau-2", classId: "5a", title: "Viết đoạn văn về một câu chuyện em thích", subjectId: "tieng-viet", status: "assigned", assignedAt: day(3), dueDate: day(1), lessonPlanId: tvPlan?.id, lessonTitle: tvPlan?.title }, 71),
    mk({ id: "bt-mau-3", classId: "5b", title: "Phiếu ôn: Vật chất và năng lượng", subjectId: "khoa-hoc", status: "assigned", assignedAt: day(4), dueDate: day(2) }, 96),
    mk({ id: "bt-mau-4", classId: "5a", title: "Phiếu cuối tuần: Toán", subjectId: "toan", status: "assigned", assignedAt: day(0), dueDate: toISODate(addDays(now, 4)) }, 2),
    mk({ id: "bt-mau-5", classId: "5a", title: "Phiếu diện tích hình tam giác", subjectId: "toan", status: "assigned", assignedAt: day(10), dueDate: day(8), doneAt: day(7), resourceId: "hl-mau-8" }, 240),
    mk({ id: "bt-mau-6", classId: "5a", title: "Bài đọc mở rộng cuối tuần", subjectId: "tieng-viet", status: "draft", assignedAt: day(0), dueDate: toISODate(addDays(now, 5)) }, 1),
  ];

  // Kết quả chấm mẫu: dùng PRNG riêng để không làm đổi dữ liệu mẫu khác. Không điểm số.
  const rng = createRng(20261224);
  const COMMENTS = ["Trình bày gọn.", "Cần cẩn thận khi tính.", "Làm đủ các câu.", "Chữ viết rõ ràng.", "Nên kiểm tra lại kết quả."];
  const submissions: SubmissionRecord[] = [];
  const grade = (assignmentId: string, classId: string, count: number, notSubmittedOrders: number[]) => {
    const list = students.filter((st) => st.classId === classId && !st.leftAt).sort((a, b) => a.order - b.order);
    list.forEach((st, i) => {
      const base = { id: `${assignmentId}_${st.id}`, assignmentId, classId, studentId: st.id, updatedAt: iso, isSample: true as const };
      if (notSubmittedOrders.includes(st.order)) {
        submissions.push({ ...base, notSubmitted: true });
        return;
      }
      if (i >= count) return;
      const r = rng();
      const level: HomeworkLevelCode = r < 0.4 ? "tot" : r < 0.9 ? "dat" : "luyen";
      const rec: SubmissionRecord = { ...base, level };
      if (i % 4 === 0) rec.comment = COMMENTS[i % COMMENTS.length];
      submissions.push(rec);
    });
  };
  grade("bt-mau-1", "5a", 20, [4]); // 20 em đã chấm, 1 em chưa nộp
  grade("bt-mau-3", "5b", 10, []);
  grade("bt-mau-5", "5a", 99, []); // đã chấm hết

  return { resources, assignments, submissions, plans: nextPlans };
}

/** Phiếu bàn giao MẪU hư cấu: hai em để minh hoạ "Đang soạn" và "Đã xong"; các em còn lại "Chưa soạn" (không có bản ghi). */
function buildHandovers(students: StudentRecord[], results: ResultRecord[], exemptions: ExemptionRecord[], now: Date): HandoverRecord[] {
  const idx = indexResults(results, exemptions);
  const iso = now.toISOString();
  const make = (order: number, status: "doing" | "done", strengths: string, comments: Record<string, string>): HandoverRecord | null => {
    const st = students.find((x) => x.classId === "5a" && x.order === order);
    if (!st) return null;
    const pre = prefillFor(st.id, idx);
    let h = newSheet("5a", st.id, pre, iso);
    for (const [sid, text] of Object.entries(comments)) h = applyHandoverPatch(h, { type: "comment", subjectId: sid, text }, iso);
    h = applyHandoverPatch(h, { type: "strengths", text: strengths }, iso);
    h = applyHandoverPatch(h, { type: "status", status }, iso);
    return { ...h, isSample: true };
  };
  return [
    make(1, "doing", "Chăm chỉ, tự giác học; mạnh về tính toán. (Ví dụ mẫu)", { toan: "Giải toán có lời văn nhanh, trình bày gọn. (mẫu)" }),
    make(2, "done", "Nhân ái, hay giúp bạn cùng nhóm. (Ví dụ mẫu)", { "tieng-viet": "Đọc diễn cảm, viết đoạn văn mạch lạc. (mẫu)" }),
  ].filter((h): h is HandoverRecord => h !== null);
}

export function buildSampleData(now: Date): AppData {
  const rng = createRng(20261202);
  const settings = { ...DEFAULT_SETTINGS };
  const students5a = buildStudents5A();
  const students = [
    ...students5a,
    buildLeftStudent5A(),
    // 5B có 36 em để minh hoạ cảnh báo vượt sĩ số 36/35 (không chặn)
    ...buildGeneratedStudents("5b", "5B", 36, 2, rng),
    ...buildGeneratedStudents("5c", "5C", 33, 3, rng),
  ];
  const iso = now.toISOString();
  const schedule = buildSchedule();
  const week = schoolWeekNumber(now, settings.week1Start);
  const plans = week > 0 ? buildSamplePlans(now, Math.min(week, 35), schedule, settings.periodMinutes) : [];
  const m7 = buildResourcesAndHomework(now, week, students, plans);
  const rx = buildResultsAndExemptions(students, now);
  return {
    meta: { key: "app", schemaVersion: SCHEMA_VERSION, isSample: true, createdAt: iso, seededAt: iso },
    teacher: { ...DEFAULT_TEACHER },
    settings,
    classes: buildClasses(),
    students,
    attendance: buildAttendance(students5a, settings, now, rng),
    schedule,
    comments: buildComments(now),
    homeroomNotes: buildHomeroomNotes(now),
    ...rx,
    handovers: buildHandovers(students, rx.results, rx.exemptions, now),
    lessonPlans: m7.plans,
    resources: m7.resources,
    assignments: m7.assignments,
    submissions: m7.submissions,
  };
}
