import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { StudentReportPage } from "@/components/homeroom/student-report-page";

export const metadata: Metadata = { title: "Báo cáo học sinh" };

/** Báo cáo một học sinh (A4): thông tin, đi học theo tháng, nhận xét. In / Lưu PDF bằng trình duyệt. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang chuẩn bị báo cáo…" />}>
      <StudentReportPage />
    </Suspense>
  );
}
