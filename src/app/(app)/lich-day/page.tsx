import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { SchedulePage } from "@/components/schedule/schedule-page";

export const metadata: Metadata = { title: "Lịch dạy" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc lịch dạy trên máy…" />}>
      <SchedulePage />
    </Suspense>
  );
}
