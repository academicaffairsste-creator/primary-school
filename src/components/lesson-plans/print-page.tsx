"use client";
/** Bản in A4 kế hoạch bài dạy (mockup giao-an-in.html). In / Lưu PDF bằng hộp in của trình duyệt, không gửi dữ liệu đi đâu. */
import { Printer } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { Button, SoonChip } from "@/components/ui/primitives";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { getLesson, pageRange } from "@/lib/curriculum";
import { formatDateVN, formatLongDateVN, parseISODate } from "@/lib/date";
import type { AppData } from "@/lib/db/types";
import { objectiveLines, printPages, slotDate, timeBudget, weekRange, type PrintPage, type PrintScope } from "@/lib/lesson-plans";
import { subjectName } from "@/lib/subjects";
import { className as classNameOf, fmtRange } from "./bits";

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex min-h-11 items-center gap-2.5 rounded-full px-2 text-content">
      <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full border-2 ${checked ? "border-brand-600 bg-brand-600" : "border-ink-300 bg-white"}`}>
        <span className={`absolute top-0.5 left-0.5 size-4 rounded-full transition-transform ${checked ? "translate-x-5 bg-white" : "bg-ink-500"}`} />
      </span>
      {label}
    </button>
  );
}

function Paper({ page, index, total, data, showLines, showSign, printedOn }: { page: PrintPage; index: number; total: number; data: AppData; showLines: boolean; showSign: boolean; printedOn: Date }) {
  const { plan, periodIndex } = page;
  const period = plan.periods[periodIndex];
  const settings = data.settings;
  const cls = classNameOf(data, plan);
  const lesson = plan.lessonId ? getLesson(plan.subjectId, plan.lessonId) : undefined;
  const slot = period.slot;
  const date = slot && settings ? parseISODate(slotDate(settings.week1Start, plan.week, slot.weekday)) : null;
  const budget = timeBudget(period.activities, settings?.periodMinutes ?? 35);
  const objectives = objectiveLines(period.objectives);
  const subj = subjectName(plan.subjectId);
  const sgk = lesson ? [lesson.book, pageRange(lesson)].filter(Boolean).join(", ") : "";
  const teacher = data.teacher;

  return (
    <article className="paper" aria-label={`Bản xem trước ${index + 1}/${total}`}>
      <div className="doc-head">
        <div className="c">
          PHÒNG GD&amp;ĐT [Tên phòng]
          <br />
          <b>TRƯỜNG TIỂU HỌC [Tên trường]</b>
        </div>
        <div className="c">
          Tuần {plan.week}
          <br />
          {date ? `Ngày dạy: ${formatLongDateVN(date)}` : settings ? `Dạy trong tuần: ${fmtRange(weekRange(settings.week1Start, plan.week))}` : ""}
        </div>
      </div>
      <h1>Kế hoạch bài dạy</h1>
      <p className="doc-sub">
        Môn: <b>{subj}</b> · Lớp: <b>{cls}</b> · Tiết {periodIndex + 1}/{plan.periods.length}
      </p>
      <p className="doc-sub">
        <b>{plan.title}</b>
        {sgk ? ` (SGK ${sgk})` : ""}
      </p>

      <h2>I. YÊU CẦU CẦN ĐẠT</h2>
      {objectives.length > 0 ? (
        <ul>
          {objectives.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      ) : (
        <div className="doc-lines short" aria-label="Dòng kẻ để ghi tay" />
      )}

      <h2>II. ĐỒ DÙNG DẠY HỌC</h2>
      <p>
        <b>Giáo viên:</b> {period.materialsTeacher || "…"}
      </p>
      <p>
        <b>Học sinh:</b> {period.materialsStudent || "…"}
      </p>

      <h2>III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU</h2>
      {period.activities.length > 0 ? (
        <table className="doc-tbl">
          <thead>
            <tr>
              <th className="num">Thời gian</th>
              <th>Hoạt động</th>
              <th>Cách tiến hành</th>
            </tr>
          </thead>
          <tbody>
            {period.activities.map((a, i) => (
              <tr key={a.id}>
                <td className="num">{a.minutes}′</td>
                <td>
                  <b>{i + 1}. {a.name || "(chưa đặt tên)"}</b>
                </td>
                <td style={{ whiteSpace: "pre-wrap" }}>{a.description}</td>
              </tr>
            ))}
            <tr>
              <td className="num">
                <b>{budget.total}′</b>
              </td>
              <td colSpan={2}>
                <b>Tổng thời lượng</b>
                {budget.state === "over" ? ` (vượt ${budget.diff} phút so với tiết ${budget.limit} phút)` : ""}
              </td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p>…</p>
      )}

      <h2>IV. ĐIỀU CHỈNH SAU BÀI DẠY</h2>
      {period.reflection.trim() ? <p style={{ whiteSpace: "pre-wrap" }}>{period.reflection}</p> : showLines ? <div className="doc-lines" aria-label="Dòng kẻ để ghi tay" /> : null}

      {showSign && (
        <div className="doc-sign">
          <div>
            Ngày soạn: {formatDateVN(new Date(plan.createdAt))}
            <br />
            <b>Người soạn</b>
            <div className="sp" />
            {teacher?.fullName}
          </div>
        </div>
      )}
      <div className="doc-foot">
        <span>
          Kế hoạch bài dạy · {subj} {cls} · Tuần {plan.week}
        </span>
        <span>
          Tờ {index + 1}/{total} · In ngày {formatDateVN(printedOn)}
        </span>
      </div>
    </article>
  );
}

export function PrintPageView() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const initialScope = search.get("pham-vi");
  const [scope, setScope] = useState<PrintScope>(initialScope === "tuan" ? "week" : initialScope === "bai" ? "lesson" : "period");
  const [showLines, setShowLines] = useState(true);
  const [showSign, setShowSign] = useState(true);
  const data = state.data;
  const plan = data?.lessonPlans.find((p) => p.id === id);
  const periodIndex = Math.max(0, Math.min((Number(search.get("tiet")) || 1) - 1, (plan?.periods.length ?? 1) - 1));

  // Bật kiểu in A4 cho trang này (ẩn khung app khi in)
  useEffect(() => {
    document.body.classList.add("print-page");
    return () => document.body.classList.remove("print-page");
  }, []);

  const pages = useMemo(() => (data && plan ? printPages(data.lessonPlans, plan, periodIndex, scope) : []), [data, plan, periodIndex, scope]);

  if (gate) return <>{gate}</>;
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang chuẩn bị bản in…</div>;
  if (!plan) return <NotFoundBlock title="Không tìm thấy giáo án này" hint="Có thể giáo án đã bị xoá hoặc đường dẫn chưa đúng." backHref="/giao-an" backLabel="Về danh sách giáo án" />;

  const weekCount = printPages(data.lessonPlans, plan, 0, "week").length;
  const weekPlans = new Set(printPages(data.lessonPlans, plan, 0, "week").map((p) => p.plan.id)).size;

  return (
    <>
      <div className="no-print">
        <Crumbs items={[{ label: "Giáo án", href: "/giao-an" }, { label: plan.title.length > 40 ? `${plan.title.slice(0, 38)}…` : plan.title, href: `/giao-an/${plan.id}` }, { label: "In" }]} />
        <PageHead
          title="In kế hoạch bài dạy"
          sub={
            <>
              <span lang="en">Print lesson plan</span> · Khổ A4 dọc · In hoặc Lưu PDF bằng trình duyệt, không gửi dữ liệu đi đâu
            </>
          }
        />
        <div role="group" aria-label="Tuỳ chọn in" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-surface p-3 shadow-card">
          <label className="flex items-center gap-2">
            <span className="text-content font-semibold">In</span>
            <select value={scope} onChange={(e) => setScope(e.target.value as PrintScope)} className="min-h-11 rounded-full border border-line-200 bg-surface px-4 text-content">
              <option value="period">
                Giáo án này (tiết {periodIndex + 1}/{plan.periods.length})
              </option>
              {plan.periods.length > 1 && <option value="lesson">Cả {plan.periods.length} tiết của bài</option>}
              <option value="week">
                Cả tuần {plan.week} · lớp {classNameOf(data, plan)} · {weekPlans} giáo án ({weekCount} tờ)
              </option>
            </select>
          </label>
          <Switch checked={showLines} onChange={setShowLines} label="Dòng kẻ “Điều chỉnh sau bài dạy”" />
          <Switch checked={showSign} onChange={setShowSign} label="Chỗ ký" />
          <div className="grow" />
          <button type="button" aria-disabled="true" className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full px-4 text-content font-semibold text-ink-600">
            Xuất Word <SoonChip />
          </button>
          <Button onClick={() => window.print()}>
            <Printer className="size-[18px]" aria-hidden /> In / Lưu PDF
          </Button>
        </div>
        <p className="mb-3 text-content text-ink-600">
          Tên phòng và tên trường ghi trong ngoặc vuông vì chưa có ô nhập ở Cài đặt; cô/thầy điền tay sau khi in.
        </p>
      </div>
      <div className="paper-stack">
        {pages.map((p, i) => (
          <Paper key={`${p.plan.id}-${p.periodIndex}`} page={p} index={i} total={pages.length} data={data} showLines={showLines} showSign={showSign} printedOn={now} />
        ))}
      </div>
    </>
  );
}
