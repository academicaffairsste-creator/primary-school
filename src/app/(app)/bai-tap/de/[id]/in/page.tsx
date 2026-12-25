import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { QuizPrintPage } from "@/components/quiz/print-page";

export const metadata: Metadata = { title: "In đề" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải…" />}>
      <QuizPrintPage />
    </Suspense>
  );
}
