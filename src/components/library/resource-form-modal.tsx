"use client";
/** Hộp thoại thêm/sửa học liệu: dán link, tải tệp nhỏ lưu trên máy, hoặc viết ghi chú. */
import { CircleAlert, Link as LinkIcon, StickyNote, Upload, UploadCloud } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/primitives";
import { Tabs } from "@/components/ui/tabs";
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { RESOURCE_KINDS, RESOURCE_LIMITS } from "@/config/homework";
import { guessMime } from "@/lib/client/resource-open";
import { hasCurriculum, lessonPlanTitle, lessonsOfSubject } from "@/lib/curriculum";
import type { ResourceRecord, ResourceSource } from "@/lib/db/types";
import {
  RESOURCE_OTHER_SUBJECT,
  buildResource,
  checkFile,
  checkLink,
  findDuplicateLink,
  formFromResource,
  formatBytes,
  makeId,
  validateResourceForm,
  type ResourceErrors,
  type ResourceForm,
} from "@/lib/resources";
import type { StoredFileInput } from "@/lib/db/repository";

export interface ResourceFormValues {
  resource: ResourceRecord;
  file?: StoredFileInput;
}

const EMPTY: ResourceForm = { title: "", kind: "slide", source: "link", url: "", note: "", file: null, subjectId: "toan", week: null, lessonId: "", };

/** Nhóm bài theo chủ đề để dễ chọn trong ô chọn. */
function lessonGroups(subjectId: string) {
  const groups = new Map<number, { title: string; lessons: ReturnType<typeof lessonsOfSubject> }>();
  for (const l of lessonsOfSubject(subjectId)) {
    const g = groups.get(l.topicNumber) ?? { title: `CĐ${l.topicNumber} ${l.topicTitle}`, lessons: [] };
    g.lessons.push(l);
    groups.set(l.topicNumber, g);
  }
  return [...groups.values()];
}

export function ResourceFormModal({
  open,
  editing,
  all,
  defaultWeek,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: ResourceRecord | null;
  all: ResourceRecord[];
  defaultWeek: number | null;
  onClose: () => void;
  onSave: (v: ResourceFormValues) => Promise<void>;
}) {
  // Khởi tạo lại mỗi lần mở (key ở nơi gọi)
  const [form, setForm] = useState<ResourceForm>(() => (editing ? formFromResource(editing) : { ...EMPTY, week: defaultWeek }));
  const [pending, setPending] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [errors, setErrors] = useState<ResourceErrors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const dropId = useId();
  const set = <K extends keyof ResourceForm>(k: K, v: ResourceForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const subjects = [...ACTIVE_ASSESSMENT_CONFIG.subjects.map((s) => ({ id: s.id, name: s.name })), { id: RESOURCE_OTHER_SUBJECT, name: "Khác" }];
  const dup = form.source === "link" ? findDuplicateLink(all, form.url, editing?.id) : undefined;
  const linkOk = form.source === "link" && form.url.trim() ? checkLink(form.url) : null;

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    const problem = checkFile({ name: file.name, size: file.size }, all, editing?.id);
    if (problem) {
      setPending(null);
      setFileError(problem);
      setForm((f) => ({ ...f, file: editing?.file ?? null }));
      return;
    }
    setFileError(null);
    setPending(file);
    setForm((f) => ({ ...f, file: { name: file.name, size: file.size, mime: guessMime(file.name, file.type) }, title: f.title.trim() ? f.title : file.name.replace(/\.[^.]+$/, "") }));
    setErrors((e) => ({ ...e, file: undefined }));
  };

  const submit = async () => {
    const errs = validateResourceForm(form);
    if (form.source === "file" && fileError) errs.file = fileError;
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setBusy(true);
    setFailure(null);
    try {
      const now = new Date();
      const rec = buildResource(form, now, editing?.id ?? makeId("hl", now), editing ?? undefined);
      let file: StoredFileInput | undefined;
      if (form.source === "file" && pending) file = { name: pending.name, mime: guessMime(pending.name, pending.type), data: await pending.arrayBuffer() };
      await onSave({ resource: rec, file });
    } catch (e) {
      setFailure(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const tabs = [
    { id: "link" as const, label: "Dán link", icon: <LinkIcon className="size-[18px]" aria-hidden /> },
    { id: "file" as const, label: "Tải tệp", icon: <Upload className="size-[18px]" aria-hidden /> },
    { id: "note" as const, label: "Ghi chú", icon: <StickyNote className="size-[18px]" aria-hidden /> },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? "Sửa học liệu" : "Thêm học liệu"}
      width={640}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm học liệu"}
          </Button>
        </>
      }
    >
      {!editing && <Tabs<ResourceSource> label="Cách thêm" idPrefix="hl-add" value={form.source} items={tabs} onChange={(v) => set("source", v)} />}
      <div id={`hl-add-panel-${form.source}`} role="tabpanel" aria-labelledby={`hl-add-tab-${form.source}`} className="flex flex-col gap-4">
        {form.source === "link" && (
          <Field label="Đường link (Google Drive, YouTube, trang web…)" required error={errors.url} hint="Link chỉ mở khi cô/thầy bấm “Mở”. App không tự vào link, không lấy ảnh xem trước.">
            {(a) => <TextInput {...a} inputMode="url" autoComplete="off" placeholder="https://" value={form.url} error={!!errors.url} onChange={(e) => set("url", e.target.value)} />}
          </Field>
        )}
        {form.source === "link" && linkOk?.ok && <p className="-mt-2 text-content text-ink-700">Dịch vụ: {linkOk.service} · {linkOk.host}</p>}
        {dup && <p className="-mt-2 rounded-lg bg-warning-50 p-2.5 text-content text-ink-900">Link này đã có trong thư viện: “{dup.title}”. Vẫn thêm được nếu cô/thầy muốn.</p>}

        {form.source === "file" && (
          <div>
            <label
              htmlFor={dropId}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                pickFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-5 text-center ${drag ? "border-brand-600 bg-brand-50" : "border-brand-400"}`}
            >
              <UploadCloud className="size-7 text-brand-700" aria-hidden />
              <span className="text-h3 font-bold text-ink-900">{pending ? pending.name : form.file ? form.file.name : "Kéo tệp vào đây hoặc bấm để chọn"}</span>
              <span className="text-content text-ink-700">
                {pending ? formatBytes(pending.size) : form.file ? formatBytes(form.file.size) : `PDF, Word, PowerPoint, Excel, ảnh · tối đa ${formatBytes(RESOURCE_LIMITS.fileBytes)} · lưu trên máy này`}
              </span>
              <input
                id={dropId}
                ref={fileInput}
                type="file"
                className="sr-only"
                accept={RESOURCE_LIMITS.extensions.map((e) => `.${e}`).join(",")}
                onChange={(e) => {
                  pickFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {(fileError || errors.file) && (
              <p role="alert" className="mt-2 flex items-start gap-2 rounded-lg bg-danger-50 p-3 text-content text-danger-700">
                <CircleAlert className="mt-0.5 size-[18px] shrink-0" aria-hidden /> {fileError ?? errors.file}
              </p>
            )}
            <p className="mt-2 text-content text-ink-700">
              Tệp lưu trong trình duyệt của máy này, không tải lên dịch vụ nào. Mỗi tệp tối đa {formatBytes(RESOURCE_LIMITS.fileBytes)}, tổng tối đa {formatBytes(RESOURCE_LIMITS.totalFileBytes)}. Tệp KHÔNG nằm trong file sao lưu: muốn chuyển sang máy khác, cô/thầy chép tệp riêng. Khuyến nghị dán link.
            </p>
          </div>
        )}

        {form.source === "note" && (
          <Field label="Nội dung ghi chú" required error={errors.note} hint={`Văn bản thuần, tối đa ${RESOURCE_LIMITS.note} ký tự. Dùng cho ý tưởng, đề cương, nội dung phiếu tự soạn.`}>
            {(a) => <TextArea {...a} rows={6} maxLength={RESOURCE_LIMITS.note} value={form.note} onChange={(e) => set("note", e.target.value)} />}
          </Field>
        )}

        <Field label="Tên học liệu" required error={errors.title}>
          {(a) => <TextInput {...a} maxLength={RESOURCE_LIMITS.title} placeholder="Ví dụ: Phiếu luyện tập diện tích hình thang" value={form.title} error={!!errors.title} onChange={(e) => set("title", e.target.value)} />}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Loại" required error={errors.kind}>
            {(a) => (
              <SelectInput {...a} value={form.kind} onChange={(e) => set("kind", e.target.value)}>
                {RESOURCE_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
          <Field label="Môn" required error={errors.subjectId}>
            {(a) => (
              <SelectInput
                {...a}
                value={form.subjectId}
                onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value, lessonId: "" }))}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
          <Field label="Tuần (không bắt buộc)" error={errors.week}>
            {(a) => (
              <SelectInput {...a} value={form.week ?? ""} onChange={(e) => set("week", e.target.value ? Number(e.target.value) : null)}>
                <option value="">Không gắn tuần</option>
                {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    Tuần {w}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
          {hasCurriculum(form.subjectId) && (
            <Field label="Bài trong SGK (không bắt buộc)">
              {(a) => (
                <SelectInput
                  {...a}
                  value={form.lessonId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const l = id ? lessonsOfSubject(form.subjectId).find((x) => x.id === id) : undefined;
                    setForm((f) => ({ ...f, lessonId: id, week: f.week ?? l?.weekEstimate ?? null }));
                  }}
                >
                  <option value="">Không gắn bài</option>
                  {lessonGroups(form.subjectId).map((g) => (
                    <optgroup key={g.title} label={g.title}>
                      {g.lessons.map((l) => (
                        <option key={l.id} value={l.id}>
                          {lessonPlanTitle(form.subjectId, l)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </SelectInput>
              )}
            </Field>
          )}
        </div>
        {failure && (
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-50 p-3 text-content text-danger-700">
            <CircleAlert className="mt-0.5 size-[18px] shrink-0" aria-hidden /> {failure}
          </p>
        )}
      </div>
    </Modal>
  );
}
