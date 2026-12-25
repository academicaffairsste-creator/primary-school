"use client";
/** Xem một bài trắc nghiệm hoặc đề thi thử: câu hỏi kèm đáp án và giải thích cho giáo viên, giao cho lớp, in. */
import { Clock, FileText, Pencil, Printer, Send, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, fmtDM, useDataGate } from "@/components/classes/bits";
import { Button, ButtonLink, Card, Chip } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/switch";
import { useAppData } from "@/lib/client/data-context";
import { resolveSource } from "@/lib/quiz";
import { EXAM_PERIOD_LABEL } from "@/lib/quiz-exams";
import { questionsByIds } from "@/lib/quiz-bank";
import { subjectName, subjectTint } from "@/lib/subjects";
import { GiveModal } from "./give-modal";
import { QuestionPreview, RoundingNote, sectionCrumb } from "./bits";

export function SourcePage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const gate = useDataGate();
  const { state } = useAppData();
  const [showAnswer, setShowAnswer] = useState(true);
  const data = state.data;
  if (gate) return <>{gate}</>;
  if (!data) return <div role="status" className="text-content text-ink-600">Đang đọc đề…</div>;
  const source = resolveSource(data, id);
  if (!source) return <NotFoundBlock title="Không tìm thấy đề này" hint="Có thể bài đã bị xoá hoặc đường dẫn chưa đúng." backHref="/bai-tap?muc=trac-nghiem" backLabel="Về Bài trắc nghiệm" />;
  const questions = questionsByIds(source.questionIds);
  const given = data.quizAssignments.filter((a) => a.sourceId === source.id);
  const giveOpen = search.get("giao") === "1";

  return (
    <>
      <Crumbs items={[sectionCrumb(source.kind), { label: source.title }]} />
      <PageHead
        title={source.title}
        sub={source.kind === "exam" ? "Đề thi thử · đề ôn tập tự soạn, không phải đề chính thức" : "Bài trắc nghiệm đã soạn"}
        actions={
          <>
            {source.quiz && (
              <ButtonLink href={`/bai-tap/trac-nghiem/tao?sua=${source.quiz.id}`} variant="outline">
                <Pencil className="size-4" aria-hidden /> Sửa bài
              </ButtonLink>
            )}
            <ButtonLink href={`/bai-tap/de/${source.id}/in`} variant="outline">
              <Printer className="size-4" aria-hidden /> In
            </ButtonLink>
            <Button className="min-h-12 px-6" onClick={() => router.replace(`/bai-tap/de/${source.id}?giao=1`)}>
              <Send className="size-[18px]" aria-hidden /> Giao cho lớp
            </Button>
          </>
        }
      />
      <div className="mb-4 flex max-w-[880px] flex-col gap-2">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-content text-ink-700">
          <Chip className={`px-3 py-1 text-[15px] leading-5 ${subjectTint(source.subjectId)}`}>{subjectName(source.subjectId)}</Chip>
          {source.exam && <span>{EXAM_PERIOD_LABEL[source.exam.periodId]}</span>}
          <span className="inline-flex items-center gap-1">
            <FileText className="size-4" aria-hidden /> {questions.length} câu
          </span>
          {source.durationMinutes && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-4" aria-hidden /> {source.durationMinutes} phút
            </span>
          )}
          {source.exam && <span>Phạm vi: {source.exam.scope}</span>}
        </p>
        {source.practiceOnly && (
          <p className="flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2 text-content text-ink-900">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden />
            <span>Chỉ luyện tập: môn này không có bài kiểm tra định kì tính điểm. Kết quả hiện tỉ lệ câu đúng, không quy ra điểm.</span>
          </p>
        )}
        {questions.length < source.questionIds.length && <p role="alert" className="text-content text-danger-700">Có {source.questionIds.length - questions.length} câu không còn trong ngân hàng nên không hiện ở đây.</p>}
        {!source.practiceOnly && <RoundingNote />}
        {given.length > 0 && (
          <p className="text-content text-ink-700">
            Đã giao:{" "}
            {given.map((a, i) => (
              <span key={a.id}>
                {i > 0 && " · "}
                <Link href={`/bai-tap/giao/${a.id}`} className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
                  Lớp {data.classes.find((c) => c.id === a.classId)?.name ?? a.classId} ({fmtDM(a.assignedAt)})
                </Link>
              </span>
            ))}
          </p>
        )}
      </div>
      <div className="mb-2 flex max-w-[880px] flex-wrap items-center justify-between gap-2">
        <h2 className="text-h2 font-bold text-ink-900">Các câu hỏi</h2>
        <Switch checked={showAnswer} onChange={setShowAnswer} label="Hiện đáp án và giải thích (dành cho giáo viên)" />
      </div>
      <div className="flex max-w-[880px] flex-col gap-3">
        {questions.map((q, i) => (
          <QuestionPreview key={q.id} q={q} index={i} showAnswer={showAnswer} />
        ))}
        {questions.length === 0 && (
          <Card>
            <p className="py-4 text-center text-content text-ink-700">Đề này chưa có câu nào.</p>
          </Card>
        )}
      </div>
      {giveOpen && <GiveModal source={source} onClose={() => router.replace(`/bai-tap/de/${source.id}`)} />}
    </>
  );
}
