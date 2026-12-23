"use client";
/** Phiếu bàn giao một học sinh (mockup ban-giao-phieu.html): điền sẵn từ Sổ theo dõi, sửa tự do, tự lưu nháp trên máy, in A4. */
import { ChevronLeft, ChevronRight, CircleCheck, CheckCheck, Info, Printer, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { DraftInput, LevelSeg } from "@/components/gradebook/bits";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Button, ButtonLink, Card, CardTitle } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ACTIVE_ASSESSMENT_CONFIG as config, subjectHasTest, validateScore } from "@/config/assessment";
import { HANDOVER, HANDOVER_STATUS_LABEL, HANDOVER_STATUS_ORDER } from "@/config/handover";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { activeStudents } from "@/lib/classroom";
import { indexResults, parseScoreInput, periodOf } from "@/lib/assessment";
import { fmtDMY } from "@/components/classes/bits";
import { fullNameOf, type HandoverRecord, type HandoverStatus } from "@/lib/db/types";
import { addStrength, appliesToClass, applyHandoverPatch, completionText, prefillFor, sheetOf, sheetProgress, sourceNote, type HandoverPatch, type Prefill } from "@/lib/handover";
import { HandoverPaper } from "./handover-paper";
import { StatusChip } from "./handover-list-page";

const subjectChipTone: Record<string, string> = { toan: "bg-sky-200 text-sky-700", "tieng-viet": "bg-violet-50 text-violet-700", "ngoai-ngu-1": "bg-success-50 text-success-700" };

function Sheet({ initial, prefill, classId, studentId, exempt }: { initial: HandoverRecord; prefill: Prefill; classId: string; studentId: string; exempt: readonly string[] }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const now = useNow();
  const [sheet, setSheet] = useState(initial);
  const [saved, setSaved] = useState<{ at: string; failed: boolean } | null>(null);
  // Hàng đợi ghi tuần tự để các ô sửa liên tiếp không ghi đè nhau
  const latest = useRef(initial);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  const data = state.data!;
  const cls = data.classes.find((c) => c.id === classId)!;
  const student = data.students.find((s) => s.id === studentId)!;

  const persist = (next: HandoverRecord) => {
    chain.current = chain.current
      .then(async () => {
        await repo.saveHandover(next);
        await reload();
        const d = new Date();
        setSaved({ at: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`, failed: false });
      })
      .catch(() => {
        setSaved({ at: "", failed: true });
        toast("error", "Chưa lưu được phiếu. Cô/thầy thử lại nhé.");
      });
  };

  const apply = (patch: HandoverPatch): HandoverRecord => {
    const next = applyHandoverPatch(latest.current, patch, new Date().toISOString());
    latest.current = next;
    setSheet(next);
    persist(next);
    return next;
  };

  const markDone = () => {
    const before = latest.current.status;
    apply({ type: "status", status: "done" });
    toast("success", `Đã đánh dấu phiếu của ${fullNameOf(student)} là “Đã xong”.`, { action: { label: "Hoàn tác", onClick: () => apply({ type: "status", status: before }) } });
  };

  const refill = () => {
    const before = latest.current;
    apply({ type: "refill", prefill });
    toast("success", "Đã điền lại từ kết quả mới nhất trong Sổ theo dõi.", {
      action: {
        label: "Hoàn tác",
        onClick: () => {
          latest.current = before;
          setSheet(before);
          persist(before);
        },
      },
    });
  };

  const progress = sheetProgress(sheet, exempt);
  const hasPrefill = Object.keys(prefill.subjects).length > 0;
  const activeIdx = activeStudents(data, classId);
  const pos = activeIdx.findIndex((s) => s.id === studentId);
  const prev = pos > 0 ? activeIdx[pos - 1] : undefined;
  const next = pos >= 0 && pos < activeIdx.length - 1 ? activeIdx[pos + 1] : undefined;
  const teacherName = data.teacher?.fullName ?? "";
  const doneItems = progress.filter((p) => p.filled).length;

  return (
    <>
      <div className="no-print">
        <Crumbs
          items={[
            { label: "Lớp học", href: "/lop" },
            { label: cls.name, href: `/lop/${cls.id}` },
            { label: "Bàn giao lên lớp 6", href: `/lop/${cls.id}/ban-giao` },
            { label: fullNameOf(student) },
          ]}
        />
        <PageHead
          title={`Phiếu bàn giao · ${fullNameOf(student)}`}
          sub={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                {student.code}
                {student.dob ? ` · Sinh ${fmtDMY(student.dob)}` : ""}
                {student.gender ? ` · ${student.gender === "nam" ? "Nam" : "Nữ"}` : ""}
                {student.group ? ` · Tổ ${student.group}` : ""}
              </span>
              <StatusChip status={sheet.status} />
              <span role="status" className={`inline-flex items-center gap-1 text-content ${saved?.failed ? "text-danger-700" : "text-ink-600"}`}>
                <CircleCheck className="size-4" aria-hidden />
                {saved?.failed ? "Chưa lưu được" : saved ? `Đã lưu nháp trên máy · ${saved.at}` : "Sửa là tự lưu nháp trên máy"}
              </span>
            </span>
          }
          actions={
            <div className="flex items-center gap-2">
              {prev ? (
                <ButtonLink href={`/lop/${classId}/ban-giao/${prev.id}`} variant="outline">
                  <ChevronLeft className="size-4" aria-hidden /> Em trước
                </ButtonLink>
              ) : (
                <Button variant="outline" disabled>
                  <ChevronLeft className="size-4" aria-hidden /> Em trước
                </Button>
              )}
              <span className="tabular text-content text-ink-600">
                {pos + 1}/{activeIdx.length}
              </span>
              {next ? (
                <ButtonLink href={`/lop/${classId}/ban-giao/${next.id}`} variant="outline">
                  Em sau <ChevronRight className="size-4" aria-hidden />
                </ButtonLink>
              ) : (
                <Button variant="outline" disabled>
                  Em sau <ChevronRight className="size-4" aria-hidden />
                </Button>
              )}
            </div>
          }
        />

        <div role="note" className="mb-4 flex items-start gap-2 rounded-lg bg-sky-100 px-4 py-3 text-content text-ink-900">
          <Info className="mt-0.5 size-5 shrink-0 text-sky-700" aria-hidden />
          <p className="flex-1">
            {hasPrefill ? (
              <>
                Điền sẵn từ kết quả mới nhất trong Sổ theo dõi (<b>{sourceLabel(prefill)}</b>). Cuối năm có kết quả mới, cô bấm “Điền lại từ Sổ theo dõi”. Mọi ô đều sửa được.
              </>
            ) : (
              <>Sổ theo dõi chưa có kết quả ba môn này của em, nên các ô để trống. Cô có thể tự nhập, hoặc nhập kết quả ở Sổ theo dõi rồi bấm “Điền lại từ Sổ theo dõi”. Mọi ô đều sửa được.</>
            )}
          </p>
          <Button variant="outline" onClick={refill} disabled={!hasPrefill} className="shrink-0">
            <RefreshCw className="size-4" aria-hidden /> Điền lại từ Sổ theo dõi
          </Button>
        </div>

        <div className="grid items-start gap-[18px] lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-w-0 flex-col gap-[18px]">
            {HANDOVER.subjectIds.map((sid) => {
              const c = sheet.subjects[sid];
              const label = HANDOVER.subjectLabels[sid];
              const isExempt = exempt.includes(sid);
              const from = sheet.basedOn?.[sid];
              const hasTest = config.subjects.find((s) => s.id === sid)?.tests.length ? true : false;
              const noTestNow = from ? !subjectHasTest(config, sid, from) : false;
              return (
                <Card key={sid} as="section" aria-labelledby={`s-${sid}`}>
                  <h2 id={`s-${sid}`} className="mb-3">
                    <span className={`inline-flex min-h-8 items-center rounded-full px-3 text-content font-bold ${subjectChipTone[sid] ?? "bg-surface-muted text-ink-900"}`}>{label}</span>
                  </h2>
                  {isExempt ? (
                    <p className="text-content text-ink-700">
                      Em được <b>{config.exemptLabel.toLocaleLowerCase("vi")}</b> môn này (theo Sổ theo dõi). Phiếu in ghi “{config.exemptLabel}”.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
                        <div>
                          <p className="mb-1.5 text-content font-semibold text-ink-900">Mức đạt</p>
                          <Sensitive>
                            <LevelSeg levels={config.subjectLevels} value={c?.level} label={`Mức ${label}`} onChange={(code) => apply({ type: "level", subjectId: sid, level: code })} />
                          </Sensitive>
                        </div>
                        {hasTest && (
                          <div>
                            <p className="mb-1.5 text-content font-semibold text-ink-900">Điểm KTĐK</p>
                            <DraftInput
                              value={c?.score !== undefined ? String(c.score) : ""}
                              label={`Điểm ${label}`}
                              inputMode="numeric"
                              maxLength={2}
                              className="w-20 text-center"
                              validate={(raw) => validateScore(config, raw)}
                              onCommit={(raw) => {
                                const r = parseScoreInput(config, raw);
                                if (r.ok) apply({ type: "score", subjectId: sid, score: r.value });
                              }}
                            />
                            {noTestNow && from && <p className="mt-1 max-w-[240px] text-content text-ink-600">Kỳ {periodOf(config, from)?.label} không có bài kiểm tra. Nhập khi có.</p>}
                          </div>
                        )}
                      </div>
                      <div className="mt-3">
                        <p className="mb-1.5 text-content font-semibold text-ink-900">
                          Nhận xét ngắn <span className="font-normal text-ink-600">(không bắt buộc)</span>
                        </p>
                        <DraftInput
                          value={c?.comment ?? ""}
                          label={`Nhận xét ${label}`}
                          maxLength={HANDOVER.maxCommentLength}
                          className="w-full"
                          onCommit={(raw) => apply({ type: "comment", subjectId: sid, text: raw })}
                        />
                      </div>
                    </>
                  )}
                </Card>
              );
            })}

            <Card as="section" aria-labelledby="s-pcnl">
              <h2 id="s-pcnl" className="text-h3 font-bold text-ink-900">
                Phẩm chất – năng lực nổi trội
              </h2>
              {prefill.suggestions.length > 0 ? (
                <>
                  <p className="mt-1 text-content text-ink-600">Gợi ý từ những mục cô đã đánh giá “Tốt”. Chạm để thêm vào ô; app không tự điền.</p>
                  <div role="group" aria-label="Gợi ý phẩm chất, năng lực" className="mt-2 flex flex-wrap gap-2">
                    <Sensitive>
                      {prefill.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => apply({ type: "strengths", text: addStrength(latest.current.strengths, s) })}
                          className="inline-flex min-h-11 items-center rounded-full border border-line-200 bg-surface px-4 text-content font-semibold text-brand-700 hover:bg-brand-100"
                        >
                          + {s}
                        </button>
                      ))}
                    </Sensitive>
                  </div>
                </>
              ) : (
                <p className="mt-1 text-content text-ink-600">Chưa có mục nào được đánh giá “Tốt” trong Sổ theo dõi, nên chưa có gợi ý. Cô tự viết vào ô dưới.</p>
              )}
              <p className="mt-3 mb-1.5 text-content font-semibold text-ink-900">Nội dung bàn giao</p>
              <DraftInput value={sheet.strengths} label="Phẩm chất – năng lực nổi trội" multiline maxLength={HANDOVER.maxTextLength} className="w-full" onCommit={(raw) => apply({ type: "strengths", text: raw })} />
            </Card>

            <Card as="section" aria-labelledby="s-note">
              <h2 id="s-note" className="text-h3 font-bold text-ink-900">
                Ghi chú thêm <span className="text-content font-normal text-ink-600">(không bắt buộc)</span>
              </h2>
              <p className="mt-1 mb-2 text-content text-ink-600">Ví dụ: hoàn cảnh cần lưu ý, sở thích, đề nghị với giáo viên lớp 6.</p>
              <DraftInput value={sheet.note} label="Ghi chú thêm" multiline maxLength={HANDOVER.maxTextLength} className="w-full" onCommit={(raw) => apply({ type: "note", text: raw })} />
            </Card>

            <div className="sticky bottom-[calc(var(--sp-tabbar-h)+8px)] z-20 flex flex-wrap items-center gap-2 rounded-2xl bg-surface p-3 shadow-raised md:bottom-4">
              <p className="grow text-content text-ink-600">
                <CircleCheck className="mr-1 inline size-4" aria-hidden /> Tự lưu nháp trên máy
              </p>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="size-[18px]" aria-hidden /> In phiếu này
              </Button>
              <Button className="min-h-12 px-6" onClick={markDone} disabled={sheet.status === "done"}>
                <CheckCheck className="size-[18px]" aria-hidden /> {sheet.status === "done" ? "Đã xong" : "Đánh dấu đã xong"}
              </Button>
            </div>
          </div>

          <aside className="flex flex-col gap-[18px]">
            <Card as="section" aria-labelledby="tien-do">
              <CardTitle vi="Tiến độ phiếu" id="tien-do" />
              <ul className="mt-2 flex flex-col gap-2">
                {progress.map((p) => (
                  <li key={p.key} className="flex items-center gap-2 text-content">
                    <CircleCheck className={`size-5 shrink-0 ${p.filled ? "text-success-700" : "text-ink-300"}`} aria-hidden />
                    <span className={p.filled ? "text-ink-900" : "text-ink-600"}>
                      {p.label}
                      <span className="sr-only">{p.filled ? " đã có nội dung" : " chưa có nội dung"}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-content text-ink-600">
                {doneItems}/{progress.length} mục đã có nội dung; việc “Đã xong” do cô quyết định.
              </p>
            </Card>
            <Card as="section" aria-labelledby="htct">
              <CardTitle vi="Hoàn thành chương trình tiểu học" id="htct" />
              <p className="mt-2">
                <span className="inline-flex min-h-8 items-center rounded-full bg-surface-muted px-3 text-content font-semibold text-ink-900">
                  <Sensitive>{completionText(prefill.completion)}</Sensitive>
                </span>
              </p>
              <p className="mt-2 text-content text-ink-600">
                Chỉ đọc. Lấy từ ô “Hoàn thành chương trình tiểu học” ở Sổ theo dõi kết quả (cuối năm). Muốn đổi, vào{" "}
                <Link href="/so-diem" className="font-semibold text-brand-700 underline underline-offset-2">
                  Sổ theo dõi
                </Link>
                .
              </p>
            </Card>
            <Card as="section" aria-labelledby="tt-phieu">
              <CardTitle vi="Trạng thái phiếu" id="tt-phieu" />
              <div role="radiogroup" aria-label="Trạng thái phiếu" className="mt-2 flex flex-wrap gap-2">
                {HANDOVER_STATUS_ORDER.map((st: HandoverStatus) => (
                  <button
                    key={st}
                    type="button"
                    role="radio"
                    aria-checked={sheet.status === st}
                    onClick={() => sheet.status !== st && apply({ type: "status", status: st })}
                    className={`inline-flex min-h-11 items-center rounded-full border-2 px-4 text-content font-semibold ${sheet.status === st ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"}`}
                  >
                    {HANDOVER_STATUS_LABEL[st]}
                  </button>
                ))}
              </div>
            </Card>
          </aside>
        </div>
        <h2 className="mt-8 mb-3 text-h3 font-bold text-ink-900">Bản in xem trước</h2>
        <p className="mb-3 text-content text-ink-600">Mỗi em một trang A4. {sourceNote(sheet)}</p>
      </div>

      <div className="paper-stack">
        <HandoverPaper sheet={sheet} student={student} cls={cls} settings={data.settings} teacherName={teacherName} exempt={exempt} completion={prefill.completion} today={now ?? new Date()} />
      </div>
    </>
  );
}

function sourceLabel(p: Prefill): string {
  const ids = [...new Set(Object.values(p.basedOn))];
  return ids.map((id) => periodOf(config, id)?.label ?? id).join(", ");
}

export function HandoverSheetPage() {
  const { maLop, maHs } = useParams<{ maLop: string; maHs: string }>();
  const gate = useDataGate();
  const { state } = useAppData();
  const data = state.data;
  const cls = data?.classes.find((c) => c.id === maLop);
  const student = data?.students.find((s) => s.id === maHs);

  const idx = useMemo(
    () => (data ? indexResults(data.results.filter((r) => r.studentId === maHs), data.exemptions.filter((e) => e.studentId === maHs)) : null),
    [data, maHs],
  );
  const prefill = useMemo(() => (idx ? prefillFor(maHs, idx) : null), [idx, maHs]);

  if (gate) return <>{gate}</>;
  if (!data || !prefill) return <div role="status" className="text-content text-ink-600">Đang đọc phiếu bàn giao…</div>;
  if (!cls || !student || student.classId !== maLop) {
    return <NotFoundBlock title="Không tìm thấy học sinh này" hint="Có thể em đã bị xoá hoặc đường dẫn chưa đúng." backHref={`/lop/${maLop}/ban-giao`} backLabel="Về danh sách phiếu" />;
  }
  if (!appliesToClass(cls)) {
    return <NotFoundBlock title="Bàn giao lên lớp 6 chỉ dành cho lớp 5 chủ nhiệm" hint={`Lớp ${cls.name} không có phiếu bàn giao lên lớp 6.`} backHref={`/lop/${cls.id}`} backLabel={`Về lớp ${cls.name}`} />;
  }
  if (student.leftAt) {
    return (
      <NotFoundBlock
        title={`${fullNameOf(student)} đã chuyển đi`}
        hint="Em đã chuyển trường nên không có phiếu bàn giao lên lớp 6. Hồ sơ của em vẫn được giữ trong danh sách lớp."
        backHref={`/lop/${cls.id}/ban-giao`}
        backLabel="Về danh sách phiếu"
      />
    );
  }
  const record = data.handovers.find((h) => h.id === maHs);
  const initial = sheetOf(record, cls.id, student.id, prefill, new Date().toISOString());
  return <Sheet key={maHs} initial={initial} prefill={prefill} classId={cls.id} studentId={student.id} exempt={prefill.exempt} />;
}
