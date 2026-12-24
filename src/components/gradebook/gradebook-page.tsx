"use client";
/** Sổ theo dõi kết quả (mockup so-diem.html): chọn lớp, nhóm đánh giá, môn, kỳ rồi nhập. Mọi mức/kỳ/môn/thang điểm đọc từ cấu hình đánh giá. */
import { BookOpen, FileDown, FileSpreadsheet, HeartHandshake, School, Sparkles, UsersRound } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ACTIVE_ASSESSMENT_CONFIG as config } from "@/config/assessment";
import { LoadingBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { FilterChip } from "@/components/lesson-plans/bits";
import { ActionMenu } from "@/components/ui/menu";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { ButtonLink, Card, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { schoolWeekNumber } from "@/lib/date";
import { downloadText } from "@/lib/client/download";
import { activeStudents } from "@/lib/classroom";
import { completionApplies, defaultPeriod, indexResults, missingForSubject, periodOf, subjectPeriodHasData, resultsCsv, resultsFileName, subjectOf, type ResultPatch } from "@/lib/assessment";
import type { ClassRecord } from "@/lib/db/types";
import { QualityPanel } from "./quality-panel";
import { SubjectPanel, type PanelEnv } from "./subject-panel";

type TabId = string; // "mon" | "pc" | "g:<id nhóm năng lực>"

export function GradebookPage() {
  const gate = useDataGate();
  const { state } = useAppData();
  if (gate) return <>{gate}</>;
  if (!state.data) return <LoadingBlock label="Đang tải sổ theo dõi kết quả…" />;
  const classes = state.data.classes;
  if (classes.length === 0) {
    return (
      <>
        <PageHead title="Sổ theo dõi kết quả" />
        <Card className="mx-auto mt-6 flex max-w-[520px] flex-col items-center gap-3 p-8 text-center">
          <School className="size-10 text-ink-500" aria-hidden />
          <h2 className="text-h3 font-bold text-ink-900">Chưa có lớp nào</h2>
          <p className="text-content text-ink-600">Cô/thầy thêm lớp và học sinh trước, rồi quay lại nhập kết quả.</p>
          <ButtonLink href="/lop">Về Lớp học</ButtonLink>
        </Card>
      </>
    );
  }
  return <Gradebook />;
}

/** Môn nhập được ở lớp: lớp chủ nhiệm → tất cả môn; lớp bộ môn → môn mình dạy. */
function subjectIdsFor(cls: ClassRecord): string[] {
  if (cls.role === "subject" && cls.subjectId && subjectOf(config, cls.subjectId)) return [cls.subjectId];
  return config.subjects.map((s) => s.id);
}

function Gradebook() {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const data = state.data!;
  const settings = data.settings;
  const semester = settings?.semester ?? 1;
  const now = useNow();
  const week = now && settings ? schoolWeekNumber(now, settings.week1Start) : undefined;

  const [classPick, setClassPick] = useState<string | null>(null);
  const classId = data.classes.some((c) => c.id === classPick) ? classPick! : (data.teacher?.homeroomClassId && data.classes.some((c) => c.id === data.teacher?.homeroomClassId) ? data.teacher.homeroomClassId : data.classes[0].id);
  const cls = data.classes.find((c) => c.id === classId)!;
  const homeroom = cls.role === "homeroom";

  const [tab, setTab] = useState<TabId>("mon");
  const [periodPick, setPeriodPick] = useState<string | null>(null);
  const [subjectPick, setSubjectPick] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const students = useMemo(() => activeStudents(data, classId), [data, classId]);
  const idx = useMemo(
    () =>
      indexResults(
        data.results.filter((r) => r.classId === classId),
        data.exemptions.filter((e) => e.classId === classId),
      ),
    [data.results, data.exemptions, classId],
  );
  const subjectIds = subjectIdsFor(cls);
  const periodId = periodPick ?? defaultPeriod(config, data.results, classId, semester, week);
  // Môn mở sẵn: môn đã có dữ liệu mà còn ô thiếu (việc cần làm); không có thì môn đầu danh sách
  const needsWork = subjectIds.find((sid) => {
    const ids = students.map((s) => s.id);
    return subjectPeriodHasData(idx, ids, sid, periodId) && missingForSubject(config, ids, idx, sid, periodId).all.length > 0;
  });
  const subjectId = subjectPick && subjectIds.includes(subjectPick) ? subjectPick : (needsWork ?? subjectIds[0]);
  const activeTab = homeroom || tab === "mon" ? tab : "mon";

  async function run<T>(action: () => Promise<T>, failText: string): Promise<T | undefined> {
    try {
      const out = await action();
      await reload();
      setSavedAt(new Date());
      return out;
    } catch (e) {
      toast("error", `${failText} ${e instanceof Error ? e.message : ""}`.trim());
      return undefined;
    }
  }

  const env: PanelEnv = {
    config,
    data,
    cls,
    students,
    idx,
    semester,
    savedAt,
    patch: (studentId: string, period: string, patch: ResultPatch) => {
      void run(() => repo.patchResult(classId, studentId, period, patch, new Date()), "Chưa lưu được ô này. Cô/thầy thử lại nhé.");
    },
    fill: async (period, ids, cells, code) => (await run(() => repo.fillEmptyQualities(classId, period, ids, cells, code, new Date()), "Chưa đặt được.")) ?? 0,
    setExempt: async (studentId, sid, exempt, note) => {
      await run(() => repo.setExemption(classId, studentId, sid, exempt, new Date(), note), "Chưa lưu được.");
    },
    setCommonExam: async (sid, period, on) => {
      await run(() => repo.setCommonExam(sid, period, on), "Chưa lưu được.");
    },
  };

  const tabs: TabItem<TabId>[] = [{ id: "mon", label: "Môn học", icon: <BookOpen className="size-[18px]" aria-hidden /> }];
  if (homeroom) {
    tabs.push({ id: "pc", label: "Phẩm chất", icon: <HeartHandshake className="size-[18px]" aria-hidden /> });
    config.competencyGroups.forEach((g, i) => tabs.push({ id: `g:${g.id ?? i}`, label: g.label, icon: i === 0 ? <UsersRound className="size-[18px]" aria-hidden /> : <Sparkles className="size-[18px]" aria-hidden /> }));
  }

  const exportCsv = (onlySubject: boolean) => {
    const now = new Date();
    const { csv, rowCount } = resultsCsv({
      config,
      className: cls.name,
      schoolYear: settings?.schoolYear ?? cls.schoolYear,
      students,
      results: data.results.filter((r) => r.classId === classId),
      exemptions: data.exemptions.filter((e) => e.classId === classId),
      commonExamKeys: settings?.commonExamKeys,
      onlySubjectId: onlySubject ? subjectId : undefined,
      subjectIds: homeroom ? undefined : subjectIds,
      includeQualities: homeroom,
      includeCompletion: homeroom && completionApplies(config, cls.grade, config.completion.periodId),
    });
    const name = resultsFileName(cls.name, onlySubject ? (subjectOf(config, subjectId)?.name ?? "mon") : "ca lop", now);
    downloadText(name, csv);
    toast("success", `Đã tạo file ${name} (${rowCount} dòng). File nằm trong thư mục Tải xuống.`);
  };

  const group = activeTab.startsWith("g:") ? config.competencyGroups.find((g, i) => `g:${g.id ?? i}` === activeTab) : undefined;

  return (
    <>
      <PageHead
        title={`Sổ theo dõi kết quả · Lớp ${cls.name}`}
        sub={
          <>
            <span lang="en">Assessment record</span> · Học kỳ {semester}, {settings?.schoolYear ?? cls.schoolYear} · {config.meta.label}{" "}
            {config.meta.provisional && (
              <span title={config.meta.sourceNote}>
                <Chip className="bg-violet-50 text-violet-700">Bản tạm, cần đối chiếu văn bản gốc</Chip>
              </span>
            )}
          </>
        }
        actions={
          <ActionMenu
            width={300}
            trigger={
              <>
                <FileDown className="size-[18px]" aria-hidden /> Xuất cho học bạ số ▾
              </>
            }
            triggerClassName="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-200 bg-surface px-5 text-content font-semibold text-ink-900 hover:bg-brand-50"
            items={[
              { key: "all", label: "Xuất CSV cả lớp", icon: <FileSpreadsheet />, onSelect: () => exportCsv(false) },
              { key: "one", label: `Xuất CSV môn đang chọn (${subjectOf(config, subjectId)?.name ?? ""})`, icon: <FileSpreadsheet />, onSelect: () => exportCsv(true) },
              { key: "hint", label: "File gồm mức, điểm, “Miễn”, nhận xét, ô hoàn thành chương trình. Ký số làm trong hệ thống học bạ số, không làm trong Sprout.", disabled: true, separatorBefore: true },
            ]}
          />
        }
      />

      {(data.classes.length > 1 || students.length === 0) && (
        <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-2.5">
          <label className="flex items-center gap-2">
            <span className="text-content font-semibold text-ink-900">Lớp</span>
            <select
              value={classId}
              onChange={(e) => {
                setClassPick(e.target.value);
                setSubjectPick(null);
                setTab("mon");
              }}
              aria-label="Chọn lớp"
              className="min-h-11 rounded-full border border-ink-300 bg-surface px-4 text-body text-ink-900 outline-none focus-visible:border-brand-600"
            >
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.role === "subject" && c.subjectId ? ` · ${subjectOf(config, c.subjectId)?.name ?? ""}` : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {students.length === 0 ? (
        <Card className="mt-2 flex flex-col items-center gap-3 p-8 text-center">
          <h2 className="text-h3 font-bold text-ink-900">Lớp {cls.name} chưa có học sinh</h2>
          <p className="text-content text-ink-600">Thêm học sinh vào lớp trước, rồi quay lại nhập kết quả.</p>
          <ButtonLink href={`/lop/${cls.id}`}>Mở danh sách lớp</ButtonLink>
        </Card>
      ) : (
        <>
          <Tabs label="Nhóm đánh giá" value={activeTab} items={tabs} onChange={setTab} idPrefix="gb" />

          <div role="group" aria-label="Kỳ đánh giá" className="mb-3.5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-content font-semibold text-ink-900">Kỳ</span>
            {config.periods.map((p) => (
              <FilterChip key={p.id} pressed={periodId === p.id} onClick={() => setPeriodPick(p.id)}>
                {p.label}
              </FilterChip>
            ))}
          </div>

          <div role="tabpanel" id={`gb-panel-${activeTab}`} aria-labelledby={`gb-tab-${activeTab}`}>
            {activeTab === "mon" && <SubjectPanel env={env} subjectId={subjectId} periodId={periodId} subjectIds={subjectIds} onSubject={setSubjectPick} />}
            {activeTab === "pc" && <QualityPanel env={env} kind="qualities" title={config.qualities.label} items={config.qualities.items} periodId={periodId} />}
            {group && <QualityPanel env={env} kind="competencies" title={group.label} items={group.items} periodId={periodId} />}
          </div>

          <p className="mt-4 text-caption text-ink-600">
            Kỳ đang xem: {periodOf(config, periodId)?.label}. Muốn xem một em qua cả 4 kỳ: mở{" "}
            <Link href={`/lop/${cls.id}`} className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
              Hồ sơ học sinh
            </Link>
            . {config.meta.sourceNote} Xem thêm ở{" "}
            <Link href="/cai-dat" className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
              Cài đặt
            </Link>
          </p>
        </>
      )}
    </>
  );
}
