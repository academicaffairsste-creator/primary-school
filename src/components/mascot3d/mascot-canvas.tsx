"use client";

import { useEffect, useRef, useState } from "react";
import { MASCOT_FALLBACK_SRC, resolveKind, shouldAnimate, type MascotKind } from "./mascot-motion";
import type { MascotHandle } from "./mascot-scene";

interface Props {
  kind: MascotKind;
  className?: string;
  /** Bật/tắt chuyển động (mặc định bật). Tắt → hiện 1 khung tĩnh. */
  animated?: boolean;
  /** Mô tả cho trình đọc màn hình; bỏ trống = trang trí (aria-hidden). */
  alt?: string;
  /** Gọi khi bản 3D đã vẽ khung đầu (để nơi dùng ẩn ảnh PNG tạm bên dưới). */
  onReady?: () => void;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/**
 * Lưu ý bố cục: component KHÔNG tự thêm `position`; nơi dùng phải đặt `relative`/`absolute` trong className.
 * Linh vật 3D (Three.js). Three chỉ được tải (chunk riêng) khi component mount ở trình duyệt.
 * Nền canvas trong suốt; chịu được khung aspect-ratio cố định (đo theo phần tử, ResizeObserver).
 * Lỗi WebGL → hiện lại ảnh PNG.
 */
export function MascotCanvas({ kind, className, animated = true, alt, onReady }: Props) {
  const k = resolveKind(kind);
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<MascotHandle | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const onReadyRef = useRef(onReady);
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);
  const reduced = usePrefersReducedMotion();
  const animate = shouldAnimate({ animated, reducedMotion: reduced });
  const animateRef = useRef(animate);
  useEffect(() => {
    animateRef.current = animate;
  }, [animate]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    import("./mascot-scene")
      .then(({ mountMascot }) => {
        if (cancelled) return;
        const h = mountMascot(host, k, {
          animated: animateRef.current,
          onFail: () => setFailed(true),
          onReady: () => {
            if (cancelled) return;
            setReady(true);
            onReadyRef.current?.();
          },
        });
        if (!h) setFailed(true);
        else handleRef.current = h;
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [k]);

  useEffect(() => {
    handleRef.current?.setAnimated(animate);
  }, [animate]);

  const a11y = alt ? ({ role: "img", "aria-label": alt } as const) : ({ "aria-hidden": true } as const);

  return (
    // Chỉ trang trí/hiệu ứng vui: không focus được, không có tabindex. Canvas hiện dần để không "giật" khi thay ảnh tạm.
    <div ref={hostRef} data-mascot-ready={ready ? "1" : "0"} className={`mascot3d-host select-none ${className ?? ""}`} {...a11y}>
      {failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={MASCOT_FALLBACK_SRC[k]}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
    </div>
  );
}
