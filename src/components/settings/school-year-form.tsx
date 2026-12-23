"use client";
/** Cài đặt > Năm học: sửa ngày bắt đầu tuần 1 (Thứ Hai), giờ bắt đầu từng tiết, thời lượng tiết, ngưỡng "Cần quan tâm". */
import { CircleAlert, Info, Plus, Trash2, TriangleAlert } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { useNow } from "@/lib/client/clock";
import type { AppData, SettingsRecord } from "@/lib/db/types";
import { afternoonStart, addMinutesToHm } from "@/lib/schedule";
import { SCHOOL_YEAR_LIMITS, checkSchoolYear, type SchoolYearInput } from "@/lib/school-year";

const INPUT = "h-[46px] rounded-lg border bg-surface px-3 text-body text-ink-900 outline-none focus-visible:border-brand-600";

function parseInput(week1Start: string, minutes: string, threshold: string, times: string[]): SchoolYearInput {
  const num = (t: string) => (/^\d+$/.test(t.trim()) ? Number(t.trim()) : Number.NaN);
  return { week1Start, periodTimes: times, periodMinutes: num(minutes), concernAbsenceThreshold: num(threshold) };
}

export function SchoolYearForm({ settings, data }: { settings: SettingsRecord; data: AppData }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const now = useNow();
  const [week1Start, setWeek1Start] = useState(settings.week1Start);
  const [minutes, setMinutes] = useState(String(settings.periodMinutes));
  const [threshold, setThreshold] = useState(String(settings.concernAbsenceThreshold));
  const [times, setTimes] = useState<string[]>(settings.periodTimes);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const ids = { week: useId(), min: useId(), thr: useId() };

  const input = parseInput(week1Start, minutes, threshold, times);
  const check = useMemo(
    () => (now ? checkSchoolYear(input, { schoolYear: settings.schoolYear, current: settings, schedule: data.schedule, lessonPlans: data.lessonPlans, attendance: data.attendance, now }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `input` được dựng từ 4 state dưới đây
    [week1Start, minutes, threshold, times, now, settings, data.schedule, data.lessonPlans, data.attendance],
  );

  const reset = () => {
    setWeek1Start(settings.week1Start);
    setMinutes(String(settings.periodMinutes));
    setThreshold(String(settings.concernAbsenceThreshold));
    setTimes(settings.periodTimes);
    setFailure(null);
  };

  const doSave = async () => {
    if (!now) return;
    setBusy(true);
    setFailure(null);
    try {
      await repo.saveSchoolYear(input, now);
      await reload();
      setConfirm(false);
      toast("success", "Đã lưu cài đặt năm học. Tuần và lịch dạy đã tính lại.");
    } catch (e) {
      setConfirm(false);
      setFailure(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!check?.ok || !check.changed) return;
    // Có ảnh hưởng đến tuần/lịch: hỏi lại trước khi lưu
    if (check.impacts.length > 0) setConfirm(true);
    else void doSave();
  };

  const errs = check?.errors;
  const aft = afternoonStart(times.filter((t) => /^\d{2}:\d{2}$/.test(t)));
  const lastOk = /^\d{2}:\d{2}$/.test(times[times.length - 1] ?? "") && Number.isInteger(input.periodMinutes);
  const canAdd = times.length < SCHOOL_YEAR_LIMITS.maxPeriods && lastOk;

  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4 border-t border-line-100 pt-4" aria-label="Sửa cài đặt năm học">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor={ids.week} className="mb-1.5 block text-content font-semibold text-ink-900">
            Ngày bắt đầu tuần 1 (Thứ Hai)
          </label>
          <input id={ids.week} type="date" value={week1Start} onChange={(e) => setWeek1Start(e.target.value)} aria-invalid={errs?.week1Start ? true : undefined} aria-describedby={errs?.week1Start ? `${ids.week}-e` : undefined} className={`${INPUT} w-full ${errs?.week1Start ? "border-danger-700" : "border-ink-300"}`} />
          {errs?.week1Start && (
            <p id={`${ids.week}-e`} role="alert" className="mt-1 flex items-start gap-1.5 text-content text-danger-700">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {errs.week1Start}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={ids.min} className="mb-1.5 block text-content font-semibold text-ink-900">
            Mỗi tiết dài (phút)
          </label>
          <input id={ids.min} inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-invalid={errs?.periodMinutes ? true : undefined} aria-describedby={errs?.periodMinutes ? `${ids.min}-e` : undefined} className={`${INPUT} w-28 text-center tabular ${errs?.periodMinutes ? "border-danger-700" : "border-ink-300"}`} />
          {errs?.periodMinutes && (
            <p id={`${ids.min}-e`} role="alert" className="mt-1 flex items-start gap-1.5 text-content text-danger-700">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {errs.periodMinutes}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={ids.thr} className="mb-1.5 block text-content font-semibold text-ink-900">
            Ngưỡng “Cần quan tâm” (vắng ≥ … buổi/tháng)
          </label>
          <input id={ids.thr} inputMode="numeric" value={threshold} onChange={(e) => setThreshold(e.target.value)} aria-invalid={errs?.concernAbsenceThreshold ? true : undefined} aria-describedby={errs?.concernAbsenceThreshold ? `${ids.thr}-e` : undefined} className={`${INPUT} w-28 text-center tabular ${errs?.concernAbsenceThreshold ? "border-danger-700" : "border-ink-300"}`} />
          {errs?.concernAbsenceThreshold && (
            <p id={`${ids.thr}-e`} role="alert" className="mt-1 flex items-start gap-1.5 text-content text-danger-700">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {errs.concernAbsenceThreshold}
            </p>
          )}
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-content font-semibold text-ink-900">Giờ bắt đầu từng tiết ({times.length} tiết)</legend>
        <ul className="grid gap-2 sm:grid-cols-2">
          {times.map((t, i) => (
            <li key={i}>
              <div className="flex items-center gap-2">
                <label htmlFor={`${ids.week}-t${i}`} className="w-14 shrink-0 text-content text-ink-900">
                  Tiết {i + 1}
                </label>
                <input
                  id={`${ids.week}-t${i}`}
                  type="time"
                  value={t}
                  onChange={(e) => setTimes((cur) => cur.map((x, j) => (j === i ? e.target.value : x)))}
                  aria-invalid={errs?.periodRows[i] ? true : undefined}
                  className={`${INPUT} w-36 tabular ${errs?.periodRows[i] ? "border-danger-700" : "border-ink-300"}`}
                />
                <button
                  type="button"
                  onClick={() => setTimes((cur) => cur.filter((_, j) => j !== i))}
                  disabled={times.length <= SCHOOL_YEAR_LIMITS.minPeriods}
                  aria-label={`Bỏ tiết ${i + 1}`}
                  className="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-surface-muted disabled:opacity-40"
                >
                  <Trash2 className="size-[18px]" aria-hidden />
                </button>
              </div>
              {errs?.periodRows[i] && (
                <p role="alert" className="mt-1 flex items-start gap-1.5 pl-16 text-content text-danger-700">
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {errs.periodRows[i]}
                </p>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            disabled={!canAdd}
            onClick={() => setTimes((cur) => [...cur, addMinutesToHm(cur[cur.length - 1], input.periodMinutes + 5)])}
          >
            <Plus className="size-[18px]" aria-hidden /> Thêm tiết
          </Button>
          <p className="text-content text-ink-700">{aft ? `Buổi chiều bắt đầu từ tiết ${aft} (giờ từ 12:00).` : "Chưa có tiết buổi chiều."}</p>
        </div>
        {errs?.periods && (
          <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-lg bg-danger-50 p-3 text-content text-danger-700">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {errs.periods}
          </p>
        )}
      </fieldset>

      {check && check.warnings.length > 0 && (
        <ul className="flex flex-col gap-1.5 rounded-lg bg-warning-50 p-3 text-content text-ink-900">
          {check.warnings.map((w) => (
            <li key={w} className="flex items-start gap-2">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden /> {w}
            </li>
          ))}
        </ul>
      )}
      {check && check.ok && check.changed && check.impacts.length > 0 && (
        <div className="rounded-lg bg-sky-50 p-3 text-content text-ink-900" role="status">
          <p className="flex items-center gap-2 font-semibold">
            <Info className="size-4 text-sky-700" aria-hidden /> Khi lưu, những gì sẽ thay đổi
          </p>
          <ul className="mt-1 list-disc pl-6">
            {check.impacts.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      {failure && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-50 p-3 text-content text-danger-700">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> Chưa lưu được: {failure}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!check?.ok || !check.changed || busy}>
          Lưu cài đặt năm học
        </Button>
        <Button variant="outline" onClick={reset} disabled={!check?.changed}>
          Bỏ thay đổi
        </Button>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Lưu cài đặt năm học?"
        role="alertdialog"
        width={520}
        footer={
          <>
            <Button variant="outline" data-autofocus onClick={() => setConfirm(false)}>
              Chưa lưu
            </Button>
            <Button onClick={() => void doSave()} disabled={busy}>
              {busy ? "Đang lưu…" : "Lưu và tính lại"}
            </Button>
          </>
        }
      >
        <ul className="list-disc pl-5">
          {check?.impacts.map((m) => (
            <li key={m} className="mb-1">
              {m}
            </li>
          ))}
        </ul>
        <p className="mt-2">Cô/thầy nên sao lưu trước nếu đã nhập nhiều dữ liệu (Cài đặt, mục Dữ liệu).</p>
      </Modal>
    </form>
  );
}
