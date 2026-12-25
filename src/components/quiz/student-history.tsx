"use client";
/** Lịch sử bài trắc nghiệm của một em (trong hồ sơ học sinh). Chỉ hiện kết quả của chính em, không so với em khác. Che kết quả thì ẩn điểm. */
import Link from "next/link";
import { useMaskResults } from "@/lib/client/prefs";
import { fmtDMY } from "@/components/classes/bits";
import type { AppData } from "@/lib/db/types";
import { historyOfStudent } from "@/lib/quiz";
import { summarizeAttempt, visibleResult } from "@/lib/quiz-core";
import { subjectName } from "@/lib/subjects";

export function QuizHistory({ data, studentId }: { data: Pick<AppData, "quizAttempts" | "quizAssignments">; studentId: string }) {
  const masked = useMaskResults();
  const rows = historyOfStudent(data, studentId);
  return (
    <section aria-labelledby="trac-nghiem-hs" className="mt-6 border-t border-line-100 pt-4">
      <h3 id="trac-nghiem-hs" className="mb-1 text-h3 font-bold text-ink-900">
        Bài trắc nghiệm đã làm ({rows.length})
      </h3>
      {rows.length === 0 ? (
        <p className="text-content text-ink-600">Em chưa làm bài trắc nghiệm nào.</p>
      ) : (
        <ul className="flex flex-col">
          {rows.map(({ attempt, assignment }) => {
            const sum = summarizeAttempt(attempt, assignment.practiceOnly);
            return (
              <li key={attempt.id} className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-100 py-1.5 last:border-b-0">
                <Link href={`/bai-tap/giao/${assignment.id}`} className="flex min-h-11 min-w-0 grow items-center font-semibold text-brand-700 hover:underline">
                  {assignment.title}
                </Link>
                <span className="text-content text-ink-700">
                  {subjectName(assignment.subjectId)} · {fmtDMY(attempt.submittedAt.slice(0, 10))}
                </span>
                <span className="text-content font-semibold text-ink-900">
                  {visibleResult(sum, masked)}
                  {masked && <span className="sr-only">Đã che</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
