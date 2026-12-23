import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { SearchPage } from "@/components/search/search-page";

export const metadata: Metadata = { title: "Tìm kiếm" };

/** Kết quả tìm kiếm toàn app (?q=…): học sinh, giáo án, học liệu, bài tập. Chạy hoàn toàn trên máy. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tìm…" />}>
      <SearchPage />
    </Suspense>
  );
}
