"use client";
/** Hộp thoại thêm/sửa nhanh người liên hệ của một em (ghi vào StudentRecord.guardian). */
import { ShieldCheck } from "lucide-react";
import { useRef, useState } from "react";
import { CheckBox, Field, SelectInput, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { fullNameOf, type Guardian, type StudentRecord } from "@/lib/db/types";
import { GUARDIAN_RELATIONS, buildGuardian } from "@/lib/parents";
import { MASKED_INPUT_NOTE, focusFirstInvalid } from "./bits";

/** Gắn khi mở: mỗi lần mở là một form mới. */
export function GuardianModal({ student, onClose }: { student: StudentRecord | null; onClose: () => void }) {
  if (!student) return <Modal open={false} onClose={onClose} title="Người liên hệ">{null}</Modal>;
  return <GuardianForm key={student.id} student={student} onClose={onClose} />;
}

function GuardianForm({ student, onClose }: { student: StudentRecord; onClose: () => void }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const masked = useMaskResults();
  const g = student.guardian;
  const [name, setName] = useState(g?.name ?? "");
  const [relation, setRelation] = useState<Guardian["relation"]>(g?.relation ?? "Mẹ");
  const [phone, setPhone] = useState(g?.phone ?? "");
  const [zaloSame, setZaloSame] = useState(!g?.zalo || g.zalo === g.phone);
  const [zalo, setZalo] = useState(g?.zalo ?? "");
  const [errors, setErrors] = useState<{ phone?: string; zalo?: string }>({});
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const save = async () => {
    if (masked || saving) return;
    const r = buildGuardian({ name, relation, phone, zaloSame, zalo });
    if (!r.ok) {
      setErrors(r.errors);
      focusFirstInvalid(formRef);
      return;
    }
    setSaving(true);
    try {
      await repo.updateStudent(student.id, { guardian: r.guardian });
      await reload();
      onClose();
      toast("success", `Đã lưu người liên hệ của ${fullNameOf(student)}.`, {
        action: {
          label: "Hoàn tác",
          onClick: () =>
            void repo
              .updateStudent(student.id, { guardian: g })
              .then(reload)
              .then(() => toast("success", "Đã hoàn tác."))
              .catch(() => toast("error", "Chưa hoàn tác được.")),
        },
      });
    } catch {
      setSaving(false);
      toast("error", "Chưa lưu được. Thông tin vẫn còn trong ô nhập, cô/thầy bấm Lưu lại nhé.");
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Người liên hệ của ${fullNameOf(student)}`}
      width={560}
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
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="grid gap-x-4 gap-y-3.5 md:grid-cols-[minmax(0,1fr)_130px]">
            <Field label="Họ tên phụ huynh">{(a) => <TextInput {...a} data-autofocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ví dụ: Nguyễn Thị Lan" />}</Field>
            <Field label="Quan hệ">
              {(a) => (
                <SelectInput {...a} value={relation} onChange={(e) => setRelation(e.target.value as Guardian["relation"])}>
                  {GUARDIAN_RELATIONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </SelectInput>
              )}
            </Field>
          </div>
          <Field label="Số điện thoại" error={errors.phone}>
            {(a) => (
              <TextInput {...a} type="tel" inputMode="tel" autoComplete="off" value={phone} onChange={(e) => (setPhone(e.target.value), setErrors({ ...errors, phone: undefined }))} maxLength={20} placeholder="10 số" error={!!errors.phone} />
            )}
          </Field>
          <CheckBox label="Số Zalo giống số điện thoại" checked={zaloSame} onChange={(e) => setZaloSame(e.target.checked)} />
          {!zaloSame && (
            <Field label="Số Zalo" error={errors.zalo}>
              {(a) => (
                <TextInput {...a} type="tel" inputMode="tel" autoComplete="off" value={zalo} onChange={(e) => (setZalo(e.target.value), setErrors({ ...errors, zalo: undefined }))} maxLength={20} placeholder="10 số" error={!!errors.zalo} />
              )}
            </Field>
          )}
          <p className="flex items-start gap-1.5 text-content text-ink-600">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden /> Số chỉ lưu trên máy này, không gửi đi đâu.
          </p>
          <button type="submit" className="sr-only" tabIndex={-1}>
            Lưu
          </button>
        </form>
      )}
    </Modal>
  );
}
