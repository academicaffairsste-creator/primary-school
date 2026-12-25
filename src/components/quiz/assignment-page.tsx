"use client";
/** Một lần giao: thống kê theo câu (không xếp hạng), em chưa làm, chọn em để làm bài trên màn hình, xem kết quả từng em. */
import { MonitorPlay, Printer, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, fmtDM, useDataGate } from "@/components/classes/bits";
import { Modal } from "@/components/ui/modal";
import { Button, ButtonLink, Card, Chip, ProgressBar, SampleChip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { QUIZ } from "@/config/quiz";
import { useMaskResults } from "@/lib/client/prefs";
import { useAppData } from "@/lib/client/data-context";
import { activeStudents } from "@/lib/classroom";
import { fullNameOf } from "@/lib/db/types";
import { attemptsOf } from "@/lib/quiz";
import { computeQuizStats, summarizeAttempt, visibleResult } from "@/lib/quiz-core";
import { questionsByIds } from "@/lib/quiz-bank";
import { normalizeWithMap } from "@/lib/search";
import { subjectName, subjectTint } from "@/lib/subjects";
import { RoundingNote, sectionCrumb } from "./bits";

export function AssignmentPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const masked = useMaskResults();
  const [find, setFind] = useState("");
  const [deleting, setDeleting] = useState(false);
  const data = state.data;
  const a = data?.quizAssignments.find((x) => x.id === id);

  const students = useMemo(() => (data && a ? activeStudents(data, a.classId) : []), [data, a]);
  const attempts = useMemo(() => (data && a ? attemptsOf(data, a.id) : []), [data, a]);
  const questions = useMemo(() => (a ? questionsByIds(a.questionIds) : []), [a]);
  const stats = useMemo(() => computeQuizStats(questions, attempts, students.map((s) => s.id)), [questions, attempts, students]);

  if (gate) return <>{gate}</>;
  if (!data) return <div role="status" className="text-content text-ink-600">Đang đọc bài đã giao…</div>;
  if (!a) return <NotFoundBlock title="Không tìm thấy bài đã giao" hint="Có thể bài đã bị xoá hoặc đường dẫn chưa đúng." backHref="/bai-tap?muc=trac-nghiem" backLabel="Về Bài trắc nghiệm" />;

  const cls = data.classes.find((c) => c.id === a.classId);
  const byStudent = new Map(attempts.map((t) => [t.studentId, t]));
  const tokens = normalizeWithMap(find).norm.split(/\s+/).filter(Boolean);
  const matches = (text: string) => {
    const { norm } = normalizeWithMap(text);
    return tokens.every((t) => norm.includes(t));
  };
  const shownStudents = students.filter((s) => tokens.length === 0 || matches(`${fullNameOf(s)} ${s.order}`));
  const takeHref = (sid: string) => `/bai-tap/giao/${a.id}/lam-bai?hs=${encodeURIComponent(sid)}`;

  const confirmDelete = async () => {
    setDeleting(false);
    try {
      const snap = await repo.deleteQuizAssignment(a.id);
      await reload();
      router.push("/bai-tap?muc=trac-nghiem");
      toast("success", `Đã xoá bài đã giao: ${a.title}${snap.attempts.length ? ` (và ${snap.attempts.length} bài làm)` : ""}`, {
        action: {
          label: "Hoàn tác",
          onClick: () =>
            void repo
              .restoreQuizAssignment(snap)
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác: bài và kết quả được trả lại."))
              .catch(() => toast("error", "Chưa hoàn tác được.")),
        },
      });
    } catch {
      toast("error", "Chưa xoá được.");
    }
  };

  return (
    <>
      <Crumbs items={[sectionCrumb(), { label: a.title }]} />
      <PageHead
        title={a.title}
        sub={
          <>
            Lớp {cls?.name ?? a.classId} · {a.questionIds.length} câu{a.durationMinutes ? ` · ${a.durationMinutes} phút` : ""} · Giao {fmtDM(a.assignedAt)}
            {a.dueDate ? ` · Hạn nộp ${fmtDM(a.dueDate)}` : ""}
          </>
        }
        actions={
          <>
            <ButtonLink href={`/bai-tap/de/${a.sourceId}/in?giao=${a.id}`} variant="outline">
              <Printer className="size-4" aria-hidden /> In đề
            </ButtonLink>
            <Button variant="danger-outline" onClick={() => setDeleting(true)}>
              <Trash2 className="size-4" aria-hidden /> Xoá lần giao
            </Button>
          </>
        }
      />
      <p className="mb-3 flex flex-wrap items-center gap-2">
        <Chip className={`px-3 py-1 text-[15px] leading-5 ${subjectTint(a.subjectId)}`}>{subjectName(a.subjectId)}</Chip>
        {a.practiceOnly && <Chip className="bg-warning-50 px-3 py-1 text-[15px] leading-5 text-warning-700">Chỉ luyện tập, không quy ra điểm</Chip>}
        {a.isSample && <SampleChip />}
      </p>
      {!a.practiceOnly && <RoundingNote className="mb-3" />}

      <div className="grid items-start gap-[18px] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card aria-labelledby="hs-lam" className="min-w-0">
          <h2 id="hs-lam" className="mb-1 text-h2 font-bold text-ink-900">
            Học sinh làm bài
          </h2>
          <p className="mb-2 text-content text-ink-700">
            <b className="tabular">
              {stats.attempted}/{students.length}
            </b>{" "}
            em đã làm. Bấm “Làm bài” rồi đưa máy cho em. Danh sách theo số thứ tự, không xếp hạng.
          </p>
          <ProgressBar value={stats.attempted} max={Math.max(students.length, 1)} label={`${stats.attempted} trên ${students.length} em đã làm`} />
          <label className="mt-3 flex h-11 items-center gap-2 rounded-full border border-line-200 bg-surface px-4 focus-within:border-brand-600 focus-within:shadow-[var(--sp-focus)]">
            <Search className="size-[18px] shrink-0 text-ink-500" aria-hidden />
            <span className="sr-only">Tìm em theo tên hoặc số thứ tự</span>
            <input
              type="search"
              value={find}
              onChange={(e) => setFind(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && shownStudents.length >= 1) router.push(takeHref(shownStudents[0].id));
              }}
              placeholder="Gõ tên hoặc số thứ tự rồi Enter để mở bài"
              className="h-full min-w-0 flex-1 bg-transparent text-body-sm text-ink-900 outline-none placeholder:text-ink-500 focus-visible:shadow-none!"
            />
          </label>
          <ul className="mt-2 flex flex-col">
            {shownStudents.map((s) => {
              const t = byStudent.get(s.id);
              const sum = t ? summarizeAttempt(t, a.practiceOnly) : null;
              return (
                <li key={s.id} className="flex min-h-12 items-center gap-x-3 border-b border-line-100 py-1.5 last:border-b-0">
                  <span className="w-8 shrink-0 text-right text-content text-ink-600 tabular">{s.order}</span>
                  <span className="min-w-0 flex-1 text-body text-ink-900">
                    {fullNameOf(s)}
                    {/* Kết quả nằm dưới tên để nút luôn cùng hàng */}
                    {sum && (
                      <span className="block text-content text-ink-700">
                        {visibleResult(sum, masked)}
                        {masked && <span className="sr-only">Đã che</span>}
                      </span>
                    )}
                  </span>
                  {!sum && <span className="text-content text-ink-700">Chưa làm</span>}
                  <ButtonLink href={takeHref(s.id)} variant={t ? "outline" : "primary"}>
                    <MonitorPlay className="size-4" aria-hidden /> {t ? "Xem / làm lại" : "Làm bài"}
                  </ButtonLink>
                </li>
              );
            })}
            {shownStudents.length === 0 && <li className="py-3 text-content text-ink-700">{students.length === 0 ? "Lớp này chưa có học sinh nào." : `Không có em nào khớp “${find}”.`}</li>}
          </ul>
        </Card>

        <Card aria-labelledby="tk-cau" className="min-w-0">
          <h2 id="tk-cau" className="mb-1 text-h2 font-bold text-ink-900">
            Tỉ lệ đúng từng câu
          </h2>
          {stats.attempted === 0 ? (
            <p className="py-3 text-content text-ink-700">Chưa có em nào nộp bài nên chưa có thống kê.</p>
          ) : masked ? (
            <p className="py-3 text-content text-ink-700">
            Đang “Che kết quả” nên thống kê được ẩn. Tắt “Che kết quả” ở thanh trên để xem.
            </p>
          ) : (
            <>
              {stats.reviewIds.length > 0 && (
                <p className="mb-2 rounded-lg bg-warning-50 px-3 py-2 text-content text-ink-900">
                  <b>Gợi ý ôn lại:</b> câu {stats.perQuestion.flatMap((s, i) => (s.needsReview ? [i + 1] : [])).join(", ")} có từ {Math.round(QUIZ.review.wrongShare * 100)}% số em làm chưa đúng.
                </p>
              )}
              <ol className="flex flex-col gap-2">
                {stats.perQuestion.map((s, i) => {
                  const q = questions[i];
                  return (
                    <li key={s.id} className="rounded-lg border border-line-100 p-2.5">
                      <p className="text-content text-ink-900">
                        <b>Câu {i + 1}.</b> {q?.q.length > 90 ? `${q.q.slice(0, 88)}…` : q?.q}
                      </p>
                      <div className="mt-1 flex items-center gap-3">
                        <div className="min-w-0 grow">
                          <ProgressBar value={s.correctCount} max={Math.max(s.attempts, 1)} label={`Câu ${i + 1}: ${s.correctCount} trên ${s.attempts} em làm đúng`} />
                        </div>
                        <span className="shrink-0 text-content font-bold tabular text-ink-900">
                          {s.correctCount}/{s.attempts} em đúng ({s.correctPercent ?? 0}%)
                        </span>
                        {s.needsReview && <Chip className="bg-warning-50 px-3 py-1 text-[15px] leading-5 text-warning-700">Nên ôn</Chip>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
          <h3 className="mt-4 mb-1 text-h3 font-bold text-ink-900">Em chưa làm ({stats.notDoneIds.length})</h3>
          <p className="text-content text-ink-700">
            {students.length === 0
              ? "Lớp này chưa có học sinh nào."
              : stats.notDoneIds.length === 0
              ? "Cả lớp đã làm."
              : students
                  .filter((s) => !byStudent.has(s.id))
                  .map(fullNameOf)
                  .join(", ")}
          </p>
          {(a.sourceKind === "exam" || data.quizzes.some((q) => q.id === a.sourceId)) && (
            <p className="mt-3 text-content text-ink-700">
              <Link href={`/bai-tap/de/${a.sourceId}`} className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
                Xem đề gốc
              </Link>
            </p>
          )}
        </Card>
      </div>

      {deleting && (
        <Modal
          open
          onClose={() => setDeleting(false)}
          role="alertdialog"
          title="Xoá lần giao này?"
          width={440}
          footer={
            <>
              <Button variant="outline" data-autofocus onClick={() => setDeleting(false)}>
                Giữ lại
              </Button>
              <Button variant="danger" onClick={() => void confirmDelete()}>
                <Trash2 className="size-[18px]" aria-hidden /> Xoá
              </Button>
            </>
          }
        >
          <p>
            <b className="text-ink-900">{a.title}</b> sẽ bị xoá cùng {attempts.length} bài làm của học sinh. Cô/thầy có thể “Hoàn tác” ngay sau khi xoá.
          </p>
        </Modal>
      )}
    </>
  );
}
