/**
 * Sinh dữ liệu mẫu HƯ CẤU (lớp 5A 35 HS + 5B, 5C GV dạy Khoa học).
 * Hàm thuần: cùng `now` → cùng dữ liệu (PRNG cố định), để test và demo ổn định.
 */
import { SCHOOL_RULES } from "@/config/school-rules";
import { NAME_POOL, STUDENTS_5A } from "@/data/sample/students-5a";
import { addDays, isWeekend, parseISODate, schoolWeekNumber, toISODate } from "@/lib/date";
import { buildSamplePlans } from "@/lib/lesson-plans";
import {
  SCHEMA_VERSION,
  type AppData,
  type AttendanceMark,
  type AttendanceRecord,
  type ClassRecord,
  type CommentRecord,
  type ScheduleSlot,
  type SettingsRecord,
  type StudentRecord,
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
  const rooms: Record<string, string> = { "5a": "Phòng 201", "5b": "Phòng 203", "5c": "Phòng 204" };
  return rows.map(([weekday, period, classId, subjectId, note]) => ({
    id: `${classId}-t${weekday}-p${period}`,
    classId,
    weekday,
    period,
    subjectId,
    room: rooms[classId],
    ...(note ? { note } : {}),
  }));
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
    result.push({ id: `5a_${iso}`, classId: "5a", date: iso, records, reasons, savedAt: saved.toISOString() });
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
  }));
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
  return {
    meta: { key: "app", schemaVersion: SCHEMA_VERSION, isSample: true, createdAt: iso, seededAt: iso },
    teacher: { ...DEFAULT_TEACHER },
    settings,
    classes: buildClasses(),
    students,
    attendance: buildAttendance(students5a, settings, now, rng),
    schedule,
    comments: buildComments(now),
    lessonPlans: week > 0 ? buildSamplePlans(now, Math.min(week, 35), schedule, settings.periodMinutes) : [],
  };
}
