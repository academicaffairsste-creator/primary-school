"use client";
/** Tab "Môn học": chọn môn + kỳ, nhập mức T/H/C, điểm KTĐK, nhận xét; thống kê số lượng; việc cần bổ sung; Miễn; đề chung; hoàn thành chương trình. */
import { ChevronLeft, ChevronRight, CircleCheck, Ellipsis, FileText, Filter, Landmark, MinusCircle, PencilLine, GraduationCap } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { subjectHasTest, type AssessmentConfig } from "@/config/assessment";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Modal } from "@/components/ui/modal";
import { ActionMenu } from "@/components/ui/menu";
import { TextArea } from "@/components/ui/form";
import { Button, Card } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/switch";
import { useMaskResults } from "@/lib/client/prefs";
import {
  canUseCommonExam,
  completionApplies,
  completionCounts,
  formatScore,
  isCommonExam,
  missingForSubject,
  parseScoreInput,
  periodOf,
  subjectLevelCounts,
  subjectOf,
  subjectPeriodHasData,
  type ResultIndex,
  type ResultPatch,
} from "@/lib/assessment";
import { formatTime } from "@/lib/date";
import { fullNameOf, type AppData, type ClassRecord, type StudentRecord } from "@/lib/db/types";
import { CommonExamChip, DraftInput, ExemptChip, LevelSeg, MissingMark, SELECTED_TONE } from "./bits";

export interface PanelEnv {
  config: AssessmentConfig;
  data: AppData;
  cls: ClassRecord;
  students: StudentRecord[];
  idx: ResultIndex;
  patch: (studentId: string, periodId: string, patch: ResultPatch) => void;
  fill: (periodId: string, studentIds: string[], cells: { kind: "quality" | "competency"; item: string }[], code: string) => Promise<number>;
  setExempt: (studentId: string, subjectId: string, exempt: boolean, note?: string) => Promise<void>;
  setCommonExam: (subjectId: string, periodId: string, on: boolean) => Promise<void>;
  savedAt: Date | null;
  semester: 1 | 2;
}

const scoreError = (config: AssessmentConfig) => (raw: string) => {
  const r = parseScoreInput(config, raw);
  return r.ok ? null : r.message;
};

export function SubjectPanel({ env, subjectId, periodId, subjectIds, onSubject }: { env: PanelEnv; subjectId: string; periodId: string; subjectIds: string[]; onSubject: (id: string) => void }) {
  const { config, data, cls, students, idx } = env;
  const masked = useMaskResults();
  const subject = subjectOf(config, subjectId)!;
  const period = periodOf(config, periodId)!;
  const hasTest = subjectHasTest(config, subjectId, periodId);
  const [started, setStarted] = useState<string | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [exemptTarget, setExemptTarget] = useState<{ student: StudentRecord; exempt: boolean } | null>(null);

  const ids = useMemo(() => students.map((s) => s.id), [students]);
  const hasData = subjectPeriodHasData(idx, ids, subjectId, periodId);
  const showTable = hasData || started === `${cls.id}|${subjectId}|${periodId}`;
  const counts = subjectLevelCounts(config, ids, idx, subjectId, periodId);
  const missing = missingForSubject(config, ids, idx, subjectId, periodId);
  const missingSet = new Set(missing.all);
  const rows = onlyMissing ? students.filter((s) => missingSet.has(s.id)) : students;
  const commonKeys = data.settings?.commonExamKeys;
  const common = isCommonExam(config, commonKeys, subjectId, periodId);
  const canCommon = canUseCommonExam(config, subjectId, periodId);
  const future = period.semester > env.semester;
  const showCompletion = completionApplies(config, cls.grade, periodId);
  const safeIndex = Math.min(cardIndex, Math.max(0, rows.length - 1));
  const examLabel = config.commonExam.label;

  return (
    <div>
      <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <label className="flex items-center gap-2">
          <span className="text-content font-semibold text-ink-900">Môn</span>
          <select
            value={subjectId}
            onChange={(e) => onSubject(e.target.value)}
            aria-label="Chọn môn"
            className="min-h-11 rounded-full border border-ink-300 bg-surface px-4 text-body text-ink-900 outline-none focus-visible:border-brand-600"
          >
            {subjectIds.map((id) => (
              <option key={id} value={id}>
                {subjectOf(config, id)?.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mb-3 flex items-start gap-1.5 text-content text-ink-700">
        <FileText className="mt-0.5 size-4 shrink-0" aria-hidden />
        {hasTest
          ? `${subject.name} · ${period.label} có bài kiểm tra định kỳ: điểm thang ${config.score.min}–${config.score.max}${config.score.integerOnly ? ", số nguyên" : ""}. Nhận xét không bắt buộc.`
          : `${subject.name} không có bài kiểm tra định kỳ ở ${period.label}: chỉ nhập mức đạt. Nhận xét không bắt buộc.`}
      </p>

      {canCommon && (
        <div className={`mb-3 flex flex-wrap items-start gap-3 rounded-xl px-4 py-2.5 ${common ? "bg-teal-50" : "bg-sky-100"}`}>
          <Landmark className="mt-2.5 size-[18px] shrink-0 text-teal-700" aria-hidden />
          <div className="min-w-0 flex-1">
            <Switch
              checked={common}
              onChange={(v) => void env.setCommonExam(subjectId, periodId, v)}
              label={`${subject.name} · ${period.label} dùng ${examLabel.toLocaleLowerCase("vi")}`}
              hint="Cô/thầy tự đánh dấu theo thông báo của trường; app không điền sẵn."
            />
            <p className="px-2 text-[15px] leading-5 text-ink-700">{config.commonExam.note}</p>
          </div>
        </div>
      )}

      {!showTable ? (
        <Card>
          <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
            <PencilLine className="size-10 text-ink-400" aria-hidden />
            <h2 className="text-h3 font-bold text-ink-900">
              Chưa có kết quả {subject.name} · {period.label}
            </h2>
            <p className="max-w-[460px] text-content text-ink-600">{future ? `Kỳ này thuộc học kỳ ${period.semester}, chưa đến. Cô/thầy vẫn nhập trước được.` : "Cô/thầy bấm nút dưới đây để bắt đầu nhập cho cả lớp."}</p>
            <Button className="min-h-12 px-6" onClick={() => setStarted(`${cls.id}|${subjectId}|${periodId}`)}>
              <PencilLine className="size-[18px]" aria-hidden /> Bắt đầu nhập kết quả
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-caption text-ink-600">
              <p className="flex items-center gap-1.5" role="status">
                <CircleCheck className="size-3.5" aria-hidden />
                {env.savedAt ? `Tự lưu từng ô trên máy · ${formatTime(env.savedAt)}` : "Tự lưu từng ô trên máy khi cô/thầy nhập"}
              </p>
              <p>Sắp theo STT (không sắp theo điểm)</p>
            </div>

            <p className="mb-2 text-[15px] leading-5 text-ink-600">
              {config.subjectLevels.map((l) => `${l.code} = ${l.label}`).join(" · ")}. Bấm lại nút đang chọn để bỏ chọn.
            </p>

            {onlyMissing && (
              <p className="mb-2 rounded-lg bg-warning-50 px-3 py-2 text-content text-ink-900" role="status">
                Đang chỉ hiện {rows.length} em cần bổ sung.{" "}
                <button type="button" onClick={() => setOnlyMissing(false)} className="font-semibold text-brand-700 underline underline-offset-2">
                  Hiện tất cả
                </button>
              </p>
            )}

            {/* Máy tính, máy tính bảng: bảng */}
            <div className="relative hidden overflow-x-auto md:block">
              <table className="tbl">
                <caption className="sr-only">
                  Kết quả {subject.name} {period.label}, {students.length} học sinh
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="stt">
                      STT
                    </th>
                    <th scope="col">Họ tên</th>
                    <th scope="col">Mức đạt</th>
                    {hasTest && (
                      <th scope="col">
                        Điểm KTĐK ({config.score.min}–{config.score.max}) {common && <CommonExamChip label="Đề Sở" />}
                      </th>
                    )}
                    <th scope="col">
                      Nhận xét nhanh <span className="font-normal">(không bắt buộc)</span>
                    </th>
                    <th scope="col" className="act">
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => (
                    <SubjectRow key={s.id} env={env} student={s} subjectId={subjectId} periodId={periodId} hasTest={hasTest} onExempt={(exempt) => setExemptTarget({ student: s, exempt })} />
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 hidden text-caption text-ink-600 md:block">
              Gợi ý phím: <b>T</b>, <b>H</b>, <b>C</b> đặt mức khi đang chọn một nút mức · <b>Tab</b> sang ô kế · <b>Enter</b> xong ô.
            </p>

            {/* Điện thoại: nhập từng em */}
            <div className="md:hidden">
              {rows.length === 0 ? (
                <p className="py-6 text-center text-content text-ink-600">Không có em nào cần bổ sung.</p>
              ) : (
                <SubjectCard
                  env={env}
                  student={rows[safeIndex]}
                  position={`Em ${safeIndex + 1}/${rows.length}`}
                  subjectId={subjectId}
                  periodId={periodId}
                  hasTest={hasTest}
                  onPrev={safeIndex > 0 ? () => setCardIndex(safeIndex - 1) : undefined}
                  onNext={safeIndex < rows.length - 1 ? () => setCardIndex(safeIndex + 1) : undefined}
                  onExempt={(exempt) => setExemptTarget({ student: rows[safeIndex], exempt })}
                />
              )}
            </div>
          </Card>

          <aside className="flex flex-col gap-4">
            <Card aria-label="Thống kê">
              <h2 className="text-h3 font-bold text-ink-900">
                Thống kê · {subject.name} · {period.label}
              </h2>
              <p className="mt-1 mb-2 text-caption text-ink-600">Chỉ số lượng của cả lớp, không kèm tên.</p>
              <Sensitive>
                <div role="img" aria-label={`${config.subjectLevels.map((l) => `${l.label} ${counts.counts[l.code]}`).join(", ")}, chưa đánh giá ${counts.none}`} className="flex h-3 w-full overflow-hidden rounded-full bg-track">
                  {config.subjectLevels.map((l) => (
                    <span key={l.code} className={SELECTED_TONE[l.tone].split(" ")[1]} style={{ width: `${counts.total ? (counts.counts[l.code] / counts.total) * 100 : 0}%` }} />
                  ))}
                </div>
                <ul className="mt-3 space-y-1.5 text-content">
                  {config.subjectLevels.map((l) => (
                    <li key={l.code} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <i aria-hidden className={`inline-block size-3 rounded-full ${SELECTED_TONE[l.tone].split(" ")[1]}`} />
                        {l.label}
                      </span>
                      <b className="tabular">{counts.counts[l.code]}</b>
                    </li>
                  ))}
                  <li className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <i aria-hidden className="inline-block size-3 rounded border border-ink-400 bg-surface" />
                      Chưa đánh giá
                    </span>
                    <b className="tabular">{counts.none}</b>
                  </li>
                </ul>
              </Sensitive>
              <p className="mt-2 text-caption text-ink-600">
                Tổng {counts.total} em được tính. Miễn: {counts.exempt} em trong môn này.
              </p>
            </Card>

            <Card aria-label="Việc cần bổ sung">
              <h2 className="text-h3 font-bold text-ink-900">Việc cần bổ sung</h2>
              {missing.all.length === 0 ? (
                <p className="mt-2 flex items-center gap-2 text-content text-ink-700">
                  <CircleCheck className="size-5 text-success-700" aria-hidden /> Đã đủ mức{hasTest ? " và điểm" : ""} cho {subject.name} · {period.label}.
                </p>
              ) : (
                <>
                  <div className="mt-2 rounded-lg bg-warning-50 px-3 py-2.5 text-content text-ink-900">
                    {missing.missingLevel.length > 0 && (
                      <p>
                        {missing.missingLevel.length} học sinh chưa có mức đạt môn {subject.name} · {period.label}.
                      </p>
                    )}
                    {missing.missingScore.length > 0 && (
                      <p className={missing.missingLevel.length > 0 ? "mt-1" : ""}>
                        {missing.missingScore.length} học sinh chưa có điểm kiểm tra định kỳ.
                      </p>
                    )}
                  </div>
                  <Button variant="outline" className="mt-3 w-full" aria-pressed={onlyMissing} onClick={() => setOnlyMissing((v) => !v)}>
                    <Filter className="size-4" aria-hidden /> {onlyMissing ? "Hiện tất cả em" : "Chỉ hiện em cần bổ sung"}
                  </Button>
                </>
              )}
            </Card>

            <Card aria-label="Miễn môn">
              <h2 className="text-h3 font-bold text-ink-900">Miễn môn</h2>
              <p className="mt-1 text-content text-ink-700">
                Em học theo kế hoạch giáo dục cá nhân: bấm “…” ở dòng em đó, chọn <b>Đặt “{config.exemptLabel}” môn này</b>. Ô hiện chữ “{config.exemptLabel}”, không nhập mức/điểm, không tính vào thống kê và việc cần bổ sung.
              </p>
              {counts.exempt > 0 && <p className="mt-2 text-content font-semibold text-ink-900">Môn này có {counts.exempt} em được {config.exemptLabel.toLocaleLowerCase("vi")}.</p>}
            </Card>

            <Card aria-label="Kết quả cả năm của em">
              <h2 className="text-h3 font-bold text-ink-900">Kết quả cả năm của em</h2>
              <p className="mt-1 text-content text-ink-700">
                Muốn xem một em qua cả {config.periods.length} kỳ: bấm tên em để mở Hồ sơ học sinh, thẻ Kết quả.
              </p>
            </Card>
          </aside>
        </div>
      )}

      {showCompletion && <CompletionCard env={env} />}

      <ExemptModal env={env} subjectId={subjectId} target={exemptTarget} onClose={() => setExemptTarget(null)} masked={masked} />
    </div>
  );
}

function RowActions({ env, student, exempt, onExempt }: { env: PanelEnv; student: StudentRecord; exempt: boolean; onExempt: (exempt: boolean) => void }) {
  const label = env.config.exemptLabel;
  return (
    <ActionMenu
      up={false}
      width={260}
      trigger={<Ellipsis className="size-5" aria-hidden />}
      triggerLabel={`Thao tác: ${fullNameOf(student)}`}
      triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
      items={[
        exempt
          ? { key: "unx", label: `Bỏ “${label}” môn này`, icon: <MinusCircle />, onSelect: () => onExempt(false) }
          : { key: "x", label: `Đặt “${label}” môn này`, icon: <MinusCircle />, onSelect: () => onExempt(true) },
        { key: "profile", label: "Mở hồ sơ học sinh", href: `/lop/${student.classId}/hoc-sinh/${student.id}` },
      ]}
    />
  );
}

function SubjectRow({ env, student, subjectId, periodId, hasTest, onExempt }: { env: PanelEnv; student: StudentRecord; subjectId: string; periodId: string; hasTest: boolean; onExempt: (exempt: boolean) => void }) {
  const { config, idx } = env;
  const name = fullNameOf(student);
  const exempt = idx.isExempt(student.id, subjectId);
  const cell = idx.subject(student.id, periodId, subjectId);
  const noLevel = !exempt && cell?.level === undefined;
  const noScore = !exempt && hasTest && cell?.score === undefined;
  const flag = "shadow-[inset_3px_0_0_var(--color-warning-700)]";
  const exemption = env.data.exemptions.find((e) => e.id === `${student.id}_${subjectId}`);
  return (
    <tr>
      <td className={`stt ${noLevel || noScore ? flag : ""}`}>{String(student.order).padStart(2, "0")}</td>
      <td>
        <Link href={`/lop/${student.classId}/hoc-sinh/${student.id}`} className="person min-h-11 items-center hover:underline">
          <span className="person-name">{name}</span>
        </Link>
      </td>
      {exempt ? (
        <td colSpan={hasTest ? 3 : 2}>
          <span className="flex flex-wrap items-center gap-2">
            <ExemptChip label={config.exemptLabel} note={exemption?.note} />
            <span className="text-content text-ink-600">{exemption?.note ?? "Không đánh giá môn này"}</span>
          </span>
        </td>
      ) : (
        <>
          <td>
            <span className="flex items-center gap-2">
              <Sensitive>
                <LevelSeg levels={config.subjectLevels} value={cell?.level} label={`Mức của ${name}${noLevel ? ", chưa chọn" : ""}`} onChange={(code) => env.patch(student.id, periodId, { type: "subject", subjectId, level: code })} />
              </Sensitive>
              {noLevel && <MissingMark what="mức đạt" />}
            </span>
          </td>
          {hasTest && (
            <td className="min-w-[150px] align-middle">
              <span className="flex items-start gap-2">
                <DraftInput
                  value={formatScore(cell?.score)}
                  label={`Điểm ${name}`}
                  inputMode="numeric"
                  maxLength={5}
                  className="w-20 text-center"
                  validate={scoreError(config)}
                  onCommit={(raw) => {
                    const r = parseScoreInput(config, raw);
                    if (r.ok) env.patch(student.id, periodId, { type: "subject", subjectId, score: r.value });
                  }}
                />
                {noScore && <MissingMark what="điểm" />}
              </span>
            </td>
          )}
          <td>
            <DraftInput value={cell?.comment ?? ""} label={`Nhận xét ${name}`} maxLength={300} className="w-full min-w-[220px]" onCommit={(raw) => env.patch(student.id, periodId, { type: "subject", subjectId, comment: raw })} />
          </td>
        </>
      )}
      <td className="act">
        <div className="row-act">
          <RowActions env={env} student={student} exempt={exempt} onExempt={onExempt} />
        </div>
      </td>
    </tr>
  );
}

function SubjectCard({
  env,
  student,
  position,
  subjectId,
  periodId,
  hasTest,
  onPrev,
  onNext,
  onExempt,
}: {
  env: PanelEnv;
  student: StudentRecord;
  position: string;
  subjectId: string;
  periodId: string;
  hasTest: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onExempt: (exempt: boolean) => void;
}) {
  const { config, idx } = env;
  const name = fullNameOf(student);
  const exempt = idx.isExempt(student.id, subjectId);
  const cell = idx.subject(student.id, periodId, subjectId);
  const subject = subjectOf(config, subjectId)!;
  const period = periodOf(config, periodId)!;
  return (
    <article aria-label="Nhập theo từng em" className="rounded-2xl border border-line-200 bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-caption text-ink-600">
            {position}
            {student.group ? ` · Tổ ${student.group}` : ""}
          </p>
          <h3 className="mt-1 text-h2 font-bold text-ink-900">{name}</h3>
        </div>
        <RowActions env={env} student={student} exempt={exempt} onExempt={onExempt} />
      </div>
      {exempt ? (
        <p className="mt-4 flex items-center gap-2">
          <ExemptChip label={config.exemptLabel} /> <span className="text-content text-ink-600">Không đánh giá môn này</span>
        </p>
      ) : (
        <>
          <p className="mt-4 mb-1.5 text-content font-semibold text-ink-900">
            Mức đạt {subject.name} · {period.label}
          </p>
          <Sensitive>
            <LevelSeg levels={config.subjectLevels} value={cell?.level} label="Mức" block withLabels onChange={(code) => env.patch(student.id, periodId, { type: "subject", subjectId, level: code })} />
          </Sensitive>
          {hasTest && (
            <div className="mt-4">
              <p className="mb-1.5 text-content font-semibold text-ink-900">
                Điểm kiểm tra ({config.score.min}–{config.score.max})
              </p>
              <DraftInput
                key={student.id}
                value={formatScore(cell?.score)}
                label={`Điểm ${name}`}
                inputMode="numeric"
                maxLength={5}
                className="w-28 text-center"
                validate={scoreError(config)}
                onCommit={(raw) => {
                  const r = parseScoreInput(config, raw);
                  if (r.ok) env.patch(student.id, periodId, { type: "subject", subjectId, score: r.value });
                }}
              />
            </div>
          )}
          <div className="mt-4">
            <p className="mb-1.5 text-content font-semibold text-ink-900">
              Nhận xét nhanh <span className="font-normal text-ink-600">(không bắt buộc)</span>
            </p>
            <DraftInput key={student.id} multiline value={cell?.comment ?? ""} label={`Nhận xét ${name}`} maxLength={300} onCommit={(raw) => env.patch(student.id, periodId, { type: "subject", subjectId, comment: raw })} />
          </div>
        </>
      )}
      <div className="mt-4 flex gap-2">
        <Button variant="outline" className="grow" disabled={!onPrev} onClick={onPrev}>
          <ChevronLeft className="size-4" aria-hidden /> Em trước
        </Button>
        <Button className="grow" disabled={!onNext} onClick={onNext}>
          Em sau <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </article>
  );
}

function ExemptModal({ env, subjectId, target, onClose, masked }: { env: PanelEnv; subjectId: string; target: { student: StudentRecord; exempt: boolean } | null; onClose: () => void; masked: boolean }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { config } = env;
  const label = config.exemptLabel;
  const subject = subjectOf(config, subjectId)?.name ?? "";
  const student = target?.student;
  const hasData = student ? Object.values(env.data.results.filter((r) => r.studentId === student.id)).some((r) => r.subjects[subjectId]) : false;
  const confirm = async () => {
    if (!target || busy) return;
    setBusy(true);
    try {
      await env.setExempt(target.student.id, subjectId, target.exempt, note);
      setNote("");
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open={target !== null}
      onClose={onClose}
      title={target?.exempt ? `Đặt “${label}” môn ${subject}` : `Bỏ “${label}” môn ${subject}`}
      role="alertdialog"
      footer={
        <>
          <Button variant="outline" data-autofocus onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => void confirm()} disabled={busy}>
            {target?.exempt ? `Đặt “${label}”` : `Bỏ “${label}”`}
          </Button>
        </>
      }
    >
      {student && (
        <div className="space-y-3">
          <p>
            Học sinh: <b>{masked ? "•••" : fullNameOf(student)}</b>
          </p>
          {target?.exempt ? (
            <>
              <p>
                Ô môn {subject} của em sẽ hiện “{label}” ở mọi kỳ, không nhập mức/điểm và không tính vào thống kê.
                {hasData && " Mức/điểm đã nhập được giữ lại, chỉ ẩn đi; bỏ “" + label + "” sẽ hiện lại."}
              </p>
              <label className="block">
                <span className="mb-1 block font-semibold text-ink-900">Ghi chú (không bắt buộc)</span>
                <TextArea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Ví dụ: theo kế hoạch giáo dục cá nhân" className="min-h-[72px]" />
              </label>
            </>
          ) : (
            <p>Môn {subject} của em sẽ được đánh giá lại như bình thường. Mức/điểm đã nhập trước đó (nếu có) hiện lại.</p>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Kỳ cuối năm, lớp 5: ô "Hoàn thành chương trình tiểu học" do GV chọn từng em (app không tự tính). */
function CompletionCard({ env }: { env: PanelEnv }) {
  const { config, students, idx } = env;
  const periodId = config.completion.periodId;
  const c = completionCounts(config, students.map((s) => s.id), idx);
  return (
    <Card className="mt-4" aria-label={config.completion.label}>
      <div className="mb-3 flex items-start gap-2">
        <GraduationCap className="mt-0.5 size-5 shrink-0 text-sky-700" aria-hidden />
        <div>
          <h2 className="text-h3 font-bold text-ink-900">Cuối năm · {config.completion.label}</h2>
          <p className="text-content text-ink-700">Cô/thầy quyết định cho từng em; app không tự tính. Mặc định để trống cho đến khi cô/thầy chọn.</p>
        </div>
      </div>
      <p className="mb-2 text-content text-ink-700">
        <Sensitive>
          Có <b className="tabular">{c.yes}</b> · Chưa <b className="tabular">{c.no}</b> · Chưa chọn <b className="tabular">{c.none}</b>
        </Sensitive>
      </p>
      <div className="relative overflow-x-auto">
        <table className="tbl">
          <caption className="sr-only">{config.completion.label}, cuối năm</caption>
          <thead>
            <tr>
              <th scope="col" className="stt">
                STT
              </th>
              <th scope="col">Họ tên</th>
              <th scope="col">{config.completion.label}</th>
              <th scope="col">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => {
              const name = fullNameOf(s);
              const r = idx.get(s.id, periodId);
              return (
                <tr key={s.id}>
                  <td className="stt">{String(s.order).padStart(2, "0")}</td>
                  <td>
                    <span className="person-name">{name}</span>
                  </td>
                  <td>
                    <Sensitive>
                      <span role="radiogroup" aria-label={`${config.completion.label}: ${name}`} className="inline-flex items-center gap-1.5">
                        {(["yes", "no"] as const).map((v) => {
                          const on = r?.completion === v;
                          return (
                            <button
                              key={v}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => env.patch(s.id, periodId, { type: "completion", value: on ? null : v })}
                              className={`inline-flex min-h-11 min-w-16 items-center justify-center rounded-full border-2 px-4 text-content font-bold ${on ? (v === "yes" ? "border-success-fill bg-success-fill text-white" : "border-ink-fill bg-ink-fill text-white") : "border-ink-300 bg-surface text-ink-700 hover:bg-brand-50"}`}
                            >
                              {v === "yes" ? "Có" : "Chưa"}
                            </button>
                          );
                        })}
                        {r?.completion === undefined && <span className="ml-1 text-caption text-ink-600">Chưa chọn</span>}
                      </span>
                    </Sensitive>
                  </td>
                  <td>
                    <DraftInput value={r?.completionNote ?? ""} label={`Ghi chú hoàn thành chương trình, ${name}`} maxLength={300} className="w-full min-w-[200px]" onCommit={(raw) => env.patch(s.id, periodId, { type: "completionNote", text: raw })} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

