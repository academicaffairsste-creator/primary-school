/** Kế hoạch bài dạy dạng Word, cùng nội dung và bố cục với bản in A4. */
import { getLesson, pageRange } from "./curriculum";
import { formatDateVN, formatLongDateVN, parseISODate } from "./date";
import type { AppData } from "./db/types";
import { buildDocx, para, table, TEXT_WIDTH } from "./docx";
import { docHeader } from "./homeroom-book";
import { objectiveLines, slotDate, timeBudget, weekRange, type PrintPage } from "./lesson-plans";
import { subjectName } from "./subjects";

export interface LessonDocxOptions {
  /** Chừa dòng kẻ cho "Điều chỉnh sau bài dạy" khi còn trống */
  showLines: boolean;
  showSign: boolean;
}

const ddmm = (d: Date) => formatDateVN(d).slice(0, 5);

function periodBlocks(page: PrintPage, data: AppData, o: LessonDocxOptions, first: boolean): string[] {
  const { plan, periodIndex } = page;
  const period = plan.periods[periodIndex];
  const settings = data.settings;
  const cls = data.classes.find((c) => c.id === plan.classId)?.name ?? plan.classId;
  const lesson = plan.lessonId ? getLesson(plan.subjectId, plan.lessonId) : undefined;
  const sgk = lesson ? [lesson.book, pageRange(lesson)].filter(Boolean).join(", ") : "";
  const header = docHeader(settings);
  const week = settings ? weekRange(settings.week1Start, plan.week) : null;
  const when =
    period.slot && settings
      ? `Ngày dạy: ${formatLongDateVN(parseISODate(slotDate(settings.week1Start, plan.week, period.slot.weekday)))}`
      : week
        ? `Dạy trong tuần: ${ddmm(parseISODate(week.start))} – ${formatDateVN(parseISODate(week.end))}`
        : "";
  const budget = timeBudget(period.activities, settings?.periodMinutes ?? 35);
  const objectives = objectiveLines(period.objectives);

  const half = Math.floor(TEXT_WIDTH / 2);
  const blocks = [
    // Mỗi tiết bắt đầu ở trang mới
    ...(first ? [] : [para("", { pageBreakBefore: true })]),
    table(
      [half, TEXT_WIDTH - half],
      [[{ paragraphs: [para(header.office, { align: "center" }), para([{ text: header.school, bold: true }], { align: "center" })] }, { paragraphs: [para(`Tuần ${plan.week}`, { align: "center" }), para(when, { align: "center" })] }]],
      { border: false },
    ),
    para("Kế hoạch bài dạy", { style: "title" }),
    para([{ text: "Môn: " }, { text: subjectName(plan.subjectId), bold: true }, { text: " · Lớp: " }, { text: cls, bold: true }, { text: ` · Tiết ${periodIndex + 1}/${plan.periods.length}` }], { align: "center" }),
    para([{ text: plan.title, bold: true }, ...(sgk ? [{ text: ` (SGK ${sgk})` }] : [])], { align: "center" }),
    para("I. YÊU CẦU CẦN ĐẠT", { style: "heading" }),
    ...(objectives.length ? objectives.map((t) => para(t, { bullet: true })) : [para("…")]),
    para("II. ĐỒ DÙNG DẠY HỌC", { style: "heading" }),
    para([{ text: "Giáo viên: ", bold: true }, { text: period.materialsTeacher || "…" }]),
    para([{ text: "Học sinh: ", bold: true }, { text: period.materialsStudent || "…" }]),
    para("III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU", { style: "heading" }),
  ];

  if (period.activities.length === 0) blocks.push(para("…"));
  else {
    const bold = (text: string, align?: "center") => ({ paragraphs: [para([{ text, bold: true }], { align })] });
    blocks.push(
      table(
        [1134, 2551, TEXT_WIDTH - 1134 - 2551],
        [
          [bold("Thời gian", "center"), bold("Hoạt động"), bold("Cách tiến hành")],
          ...period.activities.map((a, i) => [{ paragraphs: [para(`${a.minutes}′`, { align: "center" })] }, bold(`${i + 1}. ${a.name || "(chưa đặt tên)"}`), { paragraphs: a.description.split(/\r?\n/).map((line) => para(line)) }]),
          [bold(`${budget.total}′`, "center"), { span: 2, paragraphs: [para([{ text: "Tổng thời lượng", bold: true }, { text: budget.state === "over" ? ` (vượt ${budget.diff} phút so với tiết ${budget.limit} phút)` : "" }])] }],
        ],
        { headerRow: true },
      ),
    );
  }

  blocks.push(para("IV. ĐIỀU CHỈNH SAU BÀI DẠY", { style: "heading" }));
  if (period.reflection.trim()) blocks.push(...period.reflection.split(/\r?\n/).map((line) => para(line)));
  else if (o.showLines) blocks.push(...Array.from({ length: 3 }, () => para(".".repeat(110))));

  if (o.showSign) {
    blocks.push(
      table(
        [half, TEXT_WIDTH - half],
        [
          [
            { paragraphs: [] },
            {
              paragraphs: [
                para(`Ngày soạn: ${formatDateVN(new Date(plan.createdAt))}`, { align: "center" }),
                para([{ text: "Người soạn", bold: true }], { align: "center" }),
                para(""),
                para(""),
                para(data.teacher?.fullName ?? "", { align: "center" }),
              ],
            },
          ],
        ],
        { border: false },
      ),
    );
  }
  return blocks;
}

export function lessonDocx(pages: PrintPage[], data: AppData, o: LessonDocxOptions): Uint8Array<ArrayBuffer> {
  return buildDocx(pages.flatMap((p, i) => periodBlocks(p, data, o, i === 0)));
}

/** Tên file không dấu để mở được trên mọi máy: giao-an-tuan-16-toan-5a.docx */
export function lessonDocxName(week: number, parts: string[]): string {
  const slug = parts
    .join(" ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `giao-an-tuan-${week}${slug ? `-${slug}` : ""}.docx`;
}
