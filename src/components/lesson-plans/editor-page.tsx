"use client";
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCheck,
  CloudCheck,
  Copy,
  Ellipsis,
  Info,
  ListOrdered,
  MessageSquareText,
  Package,
  Plus,
  Printer,
  Save,
  Sparkles,
  Target,
  Timer,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Crumbs, NotFoundBlock, useDataGate } from "@/components/classes/bits";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/form";
import { ActionMenu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { PlanResourcesCard } from "@/components/library/plan-resources-card";
import { Button, ButtonLink, Card, CardTitle, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { getLesson, lessonPlanTitle, lessonSourceLine, lessonsForWeek } from "@/lib/curriculum";
import { formatDayMonth, formatTime, parseISODate } from "@/lib/date";
import type { LessonActivity, LessonPeriodPlan, LessonPlanRecord, PlanSlotRef } from "@/lib/db/types";
import {
  MAX_PERIODS_PER_LESSON,
  MAX_WEEK,
  addPeriod,
  availableSlots,
  hasPlanFor,
  markTaught,
  mergeObjectives,
  moveItem,
  nextActivityId,
  objectiveLines,
  pastAttachedSlot,
  removePeriod,
  slotDate,
  timeBudget,
  unmarkTaught,
  updatePeriod,
  weekRange,
  weekdayShort,
} from "@/lib/lesson-plans";
import { toggleResourceInPlan } from "@/lib/resources";
import { subjectName } from "@/lib/subjects";
import { StatusChip, className as classNameOf, fmtRange } from "./bits";

const SAVE_DELAY_MS = 2000;
const CARD_HEAD = "mb-3 flex flex-wrap items-center gap-2";
const ICON = "size-5 text-brand-700";

function SectionHead({ icon, id, title, en, note }: { icon: ReactNode; id: string; title: string; en?: string; note?: string }) {
  return (
    <div className={CARD_HEAD}>
      {icon}
      <h2 id={id} className="flex-1 text-h3 font-bold text-ink-900">
        {title}
        {en && <span className="font-normal text-ink-500"> · {en}</span>}
      </h2>
      {note && <span className="text-caption text-ink-600">{note}</span>}
    </div>
  );
}

function slotLabel(plan: LessonPlanRecord, slot: PlanSlotRef, week1Start: string, periodTimes: string[], cls: string): string {
  const d = parseISODate(slotDate(week1Start, plan.week, slot.weekday));
  const time = periodTimes[slot.period - 1];
  return `${weekdayShort(slot.weekday)} ${formatDayMonth(d)} · Tiết ${slot.period}${time ? ` (${time})` : ""} · ${cls}`;
}

export function EditorPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const now = useNow();
  const toast = useToast();
  const data = state.data;
  const stored = data?.lessonPlans.find((p) => p.id === id) ?? null;

  // Bản đang soạn (cục bộ). Chưa sửa gì thì dùng bản đã lưu.
  const [draft, setDraft] = useState<LessonPlanRecord | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [periodNo, setPeriodNo] = useState(() => Math.max(1, Number(search.get("tiet")) || 1));
  const [attaching, setAttaching] = useState<number | null>(null);
  const plan = draft ?? stored;

  const verRef = useRef(0);
  const latest = useRef<{ plan: LessonPlanRecord | null; dirty: boolean }>({ plan: null, dirty: false });
  const reloadRef = useRef(reload);
  useEffect(() => {
    latest.current = { plan, dirty };
    reloadRef.current = reload;
  });

  const persist = useCallback(
    async (p: LessonPlanRecord) => {
      const v = verRef.current;
      const saved = { ...p, updatedAt: new Date().toISOString() };
      setSaving(true);
      try {
        await repo.saveLessonPlan(saved);
        await reload();
        setSavedAt(saved.updatedAt);
        setSaveError(null);
        if (verRef.current === v) setDirty(false);
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : String(e));
      } finally {
        setSaving(false);
      }
    },
    [repo, reload],
  );

  const update = useCallback((fn: (p: LessonPlanRecord) => LessonPlanRecord) => {
    const cur = latest.current.plan;
    if (!cur) return;
    verRef.current++;
    const next = fn(cur);
    latest.current = { plan: next, dirty: true };
    setDraft(next);
    setDirty(true);
  }, []);

  // Lưu nháp tự động sau khi ngừng gõ
  useEffect(() => {
    if (!dirty || !draft) return;
    const t = setTimeout(() => void persist(draft), SAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [dirty, draft, persist]);

  // Rời trang / ẩn tab: ghi nốt phần chưa lưu
  useEffect(() => {
    const flush = (andReload: boolean) => {
      const { plan: p, dirty: d } = latest.current;
      if (!d || !p) return;
      latest.current = { plan: p, dirty: false };
      void repo.saveLessonPlan({ ...p, updatedAt: new Date().toISOString() }).then(() => (andReload ? reloadRef.current() : undefined));
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush(false);
    };
    const onPageHide = () => flush(false);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      flush(true);
    };
  }, [repo]);

  const periodMinutes = data?.settings?.periodMinutes ?? 35;
  const period = plan ? plan.periods[Math.min(periodNo, plan.periods.length) - 1] : undefined;
  const pIndex = plan ? Math.min(periodNo, plan.periods.length) - 1 : 0;
  const lesson = plan?.lessonId ? getLesson(plan.subjectId, plan.lessonId) : undefined;
  const budget = useMemo(() => timeBudget(period?.activities ?? [], periodMinutes), [period, periodMinutes]);

  if (gate) return <>{gate}</>;
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang đọc giáo án trên máy…</div>;
  if (!plan || !period) {
    return <NotFoundBlock title="Không tìm thấy giáo án này" hint="Có thể giáo án đã bị xoá hoặc đường dẫn chưa đúng." backHref="/giao-an" backLabel="Về danh sách giáo án" />;
  }

  const settings = data.settings;
  const cls = classNameOf(data, plan);
  const patchPeriod = (patch: Partial<LessonPeriodPlan>) => update((p) => updatePeriod(p, pIndex, patch));
  const patchActivity = (i: number, patch: Partial<LessonActivity>) =>
    patchPeriod({ activities: period.activities.map((a, j) => (j === i ? { ...a, ...patch } : a)) });

  const saveNow = async () => {
    await persist(latest.current.plan ?? plan);
    toast("success", "Đã lưu nháp trên máy này.");
  };

  const toggleTaught = async () => {
    const before = plan;
    const next = before.status === "draft" ? markTaught(before, new Date()) : unmarkTaught(before, new Date());
    verRef.current++;
    latest.current = { plan: next, dirty: true };
    setDraft(next);
    await persist(next);
    const undo = () => {
      verRef.current++;
      latest.current = { plan: before, dirty: true };
      setDraft(before);
      void persist(before);
    };
    toast(next.status === "taught" ? "success" : "info", next.status === "taught" ? `Đã đánh dấu đã dạy: ${plan.title}` : "Đã bỏ đánh dấu đã dạy", { action: { label: "Hoàn tác", onClick: undo } });
  };

  // ---- Bài trong SGK ----
  const weeks = Array.from({ length: MAX_WEEK }, (_, i) => i + 1);
  const lessonOptions = plan.lessonId ? lessonsForWeek(plan.subjectId, plan.week) : [];
  if (lesson && !lessonOptions.some((l) => l.id === lesson.id)) lessonOptions.unshift(lesson);
  const changeLesson = (lessonId: string) => {
    const l = getLesson(plan.subjectId, lessonId);
    if (!l) return;
    update((p) => ({
      ...p,
      lessonId: l.id,
      title: lessonPlanTitle(p.subjectId, l),
      // Chỉ điền sẵn yêu cầu cần đạt cho tiết còn trống, không ghi đè nội dung cô/thầy đã viết
      periods: p.periods.map((per) => (per.objectives.trim() ? per : { ...per, objectives: l.objectives.join("\n") })),
    }));
  };

  const missingSuggestions = lesson ? lesson.objectives.filter((o) => !objectiveLines(period.objectives).includes(o.trim())) : [];
  const suggestedObjectives = lesson?.objectives ?? [];

  // ---- Hoạt động ----
  const moveActivity = (i: number, to: number) => patchPeriod({ activities: moveItem(period.activities, i, to) });
  const addActivity = () => patchPeriod({ activities: [...period.activities, { id: nextActivityId(period.activities), name: "", minutes: 0, description: "" }] });
  const dupActivity = (i: number) => {
    const copy = { ...period.activities[i], id: nextActivityId(period.activities) };
    patchPeriod({ activities: [...period.activities.slice(0, i + 1), copy, ...period.activities.slice(i + 1)] });
  };
  const removeActivity = (i: number) => {
    const before = plan;
    patchPeriod({ activities: period.activities.filter((_, j) => j !== i) });
    toast("info", "Đã xoá hoạt động.", { action: { label: "Hoàn tác", onClick: () => update(() => before) } });
  };

  // ---- Tiết của bài ----
  const addOnePeriod = () => {
    update((p) => addPeriod(p, periodMinutes));
    setPeriodNo(plan.periods.length + 1);
  };
  const removeThisPeriod = () => {
    const before = plan;
    update((p) => removePeriod(p, pIndex));
    setPeriodNo((n) => Math.max(1, Math.min(n, plan.periods.length - 1)));
    toast("info", `Đã xoá tiết ${pIndex + 1} của bài.`, { action: { label: "Hoàn tác", onClick: () => update(() => before) } });
  };

  // ---- Gắn lịch ----
  const attachOptions = attaching !== null ? availableSlots(data.schedule, data.lessonPlans, plan, attaching) : [];
  const setSlot = (periodIndex: number, slot: PlanSlotRef | undefined) => update((p) => updatePeriod(p, periodIndex, { slot }));
  const past = settings ? pastAttachedSlot(plan, settings.week1Start, settings.periodTimes, settings.periodMinutes, now) : null;

  const range = settings ? weekRange(settings.week1Start, plan.week) : null;
  const linkedAssignments = data.assignments.filter((a) => a.lessonPlanId === plan.id);
  const sameLessonOther = plan.lessonId ? hasPlanFor(data.lessonPlans.filter((p) => p.id !== plan.id), plan.classId, plan.lessonId) : undefined;
  const timerTone =
    budget.state === "over" ? "border-warning-700 bg-warning-50" : budget.state === "ok" ? "border-brand-300 bg-brand-50" : "border-line-200 bg-surface";

  return (
    <>
      <Crumbs
        items={[
          { label: "Giáo án", href: "/giao-an" },
          { label: `Tuần ${plan.week}` },
          { label: `${subjectName(plan.subjectId)} · ${plan.title.length > 40 ? `${plan.title.slice(0, 38)}…` : plan.title}` },
        ]}
      />
      <div className="mb-[18px] flex flex-wrap items-end justify-between gap-4 max-md:items-start">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-content text-ink-700">
            <Chip className="bg-sky-200 text-sky-700">{subjectName(plan.subjectId)}{lesson ? " 5" : ""}</Chip>
            Tuần {plan.week} · Lớp {cls}
            {lesson ? ` · CĐ${lesson.topicNumber} ${lesson.topicTitle}` : ""}
          </p>
          <h1 className="mt-1 font-display text-h1 font-extrabold text-ink-900">{plan.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-content text-ink-600">
            <span lang="en">Lesson plan</span> · Tiết {pIndex + 1}/{plan.periods.length} · <StatusChip status={plan.status} />
            <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-[14px]">
              {saveError ? (
                <span className="text-danger-700">
                  <TriangleAlert className="mr-1 inline size-3.5" aria-hidden />
                  Chưa lưu được ({saveError}). Cô/thầy bấm “Lưu nháp” để thử lại.
                </span>
              ) : saving ? (
                "Đang lưu…"
              ) : dirty ? (
                "Có thay đổi, sẽ tự lưu sau vài giây"
              ) : (
                <>
                  <CloudCheck className="size-3.5" aria-hidden /> Đã lưu nháp trên máy · {formatTime(new Date(savedAt ?? plan.updatedAt))}
                </>
              )}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => void saveNow()}>
            <Save className="size-[18px]" aria-hidden /> Lưu nháp
          </Button>
          <ButtonLink href={`/giao-an/${plan.id}/in?tiet=${pIndex + 1}`} variant="outline">
            <Printer className="size-[18px]" aria-hidden /> In / Xuất PDF
          </ButtonLink>
          <Button variant={plan.status === "draft" ? "primary" : "soft"} onClick={() => void toggleTaught()}>
            <CheckCheck className="size-[18px]" aria-hidden /> {plan.status === "draft" ? "Đánh dấu đã dạy" : "Bỏ đánh dấu đã dạy"}
          </Button>
        </div>
      </div>

      {past && (
        <p className="mb-4 flex flex-wrap items-center gap-x-2 rounded-lg bg-sky-50 px-3 py-1.5 text-content text-ink-900" role="note">
          <Info className="size-4 shrink-0 text-sky-700" aria-hidden />
          Tiết đã qua ({weekdayShort(past.slot.weekday)} {formatDayMonth(parseISODate(past.date))}). Nếu đã dạy xong bài, cô/thầy đánh dấu để tính vào tiến độ.
          <Button variant="ghost" className="min-h-11 px-3" onClick={() => void toggleTaught()}>
            Đánh dấu đã dạy
          </Button>
        </p>
      )}

      <div className="grid items-start gap-[18px] lg:max-[1535px]:grid-cols-[minmax(0,1fr)_300px] min-[1536px]:grid-cols-[200px_minmax(0,1fr)_300px]">
        {/* Trái: cấu trúc bài (chỉ hiện khi màn rộng) */}
        <nav aria-label="Cấu trúc kế hoạch bài dạy" className="sticky top-4 flex flex-col gap-1 max-[1535px]:hidden">
          {[
            ["bai", <BookOpen key="i" className="size-4" aria-hidden />, "Bài SGK"],
            ["yccd", <Target key="i" className="size-4" aria-hidden />, "I. Yêu cầu cần đạt"],
            ["dodung", <Package key="i" className="size-4" aria-hidden />, "II. Đồ dùng dạy học"],
            ["hoatdong", <ListOrdered key="i" className="size-4" aria-hidden />, `III. Hoạt động · ${budget.total}′`],
            ["dieuchinh", <MessageSquareText key="i" className="size-4" aria-hidden />, "IV. Điều chỉnh sau bài dạy"],
          ].map(([anchor, icon, label]) => (
            <a key={anchor as string} href={`#${anchor as string}`} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-content font-semibold text-ink-700 hover:bg-brand-100">
              {icon as ReactNode} {label as string}
            </a>
          ))}
          <p className="mt-2 px-3 text-caption text-ink-600">Theo cấu trúc kế hoạch bài dạy tiểu học thường dùng. Trường có mẫu riêng thì đổi trong Cài đặt (sắp có).</p>
        </nav>

        {/* Giữa */}
        <div className="flex min-w-0 flex-col gap-[18px]">
          <div role="status" aria-live="polite" className={`sticky top-14 z-20 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-4 py-2.5 md:top-2 ${timerTone}`}>
            <Timer className={`size-5 ${budget.state === "over" ? "text-warning-700" : "text-brand-700"}`} aria-hidden />
            <b className="tabular whitespace-nowrap">
              Tổng {budget.total}/{budget.limit} phút
            </b>
            <div className="h-2 min-w-24 flex-1 overflow-hidden rounded-full bg-track" aria-hidden>
              <div className={`h-full rounded-full ${budget.state === "over" ? "bg-warning-700" : "bg-brand-600"}`} style={{ width: `${budget.percent}%` }} />
            </div>
            <span className={`text-content ${budget.state === "over" ? "font-semibold text-warning-700" : "text-ink-600"}`}>
              {budget.state === "over"
                ? `Vượt ${budget.diff} phút so với một tiết ${budget.limit} phút`
                : budget.state === "under"
                  ? `Còn ${-budget.diff} phút so với một tiết ${budget.limit} phút`
                  : `Một tiết = ${budget.limit} phút (Cài đặt)`}
            </span>
          </div>

          <Card id="bai" aria-labelledby="bai-t" className="scroll-mt-20">
            <SectionHead icon={<BookOpen className={ICON} aria-hidden />} id="bai-t" title="Bài trong SGK" note={plan.lessonId ? "Chọn từ dữ liệu SGK lớp 5" : "Bài tự nhập"} />
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.3fr_1.2fr_2fr_1fr]">
              <Field label="Môn · Lớp">
                {(a) => <TextInput {...a} value={`${subjectName(plan.subjectId)} · ${cls}`} readOnly className="bg-surface-muted" />}
              </Field>
              <Field label="Tuần">
                {(a) => (
                  <SelectInput {...a} value={plan.week} onChange={(e) => update((p) => ({ ...p, week: Number(e.target.value) }))}>
                    {weeks.map((w) => (
                      <option key={w} value={w}>
                        Tuần {w}
                        {settings ? ` · ${fmtRange(weekRange(settings.week1Start, w)).replace(/\/\d{4}$/, "")}` : ""}
                      </option>
                    ))}
                  </SelectInput>
                )}
              </Field>
              <Field label="Bài">
                {(a) =>
                  plan.lessonId ? (
                    <SelectInput {...a} value={plan.lessonId} onChange={(e) => changeLesson(e.target.value)}>
                      {lessonOptions.map((l) => {
                        const other = hasPlanFor(data.lessonPlans, plan.classId, l.id);
                        return (
                          <option key={l.id} value={l.id} disabled={!!other && other.id !== plan.id}>
                            {lessonPlanTitle(plan.subjectId, l)}
                            {other && other.id !== plan.id ? " (đã có giáo án)" : ""}
                          </option>
                        );
                      })}
                    </SelectInput>
                  ) : (
                    <TextInput {...a} value={plan.title} maxLength={200} onChange={(e) => update((p) => ({ ...p, title: e.target.value }))} />
                  )
                }
              </Field>
              <Field label="Tiết của bài">
                {(a) => (
                  <SelectInput {...a} value={pIndex + 1} onChange={(e) => setPeriodNo(Number(e.target.value))}>
                    {plan.periods.map((_, i) => (
                      <option key={i} value={i + 1}>
                        Tiết {i + 1} / {plan.periods.length}
                      </option>
                    ))}
                  </SelectInput>
                )}
              </Field>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3">
              <Button variant="ghost" onClick={addOnePeriod} disabled={plan.periods.length >= MAX_PERIODS_PER_LESSON}>
                <Plus className="size-4" aria-hidden /> Thêm tiết cho bài
              </Button>
              {plan.periods.length > 1 && (
                <Button variant="ghost" onClick={removeThisPeriod} className="text-danger-700 hover:bg-danger-50">
                  <Trash2 className="size-4" aria-hidden /> Xoá tiết {pIndex + 1}
                </Button>
              )}
            </div>
            <p className="mt-1 flex flex-wrap items-start gap-1.5 text-content text-ink-600">
              <BookMarked className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {lesson ? `${lessonSourceLine(plan.subjectId, lesson)}. ` : "Chưa có dữ liệu SGK môn này trong app. "}
                Số tiết của bài do cô/thầy đặt, dữ liệu SGK chưa có số tiết.
              </span>
            </p>
            {sameLessonOther && (
              <p className="mt-2 flex items-center gap-1.5 text-content text-warning-700">
                <TriangleAlert className="size-4 shrink-0" aria-hidden /> Lớp {cls} đã có một giáo án khác cho bài này.
              </p>
            )}
          </Card>

          <Card id="yccd" aria-labelledby="yccd-t" className="scroll-mt-20">
            <SectionHead icon={<Target className={ICON} aria-hidden />} id="yccd-t" title="I. Yêu cầu cần đạt" en="Objectives" />
            {suggestedObjectives.length === 0 ? (
              <p className="mb-3 flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-content text-ink-900">
                <Info className="mt-0.5 size-[18px] shrink-0 text-sky-700" aria-hidden />
                <span>
                  Dữ liệu SGK chưa có yêu cầu cần đạt cho bài này. Cô/thầy gõ vào ô dưới (mỗi dòng một ý). Khi dữ liệu được bổ sung, app chỉ <b>gợi ý</b>, không ghi đè nội dung đã viết.
                </span>
              </p>
            ) : (
              <p className="mb-3 flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-content text-ink-900">
                <Sparkles className="mt-0.5 size-[18px] shrink-0 text-brand-700" aria-hidden />
                <span>Điền sẵn từ dữ liệu SGK {subjectName(plan.subjectId)} 5, sửa được.</span>
                {missingSuggestions.length > 0 && (
                  <Button variant="soft" className="ml-auto" onClick={() => patchPeriod({ objectives: mergeObjectives(period.objectives, suggestedObjectives) })}>
                    Chèn gợi ý còn thiếu
                  </Button>
                )}
              </p>
            )}
            <label className="block">
              <span className="sr-only">Yêu cầu cần đạt</span>
              <TextArea
                rows={4}
                value={period.objectives}
                onChange={(e) => patchPeriod({ objectives: e.target.value })}
                placeholder={"Mỗi dòng một yêu cầu. Ví dụ: Nhận biết được các yếu tố của hình."}
              />
            </label>
          </Card>

          <Card id="dodung" aria-labelledby="dd-t" className="scroll-mt-20">
            <SectionHead icon={<Package className={ICON} aria-hidden />} id="dd-t" title="II. Đồ dùng dạy học" />
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Giáo viên">{(a) => <TextArea {...a} rows={2} value={period.materialsTeacher} onChange={(e) => patchPeriod({ materialsTeacher: e.target.value })} />}</Field>
              <Field label="Học sinh">{(a) => <TextArea {...a} rows={2} value={period.materialsStudent} onChange={(e) => patchPeriod({ materialsStudent: e.target.value })} />}</Field>
            </div>
          </Card>

          <Card id="hoatdong" aria-labelledby="hd-t" className="scroll-mt-20">
            <SectionHead icon={<ListOrdered className={ICON} aria-hidden />} id="hd-t" title="III. Các hoạt động dạy học chủ yếu" note="Dùng ⋯ để đổi thứ tự" />
            <div className="flex flex-col gap-3">
              {period.activities.length === 0 && <p className="rounded-lg bg-surface-muted p-3 text-content">Chưa có hoạt động nào. Bấm “Thêm hoạt động” bên dưới.</p>}
              {period.activities.map((a, i) => (
                <article key={a.id} className="grid grid-cols-[84px_minmax(0,1fr)_44px] items-start gap-x-3 gap-y-2 rounded-xl border border-line-200 p-3 max-sm:grid-cols-[76px_minmax(0,1fr)]">
                  <label className="flex flex-col gap-1">
                    <span className="text-content font-semibold text-ink-900">Phút</span>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      inputMode="numeric"
                      value={a.minutes}
                      aria-label={`Số phút của hoạt động ${i + 1}`}
                      onChange={(e) => patchActivity(i, { minutes: Math.max(0, Math.min(999, Math.round(Number(e.target.value)) || 0)) })}
                      className="min-h-[46px] w-full rounded-lg border border-ink-300 bg-surface px-3 text-body tabular text-ink-900 outline-none focus-visible:border-brand-600"
                    />
                  </label>
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <label className="flex flex-col gap-1">
                      <span className="text-content font-semibold text-ink-900">{i + 1}. Tên hoạt động</span>
                      <TextInput value={a.name} onChange={(e) => patchActivity(i, { name: e.target.value })} className="font-bold" placeholder="Ví dụ: Khởi động" />
                    </label>
                    <TextArea rows={2} value={a.description} onChange={(e) => patchActivity(i, { description: e.target.value })} aria-label={`Mô tả hoạt động ${i + 1}${a.name ? `: ${a.name}` : ""}`} placeholder="Cách tiến hành (GV làm gì, HS làm gì)" />
                  </div>
                  <div className="max-sm:col-start-2 max-sm:justify-self-end">
                    <ActionMenu
                      trigger={<Ellipsis className="size-5" aria-hidden />}
                      triggerLabel={`Thao tác hoạt động ${i + 1}`}
                      triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
                      items={[
                        { key: "up", label: "Lên trên", icon: <ArrowUp aria-hidden />, disabled: i === 0, onSelect: () => moveActivity(i, i - 1) },
                        { key: "down", label: "Xuống dưới", icon: <ArrowDown aria-hidden />, disabled: i === period.activities.length - 1, onSelect: () => moveActivity(i, i + 1) },
                        { key: "dup", label: "Nhân bản", icon: <Copy aria-hidden />, onSelect: () => dupActivity(i) },
                        { key: "del", label: "Xoá hoạt động", icon: <Trash2 aria-hidden />, danger: true, separatorBefore: true, onSelect: () => removeActivity(i) },
                      ]}
                    />
                  </div>
                </article>
              ))}
              <button
                type="button"
                onClick={addActivity}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-400 text-content font-semibold text-brand-700 hover:bg-brand-50"
              >
                <Plus className="size-[18px]" aria-hidden /> Thêm hoạt động
              </button>
            </div>
          </Card>

          <Card id="dieuchinh" aria-labelledby="dc-t" className="scroll-mt-20">
            <SectionHead icon={<MessageSquareText className={ICON} aria-hidden />} id="dc-t" title="IV. Điều chỉnh sau bài dạy" note="Không bắt buộc" />
            <label className="block">
              <span className="sr-only">Điều chỉnh sau bài dạy</span>
              <TextArea rows={3} value={period.reflection} onChange={(e) => patchPeriod({ reflection: e.target.value })} placeholder="Ghi sau khi dạy, nếu cần." />
            </label>
          </Card>
        </div>

        {/* Phải */}
        <aside className="flex flex-col gap-[18px]" aria-label="Học liệu và lịch dạy">
          <PlanResourcesCard plan={plan} resources={data.resources} onToggle={(id, on) => update((p) => toggleResourceInPlan(p, id, on))} />

          <Card id="gan-lich" className="scroll-mt-20" aria-labelledby="gl-t">
            <CardTitle id="gl-t" vi="Gắn vào lịch dạy" />
            <ul className="flex flex-col gap-2">
              {plan.periods.map((per, i) => (
                <li key={i} className="flex items-center gap-2 text-content">
                  {per.slot ? <Check className="size-4 shrink-0 text-success-700" aria-hidden /> : <CalendarDays className="size-4 shrink-0 text-ink-500" aria-hidden />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-caption font-semibold text-ink-600">Tiết {i + 1} của bài</span>
                    {per.slot && settings ? slotLabel(plan, per.slot, settings.week1Start, settings.periodTimes, cls) : <span className="text-ink-600">Chưa gắn</span>}
                  </span>
                  <Button variant="ghost" className="min-h-11 px-3" onClick={() => setAttaching(i)}>
                    {per.slot ? "Đổi" : "Gắn"}
                  </Button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-caption text-ink-600">Chọn từ các tiết trong lịch dạy của tuần này. Tiết đã gắn tự hiện trên Lịch dạy.</p>
            <Link href={`/lich-day?tuan=${plan.week}`} className="mt-1 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-content font-semibold text-brand-700 hover:bg-brand-100">
              <CalendarPlus className="size-4" aria-hidden /> Mở Lịch dạy
            </Link>
          </Card>

          <section className="rounded-2xl bg-gradient-to-br from-violet-50 to-white p-4 shadow-card" aria-labelledby="gb-t">
            <h2 id="gb-t" className="text-h3 font-bold text-violet-700">
              Giao bài tập từ giáo án
            </h2>
            <p className="mt-1 text-content text-ink-700">Tạo việc “bài cần chấm” kèm tên bài và phiếu đã gắn. Học sinh không làm bài trên app.</p>
            <ButtonLink href={`/bai-tap?tao=1&giaoan=${plan.id}`} className="mt-3 w-full">
              <Plus className="size-[18px]" aria-hidden /> Tạo bài tập
            </ButtonLink>
            {linkedAssignments.length > 0 && (
              <p className="mt-2 text-content text-ink-700">
                Đã giao {linkedAssignments.length} bài từ giáo án này.{" "}
                <Link href="/bai-tap" className="font-semibold text-brand-700 underline underline-offset-2">
                  Xem ở Bài tập
                </Link>
              </p>
            )}
          </section>
        </aside>
      </div>

      <Modal
        open={attaching !== null}
        onClose={() => setAttaching(null)}
        title={attaching !== null ? `Gắn tiết ${attaching + 1} của bài vào…` : ""}
        width={520}
        footer={
          <>
            {attaching !== null && plan.periods[attaching]?.slot && (
              <Button
                variant="danger-outline"
                onClick={() => {
                  setSlot(attaching, undefined);
                  setAttaching(null);
                }}
              >
                Bỏ gắn
              </Button>
            )}
            <Button variant="outline" onClick={() => setAttaching(null)}>
              Đóng
            </Button>
          </>
        }
      >
        {attaching !== null && settings && (
          <>
            {attachOptions.length === 0 ? (
              <p className="rounded-lg bg-surface-muted p-3">
                Thời khoá biểu chưa có tiết {subjectName(plan.subjectId)} còn trống của lớp {cls}. Cô/thầy thêm tiết ở Lịch dạy.
              </p>
            ) : (
              <div role="radiogroup" aria-label="Tiết trong thời khoá biểu" className="flex flex-col gap-2">
                <p className="text-ink-600">
                  Tuần {plan.week}{range ? ` · ${fmtRange(range)}` : ""}. Chỉ hiện các tiết {subjectName(plan.subjectId)} của lớp {cls} chưa gắn cho bài khác.
                </p>
                {attachOptions.map((s) => {
                  const ref: PlanSlotRef = { weekday: s.weekday, period: s.period };
                  const current = plan.periods[attaching]?.slot;
                  const on = current?.weekday === s.weekday && current?.period === s.period;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        setSlot(attaching, ref);
                        setAttaching(null);
                      }}
                      className={`flex min-h-14 items-center gap-3 rounded-xl border px-3.5 text-left ${on ? "border-2 border-brand-600 bg-brand-50" : "border-line-200 hover:bg-brand-50"}`}
                    >
                      <CalendarDays className="size-5 shrink-0 text-brand-700" aria-hidden />
                      <span className="font-semibold text-ink-900">{slotLabel(plan, ref, settings.week1Start, settings.periodTimes, cls)}</span>
                      {s.room && <span className="ml-auto text-caption text-ink-600">{s.room}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Modal>
    </>
  );
}
