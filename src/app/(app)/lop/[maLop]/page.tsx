import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { RosterPage } from "@/components/classes/roster-page";

export const metadata: Metadata = { title: "Danh sách học sinh" };

/** Danh sách học sinh của một lớp. Dữ liệu nằm trong trình duyệt nên đọc `maLop` ở client (useParams), bọc Suspense theo Cache Components. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải danh sách học sinh…" />}>
      <RosterPage />
    </Suspense>
  );
}
