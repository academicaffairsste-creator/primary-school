"use client";
/** Chọn học liệu từ thư viện (dùng khi soạn giáo án: "Gắn học liệu"). Bật/tắt từng học liệu. */
import { Check, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { normalizeVN } from "@/lib/classroom";
import type { ResourceRecord } from "@/lib/db/types";
import { searchText } from "@/lib/resources";
import { KindIcon, SubjectChip, resourceMeta } from "./bits";

export function ResourcePickerModal({
  open,
  resources,
  selectedIds,
  subjectId,
  onToggle,
  onClose,
}: {
  open: boolean;
  resources: ResourceRecord[];
  selectedIds: string[];
  /** Môn của giáo án: học liệu cùng môn hiện trước */
  subjectId: string;
  onToggle: (r: ResourceRecord, on: boolean) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const list = useMemo(() => {
    const q = normalizeVN(query);
    return resources
      .filter((r) => !q || searchText(r).includes(q))
      .sort((a, b) => Number(b.subjectId === subjectId) - Number(a.subjectId === subjectId) || b.updatedAt.localeCompare(a.updatedAt));
  }, [resources, query, subjectId]);

  return (
    <Modal open={open} onClose={onClose} title="Gắn học liệu vào giáo án" width={620} footer={<Button onClick={onClose}>Xong</Button>}>
      <div className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">Tìm học liệu</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-500" aria-hidden />
          <TextInput type="search" placeholder="Tìm học liệu theo tên, môn, loại" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10" />
        </label>
        {resources.length === 0 ? (
          <p className="rounded-lg bg-surface-muted p-3 text-content">Thư viện chưa có học liệu nào. Thêm link, phiếu hoặc ghi chú ở mục Thư viện rồi quay lại gắn.</p>
        ) : list.length === 0 ? (
          <p className="rounded-lg bg-surface-muted p-3 text-content">Không có học liệu nào khớp “{query}”.</p>
        ) : (
          <ul className="flex flex-col gap-2" aria-label="Học liệu trong thư viện">
            {list.map((r) => {
              const on = selectedIds.includes(r.id);
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => onToggle(r, !on)}
                    className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left ${on ? "border-2 border-brand-600 bg-brand-50" : "border-line-200 hover:bg-brand-50"}`}
                  >
                    <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 ${on ? "border-brand-600 bg-brand-600 text-white" : "border-ink-300 bg-surface"}`} aria-hidden>
                      {on && <Check className="size-4" />}
                    </span>
                    <KindIcon kind={r.kind} className="size-5 shrink-0 text-brand-700" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ink-900">{r.title}</span>
                      <span className="block text-ink-700">{resourceMeta(r)}</span>
                    </span>
                    <SubjectChip subjectId={r.subjectId} week={r.week} />
                    <span className="sr-only">{on ? "Đã gắn" : "Chưa gắn"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <Link href="/hoc-lieu?them=1" className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-700 underline underline-offset-2">
          <Plus className="size-4" aria-hidden /> Thêm học liệu mới vào thư viện
        </Link>
      </div>
    </Modal>
  );
}
