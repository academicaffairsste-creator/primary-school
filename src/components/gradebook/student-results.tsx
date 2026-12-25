"use client";
/** Kết quả của MỘT học sinh qua các kỳ (Hồ sơ HS, Báo cáo HS). Chỉ so em với chính em: không điểm trung bình, không thứ hạng. */
import Link from "next/link";
import { useMemo } from "react";
import { ACTIVE_ASSESSMENT_CONFIG as config } from "@/config/assessment";
import { Sensitive } from "@/components/shell/mask-toggle";
import { completionApplies, indexResults, latestPeriodWithData, levelText, periodOf, studentSubjectRows } from "@/lib/assessment";
import type { AppData, StudentRecord } from "@/lib/db/types";
import { BADGE_TONE, ExemptChip, LevelBadge } from "./bits";

function useStudentIndex(data: AppData, student: StudentRecord) {
  return useMemo(
    () =>
      indexResults(
        data.results.filter((r) => r.studentId === student.id),
        data.exemptions.filter((e) => e.studentId === student.id),
      ),
    [data.results, data.exemptions, student.id],
  );
}

/** Thẻ "Kết quả" trong Hồ sơ học sinh. */
export function StudentResults({ data, student, classGrade }: { data: AppData; student: StudentRecord; classGrade: number }) {
  const idx = useStudentIndex(data, student);
  const rows = studentSubjectRows(config, student.id, idx).filter((r) => r.exempt || r.cells.some((c) => c.level || c.score !== undefined || c.comment));
  const latest = latestPeriodWithData(config, student.id, idx);
  const rec = latest ? idx.get(student.id, latest) : undefined;
  const hasQuality = rec && (Object.keys(rec.qualities).length > 0 || Object.keys(rec.competencies).length > 0);
  const completion = completionApplies(config, classGrade, config.completion.periodId) ? idx.get(student.id, config.completion.periodId)?.completion : undefined;

  if (!latest) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
        <h2 className="text-h3 font-bold text-ink-900">Chưa có kết quả đánh giá</h2>
        <p className="max-w-[460px] text-content text-ink-600">Mức Tốt / Hoàn thành / Chưa hoàn thành từng môn sẽ hiện ở đây khi cô/thầy nhập trong Sổ theo dõi kết quả. Chỉ so em với chính em, không có điểm trung bình hay so sánh với bạn.</p>
        <Link href="/so-diem" className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 text-content font-semibold text-white hover:bg-brand-fill-hover">
          Mở Sổ theo dõi kết quả
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="relative overflow-x-auto">
        <table className="tbl">
          <caption className="sr-only">Kết quả theo môn và kỳ của {student.givenName}</caption>
          <thead>
            <tr>
              <th scope="col">Môn</th>
              {config.periods.map((p) => (
                <th key={p.id} scope="col" className="!text-center">
                  {p.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.subjectId}>
                <th scope="row" className="!text-[15px] !whitespace-normal !text-ink-900">
                  {r.name}
                </th>
                {r.exempt ? (
                  <td colSpan={config.periods.length} className="!h-12">
                    <ExemptChip label={config.exemptLabel} />
                  </td>
                ) : (
                  r.cells.map((c) => (
                    <td key={c.periodId} className="!h-12 text-center">
                      <Sensitive>
                        {c.level || c.score !== undefined ? (
                          <span className="inline-flex items-center gap-1.5">
                            <LevelBadge levels={config.subjectLevels} code={c.level} />
                            {c.score !== undefined && <b className="tabular">{c.score}</b>}
                          </span>
                        ) : (
                          <span className="text-ink-500">–</span>
                        )}
                      </Sensitive>
                    </td>
                  ))
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-caption text-ink-600">{config.subjectLevels.map((l) => `${l.code} = ${l.label}`).join(" · ")}. Số bên cạnh là điểm kiểm tra định kỳ (nếu có). Chỉ so em với chính em.</p>

      {hasQuality && rec && (
        <div className="mt-5">
          <h3 className="mb-2 text-content font-bold text-ink-900">Phẩm chất và năng lực · {periodOf(config, latest)?.label}</h3>
          <Sensitive>
            <div className="flex flex-col gap-3">
              <ChipList title={config.qualities.label} items={config.qualities.items} map={rec.qualities} />
              {config.competencyGroups.map((g) => (
                <ChipList key={g.label} title={g.label} items={g.items} map={rec.competencies} />
              ))}
            </div>
          </Sensitive>
        </div>
      )}

      {completion !== undefined && (
        <p className="mt-4 text-content text-ink-900">
          <b>{config.completion.label}:</b> <Sensitive>{completion === "yes" ? "Có" : "Chưa"}</Sensitive>
        </p>
      )}
    </div>
  );
}

function ChipList({ title, items, map }: { title: string; items: string[]; map: Record<string, string> }) {
  return (
    <div>
      <p className="mb-1 text-[15px] font-semibold text-ink-600">{title}</p>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((it) => {
          const lv = config.qualityLevels.find((l) => l.code === map[it]);
          return (
            <li key={it} className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold ${lv ? BADGE_TONE[lv.tone] : "bg-surface-muted text-ink-500"}`}>
              {it}: {lv ? lv.label : "chưa có"}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Bản in A4 trong báo cáo học sinh. */
export function StudentResultsPrint({ data, student, classGrade, periodIds }: { data: AppData; student: StudentRecord; classGrade: number; periodIds: string[] }) {
  const idx = useStudentIndex(data, student);
  const rows = studentSubjectRows(config, student.id, idx, periodIds).filter((r) => r.exempt || r.cells.some((c) => c.level || c.score !== undefined));
  const periods = config.periods.filter((p) => periodIds.includes(p.id));
  const completion = periodIds.includes(config.completion.periodId) && completionApplies(config, classGrade, config.completion.periodId) ? idx.get(student.id, config.completion.periodId)?.completion : undefined;
  if (rows.length === 0 && completion === undefined) return <p>Chưa có dữ liệu đánh giá trong Sổ theo dõi kết quả.</p>;
  return (
    <>
      <table className="doc-tbl">
        <thead>
          <tr>
            <th>Môn</th>
            {periods.map((p) => (
              <th key={p.id}>{p.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.subjectId}>
              <td>{r.name}</td>
              {r.exempt ? (
                <td colSpan={periods.length}>{config.exemptLabel}</td>
              ) : (
                r.cells.map((c) => (
                  <td key={c.periodId} className="num">
                    <Sensitive>{c.level || c.score !== undefined ? [levelText(config, c.level), c.score !== undefined ? `${c.score}` : ""].filter(Boolean).join(" · ") : "–"}</Sensitive>
                  </td>
                ))
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {completion !== undefined && (
        <p>
          {config.completion.label}: <b>{completion === "yes" ? "Có" : "Chưa"}</b>
        </p>
      )}
    </>
  );
}
