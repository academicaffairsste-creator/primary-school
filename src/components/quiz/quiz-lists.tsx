"use client";
/** Hai mục của trang Bài tập: "Bài trắc nghiệm" (đã soạn + đã giao) và "Đề thi thử" (24 đề, lọc theo môn/kỳ). */
import { Clock, Ellipsis, FileText, ListChecks, Pencil, Plus, Printer, Send, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHead, fmtDM, useDataGate } from "@/components/classes/bits";
import { ActionMenu, type MenuItem } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Button, ButtonLink, Card, Chip, ProgressBar, SampleChip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { EXAM_PERIOD_ORDER } from "@/config/quiz";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { toISODate } from "@/lib/date";
import type { QuizAssignmentRecord, QuizRecord } from "@/lib/db/types";
import { isPastDue, overviewOf, sourceOfExam, sourceOfQuiz, type QuizSource } from "@/lib/quiz";
import { EXAM_PERIOD_LABEL, examSubjects, listExams, type MockExam } from "@/lib/quiz-exams";
import { subjectName, subjectTint } from "@/lib/subjects";
import { GiveModal } from "./give-modal";
import { pillClass, RoundingNote, SectionNav } from "./bits";

// ---------------------------------------------------------------------------
// Bài trắc nghiệm
// ---------------------------------------------------------------------------

export function QuizListPage() {
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const now = useNow();
  const [giving, setGiving] = useState<QuizSource | null>(null);
  const [deleting, setDeleting] = useState<QuizRecord | null>(null);
  const data = state.data;
  const today = now ? toISODate(now) : null;

  const assigned = useMemo(() => (data ? [...data.quizAssignments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : []), [data]);
  const quizzes = useMemo(() => (data ? [...data.quizzes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) : []), [data]);

  if (gate) {
    return (
      <>
        <SectionNav active="trac-nghiem" />
        <PageHead title="Bài trắc nghiệm" />
        {gate}
      </>
    );
  }
  if (!data || !today) return <div role="status" className="text-content text-ink-600">Đang đọc bài trắc nghiệm trên máy…</div>;

  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? id;

  const confirmDelete = async () => {
    const q = deleting;
    if (!q) return;
    setDeleting(null);
    try {
      const old = await repo.deleteQuiz(q.id);
      await reload();
      toast("success", `Đã xoá bài trắc nghiệm: ${q.title}`, {
        action: {
          label: "Hoàn tác",
          onClick: () =>
            void (old ? repo.saveQuiz(old) : Promise.resolve())
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác."))
              .catch(() => toast("error", "Chưa hoàn tác được.")),
        },
      });
    } catch {
      toast("error", "Chưa xoá được bài.");
    }
  };

  const menu = (q: QuizRecord): MenuItem[] => [
    { key: "edit", label: "Sửa bài", icon: <Pencil aria-hidden />, href: `/bai-tap/trac-nghiem/tao?sua=${q.id}` },
    { key: "print", label: "In bài", icon: <Printer aria-hidden />, href: `/bai-tap/de/${q.id}/in` },
    { key: "delete", label: "Xoá bài", icon: <Trash2 aria-hidden />, danger: true, separatorBefore: true, onSelect: () => setDeleting(q) },
  ];

  return (
    <>
      <SectionNav active="trac-nghiem" />
      <PageHead
        title="Bài trắc nghiệm"
        sub="Soạn từ ngân hàng câu hỏi, giao cho lớp, học sinh làm trên màn hình, máy chấm tự động"
        actions={
          <ButtonLink href="/bai-tap/trac-nghiem/tao" className="min-h-12 px-6">
            <Plus className="size-[18px]" aria-hidden /> Tạo bài trắc nghiệm
          </ButtonLink>
        }
      />
      <div className="grid max-w-[980px] gap-[18px]">
        <section aria-labelledby="da-giao" className="flex flex-col gap-3">
          <h2 id="da-giao" className="text-h2 font-bold text-ink-900">
            Đã giao ({assigned.length})
          </h2>
          {assigned.length === 0 && (
            <Card>
              <p className="py-3 text-center text-content text-ink-700">Chưa giao bài trắc nghiệm hay đề thi thử nào. Soạn một bài hoặc mở “Đề thi thử”, rồi bấm “Giao cho lớp”.</p>
            </Card>
          )}
          {assigned.map((a) => (
            <AssignedRow key={a.id} a={a} className={className(a.classId)} today={today} overview={overviewOf(data, a)} />
          ))}
        </section>

        <section aria-labelledby="da-soan" className="flex flex-col gap-3">
          <h2 id="da-soan" className="text-h2 font-bold text-ink-900">
            Bài đã soạn ({quizzes.length})
          </h2>
          {quizzes.length === 0 && (
            <Card>
              <p className="py-3 text-center text-content text-ink-700">Chưa có bài trắc nghiệm nào. Bấm “Tạo bài trắc nghiệm” để chọn môn, bài và số câu.</p>
            </Card>
          )}
          {quizzes.map((q) => (
            <article key={q.id} aria-label={q.title} className="grid items-center gap-x-4 gap-y-2 rounded-2xl bg-surface p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <h3 className="text-h3 font-bold text-ink-900">
                  <Link href={`/bai-tap/de/${q.id}`} className="-my-2.5 inline-block py-2.5 hover:underline">
                    {q.title}
                  </Link>
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-content text-ink-700">
                  <Chip className={`px-3 py-1 text-[15px] leading-5 ${subjectTint(q.subjectId)}`}>{subjectName(q.subjectId)}</Chip>
                  <span>{q.questionIds.length} câu</span>
                  <span>Sửa {fmtDM(q.updatedAt.slice(0, 10))}</span>
                  {q.isSample && <SampleChip />}
                </p>
              </div>
              <div className="flex items-center gap-1 sm:justify-end">
                <ButtonLink href={`/bai-tap/de/${q.id}`} variant="outline">
                  <ListChecks className="size-4" aria-hidden /> Xem đề
                </ButtonLink>
                <Button onClick={() => setGiving(sourceOfQuiz(q))}>
                  <Send className="size-[18px]" aria-hidden /> Giao cho lớp
                </Button>
                <ActionMenu trigger={<Ellipsis className="size-5" aria-hidden />} triggerLabel={`Thao tác: ${q.title}`} triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100" items={menu(q)} />
              </div>
            </article>
          ))}
        </section>
      </div>
      {giving && <GiveModal source={giving} onClose={() => setGiving(null)} />}
      {deleting && (
        <Modal
          open
          onClose={() => setDeleting(null)}
          role="alertdialog"
          title="Xoá bài trắc nghiệm này?"
          width={440}
          footer={
            <>
              <Button variant="outline" data-autofocus onClick={() => setDeleting(null)}>
                Giữ lại
              </Button>
              <Button variant="danger" onClick={() => void confirmDelete()}>
                <Trash2 className="size-[18px]" aria-hidden /> Xoá bài
              </Button>
            </>
          }
        >
          <p>
            <b className="text-ink-900">{deleting.title}</b> sẽ bị xoá khỏi danh sách bài đã soạn. Các lần đã giao và kết quả của học sinh vẫn còn. Cô/thầy có thể “Hoàn tác” ngay sau khi xoá.
          </p>
        </Modal>
      )}
    </>
  );
}

function AssignedRow({ a, className, today, overview }: { a: QuizAssignmentRecord; className: string; today: string; overview: ReturnType<typeof overviewOf> }) {
  return (
    <article aria-label={a.title} className="grid items-center gap-x-4 gap-y-2 rounded-2xl bg-surface p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <h3 className="text-h3 font-bold text-ink-900">{a.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-content text-ink-700">
          <Chip className={`px-3 py-1 text-[15px] leading-5 ${subjectTint(a.subjectId)}`}>
            {subjectName(a.subjectId)} · {className}
          </Chip>
          <span>{a.sourceKind === "exam" ? "Đề thi thử" : "Bài trắc nghiệm"}</span>
          <span>{a.questionIds.length} câu</span>
          <span>Giao {fmtDM(a.assignedAt)}</span>
          {a.dueDate && <span>{isPastDue(a, today) ? `Đã qua hạn ${fmtDM(a.dueDate)}` : `Hạn nộp ${fmtDM(a.dueDate)}`}</span>}
          {a.practiceOnly && <Chip className="bg-warning-50 px-3 py-1 text-[15px] leading-5 text-warning-700">Chỉ luyện tập</Chip>}
          {a.isSample && <SampleChip />}
        </p>
      </div>
      <ButtonLink href={`/bai-tap/giao/${a.id}`} variant="outline" className="sm:justify-self-end">
        Thống kê và làm bài
      </ButtonLink>
      <div className="sm:col-span-2">
        <p className="mb-1 text-content text-ink-900 tabular">
          <b>
            {overview.done}/{overview.total}
          </b>{" "}
          em đã làm
        </p>
        <ProgressBar value={overview.done} max={Math.max(overview.total, 1)} label={`${overview.done} trên ${overview.total} em đã làm`} />
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Đề thi thử
// ---------------------------------------------------------------------------

export function ExamLibraryPage() {
  const gate = useDataGate();
  const [giving, setGiving] = useState<QuizSource | null>(null);
  const [subject, setSubject] = useState("");
  const [period, setPeriod] = useState("");
  const exams = useMemo(() => listExams({ subject: subject || undefined, periodId: period || undefined }), [subject, period]);

  if (gate) {
    return (
      <>
        <SectionNav active="de-thi" />
        <PageHead title="Đề thi thử" />
        {gate}
      </>
    );
  }

  return (
    <>
      <SectionNav active="de-thi" />
      <PageHead title="Đề thi thử" sub={`${exams.length} đề · Đề ôn tập tự soạn theo SGK, không phải đề chính thức`} />
      <div className="mb-4 flex max-w-[980px] flex-col gap-2">
        <div role="group" aria-label="Lọc theo môn" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={subject === ""} className={pillClass(subject === "")} onClick={() => setSubject("")}>
            Mọi môn
          </button>
          {examSubjects().map((s) => (
            <button key={s} type="button" aria-pressed={subject === s} className={pillClass(subject === s)} onClick={() => setSubject(s)}>
              {subjectName(s)}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Lọc theo kỳ" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={period === ""} className={pillClass(period === "")} onClick={() => setPeriod("")}>
            Mọi kỳ
          </button>
          {EXAM_PERIOD_ORDER.map((p) => (
            <button key={p} type="button" aria-pressed={period === p} className={pillClass(period === p)} onClick={() => setPeriod(p)}>
              {EXAM_PERIOD_LABEL[p]}
            </button>
          ))}
        </div>
        <RoundingNote className="mt-1" />
      </div>
      <div className="grid max-w-[980px] gap-3 md:grid-cols-2">
        {exams.map((e) => (
          <ExamCard key={e.id} exam={e} onGive={() => setGiving(sourceOfExam(e))} />
        ))}
        {exams.length === 0 && (
          <Card className="md:col-span-2">
            <p className="py-3 text-center text-content text-ink-700">Không có đề nào khớp bộ lọc.</p>
          </Card>
        )}
      </div>
      {giving && <GiveModal source={giving} onClose={() => setGiving(null)} />}
    </>
  );
}

function ExamCard({ exam, onGive }: { exam: MockExam; onGive: () => void }) {
  return (
    <article aria-label={exam.title} className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-card">
      <h2 className="text-h3 font-bold text-ink-900">
        <Link href={`/bai-tap/de/${exam.id}`} className="-my-2.5 inline-block py-2.5 hover:underline">
          {exam.title}
        </Link>
      </h2>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-content text-ink-700">
        <Chip className={`px-3 py-1 text-[15px] leading-5 ${subjectTint(exam.subject)}`}>{subjectName(exam.subject)}</Chip>
        <span>{EXAM_PERIOD_LABEL[exam.periodId]}</span>
        <span className="inline-flex items-center gap-1">
          <FileText className="size-4" aria-hidden /> {exam.totalQuestions} câu
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="size-4" aria-hidden /> {exam.durationMinutes} phút
        </span>
      </p>
      <p className="text-content text-ink-700">Phạm vi: {exam.scope}</p>
      {exam.practiceOnly && (
        <p className="flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2 text-content text-ink-900">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden />
          <span>
            Chỉ luyện tập: {subjectName(exam.subject)} không có bài kiểm tra định kì tính điểm. Kết quả hiện tỉ lệ câu đúng, không quy ra điểm.
          </span>
        </p>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <ButtonLink href={`/bai-tap/de/${exam.id}`} variant="outline">
          Mở đề
        </ButtonLink>
        <Button onClick={onGive}>
          <Send className="size-[18px]" aria-hidden /> Giao cho lớp
        </Button>
        <ButtonLink href={`/bai-tap/de/${exam.id}/in`} variant="outline">
          <Printer className="size-4" aria-hidden /> In
        </ButtonLink>
      </div>
    </article>
  );
}
