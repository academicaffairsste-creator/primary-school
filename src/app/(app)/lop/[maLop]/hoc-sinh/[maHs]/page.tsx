import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/classes/bits";
import { ProfilePage } from "@/components/classes/profile-page";

export const metadata: Metadata = { title: "Hồ sơ học sinh" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingBlock label="Đang tải hồ sơ học sinh…" />}>
      <ProfilePage />
    </Suspense>
  );
}
