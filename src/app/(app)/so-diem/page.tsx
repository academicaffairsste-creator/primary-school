import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { GradebookPage } from "@/components/gradebook/gradebook-page";

export const metadata: Metadata = { title: "Sổ theo dõi kết quả" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải sổ theo dõi kết quả…" />}>
      <GradebookPage />
    </Suspense>
  );
}
