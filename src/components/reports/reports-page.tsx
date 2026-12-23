"use client";
/**
 * Báo cáo & bản in (mockup bao-cao.html): lối vào các bản in/xuất, mỗi thẻ một việc.
 * Thêm một dải SỐ LIỆU cả lớp (chỉ số lượng và tiến độ, không tên em nào, không xếp hạng).
 */
import { BookOpenCheck, FileDown, FileSpreadsheet, GraduationCap, NotebookPen, Printer, UserRound, Users, type LucideIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { PageHead, useDataGate } from "@/components/classes/bits";
import { SelectInput } from "@/components/ui/form";
import { ButtonLink, Card } from "@/components/ui/primitives";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { activeStudents } from "@/lib/classroom";
import { toISODate, schoolWeekNumber } from "@/lib/date";
import { fullNameOf } from "@/lib/db/types";
import { appliesToClass } from "@/lib/handover";
import { buildClassReportSummary } from "@/lib/report-summary";

function ReportCard({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children: ReactNode }) {
  return (
    <Card as="article" className="flex flex-col gap-3">
      <span className="grid size-11 place-items-center rounded-xl bg-brand-100 text-brand-700">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="text-h3 font-bold text-ink-900">{title}</h2>
      <p className="grow text-content text-ink-700">{text}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </Card>
  );
}

function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="rounded-2xl bg-surface-alt p-4">
      <p className="text-content font-semibold text-ink-700">{label}</p>
      <p className="tabular font-display text-[28px] leading-9 font-extrabold text-ink-900">{value}</p>
      {note && <p className="text-content text-ink-600">{note}</p>}
    </div>
  );
}

export function ReportsPage() {
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const data = state.data;
  const [picked, setPicked] = useState<string | null>(null);
  const [studentId, setStudentId] = useState<string>("");

  const homeroomId = data?.teacher?.homeroomClassId ?? data?.classes.find((c) => c.role === "homeroom")?.id ?? data?.classes[0]?.id ?? "";
  const classId = picked && data?.classes.some((c) => c.id === picked) ? picked : homeroomId;
  const cls = data?.classes.find((c) => c.id === classId);
  const todayISO = now ? toISODate(now) : "";
  const summary = useMemo(() => (data && classId && todayISO ? buildClassReportSummary(data, classId, todayISO) : null), [data, classId, todayISO]);
  const roster = useMemo(() => (data && classId ? activeStudents(data, classId) : []), [data, classId]);
  const chosen = roster.find((s) => s.id === studentId) ?? roster[0];

  if (gate) {
    return (
      <>
        <PageHead title="Báo cáo & bản in" />
        {gate}
      </>
    );
  }
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang đọc số liệu lớp…</div>;

  const week = data.settings ? schoolWeekNumber(now, data.settings.week1Start) : 0;
  const planOfWeek = week > 0 && cls ? data.lessonPlans.find((p) => p.classId === cls.id && p.week === week) : undefined;
  const homeroom = cls?.role === "homeroom";
  const handover = cls && appliesToClass(cls);
  const s = summary;
  const att = s?.attendance;

  return (
    <>
      <PageHead
        title="Báo cáo & bản in"
        sub={
          <>
            <span lang="en">Reports</span> · Chọn một bản in hoặc file xuất{cls ? ` · Lớp ${cls.name}` : ""} · Không có xếp hạng, không so sánh học sinh
          </>
        }
        actions={
          data.classes.length > 1 ? (
            <label className="flex items-center gap-2 text-content font-semibold text-ink-900">
              Lớp
              <SelectInput value={classId} onChange={(e) => { setPicked(e.target.value); setStudentId(""); }} className="!w-auto !min-h-11 !rounded-full">
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </SelectInput>
            </label>
          ) : undefined
        }
      />

      {!cls || !s ? (
        <Card className="mb-4 text-content text-ink-700">Chưa có lớp nào. Thêm lớp ở mục Lớp học để có số liệu và bản in.</Card>
      ) : (
        <Card as="section" aria-labelledby="so-lieu" className="mb-4">
          <h2 id="so-lieu" className="text-h3 font-bold text-ink-900">
            Tình hình lớp {s.className} <span className="text-content font-normal text-ink-600">· chỉ số lượng và tiến độ của cả lớp</span>
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Stat label="Sĩ số đang học" value={`${s.enrolled}/${s.maxSize}`} />
            <Stat
              label={`Điểm danh tháng ${Number(att!.month.slice(5))}`}
              value={`${att!.sessions} buổi`}
              note={att!.sessions === 0 ? "Chưa có buổi điểm danh nào" : `Vắng có phép ${att!.excused} · không phép ${att!.unexcused} · đi muộn ${att!.late} (lượt)`}
            />
            <Stat label="Giáo án đã dạy" value={`${s.plans.taught}/${s.plans.total}`} note={s.plans.total === 0 ? "Chưa soạn giáo án" : `${s.plans.draft} giáo án còn là nháp`} />
            <Stat
              label="Sổ theo dõi kết quả"
              value={s.results.periodLabel ? `${s.results.withResults}/${s.results.total} em` : "Chưa có"}
              note={s.results.periodLabel ? `đã có kết quả kỳ ${s.results.periodLabel}` : "Chưa nhập kết quả kỳ nào"}
            />
            <Stat label="Bài tập cần chấm" value={s.homework.need} note={`Đã giao ${s.homework.given} · đã chấm ${s.homework.done}${s.homework.draft ? ` · nháp ${s.homework.draft}` : ""}`} />
            {s.handover && <Stat label="Phiếu bàn giao lên lớp 6" value={`${s.handover.done}/${s.handover.total} xong`} note={`Đang soạn ${s.handover.doing} · chưa soạn ${s.handover.todo}`} />}
          </div>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ReportCard icon={NotebookPen} title="Giáo án (kế hoạch bài dạy)" text="Hồ sơ bắt buộc. In theo tiết, theo bài hoặc cả tuần.">
          {planOfWeek ? (
            <ButtonLink href={`/giao-an/${planOfWeek.id}/in?pham-vi=tuan`}>
              <Printer className="size-[18px]" aria-hidden /> In tuần {week}
            </ButtonLink>
          ) : null}
          <ButtonLink href="/giao-an" variant={planOfWeek ? "ghost" : "primary"}>
            {planOfWeek ? "Chọn giáo án" : "Mở Giáo án"}
          </ButtonLink>
        </ReportCard>

        <ReportCard icon={BookOpenCheck} title="Sổ chủ nhiệm" text="Hồ sơ bắt buộc của GVCN: danh sách, điểm danh theo tháng, biến động sĩ số, ghi chép.">
          {homeroom && cls ? (
            <ButtonLink href={`/lop/${cls.id}/so-chu-nhiem`}>
              <Printer className="size-[18px]" aria-hidden /> Xem trước &amp; in
            </ButtonLink>
          ) : (
            <p className="text-content text-ink-600">Chỉ có ở lớp chủ nhiệm. Chọn lớp chủ nhiệm ở trên.</p>
          )}
        </ReportCard>

        <ReportCard icon={UserRound} title="Báo cáo một học sinh" text="Thông tin, đi học, kết quả, nhận xét của riêng em, khổ A4.">
          {roster.length > 0 && cls ? (
            <>
              <label className="min-w-0 grow">
                <span className="sr-only">Chọn học sinh</span>
                <SelectInput value={chosen?.id ?? ""} onChange={(e) => setStudentId(e.target.value)}>
                  {roster.map((st) => (
                    <option key={st.id} value={st.id}>
                      {fullNameOf(st)}
                    </option>
                  ))}
                </SelectInput>
              </label>
              <ButtonLink href={`/lop/${cls.id}/hoc-sinh/${chosen?.id}/bao-cao`}>Mở</ButtonLink>
            </>
          ) : (
            <p className="text-content text-ink-600">Lớp chưa có học sinh đang học.</p>
          )}
        </ReportCard>

        <ReportCard icon={FileSpreadsheet} title="Dữ liệu cho học bạ số" text="CSV: mức, điểm, “Miễn”, nhận xét, hoàn thành chương trình. Ký số làm ngoài Sprout.">
          <ButtonLink href="/so-diem">
            <FileDown className="size-[18px]" aria-hidden /> Tới Sổ theo dõi
          </ButtonLink>
        </ReportCard>

        <ReportCard
          icon={GraduationCap}
          title="Phiếu bàn giao lên lớp 6"
          text={`${s?.handover ? `${s.handover.total} phiếu` : "Mỗi em một phiếu"}: Toán, Tiếng Việt, Tiếng Anh, phẩm chất – năng lực nổi trội.`}
        >
          {handover && cls ? (
            <ButtonLink href={`/lop/${cls.id}/ban-giao`}>Mở danh sách phiếu</ButtonLink>
          ) : (
            <p className="text-content text-ink-600">Chỉ có ở lớp 5 chủ nhiệm. Chọn lớp 5 chủ nhiệm ở trên.</p>
          )}
        </ReportCard>

        <ReportCard icon={Users} title="Danh sách lớp" text="Xuất CSV danh sách học sinh. Mặc định không có SĐT phụ huynh.">
          {cls ? (
            <ButtonLink href={`/lop/${cls.id}/nhap-xuat?tab=xuat`}>
              <FileDown className="size-[18px]" aria-hidden /> Nhập / xuất
            </ButtonLink>
          ) : (
            <ButtonLink href="/lop">Mở Lớp học</ButtonLink>
          )}
        </ReportCard>
      </div>
      <p className="mt-4 text-content text-ink-600">
        Giáo án và Sổ chủ nhiệm là hồ sơ bắt buộc theo khoản 2 Điều 21 Điều lệ trường (TT15/2026). Mọi bản in tạo ngay trên máy qua hộp in của trình duyệt (chọn “Lưu thành PDF” nếu cần), không gửi dữ liệu đi đâu. Đang bật “Che kết quả” thì kết quả cũng in thành “•••”.
      </p>
    </>
  );
}
