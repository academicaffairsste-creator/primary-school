"use client";
/** Trang Thư viện học liệu (M7): link, tệp nhỏ lưu trên máy, ghi chú; lọc theo loại/môn/tuần, tìm, gắn vào giáo án. */
import { CircleAlert, Download, Ellipsis, ExternalLink, Eye, FilePlus2, Info, NotebookPen, Pencil, Plus, Search, SearchX, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PageHead, useDataGate } from "@/components/classes/bits";
import { FilterChip } from "@/components/lesson-plans/bits";
import { TextInput } from "@/components/ui/form";
import { ActionMenu, type MenuItem } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Placeholder } from "@/components/ui/placeholder";
import { Button, Card, Chip, SampleChip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { RESOURCE_KINDS, RESOURCE_LIMITS } from "@/config/homework";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { isViewableInBrowser, openStoredFile } from "@/lib/client/resource-open";
import { currentScheduleWeek } from "@/lib/schedule";
import type { ResourceRecord } from "@/lib/db/types";
import {
  EMPTY_FILTER,
  RESOURCE_OTHER_SUBJECT,
  applyFilter,
  checkLink,
  countByKind,
  filesUsedBytes,
  formatBytes,
  plansUsing,
  resourceSubjectName,
  weeksOf,
  type ResourceFilter,
} from "@/lib/resources";
import { AttachPlanModal } from "./attach-plan-modal";
import { EmptyBlock, PreviewFrame, SubjectChip, resourceMeta } from "./bits";
import { ResourceFormModal, type ResourceFormValues } from "./resource-form-modal";

const SELECT = "min-h-11 rounded-full border border-line-200 bg-surface px-4 text-content text-ink-900 outline-none focus-visible:border-brand-600";

export function LibraryPage() {
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const router = useRouter();
  const search = useSearchParams();
  const now = useNow();
  const data = state.data;
  // "?tim=…" (từ tìm kiếm toàn app): lọc sẵn theo chữ đã tìm
  const [filter, setFilter] = useState<ResourceFilter>(() => ({ ...EMPTY_FILTER, query: search.get("tim") ?? "" }));
  const [form, setForm] = useState<{ editing: ResourceRecord | null; n: number } | null>(null);
  const [formN, setFormN] = useState(0);
  const [attach, setAttach] = useState<ResourceRecord | null>(null);
  const [reading, setReading] = useState<ResourceRecord | null>(null);
  const [storedIds, setStoredIds] = useState<Set<string> | null>(null);

  const resources = data?.resources;
  useEffect(() => {
    let alive = true;
    repo.listStoredFileIds().then((ids) => alive && setStoredIds(new Set(ids)), () => alive && setStoredIds(new Set()));
    return () => {
      alive = false;
    };
  }, [repo, resources]);

  // "?them=1" (từ soạn giáo án): mở sẵn hộp thêm học liệu
  const wantAdd = search.get("them") === "1";
  const openForm = form ?? (wantAdd && data ? { editing: null, n: -1 } : null);
  const closeForm = () => {
    setForm(null);
    if (wantAdd) router.replace("/hoc-lieu");
  };

  const all = useMemo(() => resources ?? [], [resources]);
  const shown = useMemo(() => applyFilter(all, filter), [all, filter]);
  const counts = useMemo(() => countByKind(all, filter), [all, filter]);
  const weeks = useMemo(() => weeksOf(all), [all]);
  const usedBytes = useMemo(() => filesUsedBytes(all), [all]);

  if (gate) {
    return (
      <>
        <PageHead title="Thư viện học liệu" />
        {gate}
      </>
    );
  }
  if (!data) return <div role="status" className="text-content text-ink-600">Đang đọc thư viện trên máy…</div>;

  const week = data.settings && now ? currentScheduleWeek(now, data.settings.week1Start) : null;
  const filtering = filter.query.trim() !== "" || filter.kind !== "" || filter.subjectId !== "" || filter.week !== null;
  const subjectOptions = [...ACTIVE_ASSESSMENT_CONFIG.subjects.map((s) => ({ id: s.id, name: s.name })), { id: RESOURCE_OTHER_SUBJECT, name: "Khác" }].filter((s) => all.some((r) => r.subjectId === s.id));

  const save = async (v: ResourceFormValues) => {
    const editing = openForm?.editing;
    await repo.saveResource(v.resource, v.file);
    await reload();
    closeForm();
    toast("success", editing ? `Đã lưu thay đổi: ${v.resource.title}` : `Đã thêm học liệu: ${v.resource.title}`);
  };

  const remove = async (r: ResourceRecord) => {
    try {
      const snap = await repo.deleteResource(r.id);
      await reload();
      const extra = snap.planIds.length ? ` (đã gỡ khỏi ${snap.planIds.length} giáo án)` : "";
      toast("success", `Đã xoá học liệu: ${r.title}${extra}`, {
        action: {
          label: "Hoàn tác",
          onClick: () =>
            void repo
              .restoreResource(snap)
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác: học liệu và các liên kết đã được trả lại."))
              .catch(() => toast("error", "Chưa hoàn tác được.")),
        },
      });
    } catch {
      toast("error", "Chưa xoá được học liệu. Cô/thầy thử lại nhé.");
    }
  };

  const openFile = async (r: ResourceRecord) => {
    try {
      const file = await repo.getResourceFile(r.id);
      if (!file) {
        toast("error", "Tệp này chưa có trên máy này (có thể do khôi phục từ file sao lưu). Cô/thầy sửa học liệu và chọn lại tệp.");
        return;
      }
      toast("info", openStoredFile(file) === "opened" ? `Đã mở ${file.name} ở thẻ mới.` : `Đã tải ${file.name} về máy.`);
    } catch {
      toast("error", "Chưa đọc được tệp. Cô/thầy thử lại nhé.");
    }
  };

  const hasFile = (r: ResourceRecord) => r.source !== "file" || !storedIds || storedIds.has(r.id);

  const primaryAction = (r: ResourceRecord) => {
    const cls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-150 px-4 text-content font-semibold text-brand-700 hover:bg-brand-200";
    if (r.source === "link" && r.url) {
      const ok = checkLink(r.url).ok;
      return ok ? (
        <a href={r.url} target="_blank" rel="noopener noreferrer" className={cls}>
          <ExternalLink className="size-4" aria-hidden /> Mở<span className="sr-only"> {r.title} ở thẻ mới</span>
        </a>
      ) : null;
    }
    if (r.source === "file") {
      if (!hasFile(r)) {
        return (
          <button type="button" onClick={() => setForm({ editing: r, n: 0 })} className={cls}>
            <FilePlus2 className="size-4" aria-hidden /> Chọn lại tệp
          </button>
        );
      }
      const view = r.file ? isViewableInBrowser(r.file.name) : true;
      return (
        <button type="button" onClick={() => void openFile(r)} className={cls}>
          {view ? <Eye className="size-4" aria-hidden /> : <Download className="size-4" aria-hidden />} {view ? "Xem" : "Tải về"}
          <span className="sr-only"> {r.title}</span>
        </button>
      );
    }
    return (
      <button type="button" onClick={() => setReading(r)} className={cls}>
        <Eye className="size-4" aria-hidden /> Đọc<span className="sr-only"> {r.title}</span>
      </button>
    );
  };

  const menu = (r: ResourceRecord): MenuItem[] => [
    { key: "attach", label: "Gắn vào giáo án", icon: <NotebookPen aria-hidden />, onSelect: () => setAttach(r) },
    { key: "assign", label: "Giao bài tập từ học liệu này", icon: <Plus aria-hidden />, href: `/bai-tap?tao=1&hoclieu=${r.id}` },
    { key: "edit", label: "Sửa", icon: <Pencil aria-hidden />, onSelect: () => setForm({ editing: r, n: 0 }) },
    { key: "delete", label: "Xoá học liệu", icon: <Trash2 aria-hidden />, danger: true, separatorBefore: true, onSelect: () => void remove(r) },
  ];

  const used = (r: ResourceRecord) => plansUsing(data.lessonPlans, r.id);

  return (
    <>
      <PageHead
        title="Thư viện học liệu"
        sub={
          <>
            <span lang="en">Resource library</span> · Slide, phiếu bài tập, trò chơi, link · {all.length} học liệu
          </>
        }
        actions={
          <Button
            className="min-h-12 px-6"
            onClick={() => {
              setFormN((n) => n + 1);
              setForm({ editing: null, n: formN + 1 });
            }}
          >
            <Plus className="size-[18px]" aria-hidden /> Thêm học liệu
          </Button>
        }
      />

      <Card aria-label="Học liệu">
        {all.length === 0 ? (
          <EmptyBlock icon={<Placeholder id="p13" className="h-[180px] w-[240px]" />} title="Chưa có học liệu nào">
            <p className="max-w-md text-content text-ink-700">Dán link Google Drive hoặc YouTube để dùng lại sau, viết ghi chú, hoặc tải một phiếu bài tập (tối đa {formatBytes(RESOURCE_LIMITS.fileBytes)}).</p>
            <Button className="min-h-12 px-6" onClick={() => setForm({ editing: null, n: formN + 1 })}>
              <Plus className="size-[18px]" aria-hidden /> Thêm học liệu đầu tiên
            </Button>
          </EmptyBlock>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2.5">
              <div role="group" aria-label="Lọc theo loại" className="flex flex-wrap gap-2">
                <FilterChip pressed={filter.kind === ""} onClick={() => setFilter((f) => ({ ...f, kind: "" }))}>
                  Tất cả <span className="ml-1.5 tabular text-ink-700">{counts[""]}</span>
                </FilterChip>
                {RESOURCE_KINDS.map((k) => (
                  <FilterChip key={k.id} pressed={filter.kind === k.id} onClick={() => setFilter((f) => ({ ...f, kind: f.kind === k.id ? "" : k.id }))}>
                    {k.filterLabel} <span className="ml-1.5 tabular text-ink-700">{counts[k.id]}</span>
                  </FilterChip>
                ))}
              </div>
              <div className="grow" />
              <label className="relative block min-w-[220px] max-md:order-first max-md:w-full">
                <span className="sr-only">Tìm học liệu</span>
                <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-500" aria-hidden />
                <TextInput type="search" className="rounded-full pl-10" placeholder="Tìm theo tên, môn, loại…" value={filter.query} onChange={(e) => setFilter((f) => ({ ...f, query: e.target.value }))} />
              </label>
              <label>
                <span className="sr-only">Môn</span>
                <select className={SELECT} value={filter.subjectId} onChange={(e) => setFilter((f) => ({ ...f, subjectId: e.target.value }))}>
                  <option value="">Mọi môn</option>
                  {subjectOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr-only">Tuần</span>
                <select className={SELECT} value={filter.week ?? ""} onChange={(e) => setFilter((f) => ({ ...f, week: e.target.value ? Number(e.target.value) : null }))}>
                  <option value="">Mọi tuần</option>
                  {weeks.map((w) => (
                    <option key={w} value={w}>
                      Tuần {w}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {shown.length === 0 ? (
              <EmptyBlock icon={<SearchX className="size-10 text-ink-500" aria-hidden />} title="Không có học liệu khớp bộ lọc">
                <p className="text-content text-ink-700">Thử chọn “Mọi môn” hoặc “Mọi tuần”, hoặc đổi từ khoá.</p>
                <Button variant="outline" onClick={() => setFilter(EMPTY_FILTER)}>
                  Xoá bộ lọc
                </Button>
              </EmptyBlock>
            ) : (
              <>
                <p className="sr-only" role="status" aria-live="polite">
                  {filtering ? `Có ${shown.length} học liệu khớp bộ lọc.` : `Có ${shown.length} học liệu.`}
                </p>
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 min-[1536px]:grid-cols-4">
                  {shown.map((r) => (
                    <li key={r.id} className="flex flex-col gap-2.5 rounded-2xl border border-line-200 bg-surface p-3">
                      <PreviewFrame resource={r} />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SubjectChip subjectId={r.subjectId} week={r.week} />
                        {r.isSample && <SampleChip />}
                      </div>
                      <h2 className="text-h3 leading-6 font-bold text-ink-900">{r.title}</h2>
                      <p className="text-content text-ink-700">{resourceMeta(r)}</p>
                      {r.source === "file" && !hasFile(r) && (
                        <p className="flex items-start gap-1.5 rounded-lg bg-warning-50 p-2 text-content text-ink-900">
                          <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden /> Tệp chưa có trên máy này (không nằm trong file sao lưu). Chọn lại tệp để dùng.
                        </p>
                      )}
                      {used(r) > 0 && <p className="text-content text-ink-700">Đã gắn ở {used(r)} giáo án</p>}
                      <div className="mt-auto flex items-center gap-1 pt-1">
                        {primaryAction(r)}
                        {r.kind === "worksheet" ? (
                          <Link href={`/bai-tap?tao=1&hoclieu=${r.id}`} className="inline-flex min-h-11 items-center rounded-full px-3 text-content font-semibold text-brand-700 hover:bg-brand-100">
                            Giao bài
                          </Link>
                        ) : (
                          <button type="button" onClick={() => setAttach(r)} className="inline-flex min-h-11 items-center rounded-full px-3 text-content font-semibold text-brand-700 hover:bg-brand-100">
                            Gắn vào giáo án
                          </button>
                        )}
                        <span className="ml-auto">
                          <ActionMenu
                            trigger={<Ellipsis className="size-5" aria-hidden />}
                            triggerLabel={`Thao tác: ${r.title}`}
                            triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
                            items={menu(r)}
                            up
                          />
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
        <p className="mt-4 flex items-start gap-2 text-content text-ink-700">
          <Info className="mt-0.5 size-4 shrink-0 text-ink-500" aria-hidden />
          <span>
            Tên và nội dung học liệu mẫu chỉ là ví dụ hư cấu. Ảnh xem trước là khung giữ chỗ (P8–P10). Link chỉ mở khi cô/thầy bấm “Mở”; app không tự vào link. Tệp tải lên lưu trong trình duyệt của máy này, không gửi đi đâu (đang dùng {formatBytes(usedBytes)} trên tối đa {formatBytes(RESOURCE_LIMITS.totalFileBytes)}). File sao lưu chỉ gồm tên và thông tin học liệu, KHÔNG gồm nội dung tệp.
          </span>
        </p>
      </Card>

      {openForm && (
        <ResourceFormModal
          key={`${openForm.editing?.id ?? "moi"}-${openForm.n}`}
          open
          editing={openForm.editing}
          all={all}
          defaultWeek={week && week > 0 ? Math.min(week, 35) : null}
          onClose={closeForm}
          onSave={save}
        />
      )}
      <AttachPlanModal resource={attach} data={data} onClose={() => setAttach(null)} />
      <Modal open={reading !== null} onClose={() => setReading(null)} title={reading?.title ?? ""} width={560} footer={<Button onClick={() => setReading(null)}>Đóng</Button>}>
        {reading && (
          <>
            <p className="mb-2 flex flex-wrap items-center gap-2">
              <SubjectChip subjectId={reading.subjectId} week={reading.week} />
              <Chip className="bg-surface-muted text-ink-900">Ghi chú</Chip>
            </p>
            <p className="whitespace-pre-wrap text-body text-ink-900">{reading.note}</p>
            <p className="mt-3 text-content text-ink-700">Môn: {resourceSubjectName(reading.subjectId)}</p>
          </>
        )}
      </Modal>
    </>
  );
}
