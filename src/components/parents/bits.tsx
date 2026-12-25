"use client";
/** Thành phần dùng chung cho phụ huynh (trang Phụ huynh, hồ sơ học sinh, Trang chủ): số điện thoại, nút Gọi/Zalo, nhãn theo dõi. */
import { CalendarClock, Check, Eye, EyeOff, MessageCircle, Phone } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Chip } from "@/components/ui/primitives";
import { useMaskResults } from "@/lib/client/prefs";
import { maskPhone } from "@/lib/classroom";
import type { Guardian, ParentContactRecord } from "@/lib/db/types";
import { followUpStatus, zaloDigits, type FollowUpTone } from "@/lib/parents";

/** Số điện thoại che 3 số giữa; bấm mắt để hiện đủ trong 30 giây. Đang "Che kết quả" thì che hết, không có nút mắt. */
export function PhoneReveal({ phone, className = "" }: { phone: string; className?: string }) {
  const [shown, setShown] = useState(false);
  const masked = useMaskResults();
  // Số đầy đủ chỉ hiện 30 giây rồi tự che lại
  useEffect(() => {
    if (!shown) return;
    const id = setTimeout(() => setShown(false), 30_000);
    return () => clearTimeout(id);
  }, [shown]);
  const revealed = shown && !masked;
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`tabular font-semibold whitespace-nowrap text-ink-900 ${className}`}>
        <span className="sr-only">{revealed ? "Số điện thoại: " : "Số điện thoại đang che bớt: "}</span>
        <Sensitive>{revealed ? phone : maskPhone(phone)}</Sensitive>
      </span>
      {!masked && (
        <button
          type="button"
          onClick={() => setShown(!revealed)}
          aria-label={revealed ? "Che số lại" : "Hiện số đầy đủ trong 30 giây"}
          title={revealed ? "Che số lại" : "Hiện số trong 30 giây"}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
        >
          {revealed ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
        </button>
      )}
    </span>
  );
}

const LINK = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-150 px-4 text-content font-semibold whitespace-nowrap text-brand-700 hover:bg-brand-200";
const LINK_OFF = "inline-flex min-h-11 cursor-not-allowed items-center justify-center gap-2 rounded-full bg-surface-muted px-4 text-content font-semibold whitespace-nowrap text-ink-600";

/** Nút mở Zalo. Đang che (QA N-04): không đưa số vào href, nút tắt. `who` = "phụ huynh em …" cho trình đọc màn hình. */
export function ZaloLink({ guardian, who, label = "Zalo" }: { guardian: Guardian | undefined; who?: string; label?: string }) {
  const masked = useMaskResults();
  const zalo = zaloDigits(guardian);
  if (!zalo) return null;
  if (masked) {
    return (
      <button type="button" disabled title="Đang che kết quả: tắt che để nhắn Zalo" className={LINK_OFF}>
        <MessageCircle className="size-[18px]" aria-hidden /> {label}
      </button>
    );
  }
  return (
    <a href={`https://zalo.me/${zalo}`} target="_blank" rel="noopener noreferrer" className={LINK}>
      <MessageCircle className="size-[18px]" aria-hidden /> {label} <span className="sr-only">{who} (mở trong tab mới)</span>
    </a>
  );
}

export function CallLink({ guardian, who }: { guardian: Guardian | undefined; who?: string }) {
  const masked = useMaskResults();
  if (!guardian?.phone) return null;
  if (masked) {
    return (
      <button type="button" disabled title="Đang che kết quả: tắt che để gọi" className={LINK_OFF}>
        <Phone className="size-[18px]" aria-hidden /> Gọi
      </button>
    );
  }
  return (
    <a href={`tel:${guardian.phone}`} className={LINK}>
      <Phone className="size-[18px]" aria-hidden /> Gọi <span className="sr-only">{who}</span>
    </a>
  );
}

const TONE: Record<FollowUpTone, string> = {
  done: "bg-success-50 text-success-700",
  overdue: "bg-warning-50 text-warning-700",
  today: "bg-warning-50 text-warning-700",
  upcoming: "bg-violet-50 text-violet-700",
  undated: "bg-violet-50 text-violet-700",
};

/** Nhãn "Cần theo dõi". Đang che thì không hiện gì (chỉ riêng việc có nhãn cũng làm lộ cờ). */
export function FollowUpChip({ contact, todayISO }: { contact: Pick<ParentContactRecord, "followUp">; todayISO: string }) {
  const masked = useMaskResults();
  const s = followUpStatus(contact, todayISO);
  if (masked || !s) return null;
  return (
    <Chip className={`text-[15px] leading-5 ${TONE[s.tone]}`}>
      {s.tone === "done" ? <Check className="size-3.5" aria-hidden /> : <CalendarClock className="size-3.5" aria-hidden />} {s.label}
    </Chip>
  );
}

export const MASKED_INPUT_NOTE = "Đang che kết quả nên phần này được ẩn. Nội dung đang nhập vẫn còn, tắt che để xem và sửa tiếp.";

/** Báo lỗi xong thì đưa con trỏ về ô sai đầu tiên, để gõ sửa được ngay. */
export function focusFirstInvalid(form: RefObject<HTMLFormElement | null>) {
  requestAnimationFrame(() => {
    const el = form.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    el?.focus();
    el?.parentElement?.scrollIntoView({ block: "nearest" }); // câu báo lỗi nằm dưới ô, đừng để bị cắt
  });
}
