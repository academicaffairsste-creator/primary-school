import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { SourcePage } from "@/components/quiz/source-page";

export const metadata: Metadata = { title: "Xem đề" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải…" />}>
      <SourcePage />
    </Suspense>
  );
}
