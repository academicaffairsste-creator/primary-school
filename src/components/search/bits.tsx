"use client";
/** Thành phần dùng chung của tìm kiếm: tô sáng phần khớp, biểu tượng nhóm, một dòng kết quả. */
import { ChevronRight, ClipboardCheck, Library, ListChecks, NotebookPen, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/primitives";
import { splitByRanges, type Range, type SearchGroup, type SearchHit } from "@/lib/search";

export const GROUP_ICON: Record<SearchGroup, LucideIcon> = { students: Users, plans: NotebookPen, resources: Library, assignments: ClipboardCheck, quizzes: ListChecks };

export function Highlight({ text, ranges }: { text: string; ranges: readonly Range[] }) {
  if (ranges.length === 0) return <>{text}</>;
  return (
    <>
      {splitByRanges(text, ranges).map((p, i) =>
        p.hit ? (
          <mark key={i} className="rounded-sm bg-leaf-200 px-0.5 font-bold text-[#0f1b33]">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function leading(hit: SearchHit, size: number): ReactNode {
  if (hit.group === "students") {
    const initial = hit.title.trim().split(/\s+/).pop()?.charAt(0).toLocaleUpperCase("vi") ?? "?";
    return <Avatar initials={initial} seed={hit.id} size={size} />;
  }
  const Icon = GROUP_ICON[hit.group];
  return (
    <span className="grid shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700" style={{ width: size, height: size }} aria-hidden>
      <Icon className="size-[18px]" />
    </span>
  );
}

function badge(hit: SearchHit): { text: string; tone: string } | null {
  if (hit.group === "students") return hit.studentLeft ? { text: hit.leftLabel ?? "Đã chuyển đi", tone: "bg-surface-muted text-ink-700" } : { text: "Đang học", tone: "bg-success-50 text-success-700" };
  if (hit.group === "plans" || hit.group === "assignments" || hit.group === "quizzes") return { text: hit.statusLabel, tone: "bg-surface-muted text-ink-900" };
  return null;
}

/** Một dòng kết quả. `compact` dùng trong ô gợi ý nhanh (chỉ tên + dòng phụ). */
export function HitRow({ hit, compact = false, id, selected = false, onNavigate, role }: { hit: SearchHit; compact?: boolean; id?: string; selected?: boolean; onNavigate?: () => void; role?: "option" }) {
  const b = badge(hit);
  const snippet = !compact && (hit.group === "plans" || hit.group === "resources") ? hit.snippet : undefined;
  return (
    <Link
      id={id}
      href={hit.href}
      role={role}
      aria-selected={role ? selected : undefined}
      onClick={onNavigate}
      className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-ink-900 hover:bg-brand-100 ${selected ? "bg-brand-100 outline-2 -outline-offset-2 outline-brand-600" : ""}`}
    >
      {leading(hit, compact ? 32 : 40)}
      <span className="min-w-0 grow">
        <span className="block truncate text-body font-semibold">
          <Highlight text={hit.title} ranges={hit.titleRanges} />
        </span>
        <span className="block truncate text-[15px] text-ink-600">{hit.sub}</span>
        {snippet && (
          <span className="mt-0.5 block text-[15px] text-ink-700">
            <span className="font-semibold">Khớp trong “{snippet.where}”:</span> <Highlight text={snippet.text} ranges={snippet.ranges} />
          </span>
        )}
      </span>
      {b && !compact && <span className={`hidden shrink-0 rounded-full px-3 py-1 text-[15px] font-semibold sm:inline-flex ${b.tone}`}>{b.text}</span>}
      {!compact && <ChevronRight className="size-[18px] shrink-0 text-ink-500" aria-hidden />}
    </Link>
  );
}
