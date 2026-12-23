/** Trang "Sắp có" dùng chung cho mục chưa làm (03-design.md mục 7.7). */
import { House } from "lucide-react";
import { ButtonLink, Card, SoonChip } from "@/components/ui/primitives";
import { Placeholder } from "@/components/ui/placeholder";
import { NAV_ITEMS } from "@/config/nav";

export function ComingSoon({ navKey, title, hint }: { navKey: string; title?: string; hint?: string }) {
  const item = NAV_ITEMS.find((i) => i.key === navKey);
  return (
    <div className="flex justify-center py-6 md:py-10">
      <Card className="flex w-full max-w-[560px] flex-col items-center gap-4 p-8 text-center md:p-10">
        <Placeholder id="p13" className="h-[180px] w-[240px]" />
        <SoonChip label={item?.milestone ? `Sắp có · ${item.milestone}` : "Sắp có"} />
        <h1 className="font-display text-h1 font-extrabold text-ink-900">{title ?? item?.soonTitle ?? "Mục này đang được làm"}</h1>
        <p className="max-w-[440px] text-body-sm text-ink-500">{hint ?? item?.soonHint ?? "Mục này sẽ có ở bản sau."}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {item?.soonAction && <ButtonLink href={item.soonAction.href}>{item.soonAction.label}</ButtonLink>}
          <ButtonLink href="/" variant={item?.soonAction ? "outline" : "primary"}>
            <House className="size-4" aria-hidden /> Về Trang chủ
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}
