"use client";
import { CircleAlert, Ellipsis, FileDown, Info, PencilLine, Plus, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHead, useDataGate } from "@/components/classes/bits";
import { ActionMenu } from "@/components/ui/menu";
import { Placeholder } from "@/components/ui/placeholder";
import { Button, ButtonLink, Card, CardTitle, Chip, ProgressBar } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { downloadText } from "@/lib/client/download";
import { DOCX_MIME } from "@/lib/docx";
import { lessonDocx, lessonDocxName } from "@/lib/lesson-docx";
import { getLesson, lessonPlanTitle, lessonSourceLine } from "@/lib/curriculum";
import { schoolWeekNumber } from "@/lib/date";
import type { AppData, LessonPlanRecord, LessonPlanStatus } from "@/lib/db/types";
import {
  MAX_WEEK,
  attachedSlots,
  clampWeek,
  createLessonPlan,
  filterPlans,
  groupByWeek,
  printPages,
  programProgress,
  slotsSummary,
  suggestionsForWeek,
  weekRange,
  weekWindow,
  weekWindowLabel,
} from "@/lib/lesson-plans";
import { subjectName } from "@/lib/subjects";
import { FilterChip, StatusChip, SubjectDot, WeekNav, className, fmtRange, fmtUpdated, homeroomOf } from "./bits";
import { NewPlanModal } from "./new-plan-modal";
import { usePlanActions } from "./plan-actions";

const MENU_BTN = "grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100";

interface SubjectChip {
  id: string;
  label: string;
}

/** Chip lọc môn: Toán, Tiếng Việt, Mĩ thuật + các môn khác đang có lớp dạy hoặc đã có giáo án (kèm tên lớp). */
function subjectChips(data: AppData): SubjectChip[] {
  const chips: SubjectChip[] = ["toan", "tieng-viet", "mi-thuat"].map((id) => ({ id, label: subjectName(id) }));
  const extra = new Map<string, Set<string>>();
  for (const c of data.classes) if (c.role === "subject" && c.subjectId && !chips.some((x) => x.id === c.subjectId)) extra.set(c.subjectId, new Set([c.name]));
  for (const p of data.lessonPlans) if (!chips.some((x) => x.id === p.subjectId)) extra.set(p.subjectId, (extra.get(p.subjectId) ?? new Set()).add(className(data, p)));
  for (const [id, classes] of extra) {
    const home = homeroomOf(data);
    const names = [...classes].filter((n) => n !== home?.name).sort();
    chips.push({ id, label: `${subjectName(id)}${names.length ? ` (${names.join(", ")})` : ""}` });
  }
  return chips;
}

function PlanTitle({ plan }: { plan: LessonPlanRecord }) {
  const lesson = plan.lessonId ? getLesson(plan.subjectId, plan.lessonId) : undefined;
  return (
    <>
      <Link href={`/giao-an/${plan.id}`} className="-my-3 inline-block py-3 font-semibold text-brand-700 underline-offset-2 hover:underline">
        {plan.title}
      </Link>
      {!plan.lessonId && <Chip className="ml-2 bg-surface-muted text-ink-600">Nhập tay</Chip>}
      <span className="person-sub">{lesson ? lessonSourceLine(plan.subjectId, lesson) : "Chưa có dữ liệu SGK môn này trong app"}</span>
    </>
  );
}

function SlotsCell({ plan, data }: { plan: LessonPlanRecord; data: AppData }) {
  const attached = attachedSlots(plan).length;
  return (
    <>
      {className(data, plan)} · {plan.periods.length} tiết
      <span className="person-sub">{attached > 0 ? slotsSummary(plan) : "Chưa gắn vào thời khoá biểu"}</span>
    </>
  );
}

export function PlansPage() {
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const now = useNow();
  const router = useRouter();
  const toast = useToast();
  const [subject, setSubject] = useState<string>("");
  const [status, setStatus] = useState<LessonPlanStatus | "">("");
  const [shift, setShift] = useState(0);
  const [adding, setAdding] = useState(false);
  const data = state.data;
  const actions = usePlanActions(data);

  const week = data?.settings && now ? clampWeek(schoolWeekNumber(now, data.settings.week1Start)) : 1;
  const win = weekWindow(clampWeek(week + shift));
  const home = data ? homeroomOf(data) : undefined;

  const shown = useMemo(
    () => (data ? filterPlans(data.lessonPlans, { subjectId: subject || undefined, status: status || undefined, weekFrom: win.from, weekTo: win.to }) : []),
    [data, subject, status, win.from, win.to],
  );
  const groups = useMemo(() => groupByWeek(shown), [shown]);
  const progress = useMemo(() => (data && home ? programProgress(data.lessonPlans, home.id) : null), [data, home]);
  const nextWeek = week + 1;
  const suggestions = useMemo(() => (data && home ? suggestionsForWeek(data.lessonPlans, home.id, nextWeek) : []), [data, home, nextWeek]);
  const printTarget = useMemo(() => {
    if (!data || !home) return undefined;
    return groupByWeek(data.lessonPlans.filter((p) => p.classId === home.id && p.week === week))[0]?.plans[0];
  }, [data, home, week]);

  if (gate) {
    return (
      <>
        <PageHead title="Giáo án · Kế hoạch bài dạy" />
        {gate}
      </>
    );
  }
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang đọc giáo án trên máy…</div>;

  const settings = data.settings;
  const periodMinutes = settings?.periodMinutes ?? 35;

  const create = async (plan: LessonPlanRecord) => {
    try {
      await repo.saveLessonPlan(plan);
      await reload();
      router.push(`/giao-an/${plan.id}`);
    } catch (e) {
      toast("error", `Chưa tạo được giáo án: ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const createFromSuggestion = (subjectId: string, lessonId: string) => {
    if (!home) return;
    void create(createLessonPlan({ classId: home.id, subjectId, week: nextWeek, lessonId, periodMinutes }, new Date()));
  };

  const filtering = subject !== "" || status !== "";
  const hasAny = data.lessonPlans.length > 0;
  const tableHead = "text-left";

  return (
    <>
      <PageHead
        title="Giáo án · Kế hoạch bài dạy"
        sub={
          <>
            <span lang="en">Lesson plans</span> · Hồ sơ bắt buộc của giáo viên (khoản 2 Điều 21, TT15/2026){home ? ` · Lớp ${home.name}` : ""}
          </>
        }
        actions={
          <>
            {printTarget && (
              <ButtonLink href={`/giao-an/${printTarget.id}/in?pham-vi=tuan`} variant="outline" className="max-md:hidden">
                <Printer className="size-[18px]" aria-hidden /> In giáo án tuần {week}
              </ButtonLink>
            )}
            <Button onClick={() => setAdding(true)} className="min-h-12 px-6">
              <Plus className="size-[18px]" aria-hidden /> Soạn giáo án
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-[18px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-[18px]">
          {home && suggestions.length > 0 && (
            <Card aria-labelledby="goi-y">
              <CardTitle
                id="goi-y"
                vi={`Gợi ý soạn trước · Tuần ${nextWeek}`}
                en={settings ? fmtRange(weekRange(settings.week1Start, nextWeek)) : undefined}
                right={<span className="text-caption text-ink-600 max-md:hidden">Theo mục lục SGK, tuần là ước lượng</span>}
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:max-[1499px]:grid-cols-3 min-[1500px]:grid-cols-4">
                {suggestions.slice(0, 8).map(({ subjectId, lesson }) => (
                  <article key={lesson.id} className="flex flex-col gap-1.5 rounded-xl border border-line-200 p-3.5">
                    <span className="text-content text-ink-700">
                      <SubjectDot subjectId={subjectId} />
                      {subjectName(subjectId)} 5{subjectId === "mi-thuat" ? ` · CĐ${lesson.topicNumber} · ${lesson.phase}` : lesson.number ? ` · Bài ${lesson.number}` : ""}
                    </span>
                    <p className="font-semibold text-ink-900">{subjectId === "mi-thuat" ? lesson.title : lessonPlanTitle(subjectId, lesson).replace(/^Bài \d+\.\s*/, "")}</p>
                    <p className="person-sub">{lessonSourceLine(subjectId, lesson).split(" · ").slice(0, 2).join(" · ")}</p>
                    <Button variant="soft" className="mt-auto self-start" onClick={() => createFromSuggestion(subjectId, lesson.id)}>
                      <PencilLine className="size-4" aria-hidden /> Soạn
                    </Button>
                  </article>
                ))}
              </div>
            </Card>
          )}

          <Card aria-label="Danh sách giáo án">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <div role="group" aria-label="Lọc theo môn" className="flex flex-wrap gap-2">
                <FilterChip pressed={subject === ""} onClick={() => setSubject("")}>
                  Tất cả môn
                </FilterChip>
                {subjectChips(data).map((c) => (
                  <FilterChip key={c.id} pressed={subject === c.id} onClick={() => setSubject(c.id)}>
                    <SubjectDot subjectId={c.id} />
                    {c.label}
                  </FilterChip>
                ))}
              </div>
              <div className="grow" />
              <WeekNav
                label={weekWindowLabel(win)}
                onPrev={() => setShift((s) => s - 1)}
                onNext={() => setShift((s) => s + 1)}
                prevDisabled={win.from <= 1}
                nextDisabled={win.to >= MAX_WEEK}
              />
              {shift !== 0 && (
                <Button variant="ghost" onClick={() => setShift(0)}>
                  Về tuần này
                </Button>
              )}
              <label className="flex items-center">
                <span className="sr-only">Trạng thái</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LessonPlanStatus | "")}
                  className="min-h-11 rounded-full border border-line-200 bg-surface px-4 text-content text-ink-900"
                >
                  <option value="">Mọi trạng thái</option>
                  <option value="draft">Nháp</option>
                  <option value="taught">Đã dạy</option>
                </select>
              </label>
            </div>

            {groups.length === 0 ? (
              <div className="mx-auto flex max-w-[480px] flex-col items-center gap-2 py-6 text-center">
                <Placeholder id="p13" className="h-[180px] w-[240px]" />
                <h2 className="mt-1 text-h2 font-bold text-ink-900">
                  {filtering ? "Không có giáo án phù hợp bộ lọc" : hasAny ? `${weekWindowLabel(win)} chưa có giáo án nào` : "Chưa có giáo án nào"}
                </h2>
                <p className="text-content text-ink-600">
                  {filtering ? "Bỏ bớt bộ lọc hoặc chọn tuần khác." : "Chọn bài từ SGK, tên bài và trang sách sẽ được điền sẵn."}
                </p>
                {filtering ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSubject("");
                      setStatus("");
                    }}
                  >
                    Bỏ lọc
                  </Button>
                ) : (
                  <Button onClick={() => setAdding(true)} className="min-h-12 px-6">
                    <Plus className="size-[18px]" aria-hidden /> Soạn giáo án
                  </Button>
                )}
              </div>
            ) : (
              <div>
                {groups.map((g) => {
                  const range = settings ? fmtRange(weekRange(settings.week1Start, g.week)) : "";
                  return (
                    <section key={g.week} aria-label={`Tuần ${g.week}`} className="mb-4 last:mb-0">
                      <h2 className="rounded-lg bg-surface-muted px-3 py-2 text-[14px] font-bold tracking-wide text-ink-700 uppercase">
                        Tuần {g.week} · {range}
                        {g.week === week ? " · tuần này" : ""}
                      </h2>
                      {/* Bảng (≥ 768) */}
                      <table className="tbl max-md:hidden">
                        <caption className="sr-only">Giáo án tuần {g.week}, xếp theo môn</caption>
                        <thead>
                          <tr>
                            <th scope="col" className={`${tableHead} max-[1535px]:hidden`}>Môn</th>
                            <th scope="col" className="w-full">Bài (theo SGK)</th>
                            <th scope="col">Lớp · tiết đã gắn</th>
                            <th scope="col" className="max-[1535px]:hidden">Cập nhật</th>
                            <th scope="col">Trạng thái</th>
                            <th scope="col" className="act" style={{ width: 64 }}>
                              <span className="sr-only">Thao tác</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {g.plans.map((p) => (
                            <tr key={p.id}>
                              <td className="whitespace-nowrap max-[1535px]:hidden">
                                <SubjectDot subjectId={p.subjectId} />
                                {subjectName(p.subjectId)}
                              </td>
                              <td>
                                <span className="block text-content text-ink-700 min-[1536px]:hidden">
                                  <SubjectDot subjectId={p.subjectId} />
                                  {subjectName(p.subjectId)}
                                </span>
                                <PlanTitle plan={p} />
                              </td>
                              <td>
                                <SlotsCell plan={p} data={data} />
                              </td>
                              <td className="whitespace-nowrap max-[1535px]:hidden">{fmtUpdated(p.updatedAt)}</td>
                              <td>
                                <StatusChip status={p.status} />
                                <span className="person-sub min-[1536px]:hidden">{fmtUpdated(p.updatedAt)}</span>
                              </td>
                              <td className="act">
                                <ActionMenu trigger={<Ellipsis className="size-5" aria-hidden />} triggerLabel={`Thao tác: ${p.title}`} triggerClassName={MENU_BTN} items={actions.menuItems(p)} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {/* Thẻ (< 768) */}
                      <ul className="mt-2 flex flex-col gap-2 md:hidden">
                        {g.plans.map((p) => (
                          <li key={p.id} className="flex items-start gap-2 rounded-xl border border-line-200 p-3">
                            <div className="min-w-0 grow">
                              <p className="text-content text-ink-700">
                                <SubjectDot subjectId={p.subjectId} />
                                {subjectName(p.subjectId)} · <SlotsCell plan={p} data={data} />
                              </p>
                              <div className="mt-1">
                                <PlanTitle plan={p} />
                              </div>
                              <p className="mt-2 flex items-center gap-2 text-caption text-ink-600">
                                <StatusChip status={p.status} /> Cập nhật {fmtUpdated(p.updatedAt)}
                              </p>
                            </div>
                            <ActionMenu trigger={<Ellipsis className="size-5" aria-hidden />} triggerLabel={`Thao tác: ${p.title}`} triggerClassName={MENU_BTN} items={actions.menuItems(p)} />
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <aside className="flex flex-col gap-[18px]" aria-label="Tiến độ và hồ sơ">
          {home && progress && (
            <Card>
              <CardTitle vi={`Tiến độ chương trình · ${home.name}`} />
              <p className="flex items-baseline gap-2.5">
                <span className="font-display text-stat font-extrabold tabular">{progress.percent}%</span>
                <span className="text-content text-ink-600">
                  {progress.done}/{progress.total} bài đã dạy
                </span>
              </p>
              <div className="mt-2">
                <ProgressBar value={progress.done} max={progress.total} label={`Tiến độ chung ${progress.percent}%`} />
              </div>
              <div className="mt-4 flex flex-col gap-3">
                {progress.bySubject.map((s) => (
                  <div key={s.subjectId}>
                    <p className="flex justify-between text-content">
                      <span>
                        <SubjectDot subjectId={s.subjectId} />
                        {subjectName(s.subjectId)} 5
                      </span>
                      <b className="tabular">
                        {s.done}/{s.total}
                      </b>
                    </p>
                    <div className="mt-1">
                      <ProgressBar value={s.done} max={s.total} label={`${subjectName(s.subjectId)}: ${s.done}/${s.total} bài`} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-content text-ink-600">
                Tính bằng số bài đã đánh dấu “Đã dạy”. Một bài có thể dạy trong nhiều tiết; đánh dấu khi dạy xong tiết cuối.
              </p>
            </Card>
          )}
          <Card>
            <CardTitle vi="Hồ sơ để nộp" />
            <p className="text-content text-ink-700">Kế hoạch bài dạy là hồ sơ bắt buộc. In theo tuần hoặc theo bài, mỗi tiết bắt đầu ở trang mới.</p>
            {printTarget ? (
              <ButtonLink href={`/giao-an/${printTarget.id}/in?pham-vi=tuan`} variant="outline" className="mt-3 w-full">
                <Printer className="size-[18px]" aria-hidden /> In / Lưu PDF tuần {week}
              </ButtonLink>
            ) : (
              <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-surface-muted p-2.5 text-content text-ink-700">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> Tuần {week} chưa có giáo án để in.
              </p>
            )}
            {printTarget && (
              <Button
                variant="outline"
                className="mt-2 w-full"
                onClick={() => {
                  const cls = data.classes.find((c) => c.id === printTarget.classId)?.name ?? printTarget.classId;
                  const pages = printPages(data.lessonPlans, printTarget, 0, "week");
                  downloadText(lessonDocxName(printTarget.week, [cls]), lessonDocx(pages, data, { showLines: true, showSign: true }), DOCX_MIME);
                }}
              >
                <FileDown className="size-[18px]" aria-hidden /> Tải Word tuần {week}
              </Button>
            )}
          </Card>
        </aside>
      </div>

      {data.lessonPlans.length === 0 && !hasAny && data.classes.length === 0 && (
        <p className="mt-4 flex items-center gap-2 text-content text-ink-700">
          <CircleAlert className="size-4" aria-hidden /> Chưa có lớp nào. <Link href="/lop" className="font-semibold text-brand-700 underline">Thêm lớp</Link> để soạn giáo án.
        </p>
      )}
      <NewPlanModal open={adding} data={data} initialWeek={week} onClose={() => setAdding(false)} onCreate={create} />
      {actions.dialogs}
    </>
  );
}
