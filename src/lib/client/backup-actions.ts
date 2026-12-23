"use client";
/** Tải file sao lưu về máy (dùng ở Cài đặt và menu thẻ giáo viên). */
import { backupFileName } from "@/lib/db/backup";
import type { SproutRepository } from "@/lib/db/repository";

export async function downloadBackup(repo: SproutRepository): Promise<string> {
  const now = new Date();
  const backup = await repo.exportBackup(now);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const name = backupFileName(now);
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  await repo.markBackedUp(now);
  return name;
}
