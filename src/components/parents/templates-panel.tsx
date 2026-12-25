"use client";
/**
 * Tab Mẫu tin nhắn: chọn mẫu → điền chỗ trống → sửa tự do → sao chép → giáo viên tự mở Zalo và dán.
 * App không gửi tin. Mẫu chỉ dùng tên lớp, tên giáo viên, tên em; không bao giờ tự chèn kết quả hay ghi chú của em.
 */
import { Copy, NotebookPen, Plus, RotateCcw, TriangleAlert, UserRound, UsersRound } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/form";
import { Button, Card, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { AUTO_KEYS, MESSAGE_TEMPLATES, type MessageTemplate, type TemplateAudience } from "@/config/parent-templates";
import { copyFromField } from "@/lib/client/clipboard";
import { useMaskResults } from "@/lib/client/prefs";
import { fullNameOf, type ClassRecord, type StudentRecord, type TeacherRecord } from "@/lib/db/types";
import { applyEdit, findBlanks, parseTemplate, renderMessage, type FieldValues, type Segment } from "@/lib/message-template";
import { dateInMessage, timeInMessage, zaloDigits } from "@/lib/parents";
import { MASKED_INPUT_NOTE, ZaloLink } from "./bits";

const GROUPS: { audience: TemplateAudience; title: string }[] = [
  { audience: "group", title: "Gửi chung cho lớp" },
  { audience: "private", title: "Gửi riêng một phụ huynh" },
];

export function TemplatesPanel({
  cls,
  teacher,
  students,
  onLog,
  onEditGuardian,
}: {
  cls: ClassRecord;
  teacher: TeacherRecord | null;
  students: StudentRecord[];
  onLog: (s: StudentRecord) => void;
  onEditGuardian: (s: StudentRecord) => void;
}) {
  const toast = useToast();
  const masked = useMaskResults();
  const [templateId, setTemplateId] = useState(MESSAGE_TEMPLATES[0].id);
  const [studentId, setStudentId] = useState("");
  const [raw, setRaw] = useState<Record<string, string>>({});
  /** Phần đã sửa tay của từng mẫu: đổi qua mẫu khác rồi quay lại không mất chữ. */
  const [edits, setEdits] = useState<Record<string, Segment[]>>({});
  const [notice, setNotice] = useState<"blanks" | "blocked" | null>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const pickerId = useId();

  const template = MESSAGE_TEMPLATES.find((t) => t.id === templateId) ?? MESSAGE_TEMPLATES[0];
  const isPrivate = template.audience === "private";
  const student = isPrivate ? students.find((s) => s.id === studentId) : undefined;
  const segments = edits[template.id] ?? parseTemplate(template.body);
  const values = fieldValues(template, raw, cls, teacher, student);
  const message = renderMessage(segments, values);
  const blanks = findBlanks(message);
  const inMessage = new Set(segments.flatMap((s) => (s.type === "field" ? [s.key] : [])));

  const pick = (id: string) => {
    setTemplateId(id);
    setNotice(null);
  };
  const setValue = (key: string, v: string) => {
    setRaw((r) => ({ ...r, [key]: v }));
    setNotice(null);
  };

  const copy = async (force: boolean) => {
    if (masked || !messageRef.current) return;
    if (blanks.length > 0 && !force) return setNotice("blanks");
    const ok = await copyFromField(messageRef.current);
    setNotice(ok ? null : "blocked");
    if (ok) toast("success", isPrivate ? "Đã sao chép tin. Mở Zalo của phụ huynh em này rồi dán vào khung chat." : "Đã sao chép tin. Mở nhóm Zalo của lớp rồi dán vào khung chat.");
  };

  const reset = () => {
    const before = edits;
    setEdits(({ [template.id]: _drop, ...rest }) => (void _drop, rest));
    setNotice(null);
    toast("info", "Đã trả tin về mẫu ban đầu.", { action: { label: "Hoàn tác", onClick: () => setEdits(before) } });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[18px] lg:grid-cols-[280px_minmax(0,1fr)]">
      <Card aria-label="Chọn mẫu tin nhắn" className="lg:sticky lg:top-20">
        <div className="flex flex-col gap-1.5 lg:hidden">
          <label htmlFor={pickerId} className="text-content font-semibold text-ink-900">
            Mẫu tin nhắn
          </label>
          <SelectInput id={pickerId} value={template.id} onChange={(e) => pick(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g.audience} label={g.title}>
                {MESSAGE_TEMPLATES.filter((t) => t.audience === g.audience).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectInput>
        </div>
        <div className="flex flex-col gap-4 max-lg:hidden">
          {GROUPS.map((g) => (
            <div key={g.audience} role="group" aria-label={g.title}>
              <h2 className="mb-1 flex items-center gap-2 px-3 text-content font-bold text-ink-900">
                {g.audience === "group" ? <UsersRound className="size-[18px] text-brand-700" aria-hidden /> : <UserRound className="size-[18px] text-brand-700" aria-hidden />} {g.title}
              </h2>
              {MESSAGE_TEMPLATES.filter((t) => t.audience === g.audience).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={t.id === template.id}
                  onClick={() => pick(t.id)}
                  className={`flex min-h-11 w-full items-center rounded-lg px-3 py-2 text-left text-content ${t.id === template.id ? "bg-brand-150 font-semibold text-brand-700" : "text-ink-900 hover:bg-brand-50"}`}
                >
                  {t.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      </Card>

      <Card aria-labelledby="mau-tin-title">
        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 id="mau-tin-title" className="text-h3 font-bold text-ink-900">
            {template.title}
          </h2>
          <Chip className={`text-[15px] leading-5 ${isPrivate ? "bg-violet-50 text-violet-700" : "bg-teal-50 text-teal-700"}`}>{isPrivate ? "Gửi riêng" : "Gửi chung"}</Chip>
        </div>
        <p className="mb-4 text-content text-ink-700">
          {isPrivate ? "Chuyện riêng của một em: chỉ gửi cho phụ huynh em đó, không gửi vào nhóm lớp." : "Tin gửi vào nhóm lớp: không nêu tên hay chuyện riêng của em nào."}
        </p>

        {masked ? (
          <p className="rounded-lg bg-surface-muted px-4 py-6 text-content text-ink-700">{MASKED_INPUT_NOTE}</p>
        ) : (
          <>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-3.5 md:grid-cols-2">
              {isPrivate && (
                <Field label="Học sinh">
                  {(a) => (
                    <SelectInput {...a} value={student?.id ?? ""} onChange={(e) => (setStudentId(e.target.value), setNotice(null))}>
                      <option value="">Chọn học sinh…</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {fullNameOf(s)}
                        </option>
                      ))}
                    </SelectInput>
                  )}
                </Field>
              )}
              {template.fields.map((f) => (
                <Field key={f.key} label={f.label} hint={inMessage.has(f.key) ? undefined : "Chỗ này đã được sửa tay trong tin."}>
                  {(a) => (
                    <TextInput
                      {...a}
                      type={f.kind}
                      autoComplete="off"
                      maxLength={f.kind === "text" ? 200 : undefined}
                      disabled={!inMessage.has(f.key)}
                      value={raw[f.key] ?? ""}
                      onChange={(e) => setValue(f.key, e.target.value)}
                      placeholder={f.example ? `Ví dụ: ${f.example}` : undefined}
                      className="disabled:bg-surface-muted disabled:text-ink-600"
                    />
                  )}
                </Field>
              ))}
            </div>

            <Field label="Nội dung tin (sửa tự do)" className="mt-4">
              {(a) => (
                <TextArea
                  {...a}
                  ref={messageRef}
                  rows={14}
                  value={message}
                  onChange={(e) => {
                    const next = applyEdit(segments, values, e.target.value);
                    setEdits((x) => ({ ...x, [template.id]: next }));
                    setNotice(null);
                  }}
                />
              )}
            </Field>
            {blanks.length > 0 && notice !== "blanks" && <p className="mt-2 text-content text-ink-600">Còn chỗ chưa điền: {blanks.join(", ")}.</p>}

            {notice === "blanks" && (
              <div role="alert" className="mt-3 rounded-lg bg-warning-50 px-4 py-3 text-content text-ink-900">
                <p className="flex items-start gap-2">
                  <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
                  <span>
                    <b>Tin còn chỗ chưa điền:</b> {blanks.join(", ")}. Phụ huynh sẽ thấy cả phần trong ngoặc vuông.
                  </span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button onClick={() => setNotice(null)}>Điền tiếp</Button>
                  <Button variant="outline" onClick={() => void copy(true)}>
                    Vẫn sao chép
                  </Button>
                </div>
              </div>
            )}
            {notice === "blocked" && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-warning-50 px-4 py-3 text-content text-ink-900">
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
                <span>Trình duyệt không cho sao chép tự động. Tin đã được bôi đen: bấm Ctrl+C. Trên điện thoại, chạm giữ vào tin rồi chọn “Sao chép”.</span>
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onClick={() => void copy(false)}>
                <Copy className="size-[18px]" aria-hidden /> Sao chép
              </Button>
              {student && zaloDigits(student.guardian) && <ZaloLink guardian={student.guardian} label="Mở Zalo" who={`của phụ huynh em ${fullNameOf(student)}`} />}
              {student && !zaloDigits(student.guardian) && (
                <Button variant="outline" onClick={() => onEditGuardian(student)}>
                  <Plus className="size-[18px]" aria-hidden /> Thêm số Zalo
                </Button>
              )}
              {student && (
                <Button variant="outline" onClick={() => onLog(student)}>
                  <NotebookPen className="size-[18px]" aria-hidden /> Ghi lại trao đổi
                </Button>
              )}
              {edits[template.id] && (
                <Button variant="ghost" onClick={reset}>
                  <RotateCcw className="size-[18px]" aria-hidden /> Soạn lại từ mẫu
                </Button>
              )}
            </div>
            <p className="mt-3 text-content text-ink-600">Sprout không gửi tin. Cô/thầy sao chép, tự mở Zalo, dán và kiểm tra lại trước khi gửi.</p>
          </>
        )}
      </Card>
    </div>
  );
}

function fieldValues(t: MessageTemplate, raw: Record<string, string>, cls: ClassRecord, teacher: TeacherRecord | null, student: StudentRecord | undefined): FieldValues {
  const called = teacher?.displayName.trim() ?? "";
  const honorific = teacher?.honorific ?? "Cô";
  const values: FieldValues = {
    lop: { label: AUTO_KEYS.lop, text: cls.name },
    Gv: { label: AUTO_KEYS.Gv, text: called && `${honorific} ${called}` },
    gv: { label: AUTO_KEYS.gv, text: called && `${honorific.toLocaleLowerCase("vi")} ${called}` },
    em: { label: AUTO_KEYS.em, text: student ? fullNameOf(student) : "" },
  };
  for (const f of t.fields) {
    const v = raw[f.key] ?? "";
    values[f.key] = { label: f.label, text: f.kind === "date" ? dateInMessage(v) : f.kind === "time" ? timeInMessage(v) : v };
  }
  return values;
}
