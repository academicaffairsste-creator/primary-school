"use client";
/** Ghi chép công tác chủ nhiệm: họp phụ huynh, sự việc, khác. In vào Sổ chủ nhiệm. Không đếm, không nhắc, không chỉ tiêu. */
import { EllipsisVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/form";
import { ActionMenu } from "@/components/ui/menu";
import { Button, Card, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { activeStudents } from "@/lib/classroom";
import { formatDateVN, parseISODate } from "@/lib/date";
import { fullNameOf, type HomeroomNoteKind, type HomeroomNoteRecord } from "@/lib/db/types";
import { MAX_NOTE_LENGTH, NOTE_KINDS, buildNote, noteKindLabel, notesOfClass } from "@/lib/homeroom-book";

const KIND_TONE: Record<HomeroomNoteKind, string> = {
  meeting: "bg-teal-50 text-teal-700",
  incident: "bg-violet-50 text-violet-700",
  other: "bg-surface-muted text-ink-700",
};

type KindFilter = "all" | HomeroomNoteKind;

export function NotesPanel({ classId, now, todayISO }: { classId: string; now: Date; todayISO: string }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const data = state.data!;
  const [filter, setFilter] = useState<KindFilter>("all");
  const [editing, setEditing] = useState<HomeroomNoteRecord | null>(null);
  const [date, setDate] = useState(todayISO);
  const [kind, setKind] = useState<HomeroomNoteKind>("meeting");
  const [studentId, setStudentId] = useState("");
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<{ date?: string; text?: string }>({});
  const textRef = useRef<HTMLTextAreaElement>(null);

  const all = useMemo(() => notesOfClass(data, classId), [data, classId]);
  const list = filter === "all" ? all : all.filter((n) => n.kind === filter);
  const students = useMemo(() => activeStudents(data, classId), [data, classId]);

  const reset = () => {
    setEditing(null);
    setDate(todayISO);
    setKind("meeting");
    setStudentId("");
    setText("");
    setErrors({});
  };

  const startEdit = (n: HomeroomNoteRecord) => {
    setEditing(n);
    setDate(n.date);
    setKind(n.kind);
    setStudentId(n.studentId ?? "");
    setText(n.text);
    setErrors({});
    setTimeout(() => textRef.current?.focus(), 0);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = buildNote({ classId, date, kind, studentId, text }, todayISO, now, editing?.id);
    if (!r.ok) {
      setErrors({ [r.field]: r.message });
      return;
    }
    const note: HomeroomNoteRecord = editing ? { ...r.note, createdAt: editing.createdAt, isSample: editing.isSample } : r.note;
    try {
      await repo.saveHomeroomNote(note);
      await reload();
      toast("success", editing ? "Đã sửa ghi chép." : "Đã lưu ghi chép. Mục này sẽ in trong Sổ chủ nhiệm.");
      reset();
    } catch {
      toast("error", "Chưa lưu được. Cô thử lại nhé.");
    }
  };

  const remove = async (n: HomeroomNoteRecord) => {
    try {
      await repo.deleteHomeroomNote(n.id);
      await reload();
      if (editing?.id === n.id) reset();
      toast("success", "Đã xoá ghi chép.", {
        action: {
          label: "Hoàn tác",
          onClick: async () => {
            await repo.saveHomeroomNote(n);
            await reload();
          },
        },
      });
    } catch {
      toast("error", "Chưa xoá được. Cô thử lại nhé.");
    }
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[18px] xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card aria-label="Danh sách ghi chép công tác chủ nhiệm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h3 font-bold">Ghi chép công tác chủ nhiệm</h2>
          <div role="group" aria-label="Lọc theo loại" className="flex flex-wrap gap-2">
            {([{ id: "all", label: "Tất cả" }, ...NOTE_KINDS] as { id: KindFilter; label: string }[]).map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={filter === k.id}
                onClick={() => setFilter(k.id)}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-content font-semibold ${filter === k.id ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"}`}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
            <h3 className="text-h3 font-bold text-ink-900">{all.length === 0 ? "Chưa có ghi chép nào." : "Không có ghi chép thuộc loại này."}</h3>
            <p className="max-w-[420px] text-content text-ink-600">Ghi lại họp phụ huynh hoặc sự việc khi cần; mục này in vào Sổ chủ nhiệm.</p>
          </div>
        ) : (
          <ul>
            {list.map((n, i) => {
              const st = n.studentId ? data.students.find((s) => s.id === n.studentId) : undefined;
              const personal = n.kind === "incident" || !!st;
              return (
                <li key={n.id} className="grid grid-cols-[84px_minmax(0,1fr)_auto] items-start gap-x-3 border-b border-line-100 py-3 last:border-b-0 max-sm:grid-cols-[minmax(0,1fr)_auto]">
                  <time dateTime={n.date} className="tabular text-content font-semibold text-ink-700 max-sm:col-span-2">
                    {formatDateVN(parseISODate(n.date))}
                  </time>
                  <div className="min-w-0">
                    <Chip className={KIND_TONE[n.kind]}>{noteKindLabel(n.kind)}</Chip>
                    {st && (
                      <span className="ml-2 text-[15px] text-ink-600">
                        · <Sensitive>{fullNameOf(st)}</Sensitive>
                      </span>
                    )}
                    <p className="mt-1 text-content whitespace-pre-wrap text-ink-900">{personal ? <Sensitive>{n.text}</Sensitive> : n.text}</p>
                  </div>
                  <ActionMenu
                    up={i >= list.length - 2 && list.length > 3}
                    trigger={<EllipsisVertical className="size-5" aria-hidden />}
                    triggerLabel={`Thao tác ghi chép ngày ${formatDateVN(parseISODate(n.date))}`}
                    triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
                    width={200}
                    items={[
                      { key: "edit", label: "Sửa", icon: <Pencil />, onSelect: () => startEdit(n) },
                      { key: "del", label: "Xoá", icon: <Trash2 />, danger: true, onSelect: () => void remove(n) },
                    ]}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card aria-labelledby="hn-add">
        <h2 id="hn-add" className="mb-3 text-h3 font-bold">
          {editing ? "Sửa ghi chép" : "Thêm ghi chép"}
        </h2>
        <form onSubmit={save} className="flex flex-col gap-4" noValidate>
          <Field label="Ngày" error={errors.date}>
            {(a) => <TextInput {...a} type="date" max={todayISO} value={date} onChange={(e) => setDate(e.target.value)} error={!!errors.date} />}
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-content font-semibold text-ink-900">Loại</legend>
            <div role="radiogroup" aria-label="Loại ghi chép" className="inline-flex flex-wrap rounded-full border border-ink-300 bg-surface p-1">
              {NOTE_KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  role="radio"
                  aria-checked={kind === k.id}
                  onClick={() => setKind(k.id)}
                  className={`min-h-11 rounded-full px-4 text-content font-semibold ${kind === k.id ? "bg-brand-600 text-white" : "text-ink-700 hover:bg-brand-100"}`}
                >
                  {k.short}
                </button>
              ))}
            </div>
          </fieldset>
          <Field label="Học sinh liên quan (không bắt buộc)">
            {(a) => (
              <SelectInput {...a} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                <option value="">— Không —</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {fullNameOf(s)}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
          <Field label="Nội dung" required error={errors.text} hint={`Tối đa ${MAX_NOTE_LENGTH} ký tự.`}>
            {(a) => <TextArea {...a} ref={textRef} rows={4} maxLength={MAX_NOTE_LENGTH + 200} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ví dụ: Họp phụ huynh cuối học kỳ 1…" />}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">
              <Plus className="size-[18px]" aria-hidden /> {editing ? "Lưu thay đổi" : "Lưu ghi chép"}
            </Button>
            {editing && (
              <Button variant="outline" onClick={reset}>
                Huỷ sửa
              </Button>
            )}
          </div>
          <p className="text-content text-ink-600">Ghi chép có tên học sinh hoặc loại “Sự việc” được che khi bật “Che kết quả”.</p>
        </form>
      </Card>
    </div>
  );
}
