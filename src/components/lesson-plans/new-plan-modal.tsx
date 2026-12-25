"use client";
/** Hộp thoại "Soạn giáo án mới": 1. Môn · Lớp  2. Tuần  3. Bài (mockup giao-an.html). */
import { Info } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { countLessons, lessonSourceLine, lessonPlanTitle, lessonsForWeek } from "@/lib/curriculum";
import type { AppData, LessonPlanRecord } from "@/lib/db/types";
import { clampWeek, createLessonPlan, hasPlanFor, MAX_WEEK, weekRange } from "@/lib/lesson-plans";
import { otherSubjects, subjectName } from "@/lib/subjects";
import { WeekNav, fmtRange, homeroomOf } from "./bits";

type SubjectKey = "toan" | "tieng-viet" | "mi-thuat" | "other";
const CURRICULUM_KEYS: SubjectKey[] = ["toan", "tieng-viet", "mi-thuat"];

function Body({
  data,
  initialWeek,
  onClose,
  onCreate,
}: {
  data: AppData;
  initialWeek: number;
  onClose: () => void;
  onCreate: (plan: LessonPlanRecord) => Promise<void>;
}) {
  const home = homeroomOf(data);
  const [subject, setSubject] = useState<SubjectKey>("toan");
  const [classId, setClassId] = useState(home?.id ?? "");
  const [week, setWeek] = useState(clampWeek(initialWeek));
  const [pickedLesson, setPickedLesson] = useState<string | undefined>(undefined);
  const [otherId, setOtherId] = useState(() => {
    const sid = data.classes.find((c) => c.id === (home?.id ?? ""))?.subjectId;
    return sid && !CURRICULUM_KEYS.includes(sid as SubjectKey) ? sid : "khoa-hoc";
  });
  const [otherTitle, setOtherTitle] = useState("");
  const [busy, setBusy] = useState(false);

  const periodMinutes = data.settings?.periodMinutes ?? 35;
  const isOther = subject === "other";
  const lessons = useMemo(() => (isOther ? [] : lessonsForWeek(subject, week)), [isOther, subject, week]);
  // Bài đang chọn: nếu chưa chọn (hoặc không thuộc tuần này) → bài đầu tiên chưa soạn
  const lessonId =
    pickedLesson && lessons.some((l) => l.id === pickedLesson)
      ? pickedLesson
      : lessons.find((l) => !hasPlanFor(data.lessonPlans, classId, l.id))?.id;
  const range = data.settings ? weekRange(data.settings.week1Start, week) : null;
  const canCreate = !!classId && (isOther ? otherTitle.trim().length > 0 : !!lessonId) && !busy;

  const submit = async () => {
    if (!canCreate) return;
    setBusy(true);
    try {
      const plan = createLessonPlan(
        isOther
          ? { classId, subjectId: otherId, week, title: otherTitle, periodMinutes }
          : { classId, subjectId: subject, week, lessonId, periodMinutes },
        new Date(),
      );
      await onCreate(plan);
    } finally {
      setBusy(false);
    }
  };

  const pick = "flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-line-200 px-3.5 py-2.5 has-[:checked]:border-2 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:disabled]:cursor-default has-[:disabled]:bg-surface-muted";
  const radio = "mt-1 size-5 shrink-0 accent-brand-600";
  const legend = "mb-2 text-content font-bold text-ink-900";

  return (
    <Modal
      open
      onClose={onClose}
      title="Soạn giáo án mới"
      width={680}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => void submit()} disabled={!canCreate}>
            Tạo giáo án
          </Button>
        </>
      }
    >
      <fieldset>
        <legend className={legend}>1. Môn · Lớp</legend>
        <div role="radiogroup" aria-label="Môn" className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {(
            [
              ["toan", "Toán 5", `${countLessons("toan")} bài`],
              ["tieng-viet", "Tiếng Việt 5", `${countLessons("tieng-viet")} bài`],
              ["mi-thuat", "Mĩ thuật 5", `${countLessons("mi-thuat")} bài`],
              ["other", "Môn khác", "Nhập tên bài"],
            ] as [SubjectKey, string, string][]
          ).map(([key, label, sub]) => (
            <label key={key} className={pick}>
              <input type="radio" name="mon" className={radio} checked={subject === key} onChange={() => setSubject(key)} />
              <span>
                <b className="text-ink-900">{label}</b>
                <span className="person-sub">{sub}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <Field label="Lớp" className="w-full md:w-60">
            {(a) => (
              <SelectInput {...a} value={classId} onChange={(e) => setClassId(e.target.value)}>
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.role === "homeroom" ? " (chủ nhiệm)" : c.subjectId ? ` (${subjectName(c.subjectId)})` : ""}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
          {isOther && (
            <Field label="Môn" className="w-full md:w-60">
              {(a) => (
                <SelectInput {...a} value={otherId} onChange={(e) => setOtherId(e.target.value)}>
                  {otherSubjects().map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </SelectInput>
              )}
            </Field>
          )}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className={legend}>2. Tuần</legend>
        <WeekNav
          label={`Tuần ${week}${range ? ` · ${fmtRange(range)}` : ""}`}
          onPrev={() => setWeek((w) => clampWeek(w - 1))}
          onNext={() => setWeek((w) => clampWeek(w + 1))}
          prevDisabled={week <= 1}
          nextDisabled={week >= MAX_WEEK}
        />
        {!isOther && <p className="mt-1.5 text-content text-ink-600">Tuần ước lượng theo SGK; bài của trường có thể lệch 1–2 tuần, chọn tuần bên cạnh nếu không thấy bài.</p>}
      </fieldset>

      <fieldset className="mt-5">
        <legend className={legend}>3. Bài</legend>
        {isOther ? (
          <Field label="Tên bài" required hint="Chưa có dữ liệu SGK cho môn này trong app, cô/thầy tự nhập tên bài.">
            {(a) => <TextInput {...a} value={otherTitle} onChange={(e) => setOtherTitle(e.target.value)} maxLength={200} autoComplete="off" />}
          </Field>
        ) : lessons.length === 0 ? (
          <p className="rounded-xl bg-surface-muted p-3 text-content">Tuần {week} chưa có bài nào của {subjectName(subject)} theo mục lục. Chọn tuần bên cạnh.</p>
        ) : (
          <div role="radiogroup" aria-label="Bài" className="flex flex-col gap-2">
            {lessons.map((l) => {
              const existing = hasPlanFor(data.lessonPlans, classId, l.id);
              return (
                <label key={l.id} className={pick}>
                  <input type="radio" name="bai" className={radio} checked={lessonId === l.id} disabled={!!existing} onChange={() => setPickedLesson(l.id)} />
                  <span className="min-w-0 grow">
                    <b className="text-ink-900">{lessonPlanTitle(subject, l)}</b>
                    <span className="person-sub">{existing ? `Tuần ${existing.week} · đã có giáo án` : lessonSourceLine(subject, l)}</span>
                  </span>
                  {existing ? (
                    <Link href={`/giao-an/${existing.id}`} className="inline-flex min-h-11 items-center rounded-full px-3 font-semibold text-brand-700 hover:bg-brand-100">
                      Mở
                    </Link>
                  ) : (
                    <span className="mt-0.5 rounded-full bg-surface-muted px-2 py-0.5 text-caption font-semibold whitespace-nowrap text-ink-600">Chưa soạn</span>
                  )}
                </label>
              );
            })}
          </div>
        )}
        {!isOther && lessons.length > 0 && subject !== "mi-thuat" && (
          <p className="mt-2 flex items-start gap-1.5 text-content text-ink-600">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> Yêu cầu cần đạt của {subjectName(subject)} chưa có trong dữ liệu SGK, ô sẽ để trống để cô/thầy tự nhập.
          </p>
        )}
      </fieldset>
    </Modal>
  );
}

export function NewPlanModal({
  open,
  data,
  initialWeek,
  onClose,
  onCreate,
}: {
  open: boolean;
  data: AppData;
  initialWeek: number;
  onClose: () => void;
  onCreate: (plan: LessonPlanRecord) => Promise<void>;
}) {
  if (!open) return null;
  if (data.classes.length === 0) {
    return (
      <Modal open onClose={onClose} title="Cần có lớp trước" width={440} footer={<Button onClick={onClose}>Đã hiểu</Button>}>
        <p>Giáo án gắn với một lớp. Cô/thầy thêm lớp ở mục <Link href="/lop" className="font-semibold text-brand-700 underline">Lớp học</Link> rồi quay lại soạn giáo án.</p>
      </Modal>
    );
  }
  return <Body data={data} initialWeek={initialWeek} onClose={onClose} onCreate={onCreate} />;
}
