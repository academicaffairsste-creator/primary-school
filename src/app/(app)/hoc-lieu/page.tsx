import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Thư viện" };

export default function Page() {
  return <ComingSoon navKey="library" />;
}
