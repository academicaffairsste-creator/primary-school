"use client";
import { useState } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { Segmented } from "@/components/settings/segmented";
import { useToast } from "@/components/ui/toast";
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { hasCurriculum } from "@/lib/curriculum";
import { subjectName } from "@/lib/subjects";
import { useAppData } from "@/lib/client/data-context";

const GRADES = ["1", "2", "3", "4", "5"] as const;

export function AddClassModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated?: (id: string) => void }) {
  const { state } = useAppData();
  // Khung bên trong chỉ gắn khi mở → mỗi lần mở là một form mới (không cần reset state bằng effect)
  if (!open || state.status !== "ready") return <Modal open={false} onClose={onClose} title="Thêm lớp">{null}</Modal>;
  return <AddClassForm onClose={onClose} onCreated={onCreated} />;
}

function AddClassForm({ onClose, onCreated }: { onClose: () => void; onCreated?: (id: string) => void }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const data = state.data!;
  const year = data.settings?.schoolYear ?? "2026-2027";
  const nextYear = `${Number(year.slice(0, 4)) + 1}-${Number(year.slice(5)) + 1}`;
  const hasHomeroom = data.classes.some((c) => c.role === "homeroom");

  const [name, setName] = useState("");
  const [grade, setGrade] = useState<(typeof GRADES)[number]>("5");
  const [schoolYear, setSchoolYear] = useState(year);
  const [role, setRole] = useState<"homeroom" | "subject">(hasHomeroom ? "subject" : "homeroom");
  const [subjectId, setSubjectId] = useState("khoa-hoc");
  const [room, setRoom] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const n = name.trim().toUpperCase();
    if (!n) return setError("Cô nhập tên lớp, ví dụ 5D.");
    if (n.length > 10) return setError("Tên lớp tối đa 10 ký tự.");
    if (data.classes.some((c) => c.name.toUpperCase() === n && c.schoolYear === schoolYear)) return setError(`Đã có lớp ${n} trong năm học này.`);
    setSaving(true);
    try {
      const rec = await repo.addClass({
        name: n,
        grade: Number(grade),
        schoolYear,
        role,
        subjectId: role === "subject" ? subjectId : undefined,
        room: room.trim() || undefined,
      });
      await reload();
      toast("success", `Đã thêm lớp ${rec.name}. Cô thêm học sinh vào lớp nhé.`);
      onClose();
      onCreated?.(rec.id);
    } catch (e) {
      toast("error", `Chưa thêm được lớp. ${e instanceof Error ? e.message : ""}`.trim());
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Thêm lớp"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving}>
            Thêm lớp
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label="Tên lớp" required error={error}>
          {(a) => <TextInput {...a} value={name} onChange={(e) => (setName(e.target.value), setError(undefined))} placeholder="Ví dụ: 5D" autoComplete="off" error={!!error} data-autofocus />}
        </Field>
        <div className="flex flex-col gap-1.5">
          <span id="cl-grade" className="text-content font-semibold text-ink-900">
            Khối <span className="text-danger-700" aria-hidden>*</span>
          </span>
          <Segmented label="Khối" value={grade} onChange={setGrade} options={GRADES.map((g) => ({ value: g, label: g }))} />
        </div>
        <Field label="Năm học" required>
          {(a) => (
            <SelectInput {...a} value={schoolYear} onChange={(e) => setSchoolYear(e.target.value)}>
              <option value={year}>{year.replace("-", "–")}</option>
              <option value={nextYear}>{nextYear.replace("-", "–")}</option>
            </SelectInput>
          )}
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-content font-semibold text-ink-900">Vai trò của cô ở lớp này</span>
          <Segmented
            label="Vai trò"
            value={role}
            onChange={setRole}
            options={[
              ...(hasHomeroom ? [] : [{ value: "homeroom" as const, label: "Chủ nhiệm" }]),
              { value: "subject" as const, label: "Dạy môn" },
            ]}
          />
          {hasHomeroom && <p className="text-content text-ink-600">Cô đã là giáo viên chủ nhiệm một lớp nên lớp mới ghi là lớp dạy môn.</p>}
        </div>
        {role === "subject" && (
          <Field label="Môn dạy" hint={hasCurriculum(subjectId) ? undefined : `Chưa có dữ liệu chương trình ${subjectName(subjectId)} 5 nên tiến độ sẽ để trống.`}>
            {(a) => (
              <SelectInput {...a} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {ACTIVE_ASSESSMENT_CONFIG.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
        )}
        <Field label="Phòng học" hint="Không bắt buộc.">
          {(a) => <TextInput {...a} value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Ví dụ: Phòng 205" />}
        </Field>
        <button type="submit" className="sr-only" tabIndex={-1}>
          Thêm lớp
        </button>
      </form>
    </Modal>
  );
}
