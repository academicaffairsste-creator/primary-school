"use client";
/** Trang Lịch dạy (M6): lưới tuần Thứ Hai–Thứ Sáu × các tiết, xem theo ngày trên điện thoại. */
import { CalendarDays, CalendarPlus, Copy, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { PageHead, useDataGate } from "@/components/classes/bits";
import { WeekNav, fmtRange } from "@/components/lesson-plans/bits";
import { Button, Card, CardTitle, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { formatDateVN, formatDayMonth, parseISODate, schoolWeekNumber, toISODate } from "@/lib/date";
import type { AppData, ScheduleSlot } from "@/lib/db/types";
import { weekRange } from "@/lib/lesson-plans";
import {
  afternoonStart,
  clampScheduleWeek,
  copyWeek,
  currentScheduleWeek,
  entriesForWeek,
  inverseChange,
  MAX_SCHEDULE_WEEK,
  periodRowCount,
  planForSlot,
  slotIdGenerator,
  slotStatus,
  weekDays,
  weekPlanSummary,
  WEEKDAY_NAMES,
} from "@/lib/schedule";
import { subjectName, subjectTint } from "@/lib/subjects";
import { EmptyCell, LEGEND, SlotCard, type SlotView } from "./bits";
import { SlotModal, type SlotSave, type SlotTarget } from "./slot-modal";

function useWeekView(data: AppData | null, now: Date | null, week: number): { views: Map<string, SlotView>; entries: ScheduleSlot[] } | null {
  return useMemo(() => {
    if (!data?.settings || !now) return null;
    const s = data.settings;
    const classes = new Map(data.classes.map((c) => [c.id, c.name]));
    const entries = entriesForWeek(data.schedule, week);
    const views = new Map<string, SlotView>();
    for (const e of entries) {
      views.set(`${e.weekday}-${e.period}`, {
        entry: e,
        status: slotStatus(s.week1Start, week, e.weekday, e.period, s.periodTimes, s.periodMinutes, now),
        plan: planForSlot(data.lessonPlans, e, week),
        className: e.classId ? (classes.get(e.classId) ?? e.classId) : "",
      });
    }
    return { views, entries };
  }, [data, now, week]);
}

export function SchedulePage() {
  const gate = useDataGate();
  const { state, repo, reload } = useAppData();
  const now = useNow();
  const toast = useToast();
  const router = useRouter();
  const search = useSearchParams();
  const [picked, setPicked] = useState<number | null>(null);
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [target, setTarget] = useState<SlotTarget | null>(null);
  const data = state.data;
  const settings = data?.settings ?? null;

  const current = settings && now ? currentScheduleWeek(now, settings.week1Start) : 1;
  const fromUrl = Number(search.get("tuan"));
  const week = picked ?? (Number.isInteger(fromUrl) && fromUrl >= 1 ? clampScheduleWeek(fromUrl) : current);
  const view = useWeekView(data, now, week);
  const summary = useMemo(() => (data ? weekPlanSummary(data.schedule, data.lessonPlans, week) : null), [data, week]);

  if (gate) {
    return (
      <>
        <PageHead title="Lịch dạy" />
        {gate}
      </>
    );
  }
  if (!data || !settings || !now || !view) return <div role="status" className="text-content text-ink-600">Đang đọc lịch dạy trên máy…</div>;

  const todayIso = toISODate(now);
  const days = weekDays(settings.week1Start, week);
  const range = weekRange(settings.week1Start, week);
  const todayIdx = days.findIndex((d) => d.iso === todayIso);
  const day = pickedDay ?? (todayIdx >= 0 ? days[todayIdx].weekday : 1);
  const rows = periodRowCount(settings.periodTimes, view.entries);
  const aft = afternoonStart(settings.periodTimes);
  const isCurrentWeek = schoolWeekNumber(now, settings.week1Start) === week;
  const empty = view.entries.length === 0;

  const goWeek = (w: number) => {
    setPicked(clampScheduleWeek(w));
    setPickedDay(null);
  };

  /** Ghi thay đổi + cho phép hoàn tác. */
  const commit = async (r: SlotSave) => {
    const beforeSchedule = data.schedule;
    const beforePlans = data.lessonPlans;
    await repo.applyScheduleChange(r.change, r.plans);
    await reload();
    setTarget(null);
    if (r.createdPlanId) {
      router.push(`/giao-an/${r.createdPlanId}`);
      return;
    }
    toast("success", r.message, {
      action: {
        label: "Hoàn tác",
        onClick: () => {
          void (async () => {
            try {
              const original = r.plans.map((p) => beforePlans.find((q) => q.id === p.id)).filter((p): p is NonNullable<typeof p> => !!p);
              await repo.applyScheduleChange(inverseChange(beforeSchedule, r.change), original);
              await reload();
              toast("success", "Đã hoàn tác.");
            } catch {
              toast("error", "Chưa hoàn tác được. Cô sửa lại bằng tay nhé.");
            }
          })();
        },
      },
    });
  };

  const doCopy = async (from: number, to: number) => {
    if (to < 1 || to > MAX_SCHEDULE_WEEK) return;
    const res = copyWeek(data.schedule, from, to, slotIdGenerator(new Date()));
    if (res.add.length === 0) {
      toast("info", res.skipped > 0 ? `Mọi ô có tiết của tuần ${from} đã có tiết ở tuần ${to} (tiết lặp hằng tuần tự có), nên không chép thêm.` : `Tuần ${from} chưa có tiết nào để chép.`);
      return;
    }
    try {
      const change = { put: res.add, remove: [] };
      await repo.applyScheduleChange(change);
      await reload();
      if (to === week + 1) goWeek(to);
      else if (to === week) goWeek(to);
      toast("success", `Đã chép ${res.add.length} tiết từ tuần ${from} sang tuần ${to}${res.skipped ? ` (${res.skipped} ô đã có tiết nên giữ nguyên)` : ""}.`, {
        action: {
          label: "Hoàn tác",
          onClick: () => {
            void repo
              .applyScheduleChange({ put: [], remove: res.add.map((a) => a.id) })
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác."));
          },
        },
      });
    } catch {
      toast("error", "Chưa chép được lịch. Cô thử lại nhé.");
    }
  };

  const openCell = (weekday: number, period: number) => {
    const e = view.views.get(`${weekday}-${period}`)?.entry;
    setTarget({ weekday, period, entry: e });
  };
  const periodTime = (p: number) => settings.periodTimes[p - 1] ?? "";

  /** Tiết trống đầu tiên của ngày (để nút "Thêm tiết" không mở sẵn vào ô đã có tiết). */
  const firstFreePeriod = (weekday: number) => Array.from({ length: rows }, (_, i) => i + 1).find((p) => !view.views.has(`${weekday}-${p}`)) ?? 1;

  const dayEntries = (weekday: number) => Array.from({ length: rows }, (_, i) => i + 1).map((p) => ({ p, v: view.views.get(`${weekday}-${p}`) }));
  const hasAfternoon = (weekday: number) => !!aft && dayEntries(weekday).some(({ p, v }) => p >= aft && v);

  return (
    <>
      <PageHead
        title={`Lịch dạy · Tuần ${week}`}
        sub={
          <>
            <span lang="en">Schedule</span> · {fmtRange(range)} · Tuần 1 bắt đầu {formatDateVN(parseISODate(settings.week1Start))}
          </>
        }
        actions={
          <>
            <WeekNav label={`Tuần ${week}`} onPrev={() => goWeek(week - 1)} onNext={() => goWeek(week + 1)} prevDisabled={week <= 1} nextDisabled={week >= MAX_SCHEDULE_WEEK} />
            <Button variant="outline" onClick={() => goWeek(current)} disabled={week === current && isCurrentWeek}>
              Tuần này
            </Button>
            <Button onClick={() => setTarget({ weekday: day, period: firstFreePeriod(day) })} className="min-h-12 px-6">
              <Plus className="size-[18px]" aria-hidden /> Thêm tiết
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-[18px] 2xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card aria-label={`Lịch tuần ${week}`} className="min-w-0">
          {empty ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <CalendarDays className="size-10 text-brand-500" aria-hidden />
              <h2 className="text-h2 font-bold text-ink-900">Tuần {week} chưa có tiết nào</h2>
              <p className="max-w-md text-content text-ink-600">Chép lịch tuần trước sang, hoặc thêm từng tiết. Tiết đặt “Lặp hằng tuần” sẽ tự có ở các tuần sau.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {week > 1 && (
                  <Button className="min-h-12 px-6" onClick={() => void doCopy(week - 1, week)}>
                    <Copy className="size-[18px]" aria-hidden /> Chép lịch tuần {week - 1} sang
                  </Button>
                )}
                <Button variant="outline" className="min-h-12 px-6" onClick={() => setTarget({ weekday: 1, period: 1 })}>
                  Thêm tiết đầu tiên
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* ===== Máy tính / máy tính bảng ===== */}
              <div className="max-md:hidden">
                <table className="w-full table-fixed border-separate border-spacing-1.5">
                  <caption className="sr-only">
                    Lưới lịch dạy tuần {week}, 5 ngày, {rows} tiết mỗi ngày
                  </caption>
                  <colgroup>
                    <col className="w-[76px]" />
                    {days.map((d) => (
                      <col key={d.weekday} />
                    ))}
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col" className="sr-only">
                        Tiết
                      </th>
                      {days.map((d) => {
                        const today = d.iso === todayIso;
                        return (
                          <th key={d.weekday} scope="col" className={`rounded-lg px-1 py-1.5 text-center text-[15px] leading-5 font-bold ${today ? "border-2 border-brand-600 bg-brand-100 text-brand-800" : "bg-surface-muted text-ink-900"}`}>
                            {WEEKDAY_NAMES[d.weekday]}
                            {today && <span className="block text-brand-800">Hôm nay</span>}
                            <span className="block font-normal text-ink-700">{formatDayMonth(d.date)}</span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: rows }, (_, i) => i + 1).map((p) => (
                      <RowGroup key={p} showBreak={p === 1 ? "BUỔI SÁNG" : p === aft ? "BUỔI CHIỀU" : null}>
                        <th scope="row" className="px-1 text-center align-middle text-[15px] leading-5 font-bold text-ink-900">
                          Tiết {p}
                          <span className="block font-normal text-ink-700 tabular">{periodTime(p)}</span>
                        </th>
                        {days.map((d) => {
                          const v = view.views.get(`${d.weekday}-${p}`);
                          return (
                            <td key={d.weekday} className="align-top">
                              {v ? <SlotCard view={v} onOpen={() => openCell(d.weekday, p)} /> : <EmptyCell label={`Thêm tiết: ${WEEKDAY_NAMES[d.weekday]}, tiết ${p}`} onOpen={() => openCell(d.weekday, p)} />}
                            </td>
                          );
                        })}
                      </RowGroup>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* ===== Điện thoại: theo ngày ===== */}
              <div className="md:hidden">
                <div role="group" aria-label="Chọn ngày" className="mb-3 grid grid-cols-5 gap-1.5">
                  {days.map((d) => (
                    <button
                      key={d.weekday}
                      type="button"
                      aria-pressed={day === d.weekday}
                      onClick={() => setPickedDay(d.weekday)}
                      className={`flex min-h-14 flex-col items-center justify-center rounded-lg border text-[15px] leading-5 font-bold ${day === d.weekday ? "border-brand-600 bg-brand-150 text-brand-800" : "border-line-200 bg-surface text-ink-900"}`}
                    >
                      T{d.weekday + 1}
                      <small className="text-[15px] font-normal text-ink-700">{formatDayMonth(d.date)}</small>
                    </button>
                  ))}
                </div>
                <h2 className="mb-2 text-h3 font-bold text-ink-900">
                  {WEEKDAY_NAMES[day]} {formatDayMonth(days[day - 1].date)}
                  {days[day - 1].iso === todayIso ? " · Hôm nay" : ""}
                </h2>
                <div className="flex flex-col gap-2">
                  {dayEntries(day).map(({ p, v }) =>
                    v ? (
                      <SlotCard key={p} view={v} wide prefix={`Tiết ${p}${periodTime(p) ? ` · ${periodTime(p)}` : ""}`} onOpen={() => openCell(day, p)} />
                    ) : (
                      <EmptyCell key={p} compact label={`Thêm tiết: ${WEEKDAY_NAMES[day]}, tiết ${p}`} onOpen={() => openCell(day, p)} />
                    ),
                  )}
                  {aft && !hasAfternoon(day) && <p className="text-content text-ink-600">Buổi chiều chưa có tiết dạy.</p>}
                </div>
              </div>
            </>
          )}
        </Card>

        <aside className="grid gap-[18px] md:grid-cols-3 2xl:grid-cols-1" aria-label="Chú thích và việc cần làm">
          <Card aria-labelledby="viec-can-lam">
            <CardTitle id="viec-can-lam" vi="Việc cần làm tuần này" />
            {summary && summary.missing > 0 ? (
              <div className="flex flex-col gap-2 rounded-lg bg-warning-50 p-3 text-content text-ink-900">
                {summary.rows
                  .filter((r) => r.total > r.attached)
                  .map((r) => (
                    <p key={r.subjectId}>
                      {subjectName(r.subjectId)} ({r.classIds.map((c) => data.classes.find((x) => x.id === c)?.name ?? c).join(", ")}): {r.total - r.attached} tiết chưa gắn giáo án.
                    </p>
                  ))}
                <Link href="/giao-an" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-2">
                  Soạn giáo án
                </Link>
              </div>
            ) : (
              <p className="rounded-lg bg-success-50 p-3 text-content text-ink-900">{summary && summary.rows.length > 0 ? "Mọi tiết dạy tuần này đã gắn giáo án." : "Tuần này chưa có tiết dạy nào cần giáo án."}</p>
            )}
            {summary && summary.rows.length > 0 && (
              <p className="mt-3 text-content text-ink-700">
                Đã gắn giáo án:{" "}
                {summary.rows.map((r) => `${subjectName(r.subjectId)} ${r.attached}/${r.total}`).join(" · ")}
              </p>
            )}
          </Card>

          <Card aria-labelledby="mau-theo-mon">
            <CardTitle id="mau-theo-mon" vi="Màu theo môn" />
            <ul className="flex flex-wrap gap-2">
              {LEGEND.map((l) => (
                <li key={l.label}>
                  <Chip className={`px-3 py-1 text-[15px] leading-5 ${subjectTint(l.subjectId)}`}>{l.label}</Chip>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-content text-ink-600">Màu không phải tín hiệu duy nhất: tên môn luôn ghi bằng chữ.</p>
          </Card>

          <Card aria-labelledby="lich-lap">
            <CardTitle id="lich-lap" vi="Lịch lặp lại" />
            <p className="text-content text-ink-700">Tiết đặt “Lặp hằng tuần” sẽ tự có ở các tuần sau. Tuần có thay đổi riêng thì chép sang tuần kế.</p>
            <Button variant="outline" className="mt-3 w-full" disabled={week >= MAX_SCHEDULE_WEEK || empty} onClick={() => void doCopy(week, week + 1)}>
              <CalendarPlus className="size-[18px]" aria-hidden /> Chép lịch tuần {week} sang tuần {week + 1}
            </Button>
          </Card>
        </aside>
      </div>

      <SlotModal data={data} week={week} target={target} onClose={() => setTarget(null)} onSave={commit} onDelete={commit} />
    </>
  );
}

/** Một hàng tiết, có thể kèm dòng tiêu đề buổi (sáng/chiều) ngay phía trên. */
function RowGroup({ showBreak, children }: { showBreak: string | null; children: ReactNode }) {
  return (
    <>
      {showBreak && (
        <tr>
          <th colSpan={6} scope="colgroup" className="px-1 pt-1 text-left text-[15px] leading-5 font-bold tracking-wide text-ink-700">
            {showBreak}
          </th>
        </tr>
      )}
      <tr>{children}</tr>
    </>
  );
}
