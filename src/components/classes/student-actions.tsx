"use client";
/** Các thao tác trên một học sinh dùng chung cho Danh sách và Hồ sơ: Sửa, Gắn cờ, Chuyển đi, Hoàn tác chuyển đi, Xoá. */
import { Flag, LogOut, Pencil, Trash2, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { MenuItem } from "@/components/ui/menu";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { isLeft } from "@/lib/classroom";
import { fullNameOf, type StudentRecord } from "@/lib/db/types";
import { StudentFormModal } from "./student-form-modal";
import { DeleteStudentModal, TransferModal } from "./transfer-modals";

export function useStudentActions(classId: string, todayISO: string, opts?: { onDeleted?: () => void }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const [form, setForm] = useState<{ open: boolean; student?: StudentRecord }>({ open: false });
  const [transfer, setTransfer] = useState<StudentRecord | null>(null);
  const [del, setDel] = useState<StudentRecord | null>(null);

  const toggleFlag = async (s: StudentRecord) => {
    const next = !s.flagged;
    try {
      await repo.updateStudent(s.id, { flagged: next });
      await reload();
      toast("success", next ? `Đã gắn cờ “Cần quan tâm” cho ${fullNameOf(s)}.` : `Đã bỏ cờ “Cần quan tâm” của ${fullNameOf(s)}.`, {
        action: {
          label: "Hoàn tác",
          onClick: async () => {
            await repo.updateStudent(s.id, { flagged: s.flagged });
            await reload();
          },
        },
      });
    } catch {
      toast("error", "Chưa lưu được. Cô thử lại nhé.");
    }
  };

  const saveTags = async (id: string, tags: string[]) => {
    try {
      await repo.updateStudent(id, { tags });
      await reload();
    } catch {
      toast("error", "Chưa lưu được thẻ. Cô thử lại nhé.");
    }
  };

  const undoTransfer = async (s: StudentRecord) => {
    try {
      await repo.undoTransferOut(s.id);
      await reload();
      toast("success", `Đã đưa ${fullNameOf(s)} trở lại danh sách đang học.`);
    } catch {
      toast("error", "Chưa hoàn tác được. Cô thử lại nhé.");
    }
  };

  /** Mục menu của một học sinh (không gồm "Mở hồ sơ" — trang gọi tự thêm nếu cần). */
  const menuItems = (s: StudentRecord): MenuItem[] => {
    const left = isLeft(s);
    return [
      ...(left
        ? [{ key: "undo", label: "Hoàn tác chuyển đi", icon: <Undo2 />, onSelect: () => void undoTransfer(s) }]
        : [
            { key: "edit", label: "Sửa thông tin", icon: <Pencil />, onSelect: () => setForm({ open: true, student: s }) },
            { key: "flag", label: s.flagged ? "Bỏ cờ cần quan tâm" : "Gắn cờ cần quan tâm", icon: <Flag />, onSelect: () => void toggleFlag(s) },
            { key: "transfer", label: "Chuyển đi…", icon: <LogOut />, onSelect: () => setTransfer(s) },
          ]),
      { key: "delete", label: "Xoá (chỉ khi nhập nhầm)", icon: <Trash2 />, danger: true, separatorBefore: true, onSelect: () => setDel(s), hint: "Em chuyển trường thì dùng “Chuyển đi” để giữ hồ sơ." },
    ];
  };

  const node: ReactNode = (
    <>
      <StudentFormModal open={form.open} onClose={() => setForm({ open: false })} classId={classId} student={form.student} todayISO={todayISO} />
      <TransferModal open={!!transfer} onClose={() => setTransfer(null)} student={transfer} todayISO={todayISO} />
      <DeleteStudentModal
        open={!!del}
        onClose={() => setDel(null)}
        onDeleted={opts?.onDeleted}
        student={del}
        onTransferInstead={(s) => setTransfer(s)}
      />
    </>
  );

  return {
    openAdd: () => setForm({ open: true }),
    openEdit: (s: StudentRecord) => setForm({ open: true, student: s }),
    openTransfer: (s: StudentRecord) => setTransfer(s),
    toggleFlag,
    saveTags,
    undoTransfer,
    menuItems,
    node,
  };
}
