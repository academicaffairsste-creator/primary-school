"use client";
/** Thành phần dùng chung của 4 trang M2: đường dẫn, đầu trang, ô tuần, trạng thái, tải/lỗi/không thấy. */
import { ChevronRight, CircleAlert, SearchX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, Button, ButtonLink, Card } from "@/components/ui/primitives";
import { useAppData } from "@/lib/client/data-context";
import { markOnDate, weekDays } from "@/lib/classroom";
import { parseISODate } from "@/lib/date";
import type { AppData, AttendanceMark, StudentRecord } from "@/lib/db/types";

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Đường dẫn" className="mb-2 flex flex-wrap items-center gap-1.5 text-[15px] text-ink-600">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
          {it.href ? (
            <Link href={it.href} className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline">
              {it.label}
            </Link>
          ) : (
            <span aria-current="page">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-[18px] flex flex-wrap items-end justify-between gap-4 max-md:items-start">
      <div className="min-w-0">
        <h1 className="font-display text-h1 font-extrabold text-ink-900">{title}</h1>
        {sub && <p className="mt-1 text-content text-ink-600">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Đang tải…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-3 rounded-2xl bg-surface p-5 shadow-card">
            <span className="h-5 w-2/5 animate-pulse rounded-full bg-surface-muted" />
            <span className="h-8 w-1/3 animate-pulse rounded-full bg-surface-muted" />
            <span className="h-12 animate-pulse rounded-lg bg-surface-muted" />
            <span className="h-2.5 animate-pulse rounded-full bg-surface-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Dùng khi dữ liệu chưa sẵn sàng: đang tải hoặc lỗi đọc dữ liệu. Trả null nếu đã sẵn sàng. */
export function useDataGate(): ReactNode | null {
  const { state, reload } = useAppData();
  if (state.status === "loading") return <LoadingBlock label="Đang tải dữ liệu lớp…" />;
  if (state.status === "error") {
    return (
      <section role="alert" className="rounded-2xl bg-danger-50 p-4 text-content text-ink-900">
        <p className="flex items-center gap-2 font-semibold">
          <CircleAlert className="size-5 text-danger-700" aria-hidden /> Không đọc được dữ liệu trên máy này.
        </p>
        <p className="mt-1 text-ink-700">Cô thử tải lại trang, hoặc khôi phục từ file sao lưu. Nếu đang mở ở chế độ ẩn danh, trình duyệt có thể đang chặn lưu dữ liệu.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => reload()}>Thử lại</Button>
          <ButtonLink href="/cai-dat#du-lieu" variant="outline">
            Khôi phục
          </ButtonLink>
        </div>
      </section>
    );
  }
  return null;
}

export function NotFoundBlock({ title, hint, backHref, backLabel }: { title: string; hint: string; backHref: string; backLabel: string }) {
  return (
    <Card className="mx-auto mt-6 flex max-w-[520px] flex-col items-center gap-3 p-8 text-center">
      <SearchX className="size-10 text-ink-500" aria-hidden />
      <h1 className="text-h2 font-bold text-ink-900">{title}</h1>
      <p className="text-content text-ink-600">{hint}</p>
      <ButtonLink href={backHref}>{backLabel}</ButtonLink>
    </Card>
  );
}

const SHORT_STATE: Record<string, { cls: string; text: string; word: string }> = {
  C: { cls: "wd-C", text: "✓", word: "có mặt" },
  P: { cls: "wd-P", text: "P", word: "vắng có phép" },
  K: { cls: "wd-K", text: "K", word: "vắng không phép" },
  M: { cls: "wd-M", text: "M", word: "đi muộn" },
};

export function stateWord(mark: "C" | AttendanceMark | null): string {
  return mark ? SHORT_STATE[mark].word : "chưa điểm danh";
}

const DAY_NAMES = ["T2", "T3", "T4", "T5", "T6"];

/** 5 ô T2–T6 của tuần chứa `todayISO`. Ô ngày chưa tới hoặc chưa điểm danh hiện "–". */
export function WeekCells({ data, student, todayISO }: { data: Pick<AppData, "attendance">; student: StudentRecord; todayISO: string }) {
  const days = weekDays(todayISO);
  const marks = days.map((d) => (d > todayISO ? null : markOnDate(data, student, student.classId, d)));
  const label = `Tuần này: ${days.map((_, i) => `${DAY_NAMES[i]} ${days[i] > todayISO ? "chưa tới" : stateWord(marks[i])}`).join(", ")}`;
  return (
    <span className="week" role="img" aria-label={label}>
      {days.map((d, i) => {
        const m = marks[i];
        const s = m ? SHORT_STATE[m] : null;
        return (
          <span key={d} className={`wd ${s ? s.cls : "wd-future"} ${d === todayISO ? "wd-today" : ""}`}>
            {s ? s.text : "–"}
          </span>
        );
      })}
    </span>
  );
}

export function AttendanceLegend() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[15px] text-ink-700" aria-label="Chú thích điểm danh">
      {(["C", "P", "K", "M"] as const).map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className={`wd ${SHORT_STATE[k].cls}`}>{SHORT_STATE[k].text}</span> {k === "C" ? "Có mặt" : k === "P" ? "Vắng có phép" : k === "K" ? "Vắng không phép" : "Đi muộn (tính có mặt)"}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="wd wd-future">–</span> Chưa tới / chưa điểm danh
      </span>
    </div>
  );
}

export function StudentAvatar({ student, size = 36 }: { student: StudentRecord; size?: number }) {
  return <Avatar initials={student.givenName.charAt(0).toUpperCase()} seed={student.code} size={size} />;
}

export function fmtDM(iso: string): string {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function fmtDMY(iso: string): string {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
