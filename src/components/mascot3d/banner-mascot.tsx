"use client";
/**
 * Linh vật động ở banner Trang chủ: ảnh PNG hiện ngay (đúng ngày/đêm theo CSS, không chờ React),
 * rồi bản 3D được nạp lúc rảnh (sau khi nội dung chính đã hiện) và hiện dần đè lên.
 * Chỉ là hiệu ứng vui: không focus được, ẩn với trình đọc màn hình (ảnh PNG giữ alt), không chặn nút.
 */
import { useEffect, useState } from "react";
import { Placeholder } from "@/components/ui/placeholder";
import { MascotCanvas } from "./mascot-canvas";
import type { MascotKind } from "./mascot-motion";

function useIdleArmed(): boolean {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let cancelled = false;
    const go = () => {
      if (!cancelled) setArmed(true);
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(go, { timeout: 1500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const t = setTimeout(go, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);
  return armed;
}

export function BannerMascot({ daypart }: { daypart: "day" | "night" }) {
  const armed = useIdleArmed();
  const kind: MascotKind = daypart === "night" ? "firefly" : "turtle";
  const [readyKind, setReadyKind] = useState<MascotKind | null>(null);
  const ready = readyKind === kind;
  const fade = `transition-opacity duration-300 ${ready ? "opacity-0" : "opacity-100"}`;
  return (
    <div className="sp-banner-mascot relative">
      <span className={`sp-show-day absolute inset-0 ${fade}`}>
        <Placeholder id="p03Day" compact alt="Linh vật rùa biển" className="block size-full" />
      </span>
      <span className={`sp-show-night absolute inset-0 ${fade}`}>
        <Placeholder id="p03Night" compact tone="dark" alt="Linh vật đom đóm" className="block size-full" />
      </span>
      {armed && <MascotCanvas key={kind} kind={kind} className="absolute inset-0" onReady={() => setReadyKind(kind)} />}
    </div>
  );
}
