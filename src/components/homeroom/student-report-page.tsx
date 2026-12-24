"use client";
/** Báo cáo một học sinh (mockup bao-cao-hs.html): chỉ thông tin của riêng em, A4 dọc, in / Lưu PDF bằng trình duyệt. */
import { Printer, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { Button } from "@/components/ui/primitives";
import { SelectInput, TextInput } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { formatDateVN, parseISODate, toISODate } from "@/lib/date";
import { fullNameOf } from "@/lib/db/types";
import { StudentResultsPrint } from "@/components/gradebook/student-results";
import { periodIdsForRange } from "@/lib/assessment";
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { buildStudentReport, docHeader, phoneForPrint, resolveRange, type PeriodKind } from "@/lib/homeroom-book";

const fmt = (iso: string) => formatDateVN(parseISODate(iso));
const fmtDM = (iso: string) => {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const PERIODS: { id: PeriodKind; label: string }[] = [
  { id: "hk1", label: "Học kỳ 1" },
  { id: "hk2", label: "Học kỳ 2" },
  { id: "year", label: "Cả năm học" },
  { id: "custom", label: "Từ ngày… đến ngày…" },
];

export function StudentReportPage() {
  const { maLop, maHs } = useParams<{ maLop: string; maHs: string }>();
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const [period, setPeriod] = useState<PeriodKind | null>(null);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showAttendance, setShowAttendance] = useState(true);
  const [showResults, setShowResults] = useState(true);
  const [showComments, setShowComments] = useState(true);
  const [fullPhone, setFullPhone] = useState(false);

  const data = state.data;
  const settings = data?.settings;
  const todayISO = now ? toISODate(now) : "";
  const kind: PeriodKind = period ?? (settings?.semester === 2 ? "hk2" : "hk1");
  const range = useMemo(() => {
    if (!settings || !todayISO) return null;
    return resolveRange(settings, { kind, custom: kind === "custom" && customFrom && customTo ? { from: customFrom, to: customTo } : undefined }, todayISO);
  }, [settings, todayISO, kind, customFrom, customTo]);
  const report = useMemo(() => (data && range ? buildStudentReport(data, maHs, range) : null), [data, range, maHs]);

  if (gate) return <>{gate}</>;
  if (!data || !now || !range) return <div role="status" className="text-content text-ink-600">Đang chuẩn bị báo cáo…</div>;
  const cls = data.classes.find((c) => c.id === maLop);
  if (!cls || !report || report.student.classId !== maLop) {
    return <NotFoundBlock title="Không tìm thấy học sinh này" hint="Có thể em đã bị xoá hoặc đường dẫn chưa đúng." backHref={`/lop/${maLop}`} backLabel="Về danh sách lớp" />;
  }

  const s = report.student;
  const name = fullNameOf(s);
  const header = docHeader(settings);
  const customInvalid = kind === "custom" && (!customFrom || !customTo);
  const periodName = kind === "custom" ? `Từ ${fmt(range.from)} đến ${fmt(range.to)}` : (PERIODS.find((p) => p.id === kind)?.label ?? "");
  const g = s.guardian;
  const teacher = data.teacher?.fullName ?? "";
  let sec = 0;
  const num = () => ++sec;

  return (
    <>
      <div className="no-print">
        <Crumbs
          items={[
            { label: "Lớp học", href: "/lop" },
            { label: cls.name, href: `/lop/${cls.id}` },
            { label: name, href: `/lop/${cls.id}/hoc-sinh/${s.id}` },
            { label: "Báo cáo" },
          ]}
        />
        <PageHead
          title="Báo cáo một học sinh"
          sub={
            <>
              <span lang="en">Student report</span> · Chỉ thông tin của riêng em, A4 dọc · In / Lưu PDF trên máy, không gửi dữ liệu đi đâu
            </>
          }
        />
        <div role="group" aria-label="Tuỳ chọn báo cáo" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-surface p-3 shadow-card">
          <label className="flex items-center gap-2">
            <span className="text-content font-semibold">Khoảng</span>
            <SelectInput value={kind} onChange={(e) => setPeriod(e.target.value as PeriodKind)} className="!min-h-11 !w-auto !rounded-full">
              {PERIODS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </SelectInput>
          </label>
          {kind === "custom" && (
            <>
              <label className="flex items-center gap-2 text-content">
                Từ <TextInput type="date" value={customFrom} max={todayISO} onChange={(e) => setCustomFrom(e.target.value)} className="!w-auto" />
              </label>
              <label className="flex items-center gap-2 text-content">
                đến <TextInput type="date" value={customTo} max={todayISO} onChange={(e) => setCustomTo(e.target.value)} className="!w-auto" />
              </label>
            </>
          )}
          <Switch checked={showAttendance} onChange={setShowAttendance} label="Đi học" />
          <Switch checked={showResults} onChange={setShowResults} label="Kết quả" />
          <Switch checked={showComments} onChange={setShowComments} label="Nhận xét" />
          <Switch checked={fullPhone} onChange={setFullPhone} label="SĐT đầy đủ" />
          <div className="grow" />
          <Button onClick={() => window.print()} disabled={customInvalid}>
            <Printer className="size-[18px]" aria-hidden /> In / Lưu PDF
          </Button>
        </div>
        {header.missing && (
          <p role="note" className="mb-3 flex items-start gap-2 rounded-xl bg-warning-50 px-4 py-3 text-content text-ink-900">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
            <span>
              Đầu tờ in còn để trống tên trường hoặc phòng GD&amp;ĐT.{" "}
              <Link href="/cai-dat#truong" className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
                Nhập ở Cài đặt
              </Link>
              .
            </span>
          </p>
        )}
      </div>

      {customInvalid ? (
        <p className="no-print py-10 text-center text-content text-ink-600">Cô chọn khoảng ngày để xem trước.</p>
      ) : (
        <div className="paper-stack">
          <article className="paper" aria-label="Bản xem trước báo cáo">
            <div className="doc-head">
              <div className="c">
                {header.office}
                <br />
                <b>{header.school}</b>
              </div>
              <div className="c">
                Năm học {settings!.schoolYear.replace("-", "–")}
                <br />
                In ngày {formatDateVN(now)}
              </div>
            </div>
            <h1>Báo cáo học tập của học sinh</h1>
            <p className="doc-sub">
              {periodName} · {fmt(range.from)} – {fmt(range.to)}
            </p>

            <h2>{num()}. Thông tin học sinh</h2>
            <div className="doc-kv">
              <p>
                Họ và tên: <b>{name}</b>
              </p>
              <p>Mã học sinh: {s.code}</p>
              <p>Ngày sinh: {s.dob ? fmt(s.dob) : "…"}</p>
              <p>Giới tính: {s.gender === "nam" ? "Nam" : s.gender === "nu" ? "Nữ" : "…"}</p>
              <p>
                Lớp: {cls.name}
                {s.group ? ` · Tổ ${s.group}` : ""}
              </p>
              <p>GV chủ nhiệm: {teacher}</p>
              <p>Phụ huynh: {g?.name ? `${g.name} (${g.relation})` : "…"}</p>
              <p>
                Điện thoại: <Sensitive>{phoneForPrint(g?.phone, fullPhone ? "full" : "masked") || "…"}</Sensitive>
              </p>
            </div>
            {s.leftAt && (
              <p>
                <i>Đã chuyển đi ngày {fmt(s.leftAt)}.</i>
              </p>
            )}

            {showAttendance && (
              <>
                <h2>{num()}. Đi học theo tháng</h2>
                {report.months.length === 0 ? (
                  <p>Chưa có buổi điểm danh nào trong khoảng này.</p>
                ) : (
                  <>
                    <table className="doc-tbl">
                      <thead>
                        <tr>
                          <th>Tháng</th>
                          <th className="num">Buổi học</th>
                          <th className="num">Có mặt</th>
                          <th className="num">Vắng có phép</th>
                          <th className="num">Vắng không phép</th>
                          <th className="num">Đi muộn</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.months.map((m) => (
                          <tr key={m.month}>
                            <td>Tháng {Number(m.month.slice(5))}</td>
                            <td className="num">{m.days}</td>
                            <td className="num">{m.present}</td>
                            <td className="num">
                              {m.excused}
                              {m.absences.filter((a) => a.mark === "P").length > 0 && <span style={{ fontSize: 11 }}> ({m.absences.filter((a) => a.mark === "P").map((a) => fmtDM(a.date)).join(", ")})</span>}
                            </td>
                            <td className="num">
                              {m.unexcused}
                              {m.absences.filter((a) => a.mark === "K").length > 0 && <span style={{ fontSize: 11 }}> ({m.absences.filter((a) => a.mark === "K").map((a) => fmtDM(a.date)).join(", ")})</span>}
                            </td>
                            <td className="num">
                              {m.late.length}
                              {m.late.length > 0 && <span style={{ fontSize: 11 }}> ({m.late.map((l) => fmtDM(l.date)).join(", ")})</span>}
                            </td>
                          </tr>
                        ))}
                        <tr>
                          <td>
                            <b>Cộng</b>
                          </td>
                          <td className="num">
                            <b>{report.totals.days}</b>
                          </td>
                          <td className="num">
                            <b>{report.totals.present}</b>
                          </td>
                          <td className="num">
                            <b>{report.totals.excused}</b>
                          </td>
                          <td className="num">
                            <b>{report.totals.unexcused}</b>
                          </td>
                          <td className="num">
                            <b>{report.totals.late}</b>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <p style={{ fontSize: 11, color: "var(--color-ink-600)" }}>Chỉ tính các buổi lớp đã điểm danh. Đi muộn vẫn tính có mặt.</p>
                  </>
                )}
              </>
            )}

            {showResults && (
              <>
                <h2>{num()}. Kết quả đánh giá định kỳ</h2>
                <StudentResultsPrint data={data} student={s} classGrade={cls.grade} periodIds={periodIdsForRange(ACTIVE_ASSESSMENT_CONFIG, kind)} />
              </>
            )}

            {showComments && (
              <>
                <h2>{num()}. Nhận xét của giáo viên</h2>
                {report.comments.length === 0 ? (
                  <p>Chưa có nhận xét.</p>
                ) : (
                  report.comments.map((c) => (
                    <div key={c.id} className="cmt">
                      <span>{fmt(c.date)}</span>
                      <Sensitive>
                        <span style={{ whiteSpace: "pre-wrap" }}>{c.text}</span>
                      </Sensitive>
                    </div>
                  ))
                )}
              </>
            )}

            <div className="doc-sign two">
              <div>
                Ý kiến phụ huynh
                <div className="sp" />
                (Ký, ghi rõ họ tên)
              </div>
              <div>
                Giáo viên chủ nhiệm
                <div className="sp" />
                {teacher}
              </div>
            </div>
            <div className="doc-foot">
              <span>Báo cáo chỉ gồm thông tin của riêng học sinh này.</span>
              <span>{name}</span>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
