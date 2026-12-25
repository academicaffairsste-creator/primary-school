"use client";
/** Hộp thoại ghi / sửa một lần trao đổi với phụ huynh. */
import { useRef, useState } from "react";
import { Segmented } from "@/components/settings/segmented";
import { CheckBox, Field, SelectInput, TextArea, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { activeStudents } from "@/lib/classroom";
import { fullNameOf, type ParentContactMethod, type ParentContactRecord } from "@/lib/db/types";
import { CONTACT_METHODS, MAX_CONTACT_LENGTH, buildContact, type ContactErrors } from "@/lib/parents";
import { MASKED_INPUT_NOTE, focusFirstInvalid } from "./bits";

export interface ContactFormTarget {
  /** Sửa bản này; thiếu = ghi mới */
  contact?: ParentContactRecord;
  studentId?: string;
  method?: ParentContactMethod;
}

export function ContactFormModal({ target, classId, todayISO, onClose }: { target: ContactFormTarget | null; classId: string; todayISO: string; onClose: () => void }) {
  if (!target) return <Modal open={false} onClose={onClose} title="Ghi lại trao đổi">{null}</Modal>;
  return <ContactForm target={target} classId={classId} todayISO={todayISO} onClose={onClose} />;
}

function ContactForm({ target, classId, todayISO, onClose }: { target: ContactFormTarget; classId: string; todayISO: string; onClose: () => void }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const masked = useMaskResults();
  const data = state.data!;
  const old = target.contact;
  const [studentId, setStudentId] = useState(old?.studentId ?? target.studentId ?? "");
  const [date, setDate] = useState(old?.date ?? todayISO);
  const [method, setMethod] = useState<ParentContactMethod>(old?.method ?? target.method ?? "call");
  const [text, setText] = useState(old?.text ?? "");
  const [follow, setFollow] = useState(!!old?.followUp);
  const [dueDate, setDueDate] = useState(old?.followUp?.dueDate ?? "");
  const [done, setDone] = useState(!!old?.followUp?.doneAt);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Em đang học; sửa bản của em đã chuyển đi thì vẫn có em đó trong danh sách
  const roster = activeStudents(data, classId);
  const current = data.students.find((s) => s.id === studentId);
  const options = current && !roster.some((s) => s.id === current.id) ? [current, ...roster] : roster;

  const save = async () => {
    if (masked || saving) return;
    const r = buildContact({ studentId, date, method, text, needsFollowUp: follow, dueDate, done }, current, todayISO, new Date(), old);
    if (!r.ok) {
      setErrors(r.errors);
      focusFirstInvalid(formRef);
      return;
    }
    setSaving(true);
    try {
      await repo.saveParentContact(r.contact);
      await reload();
      onClose();
      toast("success", old ? "Đã sửa lần trao đổi." : "Đã ghi vào Sổ liên lạc.");
    } catch {
      setSaving(false);
      toast("error", "Chưa lưu được. Nội dung vẫn còn trong ô nhập, cô/thầy bấm Lưu lại nhé.");
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={old ? "Sửa lần trao đổi" : "Ghi lại trao đổi"}
      width={600}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => void save()} disabled={masked || saving}>
            {saving ? "Đang lưu…" : "Lưu"}
          </Button>
        </>
      }
    >
      {masked ? (
        <p className="py-4">{MASKED_INPUT_NOTE}</p>
      ) : (
        <form
          ref={formRef}
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="grid gap-x-4 gap-y-3.5 md:grid-cols-[minmax(0,1fr)_190px]">
            <Field label="Học sinh" required error={errors.studentId}>
              {(a) => (
                <SelectInput {...a} data-autofocus={studentId ? undefined : true} value={studentId} onChange={(e) => (setStudentId(e.target.value), setErrors({ ...errors, studentId: undefined }))}>
                  <option value="">Chọn học sinh…</option>
                  {options.map((s) => (
                    <option key={s.id} value={s.id}>
                      {fullNameOf(s)}
                      {s.leftAt ? " (đã chuyển đi)" : ""}
                    </option>
                  ))}
                </SelectInput>
              )}
            </Field>
            <Field label="Ngày trao đổi" required error={errors.date}>
              {(a) => <TextInput {...a} type="date" max={todayISO} value={date} onChange={(e) => (setDate(e.target.value), setErrors({ ...errors, date: undefined }))} error={!!errors.date} />}
            </Field>
          </div>
          <div>
            <p className="mb-1.5 text-content font-semibold text-ink-900">Hình thức</p>
            <Segmented label="Hình thức trao đổi" value={method} options={CONTACT_METHODS.map((m) => ({ value: m.id, label: m.label }))} onChange={setMethod} />
          </div>
          <Field label="Nội dung trao đổi" required error={errors.text}>
            {(a) => (
              <TextArea
                {...a}
                data-autofocus={studentId ? true : undefined}
                rows={4}
                maxLength={MAX_CONTACT_LENGTH}
                value={text}
                onChange={(e) => (setText(e.target.value), setErrors({ ...errors, text: undefined }))}
                placeholder="Ví dụ: Hỏi thăm em nghỉ ốm, gia đình báo mai em đi học lại."
              />
            )}
          </Field>
          <div>
            <CheckBox label="Cần theo dõi" hint="Việc này hiện ở Trang chủ cho tới khi đánh dấu đã xong." checked={follow} onChange={(e) => setFollow(e.target.checked)} />
            {follow && (
              <div className="ml-[30px] flex flex-col gap-2">
                <Field label="Ngày hẹn (không bắt buộc)" error={errors.dueDate}>
                  {(a) => <TextInput {...a} type="date" min={date || undefined} value={dueDate} onChange={(e) => (setDueDate(e.target.value), setErrors({ ...errors, dueDate: undefined }))} error={!!errors.dueDate} className="max-w-[220px]" />}
                </Field>
                {old && <CheckBox label="Đã xong" checked={done} onChange={(e) => setDone(e.target.checked)} />}
              </div>
            )}
          </div>
          <p className="text-content text-ink-600">Chỉ giáo viên thấy, không in vào Sổ chủ nhiệm. Sprout không gửi tin và không đọc tin Zalo.</p>
          <button type="submit" className="sr-only" tabIndex={-1}>
            Lưu
          </button>
        </form>
      )}
    </Modal>
  );
}
