"use client";
/** Trang Bài tập (M7): danh sách Cần chấm / Đã giao / Đã chấm / Nháp; tạo bài; mở màn Chấm nhanh (?cham=mã). */
import { ClipboardCheck, Ellipsis, Eye, Pencil, PencilLine, Plus, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHead, fmtDM, useDataGate } from "@/components/classes/bits";
import { ActionMenu, type MenuItem } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Placeholder } from "@/components/ui/placeholder";
import { Button, ButtonLink, Card, CardTitle, Chip, ProgressBar, SampleChip } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { assignmentBucket, progressForAssignment, type HomeworkBucket } from "@/lib/assignments";
import { toISODate } from "@/lib/date";
import type { AssignmentRecord } from "@/lib/db/types";
import { subjectName, subjectTint } from "@/lib/subjects";
import { AssignmentFormModal, type AssignmentPrefill } from "./assignment-form-modal";
import { progressText } from "./bits";
import { GradeView } from "./grade-view";
import { ExamLibraryPage, QuizListPage } from "@/components/quiz/quiz-lists";
import { SectionNav } from "@/components/quiz/bits";

const TAB_ORDER: HomeworkBucket[] = ["need", "given", "done", "draft"];
const TAB_LABEL: Record<HomeworkBucket, string> = { need: "Cần chấm", given: "Đã giao", done: "Đã chấm", draft: "Nháp" };

export function HomeworkPage() {
  const search = useSearchParams();
  const cham = search.get("cham");
  if (cham) return <GradeView assignmentId={cham} />;
  const muc = search.get("muc");
  if (muc === "trac-nghiem") return <QuizListPage />;
  if (muc === "de-thi") return <ExamLibraryPage />;
  return <HomeworkList />;
}

function HomeworkList() {
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const router = useRouter();
  const search = useSearchParams();
  const now = useNow();
  const data = state.data;
  const [tab, setTab] = useState<HomeworkBucket | null>(null);
  const [classId, setClassId] = useState("");
  const [form, setForm] = useState<{ editing: AssignmentRecord | null; prefill: AssignmentPrefill; n: number } | null>(null);
  const [deleting, setDeleting] = useState<AssignmentRecord | null>(null);

  // "?tao=1&giaoan=…&hoclieu=…" (từ Giáo án hoặc Thư viện): mở sẵn hộp tạo bài
  const wantNew = search.get("tao") === "1";
  const planParam = search.get("giaoan");
  const resParam = search.get("hoclieu");
  const urlForm = wantNew && data ? { editing: null, prefill: { planId: planParam ?? undefined, resourceId: resParam ?? undefined }, n: -1 } : null;
  const openForm = form ?? urlForm;
  const closeForm = () => {
    setForm(null);
    if (wantNew) router.replace("/bai-tap");
  };

  const today = now ? toISODate(now) : null;
  const rows = useMemo(() => {
    if (!data || !today) return [];
    return data.assignments
      .filter((a) => !classId || a.classId === classId)
      .map((a) => ({ a, bucket: assignmentBucket(a, today), progress: progressForAssignment(data, a) }))
      .sort((x, y) => y.a.dueDate.localeCompare(x.a.dueDate) || x.a.title.localeCompare(y.a.title, "vi"));
  }, [data, today, classId]);

  if (gate) {
    return (
      <>
        <PageHead title="Bài tập cần chấm" />
        {gate}
      </>
    );
  }
  if (!data || !today) return <div role="status" className="text-content text-ink-600">Đang đọc bài tập trên máy…</div>;

  const counts: Record<HomeworkBucket, number> = { need: 0, given: 0, done: 0, draft: 0 };
  for (const r of rows) counts[r.bucket]++;
  const active: HomeworkBucket = tab ?? (counts.need > 0 ? "need" : counts.given > 0 ? "given" : counts.done > 0 ? "done" : counts.draft > 0 ? "draft" : "need");
  const shown = rows.filter((r) => r.bucket === active);
  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? id;
  const noneAtAll = data.assignments.length === 0;

  /** Lưu một thay đổi trạng thái kèm "Hoàn tác". */
  const change = async (before: AssignmentRecord, after: AssignmentRecord, message: string) => {
    try {
      await repo.saveAssignment(after);
      await reload();
      toast("success", message, {
        action: {
          label: "Hoàn tác",
          onClick: () =>
            void repo
              .saveAssignment(before)
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác."))
              .catch(() => toast("error", "Chưa hoàn tác được.")),
        },
      });
    } catch {
      toast("error", "Chưa lưu được. Cô/thầy thử lại nhé.");
    }
  };
  const stamp = (a: AssignmentRecord, patch: Partial<AssignmentRecord>): AssignmentRecord => ({ ...a, ...patch, updatedAt: new Date().toISOString() });

  const saveForm = async (a: AssignmentRecord) => {
    const editing = openForm?.editing;
    await repo.saveAssignment(a);
    await reload();
    closeForm();
    setTab(a.status === "draft" ? "draft" : null);
    toast("success", a.status === "draft" ? `Đã lưu nháp: ${a.title}` : editing ? `Đã lưu thay đổi: ${a.title}` : `Đã giao bài: ${a.title}`);
  };

  const confirmDelete = async () => {
    const a = deleting;
    if (!a) return;
    setDeleting(null);
    try {
      const snap = await repo.deleteAssignment(a.id);
      await reload();
      toast("success", `Đã xoá bài tập: ${a.title}${snap.submissions.length ? ` (và ${snap.submissions.length} kết quả chấm)` : ""}`, {
        action: {
          label: "Hoàn tác",
          onClick: () =>
            void repo
              .restoreAssignment(snap)
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác: bài tập và kết quả chấm được trả lại."))
              .catch(() => toast("error", "Chưa hoàn tác được.")),
        },
      });
    } catch {
      toast("error", "Chưa xoá được bài tập.");
    }
  };

  const menu = (a: AssignmentRecord, bucket: HomeworkBucket): MenuItem[] => [
    { key: "edit", label: "Sửa bài tập", icon: <Pencil aria-hidden />, onSelect: () => setForm({ editing: a, prefill: {}, n: Date.now() }) },
    ...(bucket === "done" ? [{ key: "reopen", label: "Mở lại để chấm", icon: <RotateCcw aria-hidden />, onSelect: () => void change(a, stamp(a, { doneAt: undefined }), `Đã mở lại để chấm: ${a.title}`) }] : []),
    ...(bucket === "need" ? [{ key: "finish", label: "Đánh dấu đã chấm xong", icon: <ClipboardCheck aria-hidden />, onSelect: () => void change(a, stamp(a, { doneAt: today }), `Đã chấm xong: ${a.title}`) }] : []),
    ...(a.collectedAt && bucket === "need" && a.dueDate > today ? [{ key: "uncollect", label: "Chưa thu (trả về Đã giao)", icon: <RotateCcw aria-hidden />, onSelect: () => void change(a, stamp(a, { collectedAt: undefined }), `Đã trả về Đã giao: ${a.title}`) }] : []),
    { key: "delete", label: "Xoá bài tập", icon: <Trash2 aria-hidden />, danger: true, separatorBefore: true, onSelect: () => setDeleting(a) },
  ];

  const tabItems = TAB_ORDER.map((id) => ({ id, label: `${TAB_LABEL[id]} (${counts[id]})` }));

  return (
    <>
      <SectionNav active="bai-tap" />
      <PageHead
        title="Bài tập cần chấm"
        sub={
          <>
            <span lang="en">Homework</span> · Danh sách việc của giáo viên · Học sinh không làm bài trên app
          </>
        }
        actions={
          <Button className="min-h-12 px-6" onClick={() => setForm({ editing: null, prefill: {}, n: Date.now() })}>
            <Plus className="size-[18px]" aria-hidden /> Tạo bài tập
          </Button>
        }
      />

      <div className="grid items-start gap-[18px] 2xl:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-label="Danh sách bài tập" className="min-w-0">
          {noneAtAll ? (
            <Card>
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <Placeholder id="p13" className="h-[180px] w-[240px]" />
                <h2 className="text-h2 font-bold text-ink-900">Chưa có bài tập nào</h2>
                <p className="max-w-md text-content text-ink-700">Khi giao bài, bài sẽ hiện ở đây. Đến hạn thu, bài chuyển sang “Cần chấm”.</p>
                <Button className="min-h-12 px-6" onClick={() => setForm({ editing: null, prefill: {}, n: Date.now() })}>
                  Tạo bài tập đầu tiên
                </Button>
              </div>
            </Card>
          ) : (
            <>
              <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                <Tabs<HomeworkBucket> label="Trạng thái bài tập" idPrefix="bt" value={active} items={tabItems} onChange={setTab} />
                {data.classes.length > 1 && (
                  <label className="mb-4">
                    <span className="sr-only">Lớp</span>
                    <select className="min-h-11 rounded-full border border-line-200 bg-surface px-4 text-content text-ink-900" value={classId} onChange={(e) => setClassId(e.target.value)}>
                      <option value="">Mọi lớp</option>
                      {data.classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          Lớp {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <div id={`bt-panel-${active}`} role="tabpanel" aria-labelledby={`bt-tab-${active}`} className="flex flex-col gap-3">
                {shown.length === 0 && (
                  <Card>
                    <p className="py-4 text-center text-content text-ink-700">
                      {active === "need" ? "Không có bài nào cần chấm. Khi giao bài mới và đến hạn thu, bài sẽ hiện ở đây." : active === "given" ? "Chưa có bài nào đang chờ đến hạn thu." : active === "done" ? "Chưa có bài nào chấm xong." : "Không có bài nháp."}
                    </p>
                  </Card>
                )}
                {shown.map(({ a, bucket, progress }) => {
                  const lessonLabel = a.lessonPlanId ? (data.lessonPlans.find((p) => p.id === a.lessonPlanId)?.title ?? a.lessonTitle) : a.lessonTitle;
                  const resource = a.resourceId ? data.resources.find((r) => r.id === a.resourceId) : undefined;
                  return (
                    <article key={a.id} className="grid items-center gap-x-4 gap-y-3 rounded-2xl bg-surface p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_auto]" aria-label={a.title}>
                      <div className="min-w-0">
                        <h2 className="text-h3 leading-6 font-bold text-ink-900">{a.title}</h2>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-content text-ink-700">
                          <Chip className={`px-3 py-1 text-[15px] leading-5 ${subjectTint(a.subjectId)}`}>
                            {subjectName(a.subjectId)} · {className(a.classId)}
                          </Chip>
                          <span>Giao {fmtDM(a.assignedAt)}</span>
                          <span>{bucket === "done" && a.doneAt ? `Chấm xong ${fmtDM(a.doneAt)}` : `Hạn thu ${fmtDM(a.dueDate)}`}</span>
                          {lessonLabel && (
                            <span>
                              Từ giáo án{" "}
                              {a.lessonPlanId ? (
                                <Link href={`/giao-an/${a.lessonPlanId}`} className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
                                  {lessonLabel}
                                </Link>
                              ) : (
                                lessonLabel
                              )}
                            </span>
                          )}
                          {resource && <span>Phiếu: {resource.title}</span>}
                          {a.isSample && <SampleChip />}
                        </p>
                        {a.description && <p className="mt-1.5 text-content text-ink-700">{a.description}</p>}
                      </div>
                      <div className="flex items-center gap-1 sm:justify-end">
                        {bucket === "need" && (
                          <ButtonLink href={`/bai-tap?cham=${a.id}`} className="min-h-12 px-6">
                            <PencilLine className="size-[18px]" aria-hidden /> Chấm nhanh
                          </ButtonLink>
                        )}
                        {bucket === "given" && (
                          <Button variant="outline" onClick={() => void change(a, stamp(a, { collectedAt: today }), `Đã thu bài: ${a.title}`)}>
                            Đánh dấu đã thu
                          </Button>
                        )}
                        {bucket === "done" && (
                          <ButtonLink href={`/bai-tap?cham=${a.id}`} variant="outline">
                            <Eye className="size-4" aria-hidden /> Xem lại
                          </ButtonLink>
                        )}
                        {bucket === "draft" && (
                          <Button onClick={() => void change(a, stamp(a, { status: "assigned" }), `Đã giao bài: ${a.title}`)}>Đánh dấu đã giao</Button>
                        )}
                        <ActionMenu
                          trigger={<Ellipsis className="size-5" aria-hidden />}
                          triggerLabel={`Thao tác: ${a.title}`}
                          triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
                          items={menu(a, bucket)}
                        />
                      </div>
                      {(bucket === "need" || bucket === "done" || (bucket === "given" && progress.graded > 0)) && (
                        <div className="sm:col-span-2">
                          <p className="mb-1 text-content text-ink-900 tabular">
                            <b>{progressText(progress)}</b>
                          </p>
                          <ProgressBar value={progress.graded} max={Math.max(progress.submitted, 1)} label={`Đã chấm ${progress.graded} trên ${progress.submitted} bài`} />
                        </div>
                      )}
                      {bucket === "given" && <p className="text-content text-ink-700 sm:col-span-2">Chưa đến hạn thu. Đến hạn sẽ chuyển sang “Cần chấm”.</p>}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>

        <aside className="grid gap-[18px] md:grid-cols-2 2xl:grid-cols-1" aria-label="Hướng dẫn">
          <Card aria-labelledby="cach-cham">
            <CardTitle id="cach-cham" vi="Cách chấm" />
            <ul className="flex list-disc flex-col gap-2 pl-5 text-content text-ink-700">
              <li>
                Chọn mức <b>Tốt · Đạt · Luyện thêm</b> hoặc viết nhận xét ngắn. Cả hai đều không bắt buộc.
              </li>
              <li>Không cho điểm số thường xuyên (đánh giá thường xuyên bằng nhận xét).</li>
              <li>Mức chấm bài chỉ giúp cô/thầy theo dõi, không xếp hạng và không vào học bạ.</li>
            </ul>
          </Card>
          <Card aria-labelledby="tao-tu-giao-an">
            <CardTitle id="tao-tu-giao-an" vi="Tạo từ giáo án" />
            <p className="text-content text-ink-700">Mở giáo án rồi bấm “Tạo bài tập” để mang sẵn tên bài và phiếu học liệu.</p>
            <ButtonLink href="/giao-an" variant="outline" className="mt-3 w-full">
              Về danh sách giáo án
            </ButtonLink>
          </Card>
        </aside>
      </div>

      {openForm && <AssignmentFormModal key={openForm.n} data={data} today={today} editing={openForm.editing} prefill={openForm.prefill} onClose={closeForm} onSave={saveForm} />}
      {deleting && <DeleteDialog a={deleting} onCancel={() => setDeleting(null)} onConfirm={() => void confirmDelete()} />}
    </>
  );
}

function DeleteDialog({ a, onCancel, onConfirm }: { a: AssignmentRecord; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal
      open
      onClose={onCancel}
      role="alertdialog"
      title="Xoá bài tập này?"
      width={440}
      footer={
        <>
          <Button variant="outline" data-autofocus onClick={onCancel}>
            Giữ lại
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            <Trash2 className="size-[18px]" aria-hidden /> Xoá bài tập
          </Button>
        </>
      }
    >
      <p>
        <b className="text-ink-900">{a.title}</b> sẽ bị xoá cùng kết quả chấm của bài này. Cô/thầy có thể bấm “Hoàn tác” ngay sau khi xoá.
      </p>
    </Modal>
  );
}
