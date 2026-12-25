"use client";
/** In bài trắc nghiệm / đề thi thử (A4): bản đề cho học sinh (không đáp án), bản đáp án + giải thích cho giáo viên, phiếu trả lời. Không có dữ liệu học sinh. */
import { Printer } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { Button } from "@/components/ui/primitives";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { formatDateVN } from "@/lib/date";
import { docHeader } from "@/lib/homeroom-book";
import { resolveSource, sourceOfAssignment, type QuizSource } from "@/lib/quiz";
import { CHOICES, type QuizQuestion } from "@/lib/quiz-core";
import { questionsByIds } from "@/lib/quiz-bank";
import { subjectName } from "@/lib/subjects";
import type { AppData } from "@/lib/db/types";
import { sectionCrumb } from "./bits";

type Kind = "de" | "dap-an" | "phieu";
const KIND_LABEL: Record<Kind, string> = { de: "Bản đề cho học sinh (không đáp án)", "dap-an": "Đáp án và giải thích (cho giáo viên)", phieu: "Phiếu trả lời" };

function Head({ data, source, kind, count }: { data: AppData; source: QuizSource; kind: Kind; count: number }) {
  const header = docHeader(data.settings);
  return (
    <>
      <div className="doc-head">
        <div className="c">
          {header.office}
          <br />
          <b>{header.school}</b>
        </div>
        <div className="c">
          Môn: {subjectName(source.subjectId)}
          <br />
          {count} câu{source.durationMinutes ? ` · ${source.durationMinutes} phút` : ""}
        </div>
      </div>
      <h1>{kind === "dap-an" ? "Đáp án" : kind === "phieu" ? "Phiếu trả lời" : "Phiếu trắc nghiệm"}</h1>
      <p className="doc-sub">
        <b>{source.title}</b>
      </p>
      {kind !== "dap-an" && (
        <p className="doc-sub" style={{ marginTop: 10, textAlign: "left" }}>
          Họ và tên: ……………………………………………… Lớp: …………… Ngày: ……………
        </p>
      )}
    </>
  );
}

function Foot({ source, now, kind }: { source: QuizSource; now: Date; kind: Kind }) {
  return (
    <div className="doc-foot">
      <span>
        {source.title} · {KIND_LABEL[kind]}
      </span>
      <span>In ngày {formatDateVN(now)}</span>
    </div>
  );
}

function Paper({ data, source, questions, kind, now }: { data: AppData; source: QuizSource; questions: QuizQuestion[]; kind: Kind; now: Date }) {
  return (
    <article className="paper" aria-label={KIND_LABEL[kind]}>
      <Head data={data} source={source} kind={kind} count={questions.length} />
      {kind === "de" && (
        <>
          <p className="doc-sub" style={{ margin: "8px 0", textAlign: "left" }}>
            Chọn một đáp án đúng nhất cho mỗi câu và khoanh tròn chữ cái đứng trước.
          </p>
          {questions.map((q, i) => (
            <div key={q.id} className="q-block">
              <p>
                <b>Câu {i + 1}.</b> {q.q}
              </p>
              <ul className="q-opts">
                {CHOICES.map((c, k) => (
                  <li key={c}>
                    <b>{c}.</b> {q.opt[k]}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
      {kind === "phieu" && (
        <table className="doc-tbl answer-sheet">
          <thead>
            <tr>
              <th className="num">Câu</th>
              {CHOICES.map((c) => (
                <th key={c} className="num">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {questions.map((q, i) => (
              <tr key={q.id}>
                <td className="num">
                  <b>{i + 1}</b>
                </td>
                {CHOICES.map((c) => (
                  <td key={c} className="num">
                    <span className="bubble" aria-hidden />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {kind === "dap-an" && (
        <>
          <table className="doc-tbl">
            <thead>
              <tr>
                {questions.map((_, i) => (
                  <th key={i} className="num">
                    {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {questions.map((q) => (
                  <td key={q.id} className="num">
                    <b>{q.ans}</b>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          {questions.map((q, i) => (
            <div key={q.id} className="q-block">
              <p>
                <b>Câu {i + 1}.</b> {q.q} <b>Đáp án: {q.ans}.</b> {q.opt[CHOICES.indexOf(q.ans)]}
              </p>
              <p>Giải thích: {q.exp}</p>
            </div>
          ))}
        </>
      )}
      <Foot source={source} now={now} kind={kind} />
    </article>
  );
}

export function QuizPrintPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const [kind, setKind] = useState<Kind>("de");
  const data = state.data;

  useEffect(() => {
    document.body.classList.add("print-page");
    return () => document.body.classList.remove("print-page");
  }, []);

  if (gate) return <>{gate}</>;
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang chuẩn bị bản in…</div>;
  const giao = search.get("giao");
  const assignment = giao ? data.quizAssignments.find((a) => a.id === giao) : undefined;
  const source = assignment ? sourceOfAssignment(assignment) : resolveSource(data, id);
  if (!source) return <NotFoundBlock title="Không tìm thấy đề để in" hint="Có thể bài đã bị xoá hoặc đường dẫn chưa đúng." backHref="/bai-tap?muc=trac-nghiem" backLabel="Về Bài trắc nghiệm" />;
  const questions = questionsByIds(source.questionIds);

  return (
    <>
      <div className="no-print">
        <Crumbs items={[sectionCrumb(source.kind), { label: source.title, href: `/bai-tap/de/${source.id}` }, { label: "In" }]} />
        <PageHead title="In bài trắc nghiệm" sub="Khổ A4 dọc · In hoặc Lưu PDF bằng trình duyệt, không gửi dữ liệu đi đâu · Bản in không có tên hay kết quả học sinh" />
        <div role="group" aria-label="Tuỳ chọn in" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-surface p-3 shadow-card">
          <label className="flex min-w-0 items-center gap-2 max-sm:w-full">
            <span className="shrink-0 text-content font-semibold">Bản in</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="min-h-11 min-w-0 rounded-full border border-line-200 bg-surface px-4 text-content max-sm:grow">
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          </label>
          <div className="grow" />
          <Button onClick={() => window.print()}>
            <Printer className="size-[18px]" aria-hidden /> In / Lưu PDF
          </Button>
        </div>
      </div>
      <div className="paper-stack">
        <Paper data={data} source={source} questions={questions} kind={kind} now={now} />
      </div>
    </>
  );
}
