"use client";
/**
 * Mở/tải nội dung tệp học liệu đã lưu trên máy. Tệp chỉ đọc từ IndexedDB của trình duyệt, không gửi đi đâu.
 * PDF, ảnh, văn bản mở ở thẻ mới; các loại khác (Word, PowerPoint, Excel) tải về để mở bằng phần mềm trên máy.
 */
import type { ResourceFileRecord } from "@/lib/db/types";

const VIEWABLE = new Set(["pdf", "png", "jpg", "jpeg", "webp", "gif", "txt"]);

function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

export function isViewableInBrowser(name: string): boolean {
  return VIEWABLE.has(extOf(name));
}

/** Trả về "opened" (mở thẻ mới) hoặc "downloaded". */
export function openStoredFile(file: ResourceFileRecord): "opened" | "downloaded" {
  const blob = new Blob([file.data], { type: file.mime || "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const viewable = isViewableInBrowser(file.name);
  if (viewable) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  } else {
    a.download = file.name;
  }
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Trả bộ nhớ sau khi trình duyệt đã mở/tải xong
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return viewable ? "opened" : "downloaded";
}

/** Đoán loại MIME từ đuôi tệp khi trình duyệt không cung cấp. */
export function guessMime(name: string, given: string): string {
  if (given) return given;
  const map: Record<string, string> = {
    pdf: "application/pdf",
    txt: "text/plain",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
  return map[extOf(name)] ?? "application/octet-stream";
}
