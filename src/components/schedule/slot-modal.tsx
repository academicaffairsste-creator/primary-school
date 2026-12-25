"use client";
/** Hộp thoại thêm / sửa / xoá một tiết (mockup lich-day.html, hộp "m-slot"). */
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/primitives";
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { hasCurriculum, lessonPlanTitle, lessonsForWeek } from "@/lib/curriculum";
import { formatDayMonth } from "@/lib/date";
import type { AppData, LessonPlanRecord, ScheduleSlot } from "@/lib/db/types";
import { attachPlan, changeOccurrence, dateOfSlot, detachPlansFromCell, findChangeConflict, isRecurring, MAX_SCHEDULE_WEEK, needsLessonPlan, newSlot, OTHER_SUBJECT_ID, OTHER_SUBJECT_NAME, planChoices, planForSlot, sameValues, SCHEDULE_WEEKDAYS, slotIdGenerator, slotTitle, WEEKDAY_NAMES, type EditScope, type ScheduleChange, type SlotValues } from "@/lib/schedule";
import { createLessonPlan, hasPlanFor } from "@/lib/lesson-plans";
import { subjectName } from "@/lib/subjects";

export interface SlotTarget {
  weekday: number;
  period: number;
  /** Có = sửa tiết đang có; không = thêm mới */
  entry?: ScheduleSlot;
}

/** Kết quả lưu: thay đổi lịch + giáo án (đã sửa / mới), và để hoàn tác thì giữ bản gốc. */
export interface SlotSave {
  change: ScheduleChange;
  /** Giáo án có thay đổi (đã sửa hoặc mới tạo) */
  plans: LessonPlanRecord[];
  /** Giáo án mới tạo (mở soạn sau khi lưu) */
  createdPlanId?: string;
  message: string;
}

const SUBJECT_OPTIONS = [...ACTIVE_ASSESSMENT_CONFIG.subjects.map((s) => ({ id: s.id, name: s.name })), { id: OTHER_SUBJECT_ID, name: OTHER_SUBJECT_NAME }];
const NEW_PLAN = "__new__";
const CUSTOM_LESSON = "__custom__";

function Body({
  data,
  week,
  target,
  onClose,
  onSave,
  onDelete,
}: {
  data: AppData;
  week: number;
  target: SlotTarget;
  onClose: () => void;
  onSave: (r: SlotSave) => Promise<void>;
  onDelete: (r: SlotSave) => Promise<void>;
}) {
  const settings = data.settings;
  const entry = target.entry;
  const isNew = !entry;
  const homeroom = data.classes.find((c) => c.id === data.teacher?.homeroomClassId) ?? data.classes.find((c) => c.role === "homeroom") ?? data.classes[0];
  const periods = Math.max(settings?.periodTimes.length ?? 7, target.period);
  const recurring = !!entry && isRecurring(entry);

  const [weekday, setWeekday] = useState(target.weekday);
  const [period, setPeriod] = useState(target.period);
  const [subjectId, setSubjectId] = useState(entry?.subjectId ?? (homeroom?.role === "subject" && homeroom.subjectId ? homeroom.subjectId : "toan"));
  const [classId, setClassId] = useState(entry ? (entry.classId ?? "") : (homeroom?.id ?? ""));
  const [room, setRoom] = useState(entry?.room ?? homeroom?.room ?? "");
  const [roomTouched, setRoomTouched] = useState(!!entry);
  const [note, setNote] = useState(entry?.note ?? "");
  const [repeat, setRepeat] = useState(isNew ? true : false);
  const [scope, setScope] = useState<EditScope>("week");
  const initialPlan = entry ? planForSlot(data.lessonPlans, entry, week) : undefined;
  const [planKey, setPlanKey] = useState(initialPlan ? `${initialPlan.plan.id}|${initialPlan.periodIndex}` : "");
  const [lessonKey, setLessonKey] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const other = subjectId === OTHER_SUBJECT_ID;
  const teaching = needsLessonPlan({ subjectId, classId: classId || undefined });
  const date = settings ? dateOfSlot(settings.week1Start, week, weekday) : null;
  const time = settings?.periodTimes[period - 1];

  const choices = useMemo(
    () => (teaching ? planChoices(data.lessonPlans, { classId: classId || undefined, subjectId, weekday, period }, week) : []),
    [data.lessonPlans, teaching, classId, subjectId, weekday, period, week],
  );
  const validKey = planKey === NEW_PLAN || choices.some((c) => `${c.planId}|${c.periodIndex}` === planKey);
  const selectedKey = validKey ? planKey : "";

  // Bài SGK trong tuần mà lớp này chưa có giáo án (để soạn mới ngay từ tiết)
  const lessons = useMemo(
    () => (teaching && hasCurriculum(subjectId) ? lessonsForWeek(subjectId, week).filter((l) => !hasPlanFor(data.lessonPlans, classId, l.id)) : []),
    [teaching, subjectId, week, data.lessonPlans, classId],
  );
  const lessonChoice = lessonKey && (lessonKey === CUSTOM_LESSON || lessons.some((l) => l.id === lessonKey)) ? lessonKey : (lessons[0]?.id ?? CUSTOM_LESSON);

  const onClassChange = (id: string) => {
    setClassId(id);
    const cls = data.classes.find((c) => c.id === id);
    if (cls?.role === "subject" && cls.subjectId && !other) setSubjectId(cls.subjectId);
    if (!roomTouched) setRoom(cls?.room ?? "");
  };
  const onSubjectChange = (id: string) => {
    setSubjectId(id);
    if (id === OTHER_SUBJECT_ID) setRoom((r) => (roomTouched ? r : ""));
  };

  /** Dựng toàn bộ thay đổi từ trạng thái form; ném lỗi (chuỗi) nếu chưa hợp lệ. */
  const build = (mode: "save" | "delete"): SlotSave => {
    const gen = slotIdGenerator(new Date());
    const now = new Date();
    const values: SlotValues = { subjectId, classId: classId || undefined, room, note };
    if (mode === "save") {
      if (other && !note.trim()) throw new Error("Cô đặt tên cho việc này (ví dụ “Họp tổ chuyên môn”).");
      if (!other && !classId) throw new Error("Chọn lớp cho tiết này.");
    }
    let change: ScheduleChange;
    const from = week;
    let to = week;
    if (!entry) {
      change = { put: [newSlot(gen(), week, weekday, period, values, repeat)], remove: [] };
      if (repeat) to = MAX_SCHEDULE_WEEK;
    } else {
      // Không đổi gì ở tiết (chỉ đổi giáo án gắn): không tách tiết lặp thành nhiều đoạn
      const unchanged = mode === "save" && sameValues(entry, values) && !(repeat && !recurring);
      change = unchanged ? { put: [], remove: [] } : changeOccurrence(entry, week, scope, mode === "delete" ? null : values, gen, repeat);
      if (!unchanged && ((recurring && scope === "from") || (!recurring && repeat))) to = Math.max(week, entry.toWeek ?? MAX_SCHEDULE_WEEK);
    }
    const clash = findChangeConflict(data.schedule, change);
    if (clash) {
      const name = slotTitle(clash, subjectName(clash.subjectId));
      const span = `từ tuần ${clash.fromWeek}${clash.toWeek !== undefined ? ` đến tuần ${clash.toWeek}` : ""}`;
      throw new Error(
        entry
          ? `${WEEKDAY_NAMES[clash.weekday]} tiết ${clash.period} đã có “${name}” ${span}. Chọn “Chỉ tuần ${week}” hoặc xoá tiết kia trước.`
          : `${WEEKDAY_NAMES[clash.weekday]} tiết ${clash.period} đã có “${name}” ${span}. Chọn thứ/tiết khác, hoặc bấm vào tiết đó để sửa.`,
      );
    }
    // Giáo án: bỏ gắn khỏi ô cũ nếu tiết bị xoá hoặc đổi lớp/môn, rồi gắn lại theo lựa chọn
    let plans = data.lessonPlans;
    const touched = new Map<string, LessonPlanRecord>();
    const apply = (list: LessonPlanRecord[]) => {
      for (const p of list) touched.set(p.id, p);
      plans = plans.map((p) => touched.get(p.id) ?? p);
    };
    if (entry && (mode === "delete" || entry.classId !== (classId || undefined) || entry.subjectId !== subjectId)) apply(detachPlansFromCell(plans, entry, from, to, now));
    let createdPlanId: string | undefined;
    if (mode === "save" && teaching) {
      const slotRef = { classId, subjectId, weekday, period };
      let choice: { planId: string; periodIndex: number } | null = null;
      if (selectedKey === NEW_PLAN) {
        const periodMinutes = settings?.periodMinutes ?? 35;
        const useLesson = lessonChoice !== CUSTOM_LESSON;
        if (!useLesson && !customTitle.trim()) throw new Error("Cô nhập tên bài để soạn giáo án mới.");
        const plan = createLessonPlan(
          useLesson ? { classId, subjectId, week, lessonId: lessonChoice, periodMinutes, periodCount: 1 } : { classId, subjectId, week, title: customTitle, periodMinutes, periodCount: 1 },
          now,
        );
        plans = [...plans, plan];
        touched.set(plan.id, plan);
        createdPlanId = plan.id;
        choice = { planId: plan.id, periodIndex: 0 };
      } else if (selectedKey) {
        const [planId, idx] = selectedKey.split("|");
        choice = { planId, periodIndex: Number(idx) };
      }
      // Chỉ chạm giáo án khi có gắn mới, hoặc bỏ gắn một tiết đang gắn
      if (choice || planForSlot(plans, slotRef, week)) apply(attachPlan(plans, slotRef, week, choice, now));
    }
    const changedPlans = [...touched.values()];
    const message =
      mode === "delete"
        ? "Đã xoá tiết."
        : isNew
          ? repeat
            ? `Đã thêm tiết, lặp hằng tuần từ tuần ${week}.`
            : "Đã thêm tiết."
          : createdPlanId
            ? "Đã lưu tiết và tạo giáo án mới."
            : "Đã lưu tiết.";
    return { change, plans: changedPlans, createdPlanId, message };
  };

  const run = async (mode: "save" | "delete") => {
    setError("");
    let r: SlotSave;
    try {
      r = build(mode);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return;
    }
    setBusy(true);
    try {
      await (mode === "save" ? onSave(r) : onDelete(r));
    } catch (e) {
      setError(`Chưa lưu được: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const heading = `${isNew ? "Thêm tiết" : "Tiết"} ${period}${time ? ` · ${time}` : ""} · ${WEEKDAY_NAMES[weekday]}${date ? ` ${formatDayMonth(date)}` : ""}`;
  const radio = "mt-0.5 size-5 shrink-0 accent-brand-600";
  const attached = initialPlan?.plan;

  return (
    <Modal
      open
      onClose={onClose}
      title={heading}
      width={680}
      footer={
        <>
          {entry && (
            <Button variant="danger-outline" onClick={() => void run("delete")} disabled={busy} className="md:mr-auto">
              Xoá tiết
            </Button>
          )}
          {attached && (
            <Link href={`/giao-an/${attached.id}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-content font-semibold text-brand-700 hover:bg-brand-100">
              <ExternalLink className="size-4" aria-hidden /> Mở giáo án
            </Link>
          )}
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => void run("save")} disabled={busy}>
            Lưu
          </Button>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        {isNew && (
          <>
            <Field label="Thứ">
              {(a) => (
                <SelectInput {...a} value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
                  {SCHEDULE_WEEKDAYS.map((d) => (
                    <option key={d} value={d}>
                      {WEEKDAY_NAMES[d]}
                      {settings ? ` ${formatDayMonth(dateOfSlot(settings.week1Start, week, d))}` : ""}
                    </option>
                  ))}
                </SelectInput>
              )}
            </Field>
            <Field label="Tiết">
              {(a) => (
                <SelectInput {...a} value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
                  {Array.from({ length: periods }, (_, i) => i + 1).map((p) => (
                    <option key={p} value={p}>
                      Tiết {p}
                      {settings?.periodTimes[p - 1] ? ` · ${settings.periodTimes[p - 1]}` : ""}
                    </option>
                  ))}
                </SelectInput>
              )}
            </Field>
          </>
        )}
        <Field label="Môn / loại tiết">
          {(a) => (
            <SelectInput {...a} value={subjectId} onChange={(e) => onSubjectChange(e.target.value)}>
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label={other ? "Lớp (không bắt buộc)" : "Lớp"}>
          {(a) => (
            <SelectInput {...a} value={classId} onChange={(e) => onClassChange(e.target.value)}>
              {other && <option value="">— Không thuộc lớp nào —</option>}
              {!other && classId === "" && <option value="">Chọn lớp</option>}
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.role === "homeroom" ? " (chủ nhiệm)" : ""}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label={other ? "Tên việc" : "Ghi chú (không bắt buộc)"} required={other} hint={other ? "Ví dụ: Họp tổ chuyên môn, Dự giờ, Họp phụ huynh." : "Ví dụ: Chào cờ, Sinh hoạt lớp."}>
          {(a) => <TextInput {...a} value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        <Field label="Phòng">
          {(a) => (
            <TextInput
              {...a}
              value={room}
              maxLength={40}
              onChange={(e) => {
                setRoom(e.target.value);
                setRoomTouched(true);
              }}
            />
          )}
        </Field>

        {isNew && (
          <div className="md:col-span-2">
            <Switch checked={repeat} onChange={setRepeat} label="Lặp hằng tuần" hint={repeat ? `Có ở tuần ${week} và mọi tuần sau.` : `Chỉ có ở tuần ${week}.`} />
          </div>
        )}
        {entry && !recurring && (
          <div className="md:col-span-2">
            <Switch checked={repeat} onChange={setRepeat} label="Lặp hằng tuần" hint={repeat ? `Có từ tuần ${week} trở đi.` : `Chỉ có ở tuần ${week}.`} />
          </div>
        )}
        {entry && recurring && (
          <fieldset className="md:col-span-2">
            <legend className="mb-1.5 text-content font-semibold text-ink-900">Tiết này lặp hằng tuần. Áp dụng cho</legend>
            <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["week", `Chỉ tuần ${week}`, "Các tuần khác giữ nguyên."],
                  ["from", `Từ tuần ${week} trở đi`, entry.toWeek !== undefined ? `Đến hết tuần ${entry.toWeek}.` : "Mọi tuần sau."],
                ] as [EditScope, string, string][]
              ).map(([key, label, sub]) => (
                <label key={key} className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-line-200 px-3.5 py-2.5 has-[:checked]:border-2 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                  <input type="radio" name="pham-vi" className={radio} checked={scope === key} onChange={() => setScope(key)} />
                  <span>
                    <b className="text-ink-900">{label}</b>
                    <span className="block text-ink-600">{sub}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {teaching && (
          <div className="md:col-span-2">
            <Field
              label="Gắn giáo án"
              hint={choices.length === 0 ? `Chưa có giáo án ${subjectName(subjectId)} của tuần ${week} còn tiết trống. Chọn “Soạn giáo án mới” để tạo ngay.` : "Chỉ liệt kê giáo án cùng môn, cùng lớp, cùng tuần."}
            >
              {(a) => (
                <SelectInput {...a} value={selectedKey} onChange={(e) => setPlanKey(e.target.value)}>
                  <option value="">— Không gắn —</option>
                  {choices.map((c) => (
                    <option key={`${c.planId}|${c.periodIndex}`} value={`${c.planId}|${c.periodIndex}`}>
                      {c.plan.title}
                      {c.plan.periods.length > 1 ? ` (tiết ${c.periodIndex + 1}/${c.plan.periods.length})` : ""}
                    </option>
                  ))}
                  <option value={NEW_PLAN}>+ Soạn giáo án mới cho tiết này…</option>
                </SelectInput>
              )}
            </Field>
            {selectedKey === NEW_PLAN && (
              <div className="mt-3 grid gap-3 rounded-xl bg-surface-alt p-3 md:grid-cols-2">
                {lessons.length > 0 && (
                  <Field label="Bài trong SGK (tuần ước lượng)" className={lessonChoice === CUSTOM_LESSON ? "" : "md:col-span-2"}>
                    {(a) => (
                      <SelectInput {...a} value={lessonChoice} onChange={(e) => setLessonKey(e.target.value)}>
                        {lessons.map((l) => (
                          <option key={l.id} value={l.id}>
                            {lessonPlanTitle(subjectId, l)}
                          </option>
                        ))}
                        <option value={CUSTOM_LESSON}>Bài khác (tự nhập tên)</option>
                      </SelectInput>
                    )}
                  </Field>
                )}
                {lessonChoice === CUSTOM_LESSON && (
                  <Field label="Tên bài" required className={lessons.length > 0 ? "" : "md:col-span-2"}>
                    {(a) => <TextInput {...a} value={customTitle} maxLength={120} onChange={(e) => setCustomTitle(e.target.value)} />}
                  </Field>
                )}
                <p className="text-content text-ink-600 md:col-span-2">Sau khi lưu, app mở trang soạn giáo án. Tiết này đã được gắn sẵn.</p>
              </div>
            )}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-danger-50 px-3 py-2 text-content text-ink-900">
          {error}
        </p>
      )}
    </Modal>
  );
}

export function SlotModal(props: { data: AppData; week: number; target: SlotTarget | null; onClose: () => void; onSave: (r: SlotSave) => Promise<void>; onDelete: (r: SlotSave) => Promise<void> }) {
  if (!props.target) return null;
  // key: mở tiết khác thì tạo lại form từ đầu
  const t = props.target;
  return <Body key={`${props.week}-${t.weekday}-${t.period}-${t.entry?.id ?? "moi"}`} {...props} target={t} />;
}
