import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { HomeworkPage } from "@/components/homework/homework-page";

export const metadata: Metadata = { title: "Bài tập" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc bài tập trên máy…" />}>
      <HomeworkPage />
    </Suspense>
  );
}
