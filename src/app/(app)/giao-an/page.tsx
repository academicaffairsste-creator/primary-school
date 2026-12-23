import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { PlansPage } from "@/components/lesson-plans/plans-page";

export const metadata: Metadata = { title: "Giáo án" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc giáo án trên máy…" />}>
      <PlansPage />
    </Suspense>
  );
}
