import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { LibraryPage } from "@/components/library/library-page";

export const metadata: Metadata = { title: "Thư viện" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc thư viện trên máy…" />}>
      <LibraryPage />
    </Suspense>
  );
}
