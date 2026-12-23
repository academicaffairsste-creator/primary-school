import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Báo cáo" };

export default function Page() {
  return <ComingSoon navKey="reports" />;
}
