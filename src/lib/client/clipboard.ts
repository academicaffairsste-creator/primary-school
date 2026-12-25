"use client";
/**
 * Sao chép chữ. Thử Clipboard API, không được thì thử lệnh sao chép cũ của trình duyệt trên chính ô đang hiện.
 * Cả hai bị chặn → trả false và ĐỂ NGUYÊN phần chữ đã bôi đen để giáo viên bấm Ctrl+C.
 */
export async function copyFromField(field: HTMLTextAreaElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(field.value);
    return true;
  } catch {
    field.focus();
    field.select();
    field.setSelectionRange(0, field.value.length);
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    }
  }
}
