import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Lịch dạy" };

export default function Page() {
  return <ComingSoon navKey="schedule" />;
}
