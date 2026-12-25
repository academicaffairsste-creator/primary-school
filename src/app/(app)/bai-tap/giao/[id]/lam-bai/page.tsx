import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { TakeQuizPage } from "@/components/quiz/take-page";

export const metadata: Metadata = { title: "Làm bài trắc nghiệm" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải…" />}>
      <TakeQuizPage />
    </Suspense>
  );
}
