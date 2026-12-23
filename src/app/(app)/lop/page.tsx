import type { Metadata } from "next";
import { ClassesPage } from "@/components/classes/classes-page";

export const metadata: Metadata = { title: "Lớp học" };

export default function Page() {
  return <ClassesPage />;
}
