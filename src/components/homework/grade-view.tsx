"use client";
/** Màn "Chấm nhanh": mức Tốt/Đạt/Luyện thêm + nhận xét ngắn + "Chưa nộp". Không điểm số, không xếp hạng. Tự lưu từng dòng. */
import { Check, CheckCheck } from "lucide-react";
import { useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, fmtDM, useDataGate } from "@/components/classes/bits";
import { DraftInput } from "@/components/gradebook/bits";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Button, ButtonLink, Card, ProgressBar } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { HOMEWORK_LEVELS, HOMEWORK_LIMITS, HOMEWORK_QUICK_LEVEL } from "@/config/homework";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { activeStudents } from "@/lib/classroom";
import { progressOf, studentsToFill, submissionsOf, type SubmissionPatch } from "@/lib/assignments";
import { toISODate } from "@/lib/date";
import { fullNameOf } from "@/lib/db/types";
import { subjectName } from "@/lib/subjects";
import { HomeworkLevelSeg, progressText } from "./bits";

export function GradeView({ assignmentId }: { assignmentId: string }) {
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const now = useNow();
  const masked = useMaskResults();
  const [onlyTodo, setOnlyTodo] = useState(false);
  const data = state.data;

  if (gate) return <>{gate}</>;
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang đọc bài tập trên máy…</div>;
  const a = data.assignments.find((x) => x.id === assignmentId);
  if (!a) return <NotFoundBlock title="Không tìm thấy bài tập này" hint="Có thể bài tập đã bị xoá hoặc đường dẫn chưa đúng." backHref="/bai-tap" backLabel="Về danh sách bài tập" />;

  const cls = data.classes.find((c) => c.id === a.classId);
  const students = activeStudents(data, a.classId);
  const subs = submissionsOf(data, a.id);
  const byStudent = new Map(subs.map((s) => [s.studentId, s]));
  const progress = progressOf(students, subs);
  const todo = studentsToFill(students, subs);
  const today = toISODate(now);
  const rows = onlyTodo ? students.filter((s) => todo.includes(s.id)) : students;
  const quick = HOMEWORK_LEVELS.find((l) => l.code === HOMEWORK_QUICK_LEVEL);

  const patch = async (studentId: string, p: SubmissionPatch) => {
    try {
      await repo.patchSubmission(a.id, studentId, p, new Date());
      await reload();
    } catch (e) {
      toast("error", e instanceof Error ? `Chưa lưu được: ${e.message}` : "Chưa lưu được. Cô/thầy thử lại nhé.");
    }
  };

  const fillRest = async () => {
    try {
      const n = await repo.fillSubmissionLevel(a.id, HOMEWORK_QUICK_LEVEL, new Date());
      await reload();
      toast("success", n > 0 ? `Đã đặt “${quick?.label}” cho ${n} em chưa chấm. Cô/thầy đổi lại từng em nếu cần.` : "Mọi em đều đã có mức hoặc đã đánh dấu “Chưa nộp”.");
    } catch {
      toast("error", "Chưa lưu được. Cô/thầy thử lại nhé.");
    }
  };

  const toggleDone = async () => {
    const before = a;
    const after = { ...a, doneAt: a.doneAt ? undefined : today, updatedAt: new Date().toISOString() };
    try {
      await repo.saveAssignment(after);
      await reload();
      toast("success", after.doneAt ? "Đã đánh dấu chấm xong. Bài chuyển sang tab “Đã chấm”." : "Đã mở lại để chấm.", {
        action: { label: "Hoàn tác", onClick: () => void repo.saveAssignment(before).then(reload) },
      });
    } catch {
      toast("error", "Chưa lưu được.");
    }
  };

  return (
    <>
      <Crumbs items={[{ label: "Bài tập", href: "/bai-tap" }, { label: "Chấm nhanh" }]} />
      <PageHead
        title={`Chấm nhanh · ${a.title}`}
        sub={
          <>
            {subjectName(a.subjectId)} · {cls?.name ?? a.classId} · Hạn thu {fmtDM(a.dueDate)} · <span className="tabular">{progressText(progress)}</span> · Tự lưu từng dòng
          </>
        }
        actions={
          <>
            <Button variant="outline" onClick={() => void fillRest()} disabled={masked || todo.length === 0} title={masked ? "Đang che kết quả" : undefined}>
              Đặt “{quick?.label}” cho em chưa chấm{todo.length > 0 ? ` (${todo.length})` : ""}
            </Button>
            <Button variant="outline" onClick={() => void toggleDone()}>
              <CheckCheck className="size-[18px]" aria-hidden /> {a.doneAt ? "Mở lại để chấm" : "Đánh dấu đã chấm xong"}
            </Button>
            <ButtonLink href="/bai-tap" className="min-h-12 px-6">
              <Check className="size-[18px]" aria-hidden /> Xong
            </ButtonLink>
          </>
        }
      />

      <Card>
        <div className="mb-3 max-w-md">
          <ProgressBar value={progress.graded} max={Math.max(progress.submitted, 1)} label={`Đã chấm ${progress.graded} trên ${progress.submitted} bài`} />
        </div>
        <p className="mb-3 text-content text-ink-700">
          Bấm một mức, hoặc gõ nhận xét ngắn. Để trống nếu chưa muốn ghi, không sao cả. Mức này chỉ để theo dõi, không có điểm số, không xếp hạng và không vào học bạ.
          {masked && " Đang che kết quả: mức và nhận xét hiện “•••”, bật lại hiển thị để chấm."}
        </p>
        <label className="mb-3 flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-content font-semibold text-ink-900">
          <input type="checkbox" checked={onlyTodo} onChange={(e) => setOnlyTodo(e.target.checked)} className="size-5 accent-[#1f7d47]" />
          Chỉ hiện em chưa chấm
        </label>
        {students.length === 0 ? (
          <p className="rounded-lg bg-surface-muted p-3 text-content">Lớp {cls?.name} chưa có học sinh đang học.</p>
        ) : rows.length === 0 ? (
          <p className="rounded-lg bg-success-50 p-3 text-content text-ink-900">Mọi em đều đã chấm hoặc đã đánh dấu “Chưa nộp”.</p>
        ) : (
          <ul aria-label="Danh sách học sinh" className="divide-y divide-line-100">
            {rows.map((st) => {
              const sub = byStudent.get(st.id);
              const name = fullNameOf(st);
              const notSubmitted = !!sub?.notSubmitted;
              return (
                <li key={st.id} className="grid items-center gap-x-4 gap-y-2 py-2.5 md:grid-cols-[36px_minmax(150px,1fr)_auto_minmax(180px,1.4fr)_auto]">
                  <span className="text-content text-ink-600 tabular max-md:hidden">{String(st.order).padStart(2, "0")}</span>
                  <b className="text-content text-ink-900">
                    <span className="text-ink-600 tabular md:hidden">{String(st.order).padStart(2, "0")} · </span>
                    {name}
                  </b>
                  <span>
                    <Sensitive>
                      <HomeworkLevelSeg value={sub?.level} disabled={notSubmitted} label={`Mức của ${name}`} onChange={(v) => void patch(st.id, { type: "level", level: v })} />
                    </Sensitive>
                  </span>
                  <DraftInput
                    value={sub?.comment ?? ""}
                    label={`Nhận xét ${name}`}
                    maxLength={HOMEWORK_LIMITS.comment}
                    placeholder="Nhận xét ngắn"
                    onCommit={(raw) => void patch(st.id, { type: "comment", text: raw })}
                    className={notSubmitted ? "opacity-60" : ""}
                  />
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-content text-ink-900">
                    <input type="checkbox" className="size-5 accent-[#1f7d47]" checked={notSubmitted} onChange={(e) => void patch(st.id, { type: "notSubmitted", value: e.target.checked })} />
                    Chưa nộp
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-content text-ink-700">Em chưa nộp không bị đánh dấu gì ngoài chữ “Chưa nộp”. Em đã chuyển đi không hiện trong danh sách chấm.</p>
      </Card>
    </>
  );
}
