import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { AssignmentPage } from "@/components/quiz/assignment-page";

export const metadata: Metadata = { title: "Bài trắc nghiệm đã giao" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải…" />}>
      <AssignmentPage />
    </Suspense>
  );
}
