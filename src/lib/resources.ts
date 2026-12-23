/**
 * Logic thuần của Thư viện học liệu (M7): kiểm tra link/tệp/biểu mẫu, lọc + tìm, gợi ý theo giáo án, gắn vào giáo án.
 * Không đụng IndexedDB hay giao diện → test được độc lập.
 */
import { RESOURCE_KINDS, RESOURCE_LIMITS, type ResourceKind } from "@/config/homework";
import { normalizeVN } from "./classroom";
import type { LessonPlanRecord, ResourceFileMeta, ResourceRecord, ResourceSource } from "./db/types";
import { subjectName } from "./subjects";

export const RESOURCE_OTHER_SUBJECT = "khac";

export function makeId(prefix: string, now: Date, seq = 0): string {
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${now.getTime().toString(36)}${seq ? `-${seq}` : ""}${rand}`;
}

export function resourceSubjectName(subjectId: string): string {
  return subjectId === RESOURCE_OTHER_SUBJECT ? "Khác" : subjectName(subjectId);
}

/** Màu chip môn. Môn "Khác" dùng màu trung tính (không dùng màu của "Họp, việc khác"). */
export function resourceSubjectTone(subjectId: string, tint: (id: string) => string): string {
  return subjectId === RESOURCE_OTHER_SUBJECT ? "bg-surface-muted text-ink-900" : tint(subjectId);
}

export function kindLabel(kind: string): string {
  return RESOURCE_KINDS.find((k) => k.id === kind)?.label ?? "Khác";
}

export function isResourceKind(v: unknown): v is ResourceKind {
  return RESOURCE_KINDS.some((k) => k.id === v);
}

// ---------------------------------------------------------------------------
// Link
// ---------------------------------------------------------------------------
export type LinkService = "Google Drive" | "YouTube" | "Trang web";

export type LinkCheck = { ok: true; url: string; host: string; service: LinkService } | { ok: false; error: string };

export function linkServiceOf(host: string): LinkService {
  const h = host.toLowerCase();
  if (h === "drive.google.com" || h === "docs.google.com" || h.endsWith(".google.com") || h === "forms.gle") return "Google Drive";
  if (h === "youtu.be" || h === "youtube.com" || h.endsWith(".youtube.com")) return "YouTube";
  return "Trang web";
}

/**
 * Chuẩn hoá đường link. Chỉ nhận http/https (từ chối javascript:, data:, file:…). Không có "://" thì thêm https://.
 * Không mở/gọi tới link, chỉ phân tích chữ.
 */
export function checkLink(raw: string): LinkCheck {
  const text = raw.trim();
  if (!text) return { ok: false, error: "Dán đường link vào đây." };
  if (text.length > RESOURCE_LIMITS.url) return { ok: false, error: "Đường link quá dài." };
  if (/\s/.test(text)) return { ok: false, error: "Đường link không được có khoảng trắng." };
  // "javascript:alert(1)", "data:text/html,…", "mailto:…"… là scheme không phải http: từ chối rõ ràng
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(text);
  const hasSlashes = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  if (scheme && !hasSlashes && !/^[^/]+:\d+(\/|$)/.test(text)) return { ok: false, error: "Đường link cần bắt đầu bằng http:// hoặc https://." };
  const withScheme = hasSlashes ? text : `https://${text}`;
  let u: URL;
  try {
    u = new URL(withScheme);
  } catch {
    return { ok: false, error: "Đường link chưa đúng. Ví dụ: https://drive.google.com/…" };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, error: "Đường link cần bắt đầu bằng http:// hoặc https://." };
  if (!u.hostname.includes(".") || u.hostname.startsWith(".") || u.hostname.endsWith(".")) return { ok: false, error: "Đường link chưa đúng. Ví dụ: https://drive.google.com/…" };
  if (u.username || u.password) return { ok: false, error: "Đường link không nên chứa tên đăng nhập hay mật khẩu." };
  return { ok: true, url: u.toString(), host: u.hostname.replace(/^www\./, ""), service: linkServiceOf(u.hostname) };
}

// ---------------------------------------------------------------------------
// Tệp
// ---------------------------------------------------------------------------
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

export function fileExtension(name: string): string {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

/** Tổng dung lượng các tệp đang lưu (theo thông tin trong học liệu). */
export function filesUsedBytes(resources: Pick<ResourceRecord, "file" | "id">[], ignoreId?: string): number {
  return resources.reduce((n, r) => (r.file && r.id !== ignoreId ? n + r.file.size : n), 0);
}

/**
 * Kiểm tra một tệp trước khi lưu. `ignoreId` = học liệu đang sửa (tệp cũ của nó sẽ bị thay nên không tính).
 * Trả về chữ báo lỗi, hoặc null nếu hợp lệ.
 */
export function checkFile(file: { name: string; size: number }, resources: Pick<ResourceRecord, "file" | "id">[], ignoreId?: string): string | null {
  const ext = fileExtension(file.name);
  if (!(RESOURCE_LIMITS.extensions as readonly string[]).includes(ext)) {
    return `Tệp “${file.name}” có đuôi .${ext || "?"} chưa được hỗ trợ. Chọn PDF, Word, PowerPoint, Excel, ảnh hoặc văn bản (.txt).`;
  }
  if (file.size <= 0) return `Tệp “${file.name}” trống.`;
  if (file.size > RESOURCE_LIMITS.fileBytes) {
    return `Tệp “${file.name}” nặng ${formatBytes(file.size)}, vượt mức ${formatBytes(RESOURCE_LIMITS.fileBytes)}. Dán link Google Drive thay vì tải lên nhé.`;
  }
  const used = filesUsedBytes(resources, ignoreId);
  if (used + file.size > RESOURCE_LIMITS.totalFileBytes) {
    return `Thư viện đã dùng ${formatBytes(used)} trên tối đa ${formatBytes(RESOURCE_LIMITS.totalFileBytes)} cho tệp. Xoá bớt tệp cũ hoặc dán link thay vì tải lên.`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Biểu mẫu → bản ghi
// ---------------------------------------------------------------------------
export interface ResourceForm {
  title: string;
  kind: string;
  source: ResourceSource;
  url: string;
  note: string;
  file: ResourceFileMeta | null;
  subjectId: string;
  week: number | null;
  lessonId: string;
}

export type ResourceErrors = Partial<Record<"title" | "url" | "note" | "file" | "subjectId" | "week" | "kind", string>>;

export function validateResourceForm(f: ResourceForm): ResourceErrors {
  const e: ResourceErrors = {};
  if (!f.title.trim()) e.title = "Nhập tên học liệu.";
  else if (f.title.trim().length > RESOURCE_LIMITS.title) e.title = `Tên tối đa ${RESOURCE_LIMITS.title} ký tự.`;
  if (!isResourceKind(f.kind)) e.kind = "Chọn loại học liệu.";
  if (!f.subjectId) e.subjectId = "Chọn môn.";
  if (f.week !== null && (!Number.isInteger(f.week) || f.week < 1 || f.week > 35)) e.week = "Tuần từ 1 đến 35.";
  if (f.source === "link") {
    const c = checkLink(f.url);
    if (!c.ok) e.url = c.error;
  } else if (f.source === "note") {
    if (!f.note.trim()) e.note = "Nhập nội dung ghi chú.";
    else if (f.note.length > RESOURCE_LIMITS.note) e.note = `Ghi chú tối đa ${RESOURCE_LIMITS.note} ký tự.`;
  } else if (!f.file) {
    e.file = "Chọn một tệp.";
  }
  return e;
}

/** Tạo/ghi đè bản ghi từ biểu mẫu đã hợp lệ. Giữ nguyên id, ngày tạo, cờ mẫu khi sửa. */
export function buildResource(f: ResourceForm, now: Date, id: string, existing?: ResourceRecord): ResourceRecord {
  const iso = now.toISOString();
  const base: ResourceRecord = {
    id,
    title: f.title.trim(),
    kind: f.kind,
    source: f.source,
    subjectId: f.subjectId,
    createdAt: existing?.createdAt ?? iso,
    updatedAt: iso,
  };
  if (f.week !== null) base.week = f.week;
  if (f.lessonId) base.lessonId = f.lessonId;
  if (existing?.isSample) base.isSample = true;
  if (f.source === "link") {
    const c = checkLink(f.url);
    if (c.ok) base.url = c.url;
  } else if (f.source === "note") base.note = f.note.trim();
  else if (f.file) base.file = f.file;
  return base;
}

export function formFromResource(r: ResourceRecord): ResourceForm {
  return {
    title: r.title,
    kind: r.kind,
    source: r.source,
    url: r.url ?? "",
    note: r.note ?? "",
    file: r.file ?? null,
    subjectId: r.subjectId,
    week: r.week ?? null,
    lessonId: r.lessonId ?? "",
  };
}

// ---------------------------------------------------------------------------
// Lọc, tìm, gợi ý
// ---------------------------------------------------------------------------
export interface ResourceFilter {
  query: string;
  kind: string; // "" = tất cả
  subjectId: string; // "" = mọi môn
  week: number | null; // null = mọi tuần
}

export const EMPTY_FILTER: ResourceFilter = { query: "", kind: "", subjectId: "", week: null };

function hostOf(r: ResourceRecord): string {
  if (r.source !== "link" || !r.url) return "";
  const c = checkLink(r.url);
  return c.ok ? c.host : "";
}

export function searchText(r: ResourceRecord): string {
  return normalizeVN([r.title, r.note ?? "", r.file?.name ?? "", hostOf(r), resourceSubjectName(r.subjectId), kindLabel(r.kind)].join(" "));
}

/** Lọc theo môn, tuần, từ khoá (không phân biệt dấu). Không lọc theo loại: để đếm số theo từng loại. */
export function filterBase(resources: ResourceRecord[], f: ResourceFilter): ResourceRecord[] {
  const q = normalizeVN(f.query);
  return resources.filter((r) => (!f.subjectId || r.subjectId === f.subjectId) && (f.week === null || r.week === f.week) && (!q || searchText(r).includes(q)));
}

export function applyFilter(resources: ResourceRecord[], f: ResourceFilter): ResourceRecord[] {
  return filterBase(resources, f)
    .filter((r) => !f.kind || r.kind === f.kind)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title, "vi"));
}

export function countByKind(resources: ResourceRecord[], f: ResourceFilter): Record<string, number> {
  const base = filterBase(resources, f);
  const out: Record<string, number> = { "": base.length };
  for (const k of RESOURCE_KINDS) out[k.id] = base.filter((r) => r.kind === k.id).length;
  return out;
}

export function weeksOf(resources: ResourceRecord[]): number[] {
  return [...new Set(resources.map((r) => r.week).filter((w): w is number => typeof w === "number"))].sort((a, b) => a - b);
}

export function attachedResources(resources: ResourceRecord[], plan: Pick<LessonPlanRecord, "resourceIds">): ResourceRecord[] {
  const byId = new Map(resources.map((r) => [r.id, r]));
  return (plan.resourceIds ?? []).map((id) => byId.get(id)).filter((r): r is ResourceRecord => !!r);
}

/** Số giáo án đang gắn học liệu này. */
export function plansUsing(plans: Pick<LessonPlanRecord, "resourceIds">[], resourceId: string): number {
  return plans.filter((p) => p.resourceIds?.includes(resourceId)).length;
}

/**
 * Gợi ý cho một giáo án: cùng môn, chưa gắn, trùng bài (điểm 3) hoặc trùng tuần (điểm 2).
 * Không bịa học liệu: chỉ lấy từ thư viện của giáo viên.
 */
export function suggestResources(resources: ResourceRecord[], plan: Pick<LessonPlanRecord, "subjectId" | "lessonId" | "week" | "resourceIds">, limit = 5): ResourceRecord[] {
  const attached = new Set(plan.resourceIds ?? []);
  return resources
    .filter((r) => r.subjectId === plan.subjectId && !attached.has(r.id))
    .map((r) => ({ r, score: (plan.lessonId && r.lessonId === plan.lessonId ? 3 : 0) + (r.week === plan.week ? 2 : 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.r.updatedAt.localeCompare(a.r.updatedAt))
    .slice(0, limit)
    .map((x) => x.r);
}

/** Gắn/bỏ một học liệu khỏi giáo án (không trùng, giữ thứ tự gắn). */
export function toggleResourceInPlan<T extends Pick<LessonPlanRecord, "resourceIds">>(plan: T, resourceId: string, on: boolean): T {
  const cur = plan.resourceIds ?? [];
  const next = on ? (cur.includes(resourceId) ? cur : [...cur, resourceId]) : cur.filter((id) => id !== resourceId);
  return { ...plan, resourceIds: next.length ? next : undefined };
}

/** Có học liệu trùng link (cùng địa chỉ) trong thư viện? Dùng để nhắc nhẹ, không chặn. */
export function findDuplicateLink(resources: ResourceRecord[], url: string, ignoreId?: string): ResourceRecord | undefined {
  const c = checkLink(url);
  if (!c.ok) return undefined;
  return resources.find((r) => r.id !== ignoreId && r.source === "link" && r.url === c.url);
}

/** Môn của học liệu có nằm trong lớp/giáo án không: dùng khi chọn học liệu đính kèm bài tập. */
export function resourcesForSubject(resources: ResourceRecord[], subjectId: string): ResourceRecord[] {
  return [...resources].sort((a, b) => Number(b.subjectId === subjectId) - Number(a.subjectId === subjectId) || a.title.localeCompare(b.title, "vi"));
}
