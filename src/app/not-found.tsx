import type { Metadata } from "next";
import { House } from "lucide-react";
import { ButtonLink, SproutLogo } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

/** Trang 404 tiếng Việt (QA N-05). Không cần dữ liệu → server component tĩnh. */
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-surface-alt px-4 py-10">
      <div className="flex w-full max-w-[480px] flex-col items-center gap-4 rounded-2xl bg-surface p-8 text-center shadow-card">
        <SproutLogo height={40} />
        <p className="font-display text-[56px] leading-none font-extrabold text-brand-700" aria-hidden>
          404
        </p>
        <h1 className="font-display text-h1 font-extrabold text-ink-900">Không tìm thấy trang này</h1>
        <p className="text-body-sm text-ink-600">Đường dẫn có thể đã gõ nhầm, hoặc trang đã được đổi chỗ.</p>
        <ButtonLink href="/" className="mt-2">
          <House className="size-4" aria-hidden /> Về Trang chủ
        </ButtonLink>
      </div>
    </main>
  );
}
