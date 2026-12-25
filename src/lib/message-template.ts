/**
 * Điền mẫu tin nhắn. Tin là một dãy đoạn: chữ thường và chỗ trống. Giáo viên sửa tự do trong ô soạn;
 * `applyEdit` chỉ thay đúng phần chữ bị sửa nên các chỗ trống còn lại vẫn cập nhật theo ô nhập.
 */
export type Segment = { type: "text"; text: string } | { type: "field"; key: string };

export interface FieldValue {
  /** Tên chỗ trống, hiện "[ngày họp]" khi chưa điền */
  label: string;
  /** Chữ đưa vào tin. "" = chưa điền */
  text: string;
}
export type FieldValues = Record<string, FieldValue>;

export function parseTemplate(body: string): Segment[] {
  return body
    .split(/(\{[A-Za-z]+\})/)
    .filter((p) => p !== "")
    .map((p) => (/^\{[A-Za-z]+\}$/.test(p) ? { type: "field", key: p.slice(1, -1) } : { type: "text", text: p }));
}

const lowerFirst = (s: string) => s.charAt(0).toLocaleLowerCase("vi") + s.slice(1);

function renderSegment(s: Segment, values: FieldValues): string {
  if (s.type === "text") return s.text;
  const v = values[s.key];
  return v?.text.trim() || `[${lowerFirst(v?.label ?? s.key)}]`;
}

export function renderMessage(segments: readonly Segment[], values: FieldValues): string {
  return segments.map((s) => renderSegment(s, values)).join("");
}

/** Giáo viên sửa tin thành `next`: render(kết quả) luôn đúng bằng `next`. Chỗ trống bị sửa vào giữa thì thành chữ thường. */
export function applyEdit(segments: readonly Segment[], values: FieldValues, next: string): Segment[] {
  const prev = renderMessage(segments, values);
  if (prev === next) return [...segments];
  const max = Math.min(prev.length, next.length);
  let head = 0;
  while (head < max && prev[head] === next[head]) head++;
  let tail = 0;
  while (tail < max - head && prev[prev.length - 1 - tail] === next[next.length - 1 - tail]) tail++;
  const from = head;
  const to = prev.length - tail;

  const before: Segment[] = [];
  const after: Segment[] = [];
  let at = 0;
  for (const s of segments) {
    const text = renderSegment(s, values);
    const start = at;
    const end = (at += text.length);
    if (end <= from) before.push(s);
    else if (start >= to) after.push(s);
    else {
      if (start < from) before.push({ type: "text", text: text.slice(0, from - start) });
      if (end > to) after.push({ type: "text", text: text.slice(to - start) });
    }
  }
  const inserted = next.slice(head, next.length - tail);
  const out: Segment[] = [];
  for (const s of [...before, ...(inserted ? [{ type: "text" as const, text: inserted }] : []), ...after]) {
    const last = out[out.length - 1];
    if (s.type === "text" && last?.type === "text") out[out.length - 1] = { type: "text", text: last.text + s.text };
    else out.push(s);
  }
  return out;
}

/** Các chỗ còn trống trong tin, ví dụ ["ngày họp", "địa điểm"]: mọi đoạn "[…]" còn sót lại. */
export function findBlanks(message: string): string[] {
  return [...new Set(Array.from(message.matchAll(/\[([^[\]\n]+)\]/g), (m) => m[1].trim()))].filter(Boolean);
}
