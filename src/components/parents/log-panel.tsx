"use client";
/** Tab Sổ liên lạc: các lần trao đổi giáo viên tự ghi, mới nhất trước. Không đếm số lần theo từng em (QĐ 16). */
import { CircleCheck, EllipsisVertical, EyeOff, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { fmtDMY } from "@/components/classes/bits";
import { FilterChip } from "@/components/lesson-plans/bits";
import { ActionMenu, type MenuItem } from "@/components/ui/menu";
import { Button, Card, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { isLeft, studentsOfClass } from "@/lib/classroom";
import { fullNameOf, type AppData, type ClassRecord, type ParentContactRecord } from "@/lib/db/types";
import { contactMethodLabel, filterContacts, needsFollowUp, withFollowUpDone } from "@/lib/parents";
import type { ContactFormTarget } from "./contact-form-modal";
import { FollowUpChip } from "./bits";

/** Mục menu biến mất ngay khi chọn: trả focus về nút "…" trước, để đóng hộp thoại xong còn quay lại đúng dòng. */
const focusMenuTrigger = () => document.activeElement?.closest(".menu-wrap")?.querySelector<HTMLElement>("button")?.focus();

export function LogPanel({
  data,
  cls,
  todayISO,
  studentId,
  followUpOnly,
  onStudent,
  onFollowUpOnly,
  onForm,
}: {
  data: AppData;
  cls: ClassRecord;
  todayISO: string;
  /** "" = tất cả */
  studentId: string;
  followUpOnly: boolean;
  onStudent: (id: string) => void;
  onFollowUpOnly: (on: boolean) => void;
  onForm: (t: ContactFormTarget) => void;
}) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const masked = useMaskResults();
  const students = studentsOfClass(data, cls.id);
  const active = students.filter((s) => !isLeft(s));
  const left = students.filter(isLeft);
  const byId = new Map(students.map((s) => [s.id, s]));
  const list = filterContacts(data.parentContacts, { classId: cls.id, studentId, followUpOnly });
  const anyInClass = data.parentContacts.some((c) => c.classId === cls.id);
  const picked = byId.get(studentId);
  const add = () => onForm({ studentId: picked && !isLeft(picked) ? picked.id : undefined });

  /** Ghi một thay đổi, kèm Hoàn tác về bản trước. */
  const apply = async (action: () => Promise<unknown>, before: ParentContactRecord, message: string, fail: string) => {
    try {
      await action();
      await reload();
      toast("success", message, {
        action: {
          label: "Hoàn tác",
          onClick: () =>
            void repo
              .saveParentContact(before)
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác."))
              .catch(() => toast("error", "Chưa hoàn tác được.")),
        },
      });
    } catch {
      toast("error", fail);
    }
  };
  const setDone = (c: ParentContactRecord, done: boolean) =>
    apply(() => repo.saveParentContact(withFollowUpDone(c, done, todayISO, new Date())), c, done ? "Đã đánh dấu xong." : "Đã mở lại việc cần theo dõi.", "Chưa lưu được. Cô/thầy thử lại nhé.");
  const remove = (c: ParentContactRecord) => apply(() => repo.deleteParentContact(c.id), c, "Đã xoá lần trao đổi.", "Chưa xoá được. Cô/thầy thử lại nhé.");

  const menu = (c: ParentContactRecord): MenuItem[] => [
    { key: "edit", label: "Sửa", icon: <Pencil />, onSelect: () => (focusMenuTrigger(), onForm({ contact: c })) },
    ...(c.followUp?.doneAt ? [{ key: "reopen", label: "Mở lại theo dõi", icon: <RotateCcw />, onSelect: () => void setDone(c, false) }] : []),
    { key: "del", label: "Xoá", icon: <Trash2 />, danger: true, onSelect: () => void remove(c) },
  ];

  if (masked) {
    // Đang che: ẩn cả sổ. Chỉ riêng tên em, số dòng hay kết quả lọc "Cần theo dõi" cũng đã làm lộ chuyện riêng.
    return (
      <Card className="flex flex-col items-center gap-2 px-4 py-10 text-center">
        <EyeOff className="size-8 text-ink-500" aria-hidden />
        <h2 className="text-h3 font-bold text-ink-900">Sổ liên lạc đang được che</h2>
        <p className="text-content text-ink-600">Tắt “Che kết quả” khi không còn chiếu màn hình để xem và ghi tiếp.</p>
      </Card>
    );
  }

  return (
    <Card aria-label={`Sổ liên lạc lớp ${cls.name}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <label className="min-w-0 max-sm:w-full">
          <span className="sr-only">Lọc theo học sinh</span>
          <select value={studentId} onChange={(e) => onStudent(e.target.value)} className="min-h-11 w-full max-w-full rounded-full border border-ink-300 bg-surface px-4 text-content text-ink-900 outline-none focus-visible:border-brand-600 sm:w-[260px]">
            <option value="">Tất cả học sinh</option>
            {active.map((s) => (
              <option key={s.id} value={s.id}>
                {fullNameOf(s)}
              </option>
            ))}
            {left.length > 0 && (
              <optgroup label="Đã chuyển đi">
                {left.map((s) => (
                  <option key={s.id} value={s.id}>
                    {fullNameOf(s)}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
        <FilterChip pressed={followUpOnly} onClick={() => onFollowUpOnly(!followUpOnly)}>
          Cần theo dõi
        </FilterChip>
        <Button onClick={add} disabled={active.length === 0} className="sm:ml-auto">
          <Plus className="size-[18px]" aria-hidden /> Ghi lại trao đổi
        </Button>
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
          <h2 className="text-h3 font-bold text-ink-900">
            {!anyInClass ? "Sổ liên lạc còn trống." : followUpOnly ? "Không có việc nào cần theo dõi." : "Chưa ghi lần trao đổi nào với phụ huynh em này."}
          </h2>
          <p className="max-w-[460px] text-content text-ink-600">Sau khi gọi điện, nhắn Zalo hoặc gặp phụ huynh, cô/thầy ghi lại vài dòng để lần sau xem lại. Chỉ ghi khi cần.</p>
        </div>
      ) : (
        <ul>
          {list.map((c, i) => {
            const st = byId.get(c.studentId);
            return (
              <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 border-b border-line-100 py-3.5 last:border-b-0 md:grid-cols-[96px_minmax(0,1fr)_auto]">
                <time dateTime={c.date} className="tabular text-content font-semibold text-ink-700 max-md:col-span-2">
                  {fmtDMY(c.date)}
                </time>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {st && (
                      <Link href={`/lop/${st.classId}/hoc-sinh/${st.id}`} title="Mở hồ sơ học sinh" className="-my-2.5 inline-flex min-h-11 items-center text-body font-semibold break-words text-ink-900 hover:underline">
                        {fullNameOf(st)}
                      </Link>
                    )}
                    <Chip className="text-[15px] leading-5 bg-surface-muted text-ink-700">{contactMethodLabel(c.method)}</Chip>
                    {st?.leftAt && <Chip className="text-[15px] leading-5 bg-surface-muted text-ink-600">Đã chuyển đi</Chip>}
                    <FollowUpChip contact={c} todayISO={todayISO} />
                  </div>
                  <p className="mt-1 text-content break-words whitespace-pre-wrap text-ink-900">
                    {c.text}
                  </p>
                  {needsFollowUp(c) && (
                    <Button variant="soft" onClick={() => void setDone(c, true)} className="mt-2 px-4">
                      <CircleCheck className="size-[18px]" aria-hidden /> Đánh dấu đã xong
                    </Button>
                  )}
                </div>
                <ActionMenu
                  up={i >= list.length - 2 && list.length > 3}
                  trigger={<EllipsisVertical className="size-5" aria-hidden />}
                  triggerLabel={`Thao tác với lần trao đổi ngày ${fmtDMY(c.date)}${st ? `, em ${fullNameOf(st)}` : ""}`}
                  triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
                  width={210}
                  items={menu(c)}
                />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
