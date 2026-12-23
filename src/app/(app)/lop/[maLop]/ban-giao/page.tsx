import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { HandoverListPage } from "@/components/handover/handover-list-page";

export const metadata: Metadata = { title: "Bàn giao lên lớp 6" };

/** Bàn giao lên lớp 6: danh sách phiếu từng em, hạn bàn giao, in cả lớp. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc phiếu bàn giao…" />}>
      <HandoverListPage />
    </Suspense>
  );
}
