"use client";
/**
 * Trang chủ (03-design.md mục 7.2). Mọi số liệu tính từ dữ liệu trong máy qua buildDashboard();
 * thẻ có nội dung mẫu tĩnh gắn chip "Mẫu".
 */
import { ArrowRight, CalendarDays, CircleCheck, Flag, Plus, TriangleAlert, UserCheck } from "lucide-react";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { BannerMascot } from "@/components/mascot3d/banner-mascot";
import { FollowUpChip } from "@/components/parents/bits";
import { Placeholder } from "@/components/ui/placeholder";
import { AttendanceRing, Avatar, ButtonLink, Card, CardTitle, Chip, ProgressBar, SampleChip, SoonChip } from "@/components/ui/primitives";
import { SAMPLE_GAME } from "@/data/sample/static-cards";
import { useDaypart, useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { Sensitive } from "@/components/shell/mask-toggle";
import { useBannerMode, useMaskResults } from "@/lib/client/prefs";
import { buildDashboard, type DashboardModel } from "@/lib/dashboard";
import { formatDayMonth, formatLongDateVN, formatTime, parseISODate, toISODate } from "@/lib/date";
import { getGreeting } from "@/lib/daypart";
import { contactMethodLabel } from "@/lib/parents";
import { subjectTint } from "@/lib/subjects";

// ---------------------------------------------------------------------------
// Banner chào theo buổi
// ---------------------------------------------------------------------------
function GreetingBanner({ m, now }: { m: DashboardModel; now: Date }) {
  const mode = useBannerMode();
  const daypart = useDaypart(mode) ?? "day";
  const weekdayName = formatLongDateVN(now).split(",")[0];

  let sub: string;
  if (!m.homeroom) sub = "Chưa có lớp nào. Thêm lớp đầu tiên để bắt đầu nhé.";
  else if (m.isWeekend) sub = `Hôm nay là ${weekdayName}. Nghỉ ngơi nhé!`;
  else if (m.homeroomPeriodsToday === 0) sub = `Hôm nay lớp ${m.homeroom.name} không có tiết của ${m.honorific.toLowerCase()}.`;
  else sub = `Hôm nay lớp ${m.homeroom.name} có ${m.homeroomPeriodsToday} tiết · ${m.homeroomPeriodsToday} periods today`;

  let action: ReactNode = null;
  if (m.homeroom && !m.isWeekend && m.attendance && !m.attendance.taken && m.attendance.total > 0) {
    action = (
      <Link href={`/lop/${m.homeroom.id}/diem-danh`} className="sp-banner-btn inline-flex min-h-11 items-center gap-2 rounded-full px-4 whitespace-nowrap sm:px-5 text-body-sm font-semibold transition-colors">
        Điểm danh lớp {m.homeroom.name} <ArrowRight className="size-4" aria-hidden />
      </Link>
    );
  } else if (m.todaySlots.length > 0) {
    action = (
      <a href="#lich-hom-nay" className="sp-banner-btn inline-flex min-h-11 items-center gap-2 rounded-full px-4 whitespace-nowrap sm:px-5 text-body-sm font-semibold transition-colors">
        {/* Màn hẹp: chữ ngắn để nút gọn trên một dòng cạnh linh vật */}
        <span className="sm:hidden">Lịch hôm nay</span>
        <span className="max-sm:hidden">Xem lịch dạy hôm nay</span>
        <ArrowRight className="size-4" aria-hidden />
      </a>
    );
  }

  return (
    <section data-daypart={daypart} aria-label="Lời chào" className="sp-banner relative isolate flex min-h-[150px] items-center overflow-hidden rounded-3xl p-5 md:min-h-[190px] md:p-7">
      <div aria-hidden className="sp-scene sp-day-layer absolute inset-0 -z-10" style={{ background: "var(--sp-banner-day)" }} />
      <div aria-hidden className="sp-scene sp-night-layer absolute inset-0 -z-10" style={{ background: "var(--sp-banner-night)" }}>
        <span className="sp-firefly" style={{ left: "62%", top: "22%" }} />
        <span className="sp-firefly" style={{ left: "70%", top: "70%", animationDelay: "1.3s" }} />
        <span className="sp-firefly" style={{ left: "55%", top: "55%", animationDelay: "2.2s" }} />
      </div>

      <div className="min-w-0 flex-1">
        <h1 className="font-display text-[24px] leading-8 font-black md:text-display">
          {getGreeting(now)},
          <br />
          <span className="sp-banner-name">
            {m.honorific} {m.teacherName}!
          </span>
        </h1>
        <p className="sp-banner-sub mt-1.5 text-body-sm">{sub}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>

      <div className="ml-4 shrink-0">
        <BannerMascot daypart={daypart} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Thẻ thống kê
// ---------------------------------------------------------------------------
function StatCard({ href, tint, label, value, sub, extra }: { href: string; tint: string; label: string; value: string; sub?: string; extra?: ReactNode }) {
  return (
    <Link href={href} className={`group block rounded-xl px-4 py-3.5 transition-shadow hover:shadow-raised ${tint}`}>
      <span className="flex items-center justify-between gap-1 text-caption text-ink-700">
        {label}
        {extra}
      </span>
      <span className="mt-1 block font-display text-stat font-extrabold text-ink-900 tabular">{value}</span>
      {sub && <span className="mt-0.5 block truncate text-caption text-ink-700">{sub}</span>}
    </Link>
  );
}

function StatsRow({ m }: { m: DashboardModel }) {
  const a = m.attendance;
  const homeroomId = m.homeroom?.id ?? "5a";
  const homeroomOver = m.homeroom ? m.oversizedClasses.find((x) => x.classId === m.homeroom!.id) : undefined;
  // N-06: thẻ thống kê chỉ hiện SỐ, không hiện tên HS (tránh lộ tên khi chiếu màn hình). Tên nằm ở danh sách bên dưới.
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard href="/lop" tint="bg-sky-200" label={m.homeroom ? `Học sinh ${m.homeroom.name}` : "Học sinh"} value={String(m.homeroomStudents)}
        sub={`${m.classCount} lớp · ${m.totalStudents} HS`}
        extra={
          homeroomOver ? (
            <Chip className="bg-warning-50 text-warning-700">
              <TriangleAlert className="size-3" aria-hidden /> Vượt {homeroomOver.max}
            </Chip>
          ) : undefined
        }
      />
      <StatCard
        href={`/lop/${homeroomId}/diem-danh`}
        tint="bg-success-50"
        label="Có mặt hôm nay"
        value={a?.taken ? String(a.present) : "—"}
        sub={!m.homeroom ? "Chưa có lớp chủ nhiệm" : a?.taken ? `${m.presentRate}% · ${a.present}/${a.total}` : m.isWeekend ? "Hôm nay nghỉ" : "Chưa điểm danh"}
      />
      <StatCard href="/bai-tap" tint="bg-warning-50" label="Bài chờ chấm" value={String(m.homework.pendingStudents)} sub={m.homework.need > 0 ? `${m.homework.need} bài tập cần chấm` : "Không có bài cần chấm"} />
      <StatCard href={`/lop/${homeroomId}?loc=can-quan-tam`} tint="bg-violet-50" label="Cần quan tâm" value={String(m.concerns.length)} sub={m.concerns.length ? "Xem danh sách →" : "Không có em nào"} />
    </div>
  );
}

/** Cảnh báo nhẹ khi lớp vượt sĩ số tối đa (khoản 3 Điều 16 Điều lệ trường). Không chặn thao tác. */
function ClassSizeNotice({ m }: { m: DashboardModel }) {
  if (m.oversizedClasses.length === 0) return null;
  return (
    <p role="status" className="flex items-start gap-2 rounded-lg bg-warning-50 px-4 py-2.5 text-body-sm text-warning-700">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        {m.oversizedClasses.map((x) => `Lớp ${x.className} có ${x.count} học sinh`).join("; ")}, vượt sĩ số tối đa {m.maxClassSize} em/lớp theo Điều lệ trường.
        Cô/thầy kiểm tra lại danh sách, hoặc chỉnh mức sĩ số tối đa của địa phương ở{" "}
        <Link href="/cai-dat#nam-hoc" className="-my-3 inline-block py-3 font-semibold underline underline-offset-2">
          Cài đặt
        </Link>
        .
      </span>
    </p>
  );
}

// ---------------------------------------------------------------------------
// Lịch dạy hôm nay
// ---------------------------------------------------------------------------
function ScheduleCard({ m }: { m: DashboardModel }) {
  return (
    <Card aria-labelledby="lich-hom-nay-title" id="lich-hom-nay" className="scroll-mt-20">
      <CardTitle
        id="lich-hom-nay-title"
        vi="Lịch dạy hôm nay"
        en="Today"
        right={
          <Link href="/lich-day" className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-body-sm font-semibold text-brand-700 hover:bg-brand-100">
            Xem tất cả <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />
      {m.todaySlots.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <CalendarDays className="size-6 text-brand-500" aria-hidden />
          <p className="text-body-sm font-semibold text-ink-900">Hôm nay không có tiết dạy. Nghỉ ngơi nhé!</p>
        </div>
      ) : (
        <>
          <ol className="flex flex-col gap-2">
            {m.todaySlots.map((s, i) => {
              const afternoonStart = i > 0 && s.period >= 5 && m.todaySlots[i - 1].period < 5;
              return (
                <li key={s.id}>
                  {afternoonStart && <p className="mt-1 mb-2 border-t border-dashed border-line-200 pt-2 text-caption font-semibold text-ink-500">Buổi chiều</p>}
                  <div className="flex items-stretch gap-3">
                    <span className={`w-12 shrink-0 pt-2.5 text-body-sm font-semibold tabular ${s.status === "past" ? "text-ink-600 line-through decoration-ink-400" : "text-ink-700"}`}>{s.start}</span>
                    {/* M-03: tiết đã qua KHÔNG làm mờ bằng opacity (tụt dưới 4.5:1). Dùng nền trung tính + chữ ink-600/ink-700 + nhãn "Đã qua". */}
                    <div
                      className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 ${
                        s.status === "past" ? "border border-dashed border-line-200 bg-surface-muted text-ink-700" : subjectTint(s.subjectId)
                      } ${s.status === "now" ? "border-l-4 border-brand-600" : ""}`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-body-sm font-semibold">
                          {s.subjectLabel}
                          {s.note && ` · ${s.note}`}
                          {s.lessonLabel && <span className="font-normal"> · {s.lessonLabel}</span>}
                        </p>
                        <p className={`truncate text-caption ${s.status === "past" ? "text-ink-600" : "text-ink-700"}`}>
                          {s.className ? `Lớp ${s.className}` : "Không thuộc lớp"}
                          {s.room && ` · ${s.room}`} · Tiết {s.period} ({s.start}–{s.end})
                          {s.needsPlan && <span className="font-semibold"> · Chưa gắn giáo án</span>}
                        </p>
                      </div>
                      {s.status === "now" && <Chip className="bg-brand-600 text-white">Đang dạy</Chip>}
                      {s.status === "past" && (
                        <Chip className="bg-surface text-ink-600 ring-1 ring-line-200">
                          <CircleCheck className="size-3" aria-hidden /> Đã qua
                        </Chip>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {m.week > 0 && (
            <p className="mt-3 text-caption text-ink-500">
              Tuần {m.week}. Tên bài là giáo án đã gắn vào tiết. Mở Lịch dạy để sửa tiết và gắn giáo án.
            </p>
          )}
        </>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Bài tập cần chấm (dữ liệu thật từ mục Bài tập)
// ---------------------------------------------------------------------------
function HomeworkCard({ m, isSample }: { m: DashboardModel; isSample: boolean }) {
  const list = m.homework.needList.slice(0, 3);
  return (
    <Card aria-labelledby="bai-tap-title">
      <CardTitle id="bai-tap-title" vi="Bài tập cần chấm" en="To grade" right={isSample ? <SampleChip /> : undefined} />
      {list.length === 0 ? (
        <p className="text-body-sm text-ink-700">Không có bài nào cần chấm. Khi giao bài và đến hạn thu, bài sẽ hiện ở đây.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map(({ assignment: a, progress: p }) => (
            <li key={a.id}>
              <div className="mb-1 flex items-center justify-between gap-2 text-body-sm">
                <Link href={`/bai-tap?cham=${a.id}`} title={a.title} className="flex min-h-11 min-w-0 items-center text-ink-900 hover:underline">
                  <span className="line-clamp-2 break-words">{a.title}</span>
                </Link>
                <span className="shrink-0 font-semibold text-ink-700 tabular">
                  {p.graded}/{p.submitted}
                </span>
              </div>
              <ProgressBar value={p.graded} max={Math.max(p.submitted, 1)} label={`${a.title}: đã chấm ${p.graded} trên ${p.submitted}`} />
            </li>
          ))}
        </ul>
      )}
      {m.homework.need > list.length && <p className="mt-2 text-body-sm text-ink-700">Còn {m.homework.need - list.length} bài nữa ở mục Bài tập.</p>}
      <Link
        href="/bai-tap?tao=1"
        className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-brand-400 text-body-sm font-semibold text-brand-700 hover:bg-brand-50"
      >
        <Plus className="size-4" aria-hidden /> Giao bài tập mới
      </Link>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Cột phải: Điểm danh, Phụ huynh, Trò chơi (mẫu)
// ---------------------------------------------------------------------------
function AttendanceCard({ m }: { m: DashboardModel }) {
  const a = m.attendance;
  if (!m.homeroom || !a) {
    return (
      <Card aria-labelledby="diem-danh-title">
        <CardTitle id="diem-danh-title" vi="Điểm danh" en="Attendance" />
        <p className="text-body-sm text-ink-500">Chưa có lớp chủ nhiệm.</p>
      </Card>
    );
  }
  const href = `/lop/${m.homeroom.id}/diem-danh`;
  return (
    <Card aria-labelledby="diem-danh-title">
      <CardTitle id="diem-danh-title" vi="Điểm danh" en="Attendance" right={<span className="text-caption whitespace-nowrap text-ink-500">Lớp {m.homeroom.name}</span>} />
      <div className="flex items-center gap-4">
        <AttendanceRing present={a.present} total={a.total} taken={a.taken} />
        {a.taken ? (
          <dl className="space-y-1 text-body-sm">
            <div className="flex gap-1.5">
              <dt className="text-ink-700">Có phép:</dt>
              <dd className="font-semibold tabular">{a.excused}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="text-ink-700">Không phép:</dt>
              <dd className="font-semibold tabular">{a.unexcused}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-body-sm text-ink-700">{m.isWeekend ? "Hôm nay nghỉ học." : "Chưa điểm danh hôm nay"}</p>
        )}
      </div>
      {a.taken && a.savedAt && (
        <p className="mt-2 flex items-center gap-1.5 text-caption text-ink-500">
          <CircleCheck className="size-3.5 text-success-700" aria-hidden /> Đã lưu lúc {formatTime(new Date(a.savedAt))}
        </p>
      )}
      <ButtonLink href={href} variant={a.taken || m.isWeekend ? "soft" : "primary"} className="mt-3 w-full">
        <UserCheck className="size-4" aria-hidden /> Điểm danh nhanh
      </ButtonLink>
    </Card>
  );
}

function ParentsCard({ m, todayISO }: { m: DashboardModel; todayISO: string }) {
  const masked = useMaskResults();
  const list = m.parentContacts;
  return (
    <Card aria-labelledby="phu-huynh-title">
      <CardTitle id="phu-huynh-title" vi="Phụ huynh" en="Parents" right={!masked && list.some((x) => x.contact.isSample) ? <SampleChip /> : undefined} />
      {masked ? (
        // QA S-02: đang che thì không hiện tên, nội dung, cờ theo dõi, kể cả việc có hay không có mục nào.
        <p className="text-body-sm text-ink-700">Đang che kết quả nên phần trao đổi với phụ huynh được ẩn.</p>
      ) : list.length === 0 ? (
        <p className="text-body-sm text-ink-700">Chưa ghi lần trao đổi nào. Việc cần theo dõi với phụ huynh sẽ hiện ở đây.</p>
      ) : (
        <ul className="-my-1 flex flex-col">
          {list.map(({ contact: c, studentName }) => (
            <li key={c.id} className="border-b border-line-100 last:border-b-0">
              <Link href={`/phu-huynh?muc=so-lien-lac&hs=${encodeURIComponent(c.studentId)}`} className="block rounded-lg py-2.5 hover:bg-brand-50">
                <span className="block text-body-sm font-semibold break-words text-ink-900">{studentName}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-ink-600">
                  {contactMethodLabel(c.method)} · {formatDayMonth(parseISODate(c.date))}
                  <FollowUpChip contact={c} todayISO={todayISO} />
                </span>
                <span className="mt-0.5 line-clamp-2 text-body-sm break-words text-ink-700">{c.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <ButtonLink href="/phu-huynh?muc=so-lien-lac" variant="soft" className="mt-3 w-full">
        Mở Sổ liên lạc
      </ButtonLink>
    </Card>
  );
}

function GameCard() {
  return (
    <section aria-labelledby="tro-choi-title" className="rounded-2xl p-4 shadow-card md:p-[18px]" style={{ background: "var(--sp-game-card)" }}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="tro-choi-title" className="text-h3 font-bold text-ink-900">
          Trò chơi lớp học
        </h2>
        <SampleChip />
      </div>
      <Placeholder id="p11" compact className="aspect-[320/200] w-full" />
      <p className="mt-2 text-body-sm font-bold text-ink-900">{SAMPLE_GAME.title}</p>
      <p className="text-caption text-ink-700">{SAMPLE_GAME.meta}</p>
      <button type="button" disabled title="Sắp có ở bản sau" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-violet-600 px-4 text-body-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
        Bắt đầu chơi
      </button>
      <span className="ml-2 align-middle">
        <SoonChip />
      </span>
    </section>
  );
}

function ConcernList({ m }: { m: DashboardModel }) {
  // QA S-02: khi bật "Che kết quả", che tên em, lý do/cờ và chữ cái đầu trong ảnh đại diện (chỉ còn số lượng ở thẻ thống kê).
  const masked = useMaskResults();
  if (m.concerns.length === 0) return null;
  return (
    <Card aria-labelledby="can-quan-tam-title">
      <CardTitle id="can-quan-tam-title" vi="Cần quan tâm" en="Needs attention" />
      <ul className="flex flex-col gap-2">
        {m.concerns.map((c) => (
          <li key={c.student.id} className="flex items-center gap-2.5 rounded-lg bg-surface-alt px-2.5 py-2">
            <Avatar initials={masked ? "•" : c.student.givenName[0]} seed={c.student.id} size={28} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-body-sm font-semibold text-ink-900">
                <Sensitive>{c.name}</Sensitive>
              </p>
              <p className="truncate text-caption text-warning-700">
                <Flag className="mr-1 inline size-3" aria-hidden />
                <Sensitive>{c.reasons.join(" · ")}</Sensitive>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ---------------------------------------------------------------------------
function DashboardSkeleton() {
  return (
    <div aria-hidden className="grid gap-[18px] lg:grid-cols-[minmax(0,1fr)_var(--sp-right-rail-w)]">
      <div className="flex flex-col gap-[18px]">
        <div className="sp-skeleton h-[190px] rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="sp-skeleton h-[96px] rounded-xl" />
          ))}
        </div>
        <div className="sp-skeleton h-[260px] rounded-2xl" />
      </div>
      <div className="flex flex-col gap-[18px]">
        <div className="sp-skeleton h-[220px] rounded-2xl" />
        <div className="sp-skeleton h-[200px] rounded-2xl" />
      </div>
    </div>
  );
}

export function Dashboard() {
  const { state } = useAppData();
  const now = useNow();
  const model = useMemo(() => (state.status === "ready" && now ? buildDashboard(state.data, now) : null), [state, now]);

  if (state.status === "error") return null;
  if (!model || !now) return <DashboardSkeleton />;
  const showSample = state.data?.meta?.isSample ?? false;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px] lg:grid-cols-[minmax(0,1fr)_var(--sp-right-rail-w)]">
      <div className="flex min-w-0 flex-col gap-[18px]">
        <GreetingBanner m={model} now={now} />
        <ClassSizeNotice m={model} />
        <StatsRow m={model} />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-[18px] md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <ScheduleCard m={model} />
          <div className="flex flex-col gap-[18px]">
            <HomeworkCard m={model} isSample={showSample} />
            <ConcernList m={model} />
          </div>
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-[18px] md:grid-cols-2 lg:flex lg:flex-col">
        <AttendanceCard m={model} />
        <ParentsCard m={model} todayISO={toISODate(now)} />
        {/* N-08: thẻ nội dung mẫu chỉ hiện khi đang dùng dữ liệu mẫu */}
        {showSample && <GameCard />}
      </div>
    </div>
  );
}
