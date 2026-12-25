"use client";
/** Tạo / sửa bài trắc nghiệm từ ngân hàng: chọn môn, bài, số câu, xem trước từng câu (kèm đáp án và giải thích), bỏ hoặc thay câu. */
import { ChevronRight, Dices, Minus, Plus, RefreshCw, Save, Send } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { Field, SelectInput, TextInput } from "@/components/ui/form";
import { Button, Card } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/toast";
import { QUIZ } from "@/config/quiz";
import { useAppData } from "@/lib/client/data-context";
import { getLesson } from "@/lib/curriculum";
import type { QuizRecord } from "@/lib/db/types";
import { buildQuiz, validateQuizForm } from "@/lib/quiz";
import { orderByPool, pickQuestions, replacementFor } from "@/lib/quiz-core";
import { lessonGroups, poolFor, questionsByIds, QUIZ_SUBJECTS } from "@/lib/quiz-bank";
import { makeId } from "@/lib/resources";
import { subjectName } from "@/lib/subjects";
import { QuestionPreview, SectionNav, sectionCrumb } from "./bits";

export function QuizCreatorPage() {
  const gate = useDataGate();
  const { state } = useAppData();
  const search = useSearchParams();
  const editId = search.get("sua");
  if (gate) return <>{gate}</>;
  if (!state.data) return <div role="status" className="text-content text-ink-600">Đang đọc dữ liệu…</div>;
  const editing = editId ? state.data.quizzes.find((q) => q.id === editId) : undefined;
  if (editId && !editing) {
    return <NotFoundBlock title="Không tìm thấy bài trắc nghiệm này" hint="Có thể bài đã bị xoá hoặc đường dẫn chưa đúng." backHref="/bai-tap?muc=trac-nghiem" backLabel="Về danh sách bài trắc nghiệm" />;
  }
  return <Creator key={editing?.id ?? "new"} editing={editing} />;
}

function Creator({ editing }: { editing?: QuizRecord }) {
  const router = useRouter();
  const toast = useToast();
  const { repo, reload } = useAppData();
  const [title, setTitle] = useState(editing?.title ?? "");
  const [titleTouched, setTitleTouched] = useState(!!editing);
  const [subjectId, setSubjectId] = useState(editing?.subjectId ?? "toan");
  const [lessonIds, setLessonIds] = useState<string[]>(editing?.lessonIds ?? []);
  const [count, setCount] = useState(String(editing?.questionIds.length || QUIZ.defaultCount));
  const [questionIds, setQuestionIds] = useState<string[]>(editing?.questionIds ?? []);
  const [showAnswer, setShowAnswer] = useState(true);
  const [errors, setErrors] = useState<ReturnType<typeof validateQuizForm>>({});
  const [busy, setBusy] = useState(false);

  const groups = useMemo(() => lessonGroups(subjectId), [subjectId]);
  const pool = useMemo(() => poolFor(subjectId, lessonIds), [subjectId, lessonIds]);
  const poolAll = useMemo(() => poolFor(subjectId, []), [subjectId]);
  const questions = useMemo(() => questionsByIds(questionIds), [questionIds]);
  const wanted = Math.trunc(Number(count));
  const countValid = Number.isFinite(wanted) && wanted >= QUIZ.minCount && wanted <= QUIZ.maxCount;
  const picked = new Set(lessonIds);

  const suggestTitle = (sid: string, ids: string[]) => {
    const first = ids.length === 1 ? getLesson(sid, ids[0])?.title : undefined;
    return first ? `Trắc nghiệm ${subjectName(sid)}: ${first}` : `Trắc nghiệm ${subjectName(sid)}`;
  };
  const updateLessons = (next: string[]) => {
    setLessonIds(next);
    if (!titleTouched) setTitle(suggestTitle(subjectId, next));
  };
  const toggleLesson = (id: string) => updateLessons(picked.has(id) ? lessonIds.filter((x) => x !== id) : [...lessonIds, id]);
  const toggleTopic = (ids: string[]) => {
    const all = ids.every((id) => picked.has(id));
    updateLessons(all ? lessonIds.filter((x) => !ids.includes(x)) : [...new Set([...lessonIds, ...ids])]);
  };
  const changeSubject = (sid: string) => {
    setSubjectId(sid);
    setLessonIds([]);
    setQuestionIds([]);
    if (!titleTouched) setTitle(suggestTitle(sid, []));
    setErrors({});
  };

  const randomize = () => {
    if (!countValid) {
      setErrors({ questionIds: `Số câu từ ${QUIZ.minCount} đến ${QUIZ.maxCount}.` });
      return;
    }
    const chosen = pickQuestions(pool, wanted);
    setQuestionIds(chosen.map((q) => q.id));
    if (!titleTouched && !title) setTitle(suggestTitle(subjectId, lessonIds));
    setErrors({});
    if (chosen.length < wanted) toast("success", `Phạm vi này chỉ có ${chosen.length} câu nên đã lấy hết. Chọn thêm bài để có đủ ${wanted} câu.`);
  };
  const removeAt = (id: string) => setQuestionIds(questionIds.filter((x) => x !== id));
  const replace = (id: string) => {
    const next = replacementFor(pool, questionIds, id) ?? replacementFor(poolAll, questionIds, id);
    if (!next) {
      toast("error", "Không còn câu khác để thay.");
      return;
    }
    setQuestionIds(orderByPool(questionIds.map((x) => (x === id ? next.id : x)), poolAll));
  };
  const addOne = () => {
    if (questionIds.length >= QUIZ.maxCount) {
      toast("error", `Mỗi bài tối đa ${QUIZ.maxCount} câu.`);
      return;
    }
    const [next] = pickQuestions(pool, 1, { exclude: new Set(questionIds) });
    if (!next) {
      toast("error", "Phạm vi đã chọn hết câu. Chọn thêm bài để lấy thêm câu.");
      return;
    }
    setQuestionIds(orderByPool([...questionIds, next.id], poolAll));
  };

  const save = async (andGive: boolean) => {
    const form = { title, subjectId, lessonIds, questionIds };
    const e = validateQuizForm(form);
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    try {
      const now = new Date();
      const rec = buildQuiz(form, now, editing?.id ?? makeId("qz", now), editing);
      await repo.saveQuiz(rec);
      await reload();
      toast("success", `Đã lưu bài trắc nghiệm: ${rec.title}`);
      router.push(`/bai-tap/de/${rec.id}${andGive ? "?giao=1" : ""}`);
    } catch {
      toast("error", "Chưa lưu được. Cô/thầy thử lại nhé.");
      setBusy(false);
    }
  };

  return (
    <>
      <SectionNav active="trac-nghiem" />
      <Crumbs items={[sectionCrumb(), { label: editing ? "Sửa bài" : "Tạo bài" }]} />
      <PageHead title={editing ? "Sửa bài trắc nghiệm" : "Tạo bài trắc nghiệm"} sub="Chọn môn, bài và số câu; xem từng câu rồi bỏ hoặc thay nếu chưa ưng" />

      <div className="grid items-start gap-[18px] xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card aria-label="Cài đặt bài" className="flex flex-col gap-3">
          <Field label="Tên bài" required error={errors.title}>
            {(p) => (
              <TextInput
                {...p}
                value={title}
                maxLength={QUIZ.titleMaxLength}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleTouched(true);
                }}
                placeholder="Ví dụ: Trắc nghiệm Toán: Phân số"
              />
            )}
          </Field>
          <Field label="Môn" required error={errors.subjectId}>
            {(p) => (
              <SelectInput {...p} value={subjectId} onChange={(e) => changeSubject(e.target.value)}>
                {QUIZ_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {subjectName(s)}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>

          <fieldset className="min-w-0">
            <legend className="text-content font-semibold text-ink-900">Bài / chủ đề (không chọn = cả môn)</legend>
            <div className="mt-1.5 max-h-[340px] overflow-y-auto rounded-lg border border-line-200">
              {groups.map((g) => {
                const ids = g.lessons.map((l) => l.lesson.id);
                const n = ids.filter((id) => picked.has(id)).length;
                return (
                  <details key={g.topicNumber} className="group border-b border-line-100 last:border-b-0" open={n > 0}>
                    <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-content font-semibold text-ink-900">
                      <ChevronRight className="size-[18px] shrink-0 text-ink-600 transition-transform group-open:rotate-90" aria-hidden />
                      <span className="grow">
                        {g.topicTitle}
                        {n > 0 && <span className="ml-1 text-brand-700"> · đã chọn {n}</span>}
                      </span>
                    </summary>
                    <div className="px-3 pb-2">
                      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-content text-ink-700">
                        <input type="checkbox" className="size-5 accent-brand-600" checked={n === ids.length} onChange={() => toggleTopic(ids)} />
                        Chọn cả chủ đề
                      </label>
                      {g.lessons.map(({ lesson, questionCount }) => (
                        <label key={lesson.id} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-content text-ink-900">
                          <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={picked.has(lesson.id)} onChange={() => toggleLesson(lesson.id)} />
                          <span className="min-w-0 grow">{lesson.number !== null && subjectId !== "mi-thuat" ? `Bài ${lesson.number}. ${lesson.title}` : lesson.title}</span>
                          <span className="shrink-0 text-ink-600">{questionCount} câu</span>
                        </label>
                      ))}
                    </div>
                  </details>
                );
              })}
            </div>
            <p className="mt-1.5 text-content text-ink-600">
              {lessonIds.length === 0 ? "Đang lấy từ cả môn" : `Đã chọn ${lessonIds.length} bài`} · có {pool.length} câu trong phạm vi.
            </p>
          </fieldset>

          <Field label="Số câu" hint={`Từ ${QUIZ.minCount} đến ${QUIZ.maxCount}. Mặc định ${QUIZ.defaultCount}.`} error={errors.questionIds && questionIds.length === 0 ? errors.questionIds : undefined}>
            {(p) => <TextInput {...p} type="number" inputMode="numeric" min={QUIZ.minCount} max={QUIZ.maxCount} value={count} onChange={(e) => setCount(e.target.value)} />}
          </Field>
          <Button onClick={randomize} className="min-h-12">
            {questionIds.length === 0 ? <Dices className="size-[18px]" aria-hidden /> : <RefreshCw className="size-[18px]" aria-hidden />}
            {questionIds.length === 0 ? "Chọn câu ngẫu nhiên" : "Chọn lại ngẫu nhiên"}
          </Button>
          <p className="text-content text-ink-600">Mỗi lần chọn rải đều giữa các bài đã chọn. Câu hỏi lấy từ ngân hàng, không sửa nội dung ở đây.</p>
        </Card>

        <section aria-label="Xem trước các câu" className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h2 font-bold text-ink-900">Xem trước ({questions.length} câu)</h2>
            <Switch checked={showAnswer} onChange={setShowAnswer} label="Hiện đáp án và giải thích (dành cho giáo viên)" />
          </div>
          {errors.questionIds && questionIds.length > 0 && (
            <p role="alert" className="mb-2 text-content text-danger-700">
              {errors.questionIds}
            </p>
          )}
          {questions.length === 0 ? (
            <Card>
              <p className="py-6 text-center text-content text-ink-700">Chưa có câu nào. Chọn môn và bài ở bên trái rồi bấm “Chọn câu ngẫu nhiên”.</p>
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {questions.map((q, i) => (
                <QuestionPreview
                  key={q.id}
                  q={q}
                  index={i}
                  showAnswer={showAnswer}
                  actions={
                    <>
                      <Button variant="outline" onClick={() => replace(q.id)} aria-label={`Thay câu ${i + 1}`}>
                        <RefreshCw className="size-4" aria-hidden /> Thay câu
                      </Button>
                      <Button variant="outline" onClick={() => removeAt(q.id)} aria-label={`Bỏ câu ${i + 1}`}>
                        <Minus className="size-4" aria-hidden /> Bỏ
                      </Button>
                    </>
                  }
                />
              ))}
              <Button variant="outline" onClick={addOne} className="self-start">
                <Plus className="size-4" aria-hidden /> Thêm một câu
              </Button>
            </div>
          )}
        </section>
      </div>

      <div className="sticky-bar sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line-100 bg-surface-alt/95 px-1 py-3 backdrop-blur">
        <p className="mr-auto text-content text-ink-700">{questions.length} câu</p>
        <Button variant="outline" onClick={() => void save(false)} disabled={busy}>
          <Save className="size-[18px]" aria-hidden /> Lưu bài
        </Button>
        <Button onClick={() => void save(true)} disabled={busy}>
          <Send className="size-[18px]" aria-hidden /> Lưu và giao cho lớp
        </Button>
      </div>
    </>
  );
}
