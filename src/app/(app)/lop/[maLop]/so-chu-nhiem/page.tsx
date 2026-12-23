import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { HomeroomBookPage } from "@/components/homeroom/book-page";

export const metadata: Metadata = { title: "Sổ chủ nhiệm" };

/** Sổ chủ nhiệm của lớp chủ nhiệm: xem trước A4, in / Lưu PDF, ghi chép công tác chủ nhiệm. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang chuẩn bị Sổ chủ nhiệm…" />}>
      <HomeroomBookPage />
    </Suspense>
  );
}
