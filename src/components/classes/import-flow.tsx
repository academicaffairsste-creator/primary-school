"use client";
/** Nhập danh sách học sinh từ file CSV hoặc dán từ Excel (mockup nhap-danh-sach.html). 4 bước: chọn file, ghép cột, xem trước và sửa, nhập. */
import { ArrowRight, Check, CircleAlert, CircleCheck, Download, FileSpreadsheet, FolderOpen, Info, Pencil, ShieldCheck, TriangleAlert, Undo2, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Button, ButtonLink, Card } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/modal";
import { SelectInput, TextArea, TextInput } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { downloadText, readFileText } from "@/lib/client/download";
import { maskPhone, studentsOfClass } from "@/lib/classroom";
import { toISODate } from "@/lib/date";
import type { ImportUndo } from "@/lib/db/repository";
import {
  IMPORT_FIELDS,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_ROWS,
  analyzeImport,
  guessMapping,
  importOpsOf,
  mappingProblem,
  missingFromFile,
  parseDelimited,
  sizeAfterImport,
  summarizeImport,
  templateRows,
  toCsv,
  toRawRows,
  type AnalyzedRow,
  type ImportField,
  type MergeMode,
} from "@/lib/roster-io";

type Step = 1 | 2 | 3 | 4;
type RowFilter = "all" | "review" | "new" | "match";

const STEPS = ["Chọn file", "Ghép cột", "Xem trước & sửa", "Nhập"];
const FIELD_LABEL: Record<ImportField, string> = {
  ignore: "",
  fullName: "Họ tên",
  dob: "Ngày sinh",
  gender: "Giới tính",
  group: "Tổ",
  guardianName: "Tên phụ huynh",
  guardianRelation: "Quan hệ",
  phone: "SĐT",
};
const FIELD_PLACEHOLDER: Partial<Record<ImportField, string>> = { fullName: "Họ tên học sinh", dob: "dd/mm/yyyy", gender: "Nam hoặc Nữ", group: "1 đến 4", phone: "0912 345 678" };
const UNDO_WINDOW_MS = 10 * 60 * 1000;

function Stepper({ step }: { step: Step }) {
  return (
    <ol aria-label="Các bước nhập" className="mb-4 flex flex-wrap gap-x-2 gap-y-2">
      {STEPS.map((label, i) => {
        const n = (i + 1) as Step;
        const done = n < step || step === 4;
        const current = n === step;
        return (
          <li key={label} aria-current={current ? "step" : undefined} className="flex items-center gap-2 text-content font-semibold text-ink-900">
            <span
              aria-hidden
              className={`grid size-7 shrink-0 place-items-center rounded-full text-[15px] ${done ? "bg-brand-600 text-white" : current ? "border-2 border-brand-600 bg-brand-150 text-brand-700" : "border border-ink-300 text-ink-600"}`}
            >
              {done ? <Check className="size-4" /> : n}
            </span>
            <span className={current ? "text-brand-700" : done ? "" : "text-ink-600"}>
              <span className="sr-only">{done ? "Đã xong: " : current ? "Bước hiện tại: " : "Chưa tới: "}</span>
              {label}
            </span>
            {n < 4 && <span aria-hidden className="mx-1 hidden h-px w-6 bg-line-200 sm:block" />}
          </li>
        );
      })}
    </ol>
  );
}

function StatCard({ label, value, tone = "" }: { label: string; value: number; tone?: string }) {
  return (
    <div className={`rounded-2xl p-3.5 ${tone || "bg-surface-alt"}`}>
      <p className="text-[15px] leading-5 text-ink-700">{label}</p>
      <p className="font-display text-stat font-extrabold tabular text-ink-900">{value}</p>
    </div>
  );
}

function StatusBadge({ row }: { row: AnalyzedRow }) {
  const base = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[15px] font-semibold";
  if (row.status === "error") {
    return (
      <span className={`${base} bg-warning-50 text-warning-700`}>
        <Pencil className="size-3.5" aria-hidden /> {row.issues[0]?.message}
      </span>
    );
  }
  if (row.status === "skipped") return <span className={`${base} bg-surface-muted text-ink-600`}>Bỏ qua dòng này</span>;
  if (row.status === "new") {
    return (
      <span className={`${base} bg-teal-50 text-teal-700`}>
        <UserPlus className="size-3.5" aria-hidden /> Mới · vào lớp từ đầu năm
      </span>
    );
  }
  if (row.status === "match-left") return <span className={`${base} bg-surface-muted text-ink-600`}>Khớp · em đã chuyển đi, giữ nguyên</span>;
  return (
    <span className={`${base} bg-success-50 text-success-700`}>
      <Check className="size-3.5" aria-hidden /> Khớp · {row.changes.length ? row.changes.join(", ") : "không đổi"}
    </span>
  );
}

export function ImportFlow({ classId }: { classId: string }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const now = useNow();
  const data = state.data;
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>(1);
  const [target, setTarget] = useState(classId);
  const [mode, setMode] = useState<MergeMode>("fill-empty");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState<{ title: string; hint: string } | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const [table, setTable] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<ImportField[]>([]);
  const [edits, setEdits] = useState<Record<number, Partial<Record<ImportField, string>>>>({});
  const [touched, setTouched] = useState<Set<number>>(new Set());
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<RowFilter>("all");
  const [overOpen, setOverOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ undo: ImportUndo; added: number; updated: number; same: number; skipped: number; at: number; undone: boolean; className: string; sizeNow: string } | null>(null);

  const todayISO = now ? toISODate(now) : "";
  const cls = data?.classes.find((c) => c.id === target);
  const existing = useMemo(() => (data ? studentsOfClass(data, target) : []), [data, target]);
  const raw = useMemo(() => toRawRows(table.slice(1), mapping), [table, mapping]);
  const analyzed = useMemo(
    () => (todayISO ? analyzeImport(raw, { existing, mode, todayISO, skipLines: skip, edits }) : []),
    [raw, existing, mode, todayISO, skip, edits],
  );
  const summary = useMemo(() => summarizeImport(analyzed), [analyzed]);
  const ops = useMemo(() => importOpsOf(analyzed), [analyzed]);
  const missing = useMemo(() => missingFromFile(existing, analyzed), [existing, analyzed]);
  const problem = mappingProblem(mapping);
  const size = data ? sizeAfterImport(data, target, ops.adds.length) : null;

  const resetAll = () => {
    setStep(1);
    setFileName("");
    setFileError(null);
    setTable([]);
    setMapping([]);
    setEdits({});
    setTouched(new Set());
    setSkip(new Set());
    setPaste("");
    setDone(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const loadText = (name: string, text: string) => {
    const { rows } = parseDelimited(text);
    if (rows.length < 2) {
      setFileError({ title: `“${name}” chưa có dòng học sinh nào.`, hint: "Dòng đầu là tên cột, từ dòng thứ hai là từng em. Cô kiểm tra lại file hoặc tải file mẫu để xem cách điền." });
      return;
    }
    if (rows.length - 1 > MAX_IMPORT_ROWS) {
      setFileError({ title: `“${name}” có hơn ${MAX_IMPORT_ROWS} dòng.`, hint: "Lớp tiểu học chỉ có vài chục em, nên app dừng lại để tránh nhập nhầm cả file khác. Cô kiểm tra lại file nhé." });
      return;
    }
    setFileError(null);
    setFileName(name);
    setTable(rows);
    setMapping(guessMapping(rows[0]));
    setEdits({});
    setTouched(new Set());
    setSkip(new Set());
    setStep(2);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError(null);
    const lower = file.name.toLowerCase();
    if (/\.(xlsx|xls|xlsm|ods)$/.test(lower)) {
      setFileError({
        title: `Chưa đọc được file Excel “${file.name}”.`,
        hint: "Cô mở file bằng Excel, chọn Lưu thành (Save as) → CSV UTF-8 rồi chọn file đó. Hoặc bôi đen các ô trong Excel, sao chép và dán vào ô “Dán từ Excel” bên dưới.",
      });
      return;
    }
    if (!/\.(csv|tsv|txt)$/.test(lower)) {
      setFileError({ title: `Không đọc được file “${file.name}”.`, hint: "App đọc file CSV (.csv). Cô mở file bằng Excel rồi Lưu thành CSV nhé." });
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setFileError({ title: `File “${file.name}” lớn quá (hơn 2 MB).`, hint: "File danh sách lớp thường chỉ vài chục KB. Cô kiểm tra xem có chọn nhầm file không." });
      return;
    }
    setReading(file.name);
    try {
      loadText(file.name, await readFileText(file));
    } catch {
      setFileError({ title: `Không đọc được file “${file.name}”.`, hint: "Cô thử Lưu lại file dưới dạng CSV UTF-8 rồi chọn lại." });
    } finally {
      setReading(null);
    }
  };

  const downloadTemplate = () => downloadText("mau-danh-sach-lop.csv", toCsv(templateRows()));

  const goPreview = () => {
    setFilter(summarizeImport(analyzeImport(raw, { existing, mode, todayISO, skipLines: skip, edits })).errors > 0 ? "review" : "all");
    setStep(3);
  };

  const apply = async () => {
    if (!cls || busy) return;
    setBusy(true);
    try {
      const undo = await repo.importStudents(target, ops);
      await reload();
      const same = analyzed.filter((r) => (r.status === "match" || r.status === "match-left") && !(r.status === "match" && r.changes.length > 0)).length;
      setDone({
        undo,
        added: ops.adds.length,
        updated: ops.updates.length,
        same,
        skipped: summary.errors + summary.skipped,
        at: Date.now(),
        undone: false,
        className: cls.name,
        sizeNow: size ? `${size.next}/${size.max}` : "",
      });
      setStep(4);
    } catch {
      toast("error", "Chưa nhập được. Dữ liệu cũ vẫn nguyên vẹn, cô thử lại nhé.");
    } finally {
      setBusy(false);
      setOverOpen(false);
    }
  };

  const onImportClick = () => {
    if (size?.exceeds) setOverOpen(true);
    else void apply();
  };

  const undoImport = async () => {
    if (!done || done.undone) return;
    if (Date.now() - done.at > UNDO_WINDOW_MS) {
      toast("warning", "Đã quá 10 phút nên không hoàn tác tự động được. Cô có thể xoá từng em ở danh sách.");
      return;
    }
    try {
      await repo.undoImport(done.undo);
      await reload();
      setDone({ ...done, undone: true });
      toast("success", "Đã hoàn tác lần nhập này. Danh sách trở lại như trước.");
    } catch {
      toast("error", "Chưa hoàn tác được. Cô thử lại nhé.");
    }
  };

  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang chuẩn bị…</div>;

  const shown = analyzed.filter((r) => {
    if (filter === "review") return r.status === "error" || touched.has(r.line) || r.status === "skipped";
    if (filter === "new") return r.status === "new";
    if (filter === "match") return r.status === "match" || r.status === "match-left";
    return true;
  });
  const importable = ops.adds.length + ops.updates.length;
  const reviewCount = summary.errors + summary.skipped;
  const exampleRow = table[1] ?? [];

  return (
    <div>
      <Stepper step={step} />

      {step === 1 && (
        <div className="grid gap-[18px] lg:grid-cols-2">
          <Card aria-label="Chọn file">
            <label
              htmlFor="nhap-file"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void onFile(e.dataTransfer.files?.[0]);
              }}
              className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink-300 bg-surface-alt p-6 text-center focus-within:ring-2 focus-within:ring-brand-600 hover:bg-brand-50"
            >
              <FileSpreadsheet className="size-10 text-brand-700" aria-hidden />
              <span className="text-h3 font-bold text-ink-900">Kéo file vào đây hoặc bấm để chọn</span>
              <span className="text-content text-ink-600">File CSV (.csv), tối đa 2 MB · dòng đầu là tên cột</span>
              <span className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-5 text-content font-semibold text-white">
                <FolderOpen className="size-[18px]" aria-hidden /> Chọn file
              </span>
              <input ref={fileRef} id="nhap-file" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
            {reading && (
              <p role="status" className="mt-3 rounded-xl bg-surface-alt px-4 py-3 text-content">
                Đang đọc “{reading}”…
              </p>
            )}
            {fileError && (
              <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-warning-50 px-4 py-3 text-content text-ink-900">
                <CircleAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
                <div>
                  <p className="font-semibold">{fileError.title}</p>
                  <p>{fileError.hint}</p>
                </div>
              </div>
            )}
            <div className="mt-5 border-t border-line-100 pt-4">
              <label htmlFor="nhap-dan" className="mb-1.5 block text-content font-semibold text-ink-900">
                Hoặc dán từ Excel
              </label>
              <TextArea id="nhap-dan" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Bôi đen các ô trong Excel (gồm cả dòng tên cột), sao chép rồi dán vào đây"} />
              <Button
                variant="outline"
                className="mt-2"
                disabled={!paste.trim()}
                onClick={() => {
                  setReading(null);
                  loadText("dữ liệu đã dán", paste);
                }}
              >
                Dùng nội dung đã dán
              </Button>
            </div>
          </Card>

          <Card aria-label="Nhập vào đâu">
            <h2 className="mb-3 text-h3 font-bold">Nhập vào đâu</h2>
            <div className="flex flex-col gap-4">
              <div>
                <label htmlFor="nhap-lop" className="mb-1.5 block text-content font-semibold text-ink-900">
                  Lớp
                </label>
                <SelectInput id="nhap-lop" value={target} onChange={(e) => setTarget(e.target.value)}>
                  {data.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {studentsOfClass(data, c.id).filter((s) => !s.leftAt).length} đang học
                    </option>
                  ))}
                </SelectInput>
              </div>
              <fieldset>
                <legend className="mb-1 text-content font-semibold text-ink-900">Với học sinh đã có trong lớp (khớp họ tên + ngày sinh)</legend>
                {(
                  [
                    ["fill-empty", "Chỉ điền vào ô đang trống", "An toàn: không ghi đè dữ liệu cô đã sửa"],
                    ["overwrite", "Ghi đè bằng dữ liệu trong file", "Chỉ với ô có dữ liệu trong file; ô trống trong file không xoá gì"],
                  ] as const
                ).map(([v, label, hint]) => (
                  <label key={v} className="flex min-h-11 cursor-pointer items-start gap-2.5 py-2 text-content">
                    <input type="radio" name="merge" checked={mode === v} onChange={() => setMode(v)} className="mt-1 size-5 shrink-0 accent-brand-600" />
                    <span>
                      <b className="font-semibold">{label}</b>
                      <span className="block text-ink-600">{hint}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
              <p className="flex items-start gap-2 text-content text-ink-700">
                <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-brand-700" aria-hidden />
                Không xoá học sinh nào: em có trong lớp mà không có trong file vẫn giữ nguyên. File đọc ngay trên máy, không tải lên đâu.
              </p>
              <Button variant="outline" className="w-fit" onClick={downloadTemplate}>
                <Download className="size-4" aria-hidden /> Tải file mẫu (CSV)
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === 2 && (
        <Card aria-label="Ghép cột">
          <p className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-line-200 bg-surface-alt px-4 py-2.5 text-content">
            <FileSpreadsheet className="size-5 text-brand-700" aria-hidden />
            <span className="min-w-0 grow">
              <b className="break-all">{fileName}</b>
              <span className="block text-ink-600">
                {table.length - 1} dòng dữ liệu · {table[0]?.length ?? 0} cột
              </span>
            </span>
            <Button variant="ghost" onClick={() => setStep(1)}>
              Đổi file
            </Button>
          </p>
          <p className="mb-3 text-content text-ink-800">
            App đã đoán sẵn. Cô kiểm tra cột bên phải; cột không cần thì chọn <b>“Không nhập”</b>.
          </p>
          <ul className="flex flex-col divide-y divide-line-100" aria-label="Ghép cột trong file với dữ liệu của Sprout">
            {(table[0] ?? []).map((header, c) => (
              <li key={c} className="grid items-center gap-x-4 gap-y-1.5 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
                <p className="text-content">
                  <span className="text-[15px] text-ink-600 md:hidden">Cột trong file: </span>
                  <b>{header || `(cột ${c + 1} không có tên)`}</b>
                </p>
                <p className="text-content text-ink-700">
                  <span className="text-[15px] text-ink-600">Ví dụ (dòng 1): </span>
                  {mapping[c] === "phone" ? <Sensitive>{exampleRow[c] ? maskPhone(exampleRow[c].replace(/\s/g, "")) : "—"}</Sensitive> : exampleRow[c] || "—"}
                </p>
                <SelectInput
                  aria-label={`Cột “${header || c + 1}” nhập vào`}
                  value={mapping[c] ?? "ignore"}
                  onChange={(e) => setMapping((m) => m.map((x, i) => (i === c ? (e.target.value as ImportField) : x)))}
                >
                  {IMPORT_FIELDS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </SelectInput>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-start gap-2 text-content text-ink-700">
            <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-brand-700" aria-hidden />
            <span>App chỉ giữ dữ liệu cần cho việc của lớp. Cột mã định danh/CCCD, địa chỉ, dân tộc mặc định <b>không nhập</b>; app không có chỗ lưu những mục này.</span>
          </p>
          {problem && (
            <p role="alert" className="mt-3 flex items-center gap-2 rounded-xl bg-warning-50 px-4 py-3 text-content text-ink-900">
              <TriangleAlert className="size-5 shrink-0 text-warning-700" aria-hidden /> {problem}
            </p>
          )}
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setStep(1)}>
              Quay lại
            </Button>
            <Button disabled={!!problem} onClick={goPreview}>
              Xem trước <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && size && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Dòng trong file" value={summary.total} />
            <StatCard label="Khớp học sinh đã có" value={summary.matched} />
            <StatCard label="Học sinh mới" value={summary.added} />
            <StatCard label="Cần cô xem lại" value={reviewCount} tone={reviewCount > 0 ? "bg-warning-50" : ""} />
          </div>
          {size.exceeds && (
            <div role="note" className="mb-3 flex items-start gap-2 rounded-xl bg-warning-50 px-4 py-3 text-content text-ink-900">
              <Users className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
              <div>
                <p className="font-semibold">
                  Sau khi nhập, lớp {cls?.name} sẽ có {size.next}/{size.max} học sinh, vượt sĩ số tối đa đã cài.
                </p>
                <p>
                  Vẫn nhập được: app chỉ nhắc để cô báo nhà trường.{" "}
                  <Link href="/cai-dat#nam-hoc" className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
                    Xem sĩ số tối đa
                  </Link>{" "}
                  (khoản 3 Điều 16, TT15/2026).
                </p>
              </div>
            </div>
          )}
          <Card aria-label="Xem trước các dòng sẽ nhập">
            <div role="group" aria-label="Lọc dòng" className="mb-3 flex flex-wrap items-center gap-2">
              {(
                [
                  ["all", "Tất cả", summary.total],
                  ["review", "Cần xem lại", reviewCount],
                  ["new", "Mới", summary.added],
                  ["match", "Khớp", summary.matched],
                ] as const
              ).map(([id, label, n]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-content font-semibold ${filter === id ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"}`}
                >
                  {label} <span className="tabular font-bold">{n}</span>
                </button>
              ))}
            </div>
            {shown.length === 0 ? (
              <p className="py-8 text-center text-content text-ink-600">{filter === "review" ? "Không còn dòng nào cần xem lại." : "Không có dòng nào."}</p>
            ) : (
              <ul className="divide-y divide-line-100" aria-label="Các dòng trong file">
                {shown.map((r) => {
                  const rowErr = r.status === "error";
                  const shownName = r.parsed?.fullName || r.values.fullName?.trim();
                  return (
                    <li key={r.line} className={`grid gap-x-4 gap-y-1.5 px-1 py-3 md:grid-cols-[56px_minmax(0,1.2fr)_110px_minmax(0,1.3fr)_minmax(0,1.6fr)] ${rowErr ? "bg-warning-50/40" : ""}`}>
                      <p className="text-content text-ink-600 tabular">
                        <span className="md:sr-only">Dòng </span>
                        {r.line}
                      </p>
                      <p className="text-content font-semibold text-ink-900">{shownName || <i className="font-normal text-ink-600">(trống)</i>}</p>
                      <p className="text-content text-ink-800">{r.values.dob || "—"}</p>
                      <p className="text-content text-ink-800">
                        {r.values.guardianName || "—"}
                        {r.values.phone && (
                          <>
                            {" · "}
                            <Sensitive>{maskPhone(r.values.phone.replace(/\s/g, ""))}</Sensitive>
                          </>
                        )}
                      </p>
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge row={r} />
                          {r.status === "skipped" && (
                            <Button
                              variant="ghost"
                              onClick={() =>
                                setSkip((s) => {
                                  const n = new Set(s);
                                  n.delete(r.line);
                                  return n;
                                })
                              }
                            >
                              Không bỏ qua nữa
                            </Button>
                          )}
                        </div>
                        {r.note && r.status !== "match-left" && <p className="text-[15px] leading-5 text-ink-700">{r.note}</p>}
                        {rowErr && (
                          <div className="flex flex-wrap items-center gap-2">
                            {r.issues.map((iss) => (
                              <label key={iss.field}>
                                <span className="sr-only">
                                  Sửa {FIELD_LABEL[iss.field].toLowerCase()} dòng {r.line}
                                </span>
                                <TextInput
                                  className="!min-h-11 w-44 !text-[15px]"
                                  placeholder={FIELD_PLACEHOLDER[iss.field] ?? FIELD_LABEL[iss.field]}
                                  value={r.values[iss.field] ?? ""}
                                  onChange={(e) => {
                                    const v = e.target.value;
                                    setEdits((ed) => ({ ...ed, [r.line]: { ...ed[r.line], [iss.field]: v } }));
                                    setTouched((t) => new Set(t).add(r.line));
                                  }}
                                />
                              </label>
                            ))}
                            <Button variant="ghost" onClick={() => setSkip((s) => new Set(s).add(r.line))}>
                              Bỏ qua dòng
                            </Button>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {missing.length > 0 && (
              <p className="mt-3 flex items-start gap-2 text-content text-ink-700">
                <Info className="mt-0.5 size-[18px] shrink-0" aria-hidden />
                <span>
                  {missing.length} em đang học không có trong file: <b>{missing.slice(0, 3).map((s) => [s.familyName, s.middleName, s.givenName].filter(Boolean).join(" ")).join(", ")}</b>
                  {missing.length > 3 ? ` và ${missing.length - 3} em khác` : ""}. Giữ nguyên, không xoá.
                </span>
              </p>
            )}
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
              <Button variant="outline" onClick={() => setStep(2)}>
                Quay lại
              </Button>
              <Button disabled={importable === 0 || busy} onClick={onImportClick}>
                {importable === 0 ? "Chưa có dòng nào để nhập" : `Nhập ${importable} dòng`}
                {importable > 0 && reviewCount > 0 && <span className="text-[15px] font-normal">(bỏ qua {reviewCount})</span>}
              </Button>
            </div>
          </Card>
          <Modal
            open={overOpen}
            onClose={() => setOverOpen(false)}
            role="alertdialog"
            title="Vượt sĩ số tối đa"
            footer={
              <>
                <Button variant="outline" data-autofocus onClick={() => setOverOpen(false)}>
                  Huỷ
                </Button>
                <Button onClick={() => void apply()} disabled={busy}>
                  Vẫn nhập
                </Button>
              </>
            }
          >
            <p>
              Lớp {cls?.name} sẽ có{" "}
              <b>
                {size.next}/{size.max}
              </b>{" "}
              học sinh, vượt sĩ số tối đa đã cài.
            </p>
            <p className="mt-2 text-ink-600">Cô vẫn nhập được. Nên báo nhà trường nếu lớp thực tế đông hơn quy định.</p>
          </Modal>
        </>
      )}

      {step === 4 && done && (
        <Card aria-label="Kết quả nhập">
          <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
            <CircleCheck className="size-10 text-success-700" aria-hidden />
            <h2 className="text-h2 font-bold">{done.undone ? `Đã hoàn tác lần nhập vào lớp ${done.className}` : `Đã nhập danh sách lớp ${done.className}`}</h2>
            {!done.undone && (
              <p className="max-w-[560px] text-content text-ink-700">
                {done.added} em mới · {done.updated} em được cập nhật · {done.same} em khớp, không đổi · {done.skipped} dòng bỏ qua. Lớp {done.className} hiện có <b>{done.sizeNow}</b> học sinh.
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              {!done.undone && (
                <Button variant="outline" onClick={() => void undoImport()}>
                  <Undo2 className="size-4" aria-hidden /> Hoàn tác lần nhập này
                </Button>
              )}
              <Button variant="outline" onClick={resetAll}>
                Nhập file khác
              </Button>
              <ButtonLink href={`/lop/${target}`}>Xem danh sách</ButtonLink>
            </div>
            {!done.undone && <p className="text-[15px] text-ink-600">Hoàn tác được trong 10 phút, khi cô còn ở trang này.</p>}
          </div>
        </Card>
      )}
    </div>
  );
}
