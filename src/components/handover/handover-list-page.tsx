"use client";
/** Bàn giao lên lớp 6 (mockup ban-giao.html): danh sách phiếu từng em, hạn bàn giao (từ Cài đặt), in cả lớp, xuất Excel. */
import { CalendarClock, Check, FileSpreadsheet, Pencil, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, StudentAvatar, fmtDMY, useDataGate } from "@/components/classes/bits";
import { Modal } from "@/components/ui/modal";
import { Button, ButtonLink, Card } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { HANDOVER_STATUS_LABEL } from "@/config/handover";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { downloadText } from "@/lib/client/download";
import { activeStudents, isLeft, studentsOfClass } from "@/lib/classroom";
import { indexResults } from "@/lib/assessment";
import { toISODate } from "@/lib/date";
import { fullNameOf, type HandoverRecord, type HandoverStatus } from "@/lib/db/types";
import { appliesToClass, countByStatus, deadlineInfo, handoverCsv, handoverFileName, prefillFor, printableSheet, statusOf } from "@/lib/handover";
import { HandoverPaper } from "./handover-paper";

type Filter = "all" | HandoverStatus;

export function StatusChip({ status }: { status: HandoverStatus }) {
  const cls = status === "done" ? "bg-success-50 text-success-700" : status === "doing" ? "bg-sky-200 text-sky-700" : "bg-surface-muted text-ink-700";
  return (
    <span className={`inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-[15px] font-semibold ${cls}`}>
      {status === "done" && <Check className="size-3.5" aria-hidden />}
      {status === "doing" && <Pencil className="size-3.5" aria-hidden />}
      {HANDOVER_STATUS_LABEL[status]}
    </span>
  );
}

const fmtUpdated = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function HandoverListPage() {
  const { maLop } = useParams<{ maLop: string }>();
  const gate = useDataGate();
  const { state } = useAppData();
  const toast = useToast();
  const now = useNow();
  const [filter, setFilter] = useState<Filter>("all");
  const [printOpen, setPrintOpen] = useState(false);
  const [scope, setScope] = useState<"done" | "all">("all");
  const [printing, setPrinting] = useState<"done" | "all" | null>(null);

  const data = state.data;
  const cls = data?.classes.find((c) => c.id === maLop);
  const students = useMemo(() => (data ? activeStudents(data, maLop) : []), [data, maLop]);
  const leftStudents = useMemo(() => (data ? studentsOfClass(data, maLop).filter(isLeft) : []), [data, maLop]);
  const byStudent = useMemo(() => new Map((data?.handovers ?? []).map((h) => [h.studentId, h])), [data?.handovers]);
  const counts = useMemo(() => countByStatus(students, data?.handovers ?? []), [students, data?.handovers]);

  // In cả lớp: dựng các tờ rồi mở hộp in của trình duyệt; xong thì dọn
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(null);
    window.addEventListener("afterprint", done);
    const t = setTimeout(() => window.print(), 250);
    return () => {
      clearTimeout(t);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  const printSheets = useMemo(() => {
    if (!printing || !data || !cls) return [];
    const idx = indexResults(data.results.filter((r) => r.classId === maLop), data.exemptions.filter((e) => e.classId === maLop));
    const iso = new Date().toISOString();
    return students
      .filter((s) => printing === "all" || statusOf(byStudent.get(s.id)) === "done")
      .map((s) => {
        const pre = prefillFor(s.id, idx);
        return { student: s, pre, sheet: printableSheet(byStudent.get(s.id), maLop, s.id, pre, iso) as HandoverRecord };
      });
  }, [printing, data, cls, students, byStudent, maLop]);

  if (gate) return <>{gate}</>;
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang đọc phiếu bàn giao…</div>;
  if (!cls) return <NotFoundBlock title="Không tìm thấy lớp này" hint="Có thể lớp đã bị xoá hoặc đường dẫn chưa đúng." backHref="/lop" backLabel="Về Lớp học" />;
  if (!appliesToClass(cls)) {
    return (
      <NotFoundBlock
        title="Bàn giao lên lớp 6 chỉ dành cho lớp 5 chủ nhiệm"
        hint={`Lớp ${cls.name} ${cls.role === "homeroom" ? "không phải lớp 5" : "là lớp dạy bộ môn"} nên không có phiếu bàn giao lên lớp 6.`}
        backHref={`/lop/${cls.id}`}
        backLabel={`Về lớp ${cls.name}`}
      />
    );
  }

  const todayISO = toISODate(now);
  const settings = data.settings;
  const info = deadlineInfo(settings?.handoverDeadline, todayISO);
  const shown = students.filter((s) => filter === "all" || statusOf(byStudent.get(s.id)) === filter);
  const teacherName = data.teacher?.fullName ?? "";

  const exportCsv = () => {
    const { csv, rowCount } = handoverCsv({
      students,
      records: data.handovers,
      results: data.results.filter((r) => r.classId === maLop),
      exemptions: data.exemptions.filter((e) => e.classId === maLop),
      statusLabel: HANDOVER_STATUS_LABEL,
      nowISO: now.toISOString(),
    });
    const name = handoverFileName(cls.name, now);
    downloadText(name, csv);
    toast("success", `Đã tạo file ${name} (${rowCount} dòng). File nằm trong thư mục Tải xuống.`);
  };

  const openPrint = () => {
    setScope(counts.done > 0 ? "done" : "all");
    setPrintOpen(true);
  };

  const chip = (id: Filter, label: string, n: number) => (
    <button
      key={id}
      type="button"
      aria-pressed={filter === id}
      onClick={() => setFilter(id)}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-content font-semibold ${filter === id ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"}`}
    >
      {label} <span className="tabular font-bold">{n}</span>
    </button>
  );

  const stat = (label: string, n: number, tone: string) => (
    <div className={`rounded-2xl p-4 ${tone}`}>
      <p className="text-content font-semibold text-ink-700">{label}</p>
      <p className="tabular font-display text-[32px] leading-10 font-extrabold text-ink-900">{n}</p>
    </div>
  );

  return (
    <>
      <div className="no-print">
        <Crumbs items={[{ label: "Lớp học", href: "/lop" }, { label: cls.name, href: `/lop/${cls.id}` }, { label: "Bàn giao lên lớp 6" }]} />
        <PageHead
          title={`Bàn giao lên lớp 6 · Lớp ${cls.name}`}
          sub={
            <>
              <span lang="en">Handover to grade 6</span> · Mỗi em một phiếu: Toán, Tiếng Việt, Tiếng Anh, phẩm chất – năng lực nổi trội
            </>
          }
          actions={
            <>
              <Button variant="outline" onClick={exportCsv} disabled={students.length === 0} className="max-sm:hidden">
                <FileSpreadsheet className="size-[18px]" aria-hidden /> Xuất Excel
              </Button>
              <Button onClick={openPrint} disabled={students.length === 0}>
                <Printer className="size-[18px]" aria-hidden /> In cả lớp
              </Button>
            </>
          }
        />

        <Card className="mb-4" aria-labelledby="han-bg">
          <div className="flex flex-wrap items-start gap-4">
            <CalendarClock className={`mt-1 size-6 shrink-0 ${info.state === "set" ? "text-brand-700" : "text-ink-500"}`} aria-hidden />
            <div className="min-w-0 flex-1">
              {info.state === "none" ? (
                <>
                  <h2 id="han-bg" className="text-h3 font-bold text-ink-900">
                    Hạn bàn giao: chưa đặt
                  </h2>
                  <p className="mt-1 text-content text-ink-600">Hạn do Sở GD&amp;ĐT địa phương quy định. Cô nhập khi có hướng dẫn; chưa nhập thì app không nhắc.</p>
                </>
              ) : (
                <>
                  <h2 id="han-bg" className="text-h3 font-bold text-ink-900">
                    Hạn bàn giao: {fmtDMY(info.date)} · {info.passed ? `đã qua ${-info.daysLeft} ngày` : info.daysLeft === 0 ? "hôm nay" : `còn ${info.daysLeft} ngày`}
                  </h2>
                  <p className="mt-1 text-content text-ink-600">
                    Đã xong {counts.done}/{counts.total} phiếu. App nhắc trên Trang chủ từ {fmtDMY(info.remindFrom)} (30 ngày trước hạn) nếu còn phiếu chưa xong.
                  </p>
                </>
              )}
            </div>
            <ButtonLink href="/cai-dat#han-ban-giao" variant="outline">
              {info.state === "none" ? "Đặt hạn trong Cài đặt" : "Sửa hạn"}
            </ButtonLink>
          </div>
        </Card>

        <Card aria-label="Danh sách phiếu bàn giao">
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            {stat("Chưa soạn", counts.todo, "bg-surface-muted")}
            {stat("Đang soạn", counts.doing, "bg-sky-100")}
            {stat("Đã xong", counts.done, "bg-success-50")}
          </div>
          <div className="mb-3.5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
            <div role="group" aria-label="Lọc theo trạng thái phiếu" className="flex flex-wrap items-center gap-2">
              {chip("all", "Tất cả", counts.total)}
              {chip("todo", "Chưa soạn", counts.todo)}
              {chip("doing", "Đang soạn", counts.doing)}
              {chip("done", "Đã xong", counts.done)}
            </div>
            <div className="grow" />
            <span className="text-content text-ink-600">Xếp theo STT</span>
          </div>

          {students.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <h2 className="text-h3 font-bold text-ink-900">Lớp chưa có học sinh để lập phiếu</h2>
              <p className="max-w-[420px] text-content text-ink-600">Thêm học sinh vào lớp rồi quay lại đây. Phiếu được tạo tự động cho mỗi em đang học.</p>
              <ButtonLink href={`/lop/${cls.id}`} className="mt-2">
                Về danh sách học sinh
              </ButtonLink>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl stack-sm">
                <caption className="sr-only">
                  {counts.total} phiếu bàn giao của lớp {cls.name}, xếp theo số thứ tự. Đang hiển thị {shown.length} phiếu.
                </caption>
                <thead>
                  <tr>
                    <th className="stt" scope="col">
                      STT
                    </th>
                    <th scope="col">Họ tên</th>
                    <th scope="col">Trạng thái phiếu</th>
                    <th scope="col" className="sm-hide">
                      Cập nhật
                    </th>
                    <th className="act" scope="col">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((s) => {
                    const rec = byStudent.get(s.id);
                    const st = statusOf(rec);
                    const href = `/lop/${cls.id}/ban-giao/${s.id}`;
                    return (
                      <tr key={s.id}>
                        <td className="stt">{String(s.order).padStart(2, "0")}</td>
                        <td>
                          <Link href={href} className="person">
                            <StudentAvatar student={s} size={36} />
                            <span>
                              <span className="person-name">{fullNameOf(s)}</span>
                              {s.transferredIn && s.joinedAt && <span className="person-sub">Chuyển đến {fmtDMY(s.joinedAt)}</span>}
                            </span>
                          </Link>
                        </td>
                        <td>
                          <StatusChip status={st} />
                        </td>
                        <td className="sm-hide">{rec ? fmtUpdated(rec.updatedAt) : "—"}</td>
                        <td className="act">
                          <ButtonLink href={href} variant={st === "done" ? "outline" : "soft"}>
                            {st === "done" ? "Mở phiếu" : st === "doing" ? "Tiếp tục soạn" : "Soạn phiếu"}
                          </ButtonLink>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {shown.length === 0 && students.length > 0 && (
            <p className="px-2 py-8 text-center text-content text-ink-600">Không có phiếu nào ở trạng thái này.</p>
          )}
          {leftStudents.length > 0 && (
            <p className="mt-3 text-content text-ink-600">
              {leftStudents.map((s) => `${fullNameOf(s)}${s.leftAt ? ` đã chuyển đi ${fmtDMY(s.leftAt)}` : " đã chuyển đi"}`).join("; ")} nên không có phiếu; hồ sơ của em vẫn được giữ trong danh sách lớp.
            </p>
          )}
        </Card>
      </div>

      <Modal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        title="In phiếu bàn giao"
        footer={
          <>
            <Button variant="outline" onClick={() => setPrintOpen(false)}>
              Huỷ
            </Button>
            <Button
              onClick={() => {
                setPrintOpen(false);
                setPrinting(scope);
              }}
              disabled={scope === "done" && counts.done === 0}
            >
              <Printer className="size-[18px]" aria-hidden /> In / Lưu PDF
            </Button>
          </>
        }
      >
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-content font-semibold text-ink-900">In những phiếu nào</legend>
          <label className="flex min-h-11 items-start gap-3 py-1.5 text-content">
            <input type="radio" name="pr" checked={scope === "done"} disabled={counts.done === 0} onChange={() => setScope("done")} className="mt-1.5 size-5 accent-brand-600" />
            <span>Chỉ phiếu “Đã xong” ({counts.done} phiếu)</span>
          </label>
          <label className="flex min-h-11 items-start gap-3 py-1.5 text-content">
            <input type="radio" name="pr" checked={scope === "all"} onChange={() => setScope("all")} className="mt-1.5 size-5 accent-brand-600" />
            <span>
              Tất cả {counts.total} phiếu <span className="block text-ink-600">Phiếu chưa soạn in mức/điểm điền sẵn từ Sổ theo dõi, phần nhận xét để trống.</span>
            </span>
          </label>
        </fieldset>
        <p className="mt-3 text-content text-ink-600">Mỗi em một trang A4, xếp theo STT. Không in xếp hạng hay so sánh giữa các em. In ngay trên máy, không gửi dữ liệu đi đâu.</p>
      </Modal>

      {printing && (
        <div className="print-only" aria-hidden>
          <div className="paper-stack">
            {printSheets.map(({ student, pre, sheet }) => (
              <HandoverPaper key={student.id} sheet={sheet} student={student} cls={cls} settings={settings} teacherName={teacherName} exempt={pre.exempt} completion={pre.completion} today={now} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
