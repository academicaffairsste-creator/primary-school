import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Sổ điểm" };

export default function Page() {
  return <ComingSoon navKey="gradebook" />;
}
