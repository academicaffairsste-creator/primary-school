import type { Metadata } from "next";
import { MascotPreview } from "@/components/mascot3d/mascot-preview";

export const metadata: Metadata = {
  title: "Linh vật 3D (xem thử)",
  // Trang xem thử tạm: không lập chỉ mục, không liên kết từ menu
  robots: { index: false, follow: false },
};

export default function Page() {
  return <MascotPreview />;
}
