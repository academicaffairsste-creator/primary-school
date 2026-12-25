"use client";
/** Hộp thoại "Giao cho lớp": chọn lớp, hạn nộp (tuỳ chọn); lưu xong thì mở trang thống kê của lần giao. Dùng cho bài trắc nghiệm và đề thi thử. */
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { activeStudents } from "@/lib/classroom";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { toISODate } from "@/lib/date";
import type { AppData } from "@/lib/db/types";
import { buildQuizAssignment, validateGiveForm, type QuizSource } from "@/lib/quiz";
import { makeId } from "@/lib/resources";

export function GiveModal({ source, onClose }: { source: QuizSource; onClose: () => void }) {
  const { state } = useAppData();
  const now = useNow();
  if (!state.data || !now) return null;
  return <GiveForm source={source} data={state.data} today={toISODate(now)} onClose={onClose} />;
}

function GiveForm({ source, data, today, onClose }: { source: QuizSource; data: AppData; today: string; onClose: () => void }) {
  const toast = useToast();
  const router = useRouter();
  const { repo, reload } = useAppData();
  const [classId, setClassId] = useState(data.classes.length === 1 ? data.classes[0].id : "");
  const [dueDate, setDueDate] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof validateGiveForm>>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e = validateGiveForm({ classId, dueDate }, today);
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    try {
      const now = new Date();
      const a = buildQuizAssignment(source, { classId, dueDate }, now, today, makeId("gb", now));
      await repo.saveQuizAssignment(a);
      await reload();
      toast("success", `Đã giao bài: ${a.title}`);
      router.push(`/bai-tap/giao/${a.id}`);
    } catch {
      toast("error", "Chưa giao được bài. Cô/thầy thử lại nhé.");
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Giao cho lớp"
      width={480}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            <Send className="size-[18px]" aria-hidden /> Giao bài
          </Button>
        </>
      }
    >
      <p className="mb-3 text-body text-ink-900">
        <b>{source.title}</b> · {source.questionIds.length} câu{source.durationMinutes ? ` · ${source.durationMinutes} phút` : ""}
      </p>
      {source.practiceOnly && <p className="mb-3 rounded-lg bg-warning-50 px-3 py-2 text-content text-ink-900">Bài chỉ để luyện tập: kết quả hiện tỉ lệ câu đúng, không quy ra điểm kiểm tra.</p>}
      <div className="flex flex-col gap-3">
        <Field label="Lớp" required error={errors.classId}>
          {(p) => (
            <SelectInput {...p} value={classId} onChange={(e) => setClassId(e.target.value)} data-autofocus>
              <option value="">Chọn lớp…</option>
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name} ({activeStudents(data, c.id).length} em)
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label="Hạn nộp (không bắt buộc)" error={errors.dueDate} hint="Để trống nếu không đặt hạn. Hạn chỉ để nhắc, không khoá làm bài.">
          {(p) => <TextInput {...p} type="date" min={today} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
        </Field>
      </div>
    </Modal>
  );
}
