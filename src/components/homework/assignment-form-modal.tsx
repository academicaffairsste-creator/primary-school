"use client";
/** Hộp thoại tạo/sửa bài tập: tên, lớp, môn, hạn thu, gắn giáo án và học liệu. Học sinh không làm bài trên app. */
import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { HOMEWORK_LIMITS } from "@/config/homework";
import { buildAssignment, defaultDueDate, formFromAssignment, subjectOptionsForClass, validateAssignmentForm, type AssignmentErrors, type AssignmentForm } from "@/lib/assignments";
import type { AppData, AssignmentRecord, AssignmentStatus } from "@/lib/db/types";
import { makeId, resourcesForSubject } from "@/lib/resources";
import { subjectName } from "@/lib/subjects";

export interface AssignmentPrefill {
  planId?: string;
  resourceId?: string;
}

function initialForm(data: AppData, today: string, prefill: AssignmentPrefill, editing: AssignmentRecord | null): AssignmentForm {
  if (editing) return formFromAssignment(editing);
  const plan = prefill.planId ? data.lessonPlans.find((p) => p.id === prefill.planId) : undefined;
  const resource = prefill.resourceId ? data.resources.find((r) => r.id === prefill.resourceId) : undefined;
  const homeroom = data.classes.find((c) => c.id === data.teacher?.homeroomClassId) ?? data.classes[0];
  const classId = plan?.classId ?? homeroom?.id ?? "";
  const cls = data.classes.find((c) => c.id === classId);
  const options = subjectOptionsForClass(cls);
  const wantSubject = plan?.subjectId ?? resource?.subjectId ?? "";
  const subjectId = options.some((s) => s.id === wantSubject) ? wantSubject : (options[0]?.id ?? "");
  // Phiếu đính kèm: học liệu được chọn, hoặc phiếu bài tập đầu tiên đã gắn vào giáo án
  const attached = plan ? data.resources.filter((r) => plan.resourceIds?.includes(r.id)) : [];
  const worksheet = resource ?? attached.find((r) => r.kind === "worksheet") ?? attached[0];
  return {
    title: plan ? plan.title : (resource?.title ?? ""),
    classId,
    subjectId,
    description: "",
    assignedAt: today,
    dueDate: defaultDueDate(today),
    lessonPlanId: plan?.id ?? "",
    resourceId: worksheet?.id ?? "",
  };
}

export function AssignmentFormModal({
  data,
  today,
  editing,
  prefill,
  onClose,
  onSave,
}: {
  data: AppData;
  today: string;
  editing: AssignmentRecord | null;
  prefill: AssignmentPrefill;
  onClose: () => void;
  onSave: (a: AssignmentRecord) => Promise<void>;
}) {
  const [form, setForm] = useState<AssignmentForm>(() => initialForm(data, today, prefill, editing));
  const [errors, setErrors] = useState<AssignmentErrors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const set = <K extends keyof AssignmentForm>(k: K, v: AssignmentForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const cls = data.classes.find((c) => c.id === form.classId);
  const subjects = subjectOptionsForClass(cls);
  const plans = data.lessonPlans.filter((p) => p.classId === form.classId).sort((a, b) => b.week - a.week || a.title.localeCompare(b.title, "vi"));
  const resources = resourcesForSubject(data.resources, form.subjectId);

  const pickClass = (classId: string) => {
    const next = data.classes.find((c) => c.id === classId);
    const opts = subjectOptionsForClass(next);
    setForm((f) => ({ ...f, classId, subjectId: opts.some((s) => s.id === f.subjectId) ? f.subjectId : (opts[0]?.id ?? ""), lessonPlanId: "" }));
  };

  const pickPlan = (planId: string) => {
    const plan = data.lessonPlans.find((p) => p.id === planId);
    if (!plan) return set("lessonPlanId", "");
    const attached = data.resources.filter((r) => plan.resourceIds?.includes(r.id));
    setForm((f) => ({
      ...f,
      lessonPlanId: plan.id,
      subjectId: subjects.some((s) => s.id === plan.subjectId) ? plan.subjectId : f.subjectId,
      title: f.title.trim() ? f.title : plan.title,
      resourceId: f.resourceId || (attached.find((r) => r.kind === "worksheet") ?? attached[0])?.id || "",
    }));
  };

  const submit = async (status: AssignmentStatus) => {
    const errs = validateAssignmentForm(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setBusy(true);
    setFailure(null);
    try {
      const plan = data.lessonPlans.find((p) => p.id === form.lessonPlanId);
      await onSave(buildAssignment(form, status, new Date(), editing?.id ?? makeId("bt", new Date()), editing ?? undefined, plan?.title));
    } catch (e) {
      setFailure(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const isDraft = !editing || editing.status === "draft";
  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? "Sửa bài tập" : "Tạo bài tập"}
      width={640}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          {isDraft ? (
            <>
              <Button variant="soft" disabled={busy} onClick={() => void submit("draft")}>
                Lưu nháp
              </Button>
              <Button disabled={busy} onClick={() => void submit("assigned")}>
                Đánh dấu đã giao
              </Button>
            </>
          ) : (
            <Button disabled={busy} onClick={() => void submit("assigned")}>
              Lưu thay đổi
            </Button>
          )}
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tên bài tập" required error={errors.title} className="sm:col-span-2">
          {(a) => <TextInput {...a} maxLength={HOMEWORK_LIMITS.title} placeholder="Ví dụ: Phiếu luyện tập diện tích hình thang" value={form.title} error={!!errors.title} onChange={(e) => set("title", e.target.value)} />}
        </Field>
        <Field label="Lớp" required error={errors.classId}>
          {(a) => (
            <SelectInput {...a} value={form.classId} onChange={(e) => pickClass(e.target.value)}>
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label="Môn" required error={errors.subjectId}>
          {(a) => (
            <SelectInput {...a} value={form.subjectId} onChange={(e) => set("subjectId", e.target.value)}>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label="Ngày giao" required error={errors.assignedAt}>
          {(a) => <TextInput {...a} type="date" value={form.assignedAt} error={!!errors.assignedAt} onChange={(e) => set("assignedAt", e.target.value)} />}
        </Field>
        <Field label="Hạn thu" required error={errors.dueDate} hint="Đến hạn, bài tự chuyển sang “Cần chấm”.">
          {(a) => <TextInput {...a} type="date" value={form.dueDate} error={!!errors.dueDate} onChange={(e) => set("dueDate", e.target.value)} />}
        </Field>
        <Field label="Từ giáo án (không bắt buộc)" className="sm:col-span-2">
          {(a) => (
            <SelectInput {...a} value={form.lessonPlanId} onChange={(e) => pickPlan(e.target.value)}>
              <option value="">— Không gắn —</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  Tuần {p.week} · {subjectName(p.subjectId)} · {p.title}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label="Học liệu đính kèm (không bắt buộc)" className="sm:col-span-2" hint="Chọn phiếu từ Thư viện. Học liệu cùng môn hiện trước.">
          {(a) => (
            <SelectInput {...a} value={form.resourceId} onChange={(e) => set("resourceId", e.target.value)}>
              <option value="">— Không đính kèm —</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label="Ghi chú cho bài (không bắt buộc)" error={errors.description} className="sm:col-span-2">
          {(a) => <TextArea {...a} rows={3} maxLength={HOMEWORK_LIMITS.description} placeholder="Ví dụ: làm vào vở bài tập, nộp đầu giờ." value={form.description} onChange={(e) => set("description", e.target.value)} />}
        </Field>
      </div>
      {failure && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-danger-50 p-3 text-content text-danger-700">
          <CircleAlert className="mt-0.5 size-[18px] shrink-0" aria-hidden /> {failure}
        </p>
      )}
    </Modal>
  );
}
