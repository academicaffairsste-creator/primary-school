import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { QuizCreatorPage } from "@/components/quiz/creator-page";

export const metadata: Metadata = { title: "Tạo bài trắc nghiệm" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải…" />}>
      <QuizCreatorPage />
    </Suspense>
  );
}
