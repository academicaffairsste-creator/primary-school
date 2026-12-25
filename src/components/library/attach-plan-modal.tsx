"use client";
/** Hộp thoại "Gắn vào giáo án": bật/tắt học liệu cho từng giáo án (lưu ngay). */
import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { StatusChip, className as classNameOf } from "@/components/lesson-plans/bits";
import { TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { normalizeVN } from "@/lib/classroom";
import type { AppData, LessonPlanRecord, ResourceRecord } from "@/lib/db/types";
import { toggleResourceInPlan } from "@/lib/resources";
import { subjectName } from "@/lib/subjects";

const LIMIT = 30;

export function AttachPlanModal({ resource, data, onClose }: { resource: ResourceRecord | null; data: AppData; onClose: () => void }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [otherSubjects, setOtherSubjects] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const plans = useMemo(() => {
    if (!resource) return [];
    const q = normalizeVN(query);
    return data.lessonPlans
      .filter((p) => (otherSubjects || p.subjectId === resource.subjectId) && (!q || normalizeVN(`${p.title} ${classNameOf(data, p)} tuan ${p.week}`).includes(q)))
      .sort((a, b) => Number(b.week === resource.week) - Number(a.week === resource.week) || b.week - a.week || a.title.localeCompare(b.title, "vi"));
  }, [data, resource, query, otherSubjects]);

  const toggle = async (p: LessonPlanRecord) => {
    if (!resource) return;
    const on = !p.resourceIds?.includes(resource.id);
    setBusyId(p.id);
    try {
      await repo.saveLessonPlan({ ...toggleResourceInPlan(p, resource.id, on), updatedAt: new Date().toISOString() });
      await reload();
      toast("success", on ? `Đã gắn vào giáo án: ${p.title}` : `Đã gỡ khỏi giáo án: ${p.title}`);
    } catch {
      toast("error", "Chưa lưu được. Cô/thầy thử lại nhé.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open={resource !== null} onClose={onClose} title="Gắn vào giáo án" width={600} footer={<Button onClick={onClose}>Xong</Button>}>
      {resource && (
        <div className="flex flex-col gap-3">
          <p className="text-ink-900">
            Học liệu: <b>{resource.title}</b>
          </p>
          <label className="relative block">
            <span className="sr-only">Tìm giáo án</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-500" aria-hidden />
            <TextInput type="search" placeholder="Tìm giáo án theo tên bài, lớp, tuần" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-content">
            <input type="checkbox" checked={otherSubjects} onChange={(e) => setOtherSubjects(e.target.checked)} className="size-5 accent-brand-600" />
            Hiện cả giáo án môn khác (đang hiện môn {subjectName(resource.subjectId)})
          </label>
          {plans.length === 0 ? (
            <p className="rounded-lg bg-surface-muted p-3 text-content">
              Chưa có giáo án nào {otherSubjects ? "khớp" : `môn ${subjectName(resource.subjectId)}`}. Cô/thầy soạn giáo án ở mục Giáo án rồi quay lại gắn.
            </p>
          ) : (
            <ul className="flex flex-col gap-2" aria-label="Danh sách giáo án">
              {plans.slice(0, LIMIT).map((p) => {
                const on = !!p.resourceIds?.includes(resource.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      disabled={busyId === p.id}
                      onClick={() => void toggle(p)}
                      className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left ${on ? "border-2 border-brand-600 bg-brand-50" : "border-line-200 hover:bg-brand-50"}`}
                    >
                      <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-brand-600 bg-brand-600 text-white" : "border-ink-300 bg-surface"}`} aria-hidden>
                        {on && <Check className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink-900">{p.title}</span>
                        <span className="block text-ink-700">
                          Lớp {classNameOf(data, p)} · Tuần {p.week} · {subjectName(p.subjectId)}
                        </span>
                      </span>
                      <StatusChip status={p.status} />
                      <span className="sr-only">{on ? "Đã gắn" : "Chưa gắn"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {plans.length > LIMIT && <p className="text-content text-ink-700">Còn {plans.length - LIMIT} giáo án nữa. Gõ vào ô tìm để thu hẹp.</p>}
        </div>
      )}
    </Modal>
  );
}
