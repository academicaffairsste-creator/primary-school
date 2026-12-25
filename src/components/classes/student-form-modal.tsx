"use client";
/** Hộp thoại Thêm / Sửa học sinh (mockup danh-sach-hs-modal: m-add, m-warn, m-edit). */
import { Plus, ShieldCheck, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { Segmented } from "@/components/settings/segmented";
import { CheckBox, Field, SelectInput, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { classSize, normalizePhone, splitVietnameseName, tagTone, wouldExceed } from "@/lib/classroom";
import { formatDateVN, parseISODate } from "@/lib/date";
import { fullNameOf, type Guardian, type StudentRecord } from "@/lib/db/types";
import type { NewStudentInput } from "@/lib/db/repository";
import Link from "next/link";

const RELATIONS: Guardian["relation"][] = ["Mẹ", "Bố", "Ông", "Bà", "Khác"];
const TAG_CLASS = { positive: "bg-success-50 text-success-700", support: "bg-violet-50 text-violet-700", neutral: "bg-surface-muted text-ink-700" };

/** Gắn khi mở: mỗi lần mở là một form mới, không cần reset state. */
export function StudentFormModal({ open, onClose, classId, student, todayISO }: { open: boolean; onClose: () => void; classId: string; student?: StudentRecord; todayISO: string }) {
  if (!open) return <Modal open={false} onClose={onClose} title="Học sinh">{null}</Modal>;
  return <StudentForm onClose={onClose} classId={classId} student={student} todayISO={todayISO} />;
}

function StudentForm({ onClose, classId, student, todayISO }: { onClose: () => void; classId: string; student?: StudentRecord; todayISO: string }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const data = state.data!;
  const cls = data.classes.find((c) => c.id === classId)!;
  const editing = !!student;

  const [name, setName] = useState(student ? fullNameOf(student) : "");
  const [dob, setDob] = useState(student?.dob ?? "");
  const [gender, setGender] = useState<"nam" | "nu">(student?.gender ?? "nam");
  const [group, setGroup] = useState(String(student?.group ?? 1));
  const [joinMode, setJoinMode] = useState<"start" | "transfer">(student?.transferredIn ? "transfer" : "start");
  const [joinDate, setJoinDate] = useState(student?.joinedAt && student.transferredIn ? student.joinedAt : todayISO);
  const [fromSchool, setFromSchool] = useState(student?.fromSchool ?? "");
  const [gName, setGName] = useState(student?.guardian?.name ?? "");
  const [gRel, setGRel] = useState<Guardian["relation"]>(student?.guardian?.relation ?? "Mẹ");
  const [phone, setPhone] = useState(student?.guardian?.phone ?? "");
  const [zaloSame, setZaloSame] = useState(!student?.guardian?.zalo || student.guardian.zalo === student.guardian.phone);
  const [tags, setTags] = useState<string[]>(student?.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");
  const [flagged, setFlagged] = useState(student?.flagged ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState<"form" | "warn">("form");
  const [saving, setSaving] = useState(false);

  const size = classSize(data, classId);
  const warn = !editing ? wouldExceed(data, classId) : null;
  const nextCode = !editing ? `${cls.name}-${String(Math.max(0, ...data.students.filter((s) => s.classId === classId).map((s) => s.order)) + 1).padStart(3, "0")}` : student!.code;

  const validate = (): NewStudentInput | null => {
    const e: Record<string, string> = {};
    const parts = splitVietnameseName(name);
    if (!parts) e.name = "Cô nhập đủ họ và tên, ví dụ “Nguyễn Minh Khang”.";
    if (dob && dob > todayISO) e.dob = "Ngày sinh chưa tới.";
    if (dob && !e.dob && parseISODate(dob).getFullYear() < 2005) e.dob = "Kiểm tra lại năm sinh.";
    const ph = phone.trim() ? normalizePhone(phone) : "";
    if (ph && !/^\+?\d{9,12}$/.test(ph)) e.phone = "Số điện thoại gồm 9–11 chữ số.";
    if (joinMode === "transfer" && !joinDate) e.joinDate = "Cô chọn ngày em chuyển đến.";
    if (joinMode === "transfer" && joinDate > todayISO) e.joinDate = "Ngày chuyển đến chưa tới.";
    setErrors(e);
    if (Object.keys(e).length || !parts) return null;
    const guardian: Guardian | undefined =
      gName.trim() || ph ? { name: gName.trim(), relation: gRel, phone: ph || undefined, zalo: ph ? (zaloSame ? ph : student?.guardian?.zalo) : undefined } : undefined;
    return {
      ...parts,
      dob: dob || undefined,
      gender,
      group: Number(group),
      tags,
      flagged,
      flagReason: student?.flagReason,
      guardian,
      transferredIn: joinMode === "transfer" ? true : undefined,
      joinedAt: joinMode === "transfer" ? joinDate : student?.transferredIn ? undefined : student?.joinedAt,
      fromSchool: joinMode === "transfer" ? fromSchool.trim() || undefined : undefined,
      isSample: student?.isSample,
    };
  };

  const doSave = async (input: NewStudentInput) => {
    setSaving(true);
    try {
      if (editing) {
        await repo.updateStudent(student!.id, input);
        await reload();
        toast("success", `Đã lưu thông tin của ${fullNameOf(input as StudentRecord)}.`);
      } else {
        const created = await repo.addStudent(classId, input);
        await reload();
        const after = classSize({ ...data, students: [...data.students, created] }, classId);
        toast("success", `Đã thêm ${fullNameOf(created)}${created.transferredIn && created.joinedAt ? ` (chuyển đến ${formatDateVN(parseISODate(created.joinedAt))})` : ""}. Lớp ${cls.name}: ${after.count}/${after.max} em.`, {
          action: {
            label: "Hoàn tác",
            onClick: async () => {
              try {
                await repo.deleteStudent(created.id);
                await reload();
                toast("info", `Đã bỏ ${fullNameOf(created)} khỏi lớp.`);
              } catch {
                toast("error", "Chưa hoàn tác được. Cô thử lại nhé.");
              }
            },
          },
        });
      }
      onClose();
    } catch (e) {
      toast("error", `Chưa lưu được. Thông tin vẫn còn trong ô nhập, cô bấm Lưu lại nhé. ${e instanceof Error ? e.message : ""}`.trim());
      setSaving(false);
    }
  };

  const submit = () => {
    const input = validate();
    if (!input) return;
    if (warn?.exceeds && step === "form") {
      setStep("warn");
      return;
    }
    void doSave(input);
  };

  const addTag = () => {
    const t = tagDraft.trim();
    if (t && !tags.includes(t) && t.length <= 30) setTags([...tags, t]);
    setTagDraft("");
  };

  if (step === "warn" && warn) {
    return (
      <Modal
        open
        role="alertdialog"
        onClose={() => setStep("form")}
        title={`Lớp ${cls.name} sẽ có ${warn.next}/${warn.max} học sinh`}
        footer={
          <>
            <Button variant="outline" onClick={() => setStep("form")} data-autofocus>
              Huỷ
            </Button>
            <Button onClick={() => void doSave(validate()!)} disabled={saving}>
              Vẫn thêm
            </Button>
          </>
        }
      >
        <p className="flex items-start gap-2 text-content text-ink-900">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
          <span>
            Như vậy là vượt sĩ số tối đa đã cài ({warn.max}). Cô vẫn thêm được em <b>{name.trim()}</b>; nên báo nhà trường nếu lớp thực tế đông hơn quy định.
          </span>
        </p>
        <p className="mt-3 text-content text-ink-600">
          Sĩ số tối đa: khoản 3 Điều 16, TT15/2026 — tỉnh có thể quy định thấp hơn. Sửa trong{" "}
          <Link href="/cai-dat#nam-hoc" className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
            Cài đặt
          </Link>
          .
        </p>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      width={640}
      title={editing ? `Sửa thông tin · ${fullNameOf(student!)}` : `Thêm học sinh · Lớp ${cls.name}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={saving}>
            {editing ? "Lưu thay đổi" : "Thêm học sinh"}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-content text-ink-600">
        Mã HS {editing ? "" : "tự sinh: "}
        <b className="tabular text-ink-900">{nextCode}</b>
        {!editing && ` · Lớp đang có ${size.count}/${size.max} em`}
      </p>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        <fieldset className="grid gap-x-4 gap-y-3.5 md:grid-cols-2">
          <legend className="mb-2.5 text-content font-bold text-ink-900">Thông tin học sinh</legend>
          <Field className="md:col-span-2" label="Họ và tên" required error={errors.name}>
            {(a) => <TextInput {...a} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" error={!!errors.name} data-autofocus />}
          </Field>
          <Field label="Ngày sinh" error={errors.dob}>
            {(a) => <TextInput {...a} type="date" value={dob} max={todayISO} onChange={(e) => setDob(e.target.value)} error={!!errors.dob} />}
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-content font-semibold text-ink-900">Giới tính</span>
            <Segmented label="Giới tính" value={gender} onChange={setGender} options={[{ value: "nam", label: "Nam" }, { value: "nu", label: "Nữ" }]} />
          </div>
          <Field label="Tổ">
            {(a) => (
              <SelectInput {...a} value={group} onChange={(e) => setGroup(e.target.value)}>
                {[1, 2, 3, 4].map((g) => (
                  <option key={g} value={g}>
                    Tổ {g}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-content font-semibold text-ink-900">Vào lớp</span>
            <Segmented label="Vào lớp" value={joinMode} onChange={setJoinMode} options={[{ value: "start", label: "Từ đầu năm" }, { value: "transfer", label: "Chuyển đến" }]} />
          </div>
          {joinMode === "transfer" && (
            <>
              <Field label="Ngày chuyển đến" required hint="Điểm danh của em chỉ tính từ ngày này." error={errors.joinDate}>
                {(a) => <TextInput {...a} type="date" value={joinDate} max={todayISO} onChange={(e) => setJoinDate(e.target.value)} error={!!errors.joinDate} />}
              </Field>
              <Field label="Trường cũ" hint="Không bắt buộc.">
                {(a) => <TextInput {...a} value={fromSchool} onChange={(e) => setFromSchool(e.target.value)} />}
              </Field>
            </>
          )}
          {editing && (
            <div className="flex flex-col gap-2 md:col-span-2">
              <span className="text-content font-semibold text-ink-900">Thẻ ghi nhận</span>
              <div className="flex flex-wrap items-center gap-2">
                {tags.map((t) => (
                  <span key={t} className={`inline-flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-[14px] font-semibold ${TAG_CLASS[tagTone(t)]}`}>
                    {t}
                    <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} aria-label={`Bỏ thẻ ${t}`} className="relative grid size-8 place-items-center rounded-full after:absolute after:-inset-1.5 hover:bg-ink-900/10">
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <label className="sr-only" htmlFor="tag-draft">
                  Thẻ mới
                </label>
                <TextInput id="tag-draft" value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())} placeholder="Thẻ mới, ví dụ: Chăm chỉ" maxLength={30} />
                <Button variant="outline" onClick={addTag} className="shrink-0">
                  <Plus className="size-4" aria-hidden /> Thêm thẻ
                </Button>
              </div>
              <CheckBox label="Gắn cờ “Cần quan tâm”" hint="Chỉ cô thấy; ẩn khi bật “Che kết quả”." checked={flagged} onChange={(e) => setFlagged(e.target.checked)} />
            </div>
          )}
        </fieldset>

        <fieldset className="grid gap-x-4 gap-y-3.5 md:grid-cols-2">
          <legend className="mb-2.5 text-content font-bold text-ink-900">Phụ huynh</legend>
          <Field label="Họ tên phụ huynh">{(a) => <TextInput {...a} value={gName} onChange={(e) => setGName(e.target.value)} placeholder="Ví dụ: Nguyễn Thị Lan" />}</Field>
          <Field label="Quan hệ">
            {(a) => (
              <SelectInput {...a} value={gRel} onChange={(e) => setGRel(e.target.value as Guardian["relation"])}>
                {RELATIONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </SelectInput>
            )}
          </Field>
          <Field label="Số điện thoại" error={errors.phone}>
            {(a) => <TextInput {...a} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10 số" error={!!errors.phone} />}
          </Field>
          <div className="self-end">
            <CheckBox label="Số Zalo giống số điện thoại" checked={zaloSame} onChange={(e) => setZaloSame(e.target.checked)} />
          </div>
        </fieldset>
        <p className="flex items-start gap-1.5 text-content text-ink-600">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden /> Chỉ nhập thông tin cần thiết. Dữ liệu chỉ nằm trên máy này, không gửi đi đâu.
        </p>
        <button type="submit" className="sr-only" tabIndex={-1}>
          Lưu
        </button>
      </form>
    </Modal>
  );
}
