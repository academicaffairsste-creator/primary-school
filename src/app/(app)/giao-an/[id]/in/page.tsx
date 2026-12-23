import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { PrintPageView } from "@/components/lesson-plans/print-page";

export const metadata: Metadata = { title: "In giáo án" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang chuẩn bị bản in…" />}>
      <PrintPageView />
    </Suspense>
  );
}
