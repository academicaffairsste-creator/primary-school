"use client";
/** Thành phần dùng chung của Thư viện học liệu. */
import { FileText, Gamepad2, Link as LinkIcon, Presentation, StickyNote } from "lucide-react";
import type { ReactNode } from "react";
import { RESOURCE_KINDS } from "@/config/homework";
import { fmtDM } from "@/components/classes/bits";
import { Chip } from "@/components/ui/primitives";
import { checkLink, fileExtension, formatBytes, kindLabel, resourceSubjectName, resourceSubjectTone } from "@/lib/resources";
import type { ResourceRecord } from "@/lib/db/types";
import { subjectTint } from "@/lib/subjects";

export function KindIcon({ kind, className = "size-7" }: { kind: string; className?: string }) {
  if (kind === "slide") return <Presentation className={className} aria-hidden />;
  if (kind === "worksheet") return <FileText className={className} aria-hidden />;
  if (kind === "game") return <Gamepad2 className={className} aria-hidden />;
  return <LinkIcon className={className} aria-hidden />;
}

/** Khung giữ chỗ cho ảnh xem trước (P8 slide / P9 phiếu / P10 trò chơi), có nhãn như mockup. */
export function PreviewFrame({ resource }: { resource: Pick<ResourceRecord, "kind" | "source"> }) {
  const spec = RESOURCE_KINDS.find((k) => k.id === resource.kind);
  const code = spec?.placeholder ?? "P8";
  return (
    <div className="sp-placeholder-stripes flex aspect-[16/9] w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-400 bg-white/50 p-2 text-center text-ink-700" aria-hidden>
      {resource.source === "note" ? <StickyNote className="size-7 text-brand-700" aria-hidden /> : <KindIcon kind={resource.kind} className="size-7 text-brand-700" />}
      <span className="text-[15px] leading-5 font-semibold">
        {code} · {resource.source === "note" ? "Ghi chú" : (spec?.label ?? "Học liệu")}
      </span>
      <span className="text-[15px] leading-5 text-ink-600">Ảnh tạm 320×180</span>
    </div>
  );
}

export function SubjectChip({ subjectId, week }: { subjectId: string; week?: number }) {
  return (
    <Chip className={`w-fit px-3 py-1 text-[15px] leading-5 ${resourceSubjectTone(subjectId, subjectTint)}`}>
      {resourceSubjectName(subjectId)}
      {week ? ` · Tuần ${week}` : ""}
    </Chip>
  );
}

/** "Slide · link Google Drive · thêm 28/11" */
export function resourceMeta(r: ResourceRecord): string {
  const parts: string[] = [kindLabel(r.kind)];
  if (r.source === "link" && r.url) {
    const c = checkLink(r.url);
    parts.push(c.ok ? `link ${c.service === "Trang web" ? c.host : c.service}` : "link");
  } else if (r.source === "file" && r.file) {
    parts.push(`${fileExtension(r.file.name).toUpperCase() || "Tệp"} trên máy (${formatBytes(r.file.size)})`);
  } else if (r.source === "note") {
    parts.push("ghi chú");
  }
  parts.push(`thêm ${fmtDM(r.createdAt.slice(0, 10))}`);
  return parts.join(" · ");
}

export function EmptyBlock({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      {icon}
      <h2 className="text-h2 font-bold text-ink-900">{title}</h2>
      {children}
    </div>
  );
}
