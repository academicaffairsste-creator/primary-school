"use client";
/** Hộp thoại Chuyển trường (chuyển đi, giữ hồ sơ) và Xoá (chỉ khi nhập nhầm). */
import { Archive, LogOut, Trash2, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Field, TextArea, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { checkTransferDate, classSize } from "@/lib/classroom";
import { fullNameOf, type StudentRecord } from "@/lib/db/types";
import { fmtDMY, StudentAvatar } from "./bits";

export function TransferModal({ open, onClose, student, todayISO }: { open: boolean; onClose: () => void; student: StudentRecord | null; todayISO: string }) {
  if (!open || !student) return <Modal open={false} onClose={onClose} title="Chuyển trường">{null}</Modal>;
  return <TransferForm onClose={onClose} student={student} todayISO={todayISO} />;
}

function TransferForm({ onClose, student, todayISO }: { onClose: () => void; student: StudentRecord; todayISO: string }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const data = state.data!;
  const [date, setDate] = useState(todayISO);
  const [toSchool, setToSchool] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const cls = data.classes.find((c) => c.id === student.classId);
  const size = classSize(data, student.classId);
  const name = fullNameOf(student);

  const submit = async () => {
    const check = checkTransferDate(student, date, todayISO);
    if (!check.ok) return setError(check.message);
    setSaving(true);
    try {
      await repo.transferOutStudent(student.id, { date, toSchool, note });
      await reload();
      toast("success", `Đã chuyển đi ${name} từ ${fmtDMY(date)}. Lớp ${cls?.name} còn ${size.count - 1}/${size.max} em; hồ sơ vẫn giữ.`, {
        action: {
          label: "Hoàn tác",
          onClick: async () => {
            try {
              await repo.undoTransferOut(student.id);
              await reload();
              toast("info", `Đã đưa ${name} trở lại danh sách đang học.`);
            } catch {
              toast("error", "Chưa hoàn tác được. Cô thử lại nhé.");
            }
          },
        },
      });
      onClose();
    } catch (e) {
      toast("error", `Chưa lưu được. Thông tin vẫn còn trong ô nhập, cô bấm lại nhé. ${e instanceof Error ? e.message : ""}`.trim());
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Chuyển trường"
      width={520}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving}>
            <LogOut className="size-[18px]" aria-hidden /> Xác nhận chuyển đi
          </Button>
        </>
      }
    >
      <div className="mb-4 flex items-center gap-3 rounded-lg bg-surface-alt p-3">
        <StudentAvatar student={student} size={40} />
        <div>
          <p className="font-semibold text-ink-900">{name}</p>
          <p className="text-content text-ink-600">
            Lớp {cls?.name} · Mã HS {student.code}
            {student.joinedAt ? ` · Vào lớp ${fmtDMY(student.joinedAt)}` : ""}
          </p>
        </div>
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ngày chuyển đi" required hint="Từ ngày này em không còn trong điểm danh." error={error}>
            {(a) => <TextInput {...a} type="date" value={date} max={todayISO} onChange={(e) => (setDate(e.target.value), setError(undefined))} error={!!error} data-autofocus />}
          </Field>
          <Field label="Trường chuyển đến" hint="Không bắt buộc.">
            {(a) => <TextInput {...a} value={toSchool} onChange={(e) => setToSchool(e.target.value)} />}
          </Field>
        </div>
        <Field label="Ghi chú" hint="Không bắt buộc. Ví dụ: gia đình chuyển nơi ở.">
          {(a) => <TextArea {...a} value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        <div className="flex gap-3 rounded-lg bg-brand-50 p-3 text-content text-ink-900">
          <Archive className="mt-0.5 size-5 shrink-0 text-brand-700" aria-hidden />
          <div>
            <p className="font-semibold">Hồ sơ của em được giữ lại</p>
            <ul className="mt-1 list-disc pl-5 text-ink-700">
              <li>Điểm danh, nhận xét trước ngày chuyển giữ nguyên.</li>
              <li>
                Em ẩn khỏi danh sách đang học; sĩ số {cls?.name} còn <b>{size.count - 1}/{size.max}</b>.
              </li>
              <li>Xem lại trong bộ lọc “Đã chuyển đi”. Nhập nhầm thì bấm “Hoàn tác chuyển đi”.</li>
            </ul>
          </div>
        </div>
        <button type="submit" className="sr-only" tabIndex={-1}>
          Xác nhận chuyển đi
        </button>
      </form>
    </Modal>
  );
}

export function DeleteStudentModal({ open, onClose, student, onTransferInstead, onDeleted }: { open: boolean; onClose: () => void; student: StudentRecord | null; onTransferInstead: (s: StudentRecord) => void; onDeleted?: () => void }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  if (!open || !student) return <Modal open={false} onClose={onClose} title="Xoá học sinh">{null}</Modal>;
  const name = fullNameOf(student);

  const del = async () => {
    setSaving(true);
    try {
      const snapshot = await repo.deleteStudent(student.id);
      await reload();
      onClose();
      onDeleted?.();
      toast("warning", `Đã xoá ${name}. Còn 10 giây để hoàn tác.`, {
        duration: 10000,
        action: {
          label: "Hoàn tác",
          onClick: async () => {
            try {
              await repo.restoreStudent(snapshot);
              await reload();
              toast("success", `Đã khôi phục ${name}.`);
            } catch {
              toast("error", "Chưa khôi phục được. Cô thử lại nhé.");
            }
          },
        },
      });
    } catch (e) {
      toast("error", `Chưa xoá được. ${e instanceof Error ? e.message : ""}`.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      role="alertdialog"
      onClose={onClose}
      title={`Xoá học sinh ${name}?`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} data-autofocus>
            Huỷ
          </Button>
          <Button variant="danger" onClick={del} disabled={saving}>
            <Trash2 className="size-[18px]" aria-hidden /> Xoá học sinh
          </Button>
        </>
      }
    >
      <p className="text-content text-ink-900">
        Chỉ dùng khi <b>nhập nhầm</b>. Điểm danh và nhận xét của em này cũng bị xoá khỏi máy. Cô vẫn hoàn tác được trong 10 giây.
      </p>
      <div className="mt-3 flex gap-3 rounded-lg bg-brand-150 p-3 text-content text-ink-900">
        <Lightbulb className="mt-0.5 size-5 shrink-0 text-brand-700" aria-hidden />
        <div>
          <p>
            Em chuyển trường? Dùng <b>Chuyển đi</b> để giữ hồ sơ.
          </p>
          <Button
            variant="soft"
            className="mt-2"
            onClick={() => {
              onClose();
              onTransferInstead(student);
            }}
          >
            <LogOut className="size-4" aria-hidden /> Chuyển đi thay vì xoá
          </Button>
        </div>
      </div>
    </Modal>
  );
}
