"use client";
/** Thẻ "Học liệu" trong màn soạn giáo án: học liệu đã gắn, gợi ý từ thư viện của giáo viên, nút gắn thêm. */
import { ExternalLink, Library, Plus, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Card, CardTitle } from "@/components/ui/primitives";
import type { LessonPlanRecord, ResourceRecord } from "@/lib/db/types";
import { attachedResources, suggestResources } from "@/lib/resources";
import { KindIcon, resourceMeta } from "./bits";
import { ResourcePickerModal } from "./resource-picker";

function OpenLink({ r }: { r: ResourceRecord }) {
  if (r.source === "link" && r.url) {
    return (
      <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-content font-semibold text-brand-700 hover:bg-brand-100">
        <ExternalLink className="size-4" aria-hidden /> Mở<span className="sr-only"> {r.title} ở thẻ mới</span>
      </a>
    );
  }
  return (
    <Link href="/hoc-lieu" className="inline-flex min-h-11 items-center rounded-full px-3 text-content font-semibold text-brand-700 hover:bg-brand-100">
      Xem<span className="sr-only"> {r.title} trong Thư viện</span>
    </Link>
  );
}

export function PlanResourcesCard({ plan, resources, onToggle }: { plan: LessonPlanRecord; resources: ResourceRecord[]; onToggle: (resourceId: string, on: boolean) => void }) {
  const [picking, setPicking] = useState(false);
  const attached = attachedResources(resources, plan);
  const suggestions = suggestResources(resources, plan);

  return (
    <Card aria-labelledby="hl-t">
      <CardTitle id="hl-t" vi="Học liệu" />
      {attached.length > 0 ? (
        <ul className="flex flex-col gap-1" aria-label="Học liệu đã gắn">
          {attached.map((r) => (
            <li key={r.id} className="flex items-start gap-2 rounded-lg bg-brand-50 p-2">
              <KindIcon kind={r.kind} className="mt-1 size-4 shrink-0 text-brand-700" />
              <span className="min-w-0 flex-1 text-content">
                <span className="block font-semibold text-ink-900">{r.title}</span>
                <span className="block text-ink-700">{resourceMeta(r)}</span>
                <span className="-ml-3 flex flex-wrap items-center">
                  <OpenLink r={r} />
                  <button type="button" onClick={() => onToggle(r.id, false)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-content font-semibold text-ink-700 hover:bg-surface-muted">
                    <X className="size-4" aria-hidden /> Gỡ<span className="sr-only"> {r.title} khỏi giáo án</span>
                  </button>
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-content text-ink-700">Chưa gắn học liệu nào vào giáo án này.</p>
      )}

      {suggestions.length > 0 && (
        <div className="mt-3">
          <h3 className="mb-1 text-content font-semibold text-ink-900">Gợi ý từ thư viện của cô/thầy</h3>
          <ul className="flex flex-col gap-1">
            {suggestions.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-content">
                <KindIcon kind={r.kind} className="size-4 shrink-0 text-ink-500" />
                <span className="min-w-0 flex-1">
                  <span className="block text-ink-900">{r.title}</span>
                  <span className="block text-ink-700">{r.lessonId && r.lessonId === plan.lessonId ? "Cùng bài" : `Cùng tuần ${plan.week}`}</span>
                </span>
                <Button variant="ghost" className="min-h-11 px-3" onClick={() => onToggle(r.id, true)}>
                  <Plus className="size-4" aria-hidden /> Gắn<span className="sr-only"> {r.title}</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {resources.length === 0 && (
        <p className="mt-2 text-content text-ink-700">
          Thư viện chưa có học liệu nào.{" "}
          <Link href="/hoc-lieu?them=1" className="font-semibold text-brand-700 underline underline-offset-2">
            Thêm học liệu
          </Link>
        </p>
      )}
      <Button variant="outline" className="mt-3 w-full" onClick={() => setPicking(true)}>
        <Library className="size-[18px]" aria-hidden /> Gắn học liệu
      </Button>
      <p className="mt-2 text-content text-ink-700">Chỉ gợi ý học liệu cô/thầy đã lưu trong Thư viện (cùng bài hoặc cùng tuần). App không tự tìm trên mạng.</p>
      <ResourcePickerModal open={picking} resources={resources} selectedIds={plan.resourceIds ?? []} subjectId={plan.subjectId} onToggle={(r, on) => onToggle(r.id, on)} onClose={() => setPicking(false)} />
    </Card>
  );
}
