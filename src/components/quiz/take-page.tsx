"use client";
/**
 * Chế độ làm bài trên màn hình: giáo viên chọn em rồi giao máy. Từng câu một, chữ to, nút chọn lớn,
 * đồng hồ (tắt được), tự lưu tạm để tải lại không mất, không hiện đáp án trước khi nộp.
 * Sau nộp: điểm, câu đúng/sai, giải thích. Đang "Che kết quả" thì không hiện điểm và đúng/sai.
 */
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Clock, Play, Send } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { Modal } from "@/components/ui/modal";
import { Button, ButtonLink, Card } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { canTakeQuiz, attemptId } from "@/lib/quiz";
import { CHOICES, clampElapsed, draftKey, formatClock, gradeAnswers, parseDraft, summarizeAttempt, type QuizDraft, type QuizQuestion } from "@/lib/quiz-core";
import { questionsByIds } from "@/lib/quiz-bank";
import type { QuizAssignmentRecord, QuizAttemptRecord, QuizChoice, StudentRecord } from "@/lib/db/types";
import { fullNameOf } from "@/lib/db/types";
import { RoundingNote, sectionCrumb } from "./bits";

function readDraft(key: string, ids: Set<string>): QuizDraft | null {
  try {
    return parseDraft(window.localStorage.getItem(key), ids);
  } catch {
    return null;
  }
}
function writeDraft(key: string, d: QuizDraft | null) {
  try {
    if (d) window.localStorage.setItem(key, JSON.stringify(d));
    else window.localStorage.removeItem(key);
  } catch {
    /* bộ nhớ bị chặn: bỏ qua, bài vẫn làm được nhưng không lưu tạm */
  }
}

export function TakeQuizPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const gate = useDataGate();
  const { state } = useAppData();
  const data = state.data;
  if (gate) return <>{gate}</>;
  if (!data) return <div role="status" className="text-content text-ink-600">Đang chuẩn bị bài…</div>;
  const a = data.quizAssignments.find((x) => x.id === id);
  const student = data.students.find((s) => s.id === search.get("hs"));
  if (!a) return <NotFoundBlock title="Không tìm thấy bài đã giao" hint="Có thể bài đã bị xoá hoặc đường dẫn chưa đúng." backHref="/bai-tap?muc=trac-nghiem" backLabel="Về Bài trắc nghiệm" />;
  if (!student || !canTakeQuiz(a, student)) return <NotFoundBlock title="Chưa chọn được em làm bài" hint="Chọn một em đang học trong lớp được giao." backHref={`/bai-tap/giao/${a.id}`} backLabel="Về danh sách em" />;
  return <Taker key={`${a.id}_${student.id}`} a={a} student={student} attempt={data.quizAttempts.find((t) => t.id === attemptId(a.id, student.id))} />;
}

type Phase = "intro" | "doing" | "result";

function Taker({ a, student, attempt }: { a: QuizAssignmentRecord; student: StudentRecord; attempt?: QuizAttemptRecord }) {
  const toast = useToast();
  const { repo, reload } = useAppData();
  const questions = useMemo(() => questionsByIds(a.questionIds), [a.questionIds]);
  const ids = useMemo(() => new Set(a.questionIds), [a.questionIds]);
  const key = draftKey(a.id, student.id);
  const [phase, setPhase] = useState<Phase>(attempt ? "result" : "intro");
  const [answers, setAnswers] = useState<Record<string, QuizChoice>>({});
  const [index, setIndex] = useState(0);
  const [timerOn, setTimerOn] = useState(!!a.durationMinutes);
  const [elapsed, setElapsed] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<QuizDraft | null>(null);
  const startedAt = useRef(0);
  const doneRef = useRef(false);
  const submitRef = useRef<() => Promise<void>>(async () => {});
  const total = (a.durationMinutes ?? 0) * 60;
  const countdown = timerOn && total > 0;
  const remaining = countdown ? Math.max(0, total - elapsed) : null;

  // Bản lưu tạm (đọc sau khi mount, vì localStorage chỉ có ở trình duyệt)
  useEffect(() => {
    if (attempt) return;
    const d = readDraft(key, ids);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (d && Object.keys(d.answers).length + d.elapsedSeconds > 0) setDraft(d);
  }, [attempt, key, ids]);

  const start = (resume: QuizDraft | null) => {
    const from = resume?.elapsedSeconds ?? 0;
    setAnswers(resume?.answers ?? {});
    setIndex(resume?.index ?? 0);
    setElapsed(from);
    if (resume) setTimerOn(resume.timerOn ?? resume.remainingSeconds !== undefined);
    startedAt.current = Date.now() - from * 1000;
    doneRef.current = false;
    setPhase("doing");
  };

  // Đồng hồ: tính theo giờ thật, không trôi khi tab ngủ
  useEffect(() => {
    if (phase !== "doing") return;
    const t = setInterval(() => {
      const sec = clampElapsed((Date.now() - startedAt.current) / 1000);
      setElapsed(sec);
      // Hết giờ → tự nộp
      if (countdown && sec >= total) void submitRef.current();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, countdown, total]);

  // Lưu tạm mỗi giây và khi đổi đáp án/câu
  useEffect(() => {
    if (phase !== "doing") return;
    writeDraft(key, { answers, index, elapsedSeconds: elapsed, remainingSeconds: remaining ?? undefined, timerOn });
  }, [phase, key, answers, index, elapsed, remaining, timerOn]);

  const submit = useCallback(async () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setBusy(true);
    const g = gradeAnswers(questions, answers);
    try {
      await repo.saveQuizAttempt({
        id: attemptId(a.id, student.id),
        assignmentId: a.id,
        classId: a.classId,
        studentId: student.id,
        answers,
        correct: g.correct,
        total: a.questionIds.length,
        submittedAt: new Date().toISOString(),
        elapsedSeconds: clampElapsed(elapsed),
      });
      writeDraft(key, null);
      setDraft(null);
      setConfirm(false);
      await reload();
      setPhase("result");
    } catch {
      doneRef.current = false;
      toast("error", "Chưa nộp được bài. Bài làm vẫn được giữ, hãy thử nộp lại.");
    } finally {
      setBusy(false);
    }
  }, [questions, answers, repo, a, student.id, elapsed, key, reload, toast]);

  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  // Phím A–D chọn đáp án, mũi tên đổi câu
  useEffect(() => {
    if (phase !== "doing" || confirm) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT")) return;
      const q = questions[index];
      const c = e.key.toUpperCase();
      if (q && (CHOICES as readonly string[]).includes(c) && !e.ctrlKey && !e.metaKey && !e.altKey) setAnswers((p) => ({ ...p, [q.id]: c as QuizChoice }));
      else if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, questions.length - 1));
      else if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, confirm, index, questions]);

  const name = fullNameOf(student);
  const crumbs = <Crumbs items={[sectionCrumb(), { label: a.title, href: `/bai-tap/giao/${a.id}` }, { label: `Làm bài: ${name}` }]} />;

  if (questions.length === 0) return <NotFoundBlock title="Đề không còn câu hỏi" hint="Các câu của đề này không còn trong ngân hàng." backHref={`/bai-tap/giao/${a.id}`} backLabel="Quay lại" />;

  if (phase === "intro") {
    return (
      <>
        {crumbs}
        <PageHead title={`Làm bài: ${name}`} sub={a.title} />
        <Card className="max-w-[640px] text-body text-ink-900">
          <p className="text-[18px] leading-7">
            <b>{a.questionIds.length}</b> câu trắc nghiệm{a.durationMinutes ? `, thời gian ${a.durationMinutes} phút` : ""}. Mỗi câu chọn một đáp án A, B, C hoặc D. Đáp án chỉ hiện sau khi nộp bài.
          </p>
          {a.durationMinutes ? (
            <Switch className="mt-2" checked={timerOn} onChange={setTimerOn} label="Đồng hồ đếm giờ" hint={timerOn ? `Còn ${a.durationMinutes} phút, hết giờ bài tự nộp` : "Không giới hạn thời gian"} />
          ) : (
            <Switch className="mt-2" checked={timerOn} onChange={setTimerOn} label="Hiện đồng hồ đã làm" hint="Chỉ hiển thị, không giới hạn thời gian" />
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {draft && (
              <Button className="min-h-14 px-8 text-[18px]" onClick={() => start(draft)}>
                <Play className="size-5" aria-hidden /> Tiếp tục bài đang làm ({Object.keys(draft.answers).length}/{a.questionIds.length} câu)
              </Button>
            )}
            <Button variant={draft ? "outline" : "primary"} className="min-h-14 px-8 text-[18px]" onClick={() => (writeDraft(key, null), start(null))}>
              <Play className="size-5" aria-hidden /> {draft ? "Làm lại từ đầu" : "Bắt đầu làm bài"}
            </Button>
            <ButtonLink href={`/bai-tap/giao/${a.id}`} variant="outline" className="min-h-14">
              Quay lại
            </ButtonLink>
          </div>
        </Card>
      </>
    );
  }

  if (phase === "doing") {
    const q = questions[index];
    const answered = questions.filter((x) => answers[x.id]).length;
    const blanks = questions.length - answered;
    return (
      <>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-h2 font-bold text-ink-900">{name}</h1>
            <p className="text-content text-ink-700">
              {a.title} · đã trả lời {answered}/{questions.length}
            </p>
          </div>
          {timerOn && (
            <p role="timer" aria-label={countdown ? "Thời gian còn lại" : "Thời gian đã làm"} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[20px] font-bold tabular ${remaining !== null && remaining <= 60 ? "bg-warning-50 text-warning-700" : "bg-surface-muted text-ink-900"}`}>
              <Clock className="size-5" aria-hidden /> {formatClock(remaining ?? elapsed)}
              <span className="text-content font-semibold">{countdown ? "còn lại" : "đã làm"}</span>
            </p>
          )}
        </div>

        <Card className="max-w-[900px]" aria-label={`Câu ${index + 1}`}>
          <p className="text-[18px] font-semibold text-brand-700">
            Câu {index + 1} / {questions.length}
          </p>
          <p className="mt-1 text-[22px] leading-8 font-bold text-ink-900">{q.q}</p>
          <div role="radiogroup" aria-label={`Đáp án câu ${index + 1}`} className="mt-4 flex flex-col gap-3">
            {CHOICES.map((c, i) => {
              const on = answers[q.id] === c;
              return (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setAnswers((p) => ({ ...p, [q.id]: c }))}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 py-2 text-left text-[20px] leading-7 ${on ? "border-brand-600 bg-brand-150 text-ink-900" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-50"}`}
                >
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full text-[18px] font-bold ${on ? "bg-brand-600 text-white" : "bg-surface-muted text-ink-900"}`}>{on ? <Check className="size-5" aria-hidden /> : c}</span>
                  <span className="sr-only">{c}: </span>
                  <span className="min-w-0 grow">{q.opt[i]}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" className="min-h-12 px-6 text-[18px]" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              <ArrowLeft className="size-5" aria-hidden /> Câu trước
            </Button>
            {index < questions.length - 1 ? (
              <Button className="min-h-12 px-6 text-[18px]" onClick={() => setIndex(index + 1)}>
                Câu sau <ArrowRight className="size-5" aria-hidden />
              </Button>
            ) : (
              <Button className="min-h-12 px-6 text-[18px]" onClick={() => setConfirm(true)}>
                <Send className="size-5" aria-hidden /> Nộp bài
              </Button>
            )}
          </div>
        </Card>

        <nav aria-label="Chọn câu" className="mt-4 flex max-w-[900px] flex-wrap items-center gap-2">
          {questions.map((x, i) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Câu ${i + 1}${answers[x.id] ? ", đã trả lời" : ", chưa trả lời"}`}
              aria-current={i === index ? "step" : undefined}
              className={`grid size-12 place-items-center rounded-full border-2 text-[18px] font-bold tabular ${i === index ? "border-brand-700 bg-brand-600 text-white" : answers[x.id] ? "border-brand-600 bg-brand-150 text-ink-900" : "border-line-200 bg-surface text-ink-700"}`}
            >
              {i + 1}
            </button>
          ))}
          <Button variant="outline" className="ml-auto min-h-12 px-6 text-[18px]" onClick={() => setConfirm(true)}>
            <Send className="size-5" aria-hidden /> Nộp bài
          </Button>
        </nav>

        {confirm && (
          <Modal
            open
            onClose={() => setConfirm(false)}
            role="alertdialog"
            title="Nộp bài?"
            width={460}
            footer={
              <>
                <Button variant="outline" data-autofocus onClick={() => setConfirm(false)}>
                  Làm tiếp
                </Button>
                <Button onClick={() => void submit()} disabled={busy}>
                  <Send className="size-[18px]" aria-hidden /> Nộp bài
                </Button>
              </>
            }
          >
            <p className="text-[18px] leading-7 text-ink-900">{blanks > 0 ? `Còn ${blanks} câu chưa trả lời. Câu bỏ trống tính là chưa đúng.` : "Em đã trả lời hết các câu."}</p>
            <p className="mt-1">Nộp rồi không sửa được (giáo viên có thể cho làm lại).</p>
          </Modal>
        )}
      </>
    );
  }

  return <Result a={a} student={student} attempt={attempt} questions={questions} crumbs={crumbs} onAgain={async () => {
    try {
      const old = await repo.deleteQuizAttempt(attemptId(a.id, student.id));
      await reload();
      writeDraft(key, null);
      setDraft(null); // không mời "Tiếp tục" với đáp án của bài vừa xoá
      setPhase("intro");
      toast("success", "Đã xoá bài làm cũ để làm lại.", {
        action: { label: "Hoàn tác", onClick: () => void (old ? repo.restoreQuizAttempt(old) : Promise.resolve()).then(reload).then(() => setPhase("result")).catch(() => toast("error", "Chưa hoàn tác được.")) },
      });
    } catch {
      toast("error", "Chưa làm lại được.");
    }
  }} />;
}

function Result({ a, student, attempt, questions, crumbs, onAgain }: { a: QuizAssignmentRecord; student: StudentRecord; attempt?: QuizAttemptRecord; questions: QuizQuestion[]; crumbs: React.ReactNode; onAgain: () => void }) {
  const masked = useMaskResults();
  const [again, setAgain] = useState(false);
  const name = fullNameOf(student);
  if (!attempt) return <div role="status" className="text-content text-ink-600">Đang đọc kết quả…</div>;
  const g = gradeAnswers(questions, attempt.answers);
  const sum = summarizeAttempt({ correct: g.correct, total: a.questionIds.length }, a.practiceOnly);
  const nav = (
    <div className="mt-3 flex flex-wrap gap-2">
      <ButtonLink href={`/bai-tap/giao/${a.id}`} className="min-h-12 px-6">
        Chọn em khác
      </ButtonLink>
      <Button variant="outline" className="min-h-12" onClick={() => setAgain(true)}>
        Cho làm lại
      </Button>
    </div>
  );
  return (
    <>
      {crumbs}
      <PageHead title={`Kết quả: ${name}`} sub={a.title} />
      {masked ? (
        <Card className="max-w-[760px]" role="status">
          <p className="text-[18px] leading-7 text-ink-900">
            <b>Đã nộp bài.</b> Kết quả đang được che (“Che kết quả” đang bật). Tắt “Che kết quả” ở thanh trên để xem điểm và đáp án.
          </p>
          {nav}
        </Card>
      ) : (
        <>
          <Card className="max-w-[760px]" aria-label="Kết quả">
            <p className="text-[28px] leading-9 font-extrabold text-ink-900">{sum.score !== null ? `Điểm ${sum.score}/10` : `${sum.percent}% câu đúng`}</p>
            <p className="text-[18px] leading-7 text-ink-900">
              {sum.countText} · sai {g.wrong} · bỏ trống {g.blank}
            </p>
            {a.practiceOnly ? <p className="mt-1 text-content text-ink-700">Bài luyện tập, không quy ra điểm kiểm tra.</p> : <RoundingNote className="mt-1" />}
            {nav}
          </Card>
          <h2 className="mt-5 mb-2 text-h2 font-bold text-ink-900">Từng câu</h2>
          <ol className="flex max-w-[900px] flex-col gap-3">
            {questions.map((q, i) => {
              const item = g.items[i];
              const status = item.chosen === null ? "blank" : item.correct ? "ok" : "bad";
              return (
                <li key={q.id} className="rounded-2xl bg-surface p-4 shadow-card">
                  <p className="text-[18px] leading-7 font-semibold text-ink-900">
                    <span className="text-brand-700">Câu {i + 1}.</span> {q.q}
                  </p>
                  <p className={`mt-1 inline-flex items-center gap-1.5 text-[16px] font-bold ${status === "ok" ? "text-success-700" : "text-danger-700"}`}>
                    {status === "ok" ? <CircleCheck className="size-5" aria-hidden /> : <CircleX className="size-5" aria-hidden />}
                    {status === "ok" ? "Đúng" : status === "bad" ? "Chưa đúng" : "Bỏ trống"}
                  </p>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {CHOICES.map((c, k) => (
                      <li key={c} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[17px] ${c === q.ans ? "border-success-700 bg-success-50" : item.chosen === c ? "border-danger-700 bg-danger-50" : "border-line-200"}`}>
                        <b className="w-5">{c}</b>
                        <span className="min-w-0 grow">{q.opt[k]}</span>
                        {c === q.ans && <span className="shrink-0 text-content font-bold text-success-700">Đáp án đúng</span>}
                        {item.chosen === c && <span className={`shrink-0 text-content font-bold ${item.correct ? "text-success-700" : "text-danger-700"}`}>Em chọn</span>}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 rounded-lg bg-surface-muted px-3 py-2 text-[16px] text-ink-900">
                    <b>Giải thích:</b> {q.exp}
                  </p>
                </li>
              );
            })}
          </ol>
        </>
      )}
      {again && (
        <Modal
          open
          onClose={() => setAgain(false)}
          role="alertdialog"
          title="Cho em làm lại?"
          width={440}
          footer={
            <>
              <Button variant="outline" data-autofocus onClick={() => setAgain(false)}>
                Giữ kết quả
              </Button>
              <Button
                onClick={() => {
                  setAgain(false);
                  onAgain();
                }}
              >
                Cho làm lại
              </Button>
            </>
          }
        >
          <p>
            Kết quả hiện tại của <b className="text-ink-900">{name}</b> sẽ bị xoá để em làm lại. Có thể “Hoàn tác” ngay sau đó.
          </p>
        </Modal>
      )}
      <p className="mt-4 text-content">
        <Link href={`/bai-tap/giao/${a.id}`} className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
          Về thống kê của bài
        </Link>
      </p>
    </>
  );
}
