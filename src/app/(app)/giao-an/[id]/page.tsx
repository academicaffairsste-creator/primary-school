import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { EditorPage } from "@/components/lesson-plans/editor-page";

export const metadata: Metadata = { title: "Soạn giáo án" };

/** Soạn một giáo án. Dữ liệu nằm trong trình duyệt nên đọc `id` ở client (useParams), bọc Suspense theo Cache Components. */
export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang đọc giáo án trên máy…" />}>
      <EditorPage />
    </Suspense>
  );
}
