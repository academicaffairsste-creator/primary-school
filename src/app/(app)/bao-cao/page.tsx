import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { ReportsPage } from "@/components/reports/reports-page";

export const metadata: Metadata = { title: "Báo cáo" };

/** Báo cáo & bản in: lối vào giáo án, Sổ chủ nhiệm, báo cáo học sinh, học bạ số, bàn giao lên lớp 6, danh sách lớp. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc số liệu lớp…" />}>
      <ReportsPage />
    </Suspense>
  );
}
