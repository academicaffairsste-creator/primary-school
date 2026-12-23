"use client";
/** Tờ A4 "Phiếu bàn giao học sinh lên lớp 6" (mockup ban-giao-phieu.html). Mẫu đề xuất; thay bằng mẫu của Phòng/Sở nếu có. */
import { Sensitive } from "@/components/shell/mask-toggle";
import { ACTIVE_ASSESSMENT_CONFIG as config } from "@/config/assessment";
import { HANDOVER } from "@/config/handover";
import { levelText } from "@/lib/assessment";
import { formatDateVN, parseISODate } from "@/lib/date";
import { fullNameOf, type ClassRecord, type HandoverRecord, type SettingsRecord, type StudentRecord } from "@/lib/db/types";
import { completionText, sourceNote } from "@/lib/handover";
import { docHeader } from "@/lib/homeroom-book";
import { startYearOf } from "@/lib/school-year";

export function HandoverPaper({
  sheet,
  student,
  cls,
  settings,
  teacherName,
  exempt,
  completion,
  today,
}: {
  sheet: HandoverRecord;
  student: StudentRecord;
  cls: ClassRecord;
  settings: SettingsRecord | null;
  teacherName: string;
  exempt: readonly string[];
  completion: "yes" | "no" | undefined;
  today: Date;
}) {
  const header = docHeader(settings);
  const year = settings?.schoolYear ?? cls.schoolYear;
  const endYear = (startYearOf(year) ?? 0) + 1;
  const dob = student.dob ? formatDateVN(parseISODate(student.dob)) : "…";
  const gender = student.gender === "nam" ? "Nam" : student.gender === "nu" ? "Nữ" : "…";
  const hasNote = sheet.note.trim() !== "";
  return (
    <article className="paper" aria-label={`Bản in phiếu bàn giao của ${fullNameOf(student)}`}>
      <div className="doc-head">
        <div className="c">
          {header.office}
          <br />
          <b>{header.school}</b>
        </div>
        <div className="c">
          Năm học {year.replace("-", "–")}
          <br />
          Lớp {cls.name}
        </div>
      </div>
      <h1>Phiếu bàn giao học sinh lên lớp 6</h1>
      <p className="doc-sub">
        Họ và tên: <b>{fullNameOf(student)}</b> · Ngày sinh: {dob} · Giới tính: {gender}
      </p>

      <h2>1. Kết quả các môn</h2>
      <table className="doc-tbl">
        <thead>
          <tr>
            <th>Môn</th>
            <th>Mức đạt</th>
            <th className="num">Điểm KTĐK</th>
            <th>Nhận xét</th>
          </tr>
        </thead>
        <tbody>
          {HANDOVER.subjectIds.map((sid) => {
            const c = sheet.subjects[sid];
            const isExempt = exempt.includes(sid);
            return (
              <tr key={sid}>
                <td>{HANDOVER.subjectLabels[sid]}</td>
                {isExempt ? (
                  <>
                    <td>{config.exemptLabel}</td>
                    <td className="num">—</td>
                    <td>—</td>
                  </>
                ) : (
                  <>
                    <td>{c?.level ? <Sensitive>{levelText(config, c.level)}</Sensitive> : "…"}</td>
                    <td className="num">{c?.score !== undefined ? <Sensitive>{c.score}</Sensitive> : "—"}</td>
                    <td>{c?.comment ? <Sensitive>{c.comment}</Sensitive> : ""}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p style={{ fontSize: 11, color: "var(--color-ink-600)" }}>{sourceNote(sheet)}</p>

      <h2>2. Phẩm chất – năng lực nổi trội</h2>
      <p>{sheet.strengths.trim() ? <Sensitive>{sheet.strengths}</Sensitive> : "…"}</p>

      <h2>3. Hoàn thành chương trình tiểu học</h2>
      <p>{completionText(completion)}</p>

      {hasNote && (
        <>
          <h2>4. Ghi chú thêm</h2>
          <p style={{ whiteSpace: "pre-wrap" }}>
            <Sensitive>{sheet.note}</Sensitive>
          </p>
        </>
      )}

      <div className="doc-sign">
        <div>
          Ngày … tháng … năm {endYear > 1 ? endYear : today.getFullYear()}
          <br />
          <b>Giáo viên chủ nhiệm lớp {cls.name}</b>
          <div className="sp" />
          {teacherName}
        </div>
      </div>
      <div className="doc-foot">
        <span>Phiếu bàn giao · {student.code}</span>
        <span>Mẫu đề xuất; thay bằng mẫu của Phòng/Sở nếu có</span>
      </div>
    </article>
  );
}
