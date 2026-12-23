import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Nunito } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});

const nunito = Nunito({
  subsets: ["vietnamese", "latin"],
  display: "swap",
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: { default: "Sprout", template: "%s · Sprout" },
  description: "Sprout — Grow every lesson. Quản lý lớp cho giáo viên tiểu học (bản demo, dữ liệu chỉ nằm trên máy).",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1f7d47",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
