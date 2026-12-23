import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { AttendancePage } from "@/components/classes/attendance-page";

export const metadata: Metadata = { title: "Điểm danh" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải danh sách lớp…" />}>
      <AttendancePage />
    </Suspense>
  );
}
