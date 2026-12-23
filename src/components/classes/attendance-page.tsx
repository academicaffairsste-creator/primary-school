"use client";
import { ChevronLeft, ChevronRight, CircleCheck, CircleDot, Save, UsersRound, Info } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useMaskResults } from "@/lib/client/prefs";
import { Sensitive } from "@/components/shell/mask-toggle";
import { TextInput } from "@/components/ui/form";
import { Button, Card } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import {
  canTakeAttendanceOn,
  changedIds,
  draftFromRecord,
  draftToRecord,
  setAllPresent,
  shiftSchoolDay,
  studentsOfClass,
  studentsOnDate,
  summarizeDraft,
  summaryText,
  type AttState,
  type AttendanceDraft,
} from "@/lib/classroom";
import { formatLongDateVN, formatTime, isWeekend, parseISODate, schoolWeekNumber, toISODate } from "@/lib/date";
import { fullNameOf } from "@/lib/db/types";
import { Crumbs, NotFoundBlock, PageHead, fmtDM, fmtDMY, useDataGate } from "./bits";

export function AttendancePage() {
  const { maLop } = useParams<{ maLop: string }>();
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  if (gate) return <>{gate}</>;
  if (!state.data || !now) return <div role="status" className="text-content text-ink-600">Đang tải danh sách lớp…</div>;
  const cls = state.data.classes.find((c) => c.id === maLop);
  if (!cls) return <NotFoundBlock title="Không tìm thấy lớp này" hint="Có thể lớp đã bị xoá hoặc đường dẫn chưa đúng." backHref="/lop" backLabel="Về Lớp học" />;
  return <AttendanceBoard classId={cls.id} className={cls.name} todayISO={toISODate(now)} />;
}

const STATE_BTNS: { st: AttState; label: string; cls: string }[] = [
  { st: "C", label: "Có mặt", cls: "b-C" },
  { st: "V", label: "Vắng", cls: "b-V" },
  { st: "M", label: "Muộn", cls: "b-M" },
];

function AttendanceBoard({ classId, className, todayISO }: { classId: string; className: string; todayISO: string }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const masked = useMaskResults();
  const data = state.data!;
  const [date, setDate] = useState(todayISO);
  const [edit, setEdit] = useState<{ key: string; draft: AttendanceDraft } | null>(null);
  const [saving, setSaving] = useState(false);

  const roster = useMemo(() => studentsOnDate(data, classId, date), [data, classId, date]);
  const rec = useMemo(() => data.attendance.find((a) => a.classId === classId && a.date === date), [data, classId, date]);
  const savedDraft = useMemo(() => draftFromRecord(roster, rec), [roster, rec]);
  const key = `${classId}_${date}`;
  const draft = edit && edit.key === key ? edit.draft : savedDraft;
  const changed = changedIds(draft, savedDraft);
  const unsaved = !rec || changed.length > 0;
  const sum = summarizeDraft(draft);
  const dateCheck = canTakeAttendanceOn(date, todayISO);
  const prevDay = shiftSchoolDay(date, -1);
  const nextDay = shiftSchoolDay(date, 1);
  const week = data.settings ? schoolWeekNumber(parseISODate(date), data.settings.week1Start) : 0;
  const isToday = date === todayISO;

  // Cảnh báo khi đóng tab lúc còn thay đổi chưa lưu
  useEffect(() => {
    if (!(changed.length > 0)) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [changed.length]);

  const setEntry = (id: string, patch: Partial<AttendanceDraft[string]>) => setEdit({ key, draft: { ...draft, [id]: { ...draft[id], ...patch } } });

  const markAllPresent = () => {
    const before = draft;
    setEdit({ key, draft: setAllPresent(draft) });
    toast("success", `Đã đặt cả lớp có mặt (${roster.length}/${roster.length}). Bấm Lưu để giữ lại.`, {
      action: { label: "Hoàn tác", onClick: () => setEdit({ key, draft: before }) },
      duration: 8000,
    });
  };

  const save = async () => {
    if (!dateCheck.ok) return;
    setSaving(true);
    try {
      const { records, reasons } = draftToRecord(draft);
      await repo.saveAttendance(classId, date, records, reasons, new Date());
      await reload();
      setEdit(null);
      toast("success", `Đã lưu điểm danh ngày ${fmtDMY(date)}.`);
    } catch (e) {
      toast("error", `Chưa lưu được. Cô bấm Lưu lại nhé. ${e instanceof Error ? e.message : ""}`.trim());
    } finally {
      setSaving(false);
    }
  };

  const out = studentsOfClass(data, classId).filter((s) => !roster.some((r) => r.id === s.id));
  const outLeft = out.filter((s) => s.leftAt && s.leftAt <= date);
  const outNotYet = out.filter((s) => s.joinedAt && s.joinedAt > date);
  const loadedAt = rec ? formatTime(new Date(rec.savedAt)) : null;

  return (
    <>
      <Crumbs items={[{ label: "Lớp học", href: "/lop" }, { label: className, href: `/lop/${classId}` }, { label: "Điểm danh" }]} />
      <PageHead
        title={`Điểm danh · Lớp ${className}`}
        sub={
          <>
            <span lang="en">Attendance</span> · {week > 0 ? `Tuần ${week} · ` : ""}
            {roster.length} em đang học
          </>
        }
        actions={
          <>
            <div role="group" aria-label="Chọn ngày điểm danh" className="inline-flex items-center gap-1 rounded-full border border-line-200 bg-surface p-1">
              <button
                type="button"
                onClick={() => setDate(prevDay)}
                aria-label={`Ngày học trước (${fmtDM(prevDay)})`}
                className="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <label className="relative flex min-h-11 items-center gap-2 px-2">
                <span className="sr-only">Ngày điểm danh</span>
                <TextInput
                  type="date"
                  value={date}
                  max={todayISO}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                  className="min-h-11! w-[170px]! border-0! px-2! font-semibold"
                />
              </label>
              <button
                type="button"
                onClick={() => setDate(nextDay)}
                disabled={nextDay > todayISO}
                aria-label={nextDay > todayISO ? "Ngày sau — chưa tới" : `Ngày học sau (${fmtDM(nextDay)})`}
                className="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100 disabled:cursor-not-allowed disabled:text-ink-300"
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
            {isToday ? (
              <span className="inline-flex min-h-9 items-center rounded-full bg-brand-150 px-3.5 text-content font-semibold text-brand-700">Hôm nay</span>
            ) : (
              <Button variant="soft" onClick={() => setDate(todayISO)}>
                Về hôm nay
              </Button>
            )}
          </>
        }
      />
      <p className="mb-3 text-content text-ink-700" aria-live="polite">
        <b>{formatLongDateVN(parseISODate(date))}</b>
        {isWeekend(parseISODate(date)) && " · không phải ngày học thường"}
      </p>

      {!dateCheck.ok && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg bg-warning-50 px-4 py-3 text-content text-ink-900">
          <Info className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden /> {dateCheck.message}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-100 px-4 py-3">
        <p className="text-content text-ink-900">
          <b>Bước 1:</b> bấm “Cả lớp có mặt”. <b>Bước 2:</b> đổi riêng những em vắng hoặc đi muộn. <b>Bước 3:</b> Lưu.
        </p>
        <Button variant="outline" onClick={markAllPresent} disabled={roster.length === 0 || !dateCheck.ok}>
          <UsersRound className="size-[18px]" aria-hidden /> Cả lớp có mặt
        </Button>
      </div>

      <Card aria-label={`Học sinh lớp ${className}`}>
        {roster.length === 0 ? (
          <p className="py-8 text-center text-content text-ink-600">Ngày này lớp chưa có em nào trong danh sách.</p>
        ) : (
          <ul className="att-list" aria-label="Danh sách điểm danh">
            {roster.map((s) => {
              const e = draft[s.id];
              const name = fullNameOf(s);
              return (
                <li key={s.id} className="att-row" data-st={e.state} data-sub={e.sub}>
                  <span className="no">{String(s.order).padStart(2, "0")}</span>
                  <span className="nm">{name}</span>
                  <span className="att-opts" role="group" aria-label={`Điểm danh ${name}`}>
                    {STATE_BTNS.map((b) => (
                      <button key={b.st} type="button" className={`att-btn ${b.cls}`} aria-pressed={e.state === b.st} onClick={() => setEntry(s.id, { state: b.st })} disabled={!dateCheck.ok}>
                        {b.label}
                      </button>
                    ))}
                  </span>
                  <span className="att-extra">
                    <span className="inline-flex gap-1.5" role="group" aria-label={`Loại vắng của ${name}`}>
                      <button type="button" className="sub-btn" data-set="P" aria-pressed={e.sub === "P"} onClick={() => setEntry(s.id, { sub: "P" })}>
                        Có phép
                      </button>
                      <button type="button" className="sub-btn" data-set="K" aria-pressed={e.sub === "K"} onClick={() => setEntry(s.id, { sub: "K" })}>
                        Không phép
                      </button>
                    </span>
                    {masked ? (
                      <span className="text-content text-ink-600">
                        Lý do: <Sensitive>{null}</Sensitive>
                      </span>
                    ) : (
                      <>
                        <label className="sr-only" htmlFor={`ly-${s.id}`}>
                          Lý do vắng {name}
                        </label>
                        <TextInput
                          id={`ly-${s.id}`}
                          value={e.reason}
                          onChange={(ev) => setEntry(s.id, { reason: ev.target.value })}
                          placeholder="Lý do (không bắt buộc)"
                          maxLength={120}
                          className="min-h-11! w-[220px]! max-md:w-full!"
                        />
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-content text-ink-600">
          {outLeft.length > 0 && <>Em đã chuyển đi ({outLeft.map((s) => `${fullNameOf(s)}, ${fmtDM(s.leftAt!)}`).join("; ")}) không có trong danh sách. </>}
          {outNotYet.length > 0 && <>Em chưa vào lớp ({outNotYet.map((s) => `${fullNameOf(s)}, vào ${fmtDM(s.joinedAt!)}`).join("; ")}) không có trong danh sách. </>}
          Muộn vẫn tính là có mặt.
        </p>
      </Card>

      <div className="sticky-bar" aria-label="Tóm tắt điểm danh">
        <div className="flex items-baseline gap-3">
          <span className="bar-count tabular">
            {sum.present}/{sum.total}
          </span>
          <span className="text-content text-ink-600">có mặt</span>
        </div>
        <p className="text-content text-ink-700" aria-live="polite">
          {summaryText(sum)}
        </p>
        <div className="grow" />
        {!unsaved ? (
          <>
            <p className="flex items-center gap-1.5 text-content text-success-700">
              <CircleCheck className="size-[18px]" aria-hidden /> Đã lưu lúc {loadedAt}
            </p>
            <Link href={`/lop/${classId}`} className="inline-flex min-h-11 items-center rounded-full border border-line-200 bg-surface px-5 text-content font-semibold text-ink-900 hover:bg-brand-50">
              Về danh sách lớp
            </Link>
          </>
        ) : (
          <>
            <p className="flex items-center gap-1.5 text-content text-warning-700">
              <CircleDot className="size-[18px]" aria-hidden />
              {rec ? (
                <>
                  Chưa lưu · đã đổi <b>{changed.length}</b> em
                </>
              ) : (
                "Chưa lưu · ngày này chưa điểm danh"
              )}
            </p>
            {changed.length > 0 && (
              <Button variant="outline" onClick={() => setEdit(null)}>
                Huỷ thay đổi
              </Button>
            )}
            <Button className="min-h-12 px-6" onClick={save} disabled={saving || !dateCheck.ok || roster.length === 0}>
              <Save className="size-[18px]" aria-hidden /> Lưu điểm danh
            </Button>
          </>
        )}
      </div>
    </>
  );
}
