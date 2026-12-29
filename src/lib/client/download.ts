"use client";
/** Tải một file (chữ hoặc nhị phân) về máy (tạo ngay trên máy, không gửi đi đâu). */
export function downloadText(fileName: string, text: string | Uint8Array<ArrayBuffer>, mime = "text/csv;charset=utf-8"): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Đọc file người dùng chọn thành chữ: ưu tiên UTF-8, nếu không đúng thì thử Windows-1258 (CSV "ANSI" của Excel tiếng Việt). */
export async function readFileText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder("windows-1258").decode(buf);
  }
}
