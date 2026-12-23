"use client";
/** Các tờ A4 của Sổ chủ nhiệm (xem trước và in). Không xếp hạng, không điểm trung bình (QĐ 16); em chuyển đi vẫn có trong sổ (QĐ 18). */
import { Fragment, type ReactNode } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { ACTIVE_ASSESSMENT_CONFIG as assessment } from "@/config/assessment";
import { activeStudents } from "@/lib/classroom";
import { summarizeClass } from "@/lib/assessment";
import { formatDateVN, parseISODate } from "@/lib/date";
import { fullNameOf, type AppData } from "@/lib/db/types";
import { noteKindLabel, phoneForPrint, type BookData, type BookSection, type DocHeader, type PhoneMode } from "@/lib/homeroom-book";
import { effectiveMaxClassSize } from "@/config/school-rules";

const fmt = (iso: string) => formatDateVN(parseISODate(iso));

export interface BookViewOptions {
  sections: ReadonlySet<BookSection>;
  phone: PhoneMode;
}

/** Số mục (1, 2, …) theo thứ tự in, chỉ tính mục đang bật. */
function numbering(sections: ReadonlySet<BookSection>): Record<string, number> {
  const order: BookSection[] = ["info", "roster", "movement", "attendance", "notes", "comments", "results"];
  const out: Record<string, number> = {};
  let n = 0;
  for (const s of order) if (sections.has(s)) out[s] = ++n;
  return out;
}

function Head({ header }: { header: DocHeader }) {
  return (
    <div className="doc-head">
      <div className="c">
        {header.office}
        <br />
        <b>{header.school}</b>
      </div>
      <div />
    </div>
  );
}

function Foot({ book, printedOn }: { book: BookData; printedOn: Date }) {
  return (
    <div className="doc-foot">
      <span>
        Sổ chủ nhiệm · {book.cls.name} · {book.schoolYear.replace("-", "–")}
      </span>
      <span>In ngày {formatDateVN(printedOn)}</span>
    </div>
  );
}

export function BookPapers({
  book,
  data,
  header,
  options,
  periodName,
  printedOn,
}: {
  book: BookData;
  data: AppData;
  header: DocHeader;
  options: BookViewOptions;
  periodName: string;
  printedOn: Date;
}) {
  const on = options.sections;
  const no = numbering(on);
  const settings = data.settings;
  const studentOf = (id?: string) => (id ? data.students.find((s) => s.id === id) : undefined);
  const monthLabel = (m: string, i: number) => `T${Number(m.slice(5))}${i === book.months.length - 1 && book.range.to.slice(0, 7) === m && book.range.to < lastDayOf(m) ? "*" : ""}`;
  const showPhone = options.phone !== "none";

  const papers: ReactNode[] = [];
  // Chỗ ký đặt ở tờ cuối cùng đang có nội dung
  const signHost = on.has("results") ? "end" : on.has("comments") ? "cmt" : on.has("movement") || on.has("attendance") || on.has("notes") ? "mid" : on.has("info") || on.has("roster") ? "info" : "cover";
  const sign = (host: string) =>
    signHost === host ? (
      <div className="doc-sign">
        <div>
          Ngày {printedOn.getDate()} tháng {printedOn.getMonth() + 1} năm {printedOn.getFullYear()}
          <br />
          <b>Giáo viên chủ nhiệm</b>
          <div className="sp" />
          {book.teacherName}
        </div>
      </div>
    ) : null;

  if (on.has("cover")) {
    papers.push(
      <article key="cover" className="paper book-cover" aria-label="Trang bìa">
        <Head header={header} />
        <div className="cover">
          <p className="t">SỔ CHỦ NHIỆM</p>
          <p className="h2">Lớp {book.cls.name}</p>
          <p>
            Năm học {book.schoolYear.replace("-", "–")} · {periodName}
          </p>
          <p className="mt-6">
            Giáo viên chủ nhiệm: <b>{book.teacherName}</b>
          </p>
        </div>
        {sign("cover")}
        <Foot book={book} printedOn={printedOn} />
      </article>,
    );
  }

  if (on.has("info") || on.has("roster")) {
    papers.push(
      <article key="info" className="paper" aria-label="Thông tin lớp và danh sách học sinh">
        {!on.has("cover") && <Head header={header} />}
        {on.has("info") && (
          <>
            <h2 className="mt-0">{no.info}. THÔNG TIN LỚP</h2>
            <table className="doc-tbl kv-tbl">
              <tbody>
                <tr>
                  <th style={{ width: "38%" }}>Lớp · Phòng học</th>
                  <td>
                    {book.cls.name}
                    {book.cls.room ? ` · ${book.cls.room}` : ""}
                  </td>
                </tr>
                <tr>
                  <th>Giáo viên chủ nhiệm</th>
                  <td>{book.teacherName}</td>
                </tr>
                <tr>
                  <th>Sĩ số đầu năm {settings ? `(${fmt(settings.week1Start)})` : ""}</th>
                  <td>{book.initialSize} học sinh</td>
                </tr>
                <tr>
                  <th>Sĩ số hiện tại ({fmt(book.range.to)})</th>
                  <td>
                    {book.currentSize} học sinh
                    {book.movedOut + book.movedIn > 0 ? ` (${book.movedOut} chuyển đi, ${book.movedIn} chuyển đến trong kỳ)` : ""}
                  </td>
                </tr>
                <tr>
                  <th>Sĩ số tối đa đã cài</th>
                  <td>
                    {effectiveMaxClassSize(settings?.maxClassSize)} (khoản 3 Điều 16, TT15/2026)
                  </td>
                </tr>
              </tbody>
            </table>
          </>
        )}
        {on.has("roster") && (
          <>
            <h2 className={on.has("info") ? "" : "mt-0"}>{no.roster}. DANH SÁCH HỌC SINH</h2>
            <table className="doc-tbl">
              <thead>
                <tr>
                  <th className="num">STT</th>
                  <th>Họ và tên</th>
                  <th className="num wide">Ngày sinh</th>
                  <th>GT</th>
                  <th>Phụ huynh</th>
                  {showPhone && <th>Điện thoại</th>}
                </tr>
              </thead>
              <tbody>
                {book.roster.map((s) => (
                  <tr key={s.id}>
                    <td className="num">{s.leftAt ? "—" : s.order}</td>
                    <td>{fullNameOf(s)}</td>
                    <td className="num wide">{s.dob ? fmt(s.dob) : ""}</td>
                    <td>{s.gender === "nam" ? "Nam" : s.gender === "nu" ? "Nữ" : ""}</td>
                    {s.leftAt ? (
                      <td colSpan={showPhone ? 2 : 1}>
                        <i>Đã chuyển đi ngày {fmt(s.leftAt)}</i>
                      </td>
                    ) : (
                      <>
                        <td>{s.guardian?.name ? `${s.guardian.name} (${s.guardian.relation})` : ""}</td>
                        {showPhone && (
                          <td className="nowrap">
                            <Sensitive>{phoneForPrint(s.guardian?.phone, options.phone)}</Sensitive>
                          </td>
                        )}
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {sign("info")}
        <Foot book={book} printedOn={printedOn} />
      </article>,
    );
  }

  if (on.has("movement") || on.has("attendance") || on.has("notes")) {
    papers.push(
      <article key="mid" className="paper" aria-label="Biến động sĩ số, điểm danh, ghi chép">
        {on.has("movement") && (
          <>
            <h2 className="mt-0">{no.movement}. BIẾN ĐỘNG SĨ SỐ</h2>
            {book.movements.length === 0 ? (
              <p>Không có học sinh chuyển đi hoặc chuyển đến trong khoảng thời gian này.</p>
            ) : (
              <table className="doc-tbl">
                <thead>
                  <tr>
                    <th className="wide">Ngày</th>
                    <th>Học sinh</th>
                    <th>Biến động</th>
                    <th>Trường đi / đến</th>
                  </tr>
                </thead>
                <tbody>
                  {book.movements.map((m, i) => (
                    <tr key={i}>
                      <td className="num wide">{fmt(m.date)}</td>
                      <td>{m.studentName}</td>
                      <td>{m.kind === "out" ? "Chuyển đi" : "Chuyển đến"}</td>
                      <td>{m.school || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
        {on.has("attendance") && (
          <>
            <h2 className={on.has("movement") ? "" : "mt-0"}>
              {no.attendance}. ĐIỂM DANH THEO THÁNG <span style={{ fontWeight: 400 }}>(số buổi vắng: có phép / không phép)</span>
            </h2>
            {book.attendance.length === 0 ? (
              <p>Chưa có học sinh trong khoảng thời gian này.</p>
            ) : (
              <>
                <table className="doc-tbl">
                  <thead>
                    <tr>
                      <th className="num">STT</th>
                      <th>Họ và tên</th>
                      {book.months.map((m, i) => (
                        <th key={m} className="num">
                          {monthLabel(m, i)}
                        </th>
                      ))}
                      <th className="num">Cộng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {book.attendance.map((r) => (
                      <tr key={r.student.id}>
                        <td className="num">{r.student.leftAt ? "—" : r.student.order}</td>
                        <td>{fullNameOf(r.student)}</td>
                        {book.months.map((m) => (
                          <td key={m} className="num">
                            {r.byMonth[m].excused}/{r.byMonth[m].unexcused}
                          </td>
                        ))}
                        <td className="num">
                          <b>
                            {r.excused}/{r.unexcused}
                          </b>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="scale-note">
                  Chỉ tính các buổi lớp đã điểm danh. Đi muộn không tính vắng.
                  {book.months.length > 0 && book.range.to < lastDayOf(book.months[book.months.length - 1]) ? ` * Tháng cuối tính đến ${fmt(book.range.to)}.` : ""}
                </p>
              </>
            )}
          </>
        )}
        {on.has("notes") && (
          <>
            <h2 className={on.has("movement") || on.has("attendance") ? "" : "mt-0"}>{no.notes}. GHI CHÉP CÔNG TÁC CHỦ NHIỆM</h2>
            {book.notes.length === 0 ? (
              <p>Chưa có ghi chép trong khoảng thời gian này.</p>
            ) : (
              <table className="doc-tbl">
                <thead>
                  <tr>
                    <th className="wide" style={{ width: 84 }}>
                      Ngày
                    </th>
                    <th style={{ width: 110 }}>Loại</th>
                    <th>Nội dung</th>
                  </tr>
                </thead>
                <tbody>
                  {book.notes.map((n) => {
                    const st = studentOf(n.studentId);
                    const text = st ? `${fullNameOf(st)}: ${n.text}` : n.text;
                    const personal = n.kind === "incident" || !!n.studentId;
                    return (
                      <tr key={n.id}>
                        <td className="num wide">{fmt(n.date)}</td>
                        <td>{noteKindLabel(n.kind)}</td>
                        <td style={{ whiteSpace: "pre-wrap" }}>{personal ? <Sensitive>{text}</Sensitive> : text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        )}
        {sign("mid")}
        <Foot book={book} printedOn={printedOn} />
      </article>,
    );
  }

  if (on.has("comments")) {
    papers.push(
      <article key="cmt" className="paper" aria-label="Nhận xét theo ngày">
        <h2 className="mt-0">{no.comments}. NHẬN XÉT THEO NGÀY</h2>
        {book.comments.length === 0 ? (
          <p>Chưa có nhận xét trong khoảng thời gian này.</p>
        ) : (
          <table className="doc-tbl">
            <thead>
              <tr>
                <th className="wide" style={{ width: 84 }}>
                  Ngày
                </th>
                <th>Nhận xét</th>
              </tr>
            </thead>
            <tbody>
              {book.comments.map(({ student, items }) => (
                <Fragment key={student.id}>
                  <tr>
                    <td colSpan={2} style={{ background: "var(--color-surface-alt)" }}>
                      <b>
                        {student.leftAt ? "—" : student.order}. {fullNameOf(student)}
                      </b>
                    </td>
                  </tr>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td className="num wide">{fmt(c.date)}</td>
                      <td style={{ whiteSpace: "pre-wrap" }}>
                        <Sensitive>{c.text}</Sensitive>
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
        {sign("cmt")}
        <Foot book={book} printedOn={printedOn} />
      </article>,
    );
  }

  if (on.has("results")) {
    papers.push(
      <article key="end" className="paper" aria-label="Tổng hợp kết quả đánh giá">
        <h2 className="mt-0">{no.results}. TỔNG HỢP KẾT QUẢ ĐÁNH GIÁ</h2>
        <ResultsSummary data={data} classId={book.cls.id} grade={book.cls.grade} />
        <p className="scale-note">Mục này chỉ ghi số lượng học sinh theo mức của cả lớp: không tên, không điểm trung bình, không xếp hạng (khoản 2 Điều 22 Điều lệ trường).</p>
        {sign("end")}
        <Foot book={book} printedOn={printedOn} />
      </article>,
    );
  }

  return <>{papers}</>;
}

function lastDayOf(month: string): string {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  const d = new Date(y, m, 0).getDate();
  return `${month}-${String(d).padStart(2, "0")}`;
}


/** Tổng hợp kết quả đánh giá: chỉ SỐ LƯỢNG học sinh theo mức của cả lớp (em đang học), lấy từ Sổ theo dõi kết quả. */
function ResultsSummary({ data, classId, grade }: { data: AppData; classId: string; grade: number }) {
  const sum = summarizeClass(assessment, activeStudents(data, classId), data.results, data.exemptions, classId, grade);
  if (sum.periods.length === 0 || (sum.subjects.length === 0 && !sum.quality && !sum.completion)) {
    return <p>Chưa có dữ liệu trong Sổ theo dõi kết quả.</p>;
  }
  const lv = assessment.subjectLevels;
  return (
    <>
      <p>
        Số học sinh đang học: <b>{sum.studentCount}</b>. Mỗi ô ghi số em theo thứ tự: {lv.map((l) => l.label).join(" / ")} / Chưa đánh giá. Em được “{assessment.exemptLabel}” môn không tính vào môn đó.
      </p>
      {sum.subjects.length > 0 && (
        <table className="doc-tbl">
          <thead>
            <tr>
              <th>Môn học</th>
              {sum.periods.map((p) => (
                <th key={p.id}>{p.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sum.subjects.map((r) => (
              <tr key={r.subjectId}>
                <td>{r.name}</td>
                {sum.periods.map((p) => {
                  const c = r.byPeriod[p.id];
                  return (
                    <td key={p.id} className="num">
                      <Sensitive>{[...lv.map((l) => c.counts[l.code]), c.none].join(" / ")}</Sensitive>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {sum.quality && (
        <>
          <p>
            <b>Phẩm chất, năng lực · {sum.quality.label}</b> (số em: {assessment.qualityLevels.map((l) => l.label).join(" / ")} / Chưa đánh giá)
          </p>
          <table className="doc-tbl">
            <thead>
              <tr>
                <th>Mục</th>
                <th>Số em</th>
              </tr>
            </thead>
            <tbody>
              {[...sum.quality.qualities, ...sum.quality.competencies].map((c) => (
                <tr key={c.item}>
                  <td>{c.item}</td>
                  <td className="num">
                    <Sensitive>{[...assessment.qualityLevels.map((l) => c.counts[l.code]), c.none].join(" / ")}</Sensitive>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {sum.completion && (
        <p>
          {assessment.completion.label}: Có <b>{sum.completion.yes}</b> · Chưa <b>{sum.completion.no}</b> · Chưa chọn <b>{sum.completion.none}</b>.
        </p>
      )}
    </>
  );
}
