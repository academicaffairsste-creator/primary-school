import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { ParentsPage } from "@/components/parents/parents-page";

export const metadata: Metadata = { title: "Phụ huynh" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải danh bạ phụ huynh…" />}>
      <ParentsPage />
    </Suspense>
  );
}
