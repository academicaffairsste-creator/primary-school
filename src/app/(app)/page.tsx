import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/dashboard";

export const metadata: Metadata = { title: "Trang chủ" };

export default function HomePage() {
  return <Dashboard />;
}
