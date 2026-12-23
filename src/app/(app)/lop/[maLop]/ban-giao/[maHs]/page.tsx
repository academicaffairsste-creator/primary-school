import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { HandoverSheetPage } from "@/components/handover/handover-sheet-page";

export const metadata: Metadata = { title: "Phiếu bàn giao" };

/** Phiếu bàn giao một học sinh lên lớp 6: điền sẵn từ Sổ theo dõi, sửa, in A4. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc phiếu bàn giao…" />}>
      <HandoverSheetPage />
    </Suspense>
  );
}
