import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { ImportExportPage } from "@/components/classes/import-export-page";

export const metadata: Metadata = { title: "Nhập / xuất danh sách" };

/** Nhập danh sách từ file CSV / dán từ Excel và xuất danh sách lớp. Xử lý hoàn toàn trong trình duyệt. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải…" />}>
      <ImportExportPage />
    </Suspense>
  );
}
