"use client";
/** Cài đặt > Dữ liệu: sao lưu, khôi phục (kiểm tra + xem trước + xác nhận), xoá/nạp lại dữ liệu mẫu. */
import { CircleAlert, Download, Info, RotateCcw, Trash2, TriangleAlert, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button, Card } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { downloadBackup } from "@/lib/client/backup-actions";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { parseBackupText, type BackupFile, type BackupSummary } from "@/lib/db/backup";
import { clearSampleNotes, planClearSample } from "@/lib/db/clear-sample";
import { daysBetween, formatDateVN, formatTime } from "@/lib/date";

type RestoreState =
  | { step: "closed" }
  | { step: "pick"; dragging?: boolean }
  | { step: "preview"; backup: BackupFile; summary: BackupSummary; fileName: string }
  | { step: "error"; message: string; detail?: string };

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

export function DataSection() {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<null | "backup" | "restore" | "clear" | "reseed">(null);
  const [restore, setRestore] = useState<RestoreState>({ step: "closed" });
  const [clearOpen, setClearOpen] = useState(false);
  const [clearAck, setClearAck] = useState(false);
  const [reseedOpen, setReseedOpen] = useState(false);
  const [usage, setUsage] = useState<number | null>(null);

  const data = state.data;
  const fileResourceCount = data?.resources.filter((r) => r.source === "file").length ?? 0;
  const lastBackup = data?.meta?.lastBackupAt ? new Date(data.meta.lastBackupAt) : null;
  const now = useNow();
  const days = lastBackup && now ? Math.max(0, daysBetween(lastBackup, now)) : null;
  const stale = !lastBackup || (days !== null && days > 7);

  // Báo trước đúng những gì sẽ được giữ và mất (cùng một hàm với lúc xoá thật)
  const clearNotes = useMemo(() => (clearOpen && data ? clearSampleNotes(planClearSample(data).report) : null), [clearOpen, data]);

  useEffect(() => {
    let alive = true;
    repo.estimateUsage().then((u) => alive && setUsage(u));
    return () => {
      alive = false;
    };
  }, [repo, data]);

  const doBackup = async () => {
    setBusy("backup");
    try {
      const name = await downloadBackup(repo);
      await reload();
      toast("success", `Đã tạo file sao lưu ${name}. Nên cất file vào Google Drive hoặc USB.`);
    } catch {
      toast("error", "Chưa sao lưu được. Cô/thầy thử lại giúp nhé.");
    } finally {
      setBusy(null);
    }
  };

  const readFile = async (file: File) => {
    const text = await file.text();
    const result = parseBackupText(text);
    if (result.ok) setRestore({ step: "preview", backup: result.backup, summary: result.summary, fileName: file.name });
    else setRestore({ step: "error", message: result.message, detail: result.detail });
  };

  const doRestore = async (backup: BackupFile) => {
    setBusy("restore");
    try {
      // Số liệu trong thông báo là số ĐỌC LẠI từ máy sau khi khôi phục, không phải số trong file.
      const r = await repo.restoreBackup(backup);
      await reload();
      setRestore({ step: "closed" });
      toast(
        "success",
        `Đã khôi phục từ file: ${r.classes} lớp · ${r.students} học sinh · ${r.attendance} bản điểm danh · ${r.comments} nhận xét · ${r.lessonPlans} giáo án · ${r.resources} học liệu · ${r.assignments} bài tập · ${r.quizzes} bài trắc nghiệm · ${r.quizAssignments} lần giao · ${r.quizAttempts} bài làm · ${r.parentContacts} lần trao đổi với phụ huynh${r.isSample ? " (dữ liệu mẫu)" : ""}.`,
      );
    } catch (e) {
      // restoreBackup chạy trong 1 transaction: lỗi → không có gì được ghi, dữ liệu cũ còn nguyên.
      await reload();
      setRestore({ step: "error", message: "Chưa khôi phục được. Dữ liệu trên máy vẫn giữ nguyên như trước.", detail: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  const doClear = async () => {
    setBusy("clear");
    try {
      await repo.clearSampleData();
      await reload();
      setClearOpen(false);
      setClearAck(false);
      toast("success", "Đã xoá dữ liệu mẫu.");
      router.push("/");
    } catch {
      toast("error", "Chưa xoá được dữ liệu mẫu. Cô/thầy thử lại giúp nhé.");
    } finally {
      setBusy(null);
    }
  };

  const doReseed = async () => {
    setBusy("reseed");
    try {
      await repo.resetToSample(new Date());
      await reload();
      setReseedOpen(false);
      toast("success", "Đã nạp lại dữ liệu mẫu lớp 5A.");
    } catch {
      toast("error", "Chưa nạp lại được dữ liệu mẫu.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card id="du-lieu" aria-labelledby="du-lieu-title" className="scroll-mt-24">
      <h2 id="du-lieu-title" className="mb-3 text-h3 font-bold">
        Dữ liệu · Data
      </h2>
      <div className="rounded-lg bg-brand-150 p-3.5 text-body-sm text-ink-700">
        <p className="flex items-center gap-2 font-semibold text-ink-900">
          <Info className="size-4 text-brand-700" aria-hidden /> Dữ liệu chỉ nằm trên máy này. Hãy sao lưu thường xuyên.
        </p>
        <p className={`mt-1 ${stale ? "text-warning-700" : ""}`}>
          Lần sao lưu gần nhất:{" "}
          {lastBackup ? (
            <>
              {days === null ? "" : days === 0 ? "hôm nay " : `${days} ngày trước `}({formatDateVN(lastBackup)} {formatTime(lastBackup)})
            </>
          ) : (
            "chưa sao lưu lần nào"
          )}
          . Nên sao lưu mỗi tuần.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={doBackup} disabled={busy !== null || !data}>
          <Download className="size-4" aria-hidden /> {busy === "backup" ? "Đang sao lưu…" : "Sao lưu ngay"}
        </Button>
        <Button variant="outline" onClick={() => setRestore({ step: "pick" })} disabled={busy !== null}>
          <Upload className="size-4" aria-hidden /> Khôi phục từ file
        </Button>
      </div>
      <p className="mt-2 text-caption text-ink-500">
        File sao lưu dạng JSON, tên “sprout-saoluu-năm-tháng-ngày.json”. {usage !== null && <>Dung lượng trình duyệt đang dùng: {formatBytes(usage)}.</>}
      </p>
      {fileResourceCount > 0 && (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-warning-50 p-3 text-body-sm text-ink-900">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden />
          <span>
            Thư viện có {fileResourceCount} học liệu dạng tệp tải lên. File sao lưu chỉ ghi tên và thông tin của chúng, <b>không chứa nội dung tệp</b> (để file nhỏ và nhanh). Muốn chuyển sang máy khác, cô/thầy chép riêng các tệp gốc hoặc dán link Google Drive thay vì tải lên.
          </span>
        </p>
      )}

      <div className="mt-6 rounded-xl border-2 border-danger-50 p-4">
        <p className="text-caption font-semibold tracking-wide text-danger-700">Vùng cần cẩn thận</p>
        {data?.meta?.isSample && (
          <div className="mt-2">
            <p className="text-body-sm font-semibold text-ink-900">Xoá dữ liệu mẫu / Bắt đầu lớp thật</p>
            <p className="text-body-sm text-ink-500">Xoá 3 lớp mẫu (5A, 5B, 5C) và học sinh hư cấu cùng điểm danh, lịch, nhận xét, bài đã chấm, bài làm trắc nghiệm của các em; xoá học liệu, giáo án, bài tập mẫu. Lớp và học sinh cô/thầy tự thêm, hồ sơ giáo viên và cài đặt được giữ nguyên. Bấm nút để xem trước cụ thể.</p>
            <Button variant="danger-outline" className="mt-2" onClick={() => setClearOpen(true)} disabled={busy !== null}>
              <Trash2 className="size-4" aria-hidden /> Xoá dữ liệu mẫu
            </Button>
          </div>
        )}
        <div className="mt-4">
          <p className="text-body-sm font-semibold text-ink-900">Nạp lại dữ liệu mẫu</p>
          <p className="text-body-sm text-ink-500">Thay toàn bộ dữ liệu hiện tại bằng dữ liệu mẫu lớp 5A (35 học sinh hư cấu). Dùng khi muốn xem lại bản demo.</p>
          <Button variant="outline" className="mt-2" onClick={() => setReseedOpen(true)} disabled={busy !== null}>
            <RotateCcw className="size-4" aria-hidden /> Nạp lại dữ liệu mẫu
          </Button>
        </div>
      </div>

      {/* ---------- Khôi phục ---------- */}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void readFile(f);
        }}
      />
      <Modal
        open={restore.step !== "closed"}
        onClose={() => setRestore({ step: "closed" })}
        title="Khôi phục từ file sao lưu"
        width={640}
        footer={
          restore.step === "preview" ? (
            <>
              <Button variant="outline" onClick={() => setRestore({ step: "closed" })} autoFocus>
                Huỷ
              </Button>
              <Button variant="danger" onClick={() => doRestore(restore.backup)} disabled={busy === "restore"}>
                {busy === "restore" ? "Đang khôi phục…" : "Khôi phục"}
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setRestore({ step: "closed" })}>
              Huỷ
            </Button>
          )
        }
      >
        {(restore.step === "pick" || restore.step === "error") && (
          <>
            {restore.step === "error" && (
              <div role="alert" className="mb-3 rounded-lg bg-danger-50 p-3 text-danger-700">
                <p className="flex items-center gap-2 font-semibold">
                  <CircleAlert className="size-4" aria-hidden /> {restore.message}
                </p>
                {restore.detail && (
                  <details className="mt-1 text-caption text-ink-500">
                    <summary className="cursor-pointer">Chi tiết</summary>
                    {restore.detail}
                  </details>
                )}
              </div>
            )}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (restore.step === "pick" && !restore.dragging) setRestore({ step: "pick", dragging: true });
              }}
              onDragLeave={() => restore.step === "pick" && setRestore({ step: "pick" })}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) void readFile(f);
              }}
              className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-6 text-center ${
                restore.step === "pick" && restore.dragging ? "border-brand-600 bg-brand-50" : "border-brand-400"
              }`}
            >
              <Upload className="size-6 text-brand-700" aria-hidden />
              <p className="text-ink-900">Kéo thả file sao lưu (.json) vào đây, hoặc</p>
              <Button variant="soft" onClick={() => fileRef.current?.click()} autoFocus>
                {restore.step === "error" ? "Chọn file khác" : "Chọn file"}
              </Button>
            </div>
          </>
        )}
        {restore.step === "preview" && (
          <>
            <p className="text-ink-900">
              <strong>{restore.fileName}</strong>
            </p>
            <p className="mt-1">
              Sao lưu ngày {formatDateVN(new Date(restore.summary.exportedAt))} · {restore.summary.classes} lớp · {restore.summary.students} học sinh ·{" "}
              {restore.summary.attendance} bản điểm danh · {restore.summary.comments} nhận xét · {restore.summary.lessonPlans} giáo án · {restore.summary.resources} học liệu · {restore.summary.assignments} bài tập · {restore.summary.quizzes} bài trắc nghiệm ({restore.summary.quizAssignments} lần giao, {restore.summary.quizAttempts} bài làm) · {restore.summary.parentContacts} lần trao đổi với phụ huynh
              {restore.summary.isSample && " · dữ liệu mẫu"}
            </p>
            {restore.summary.skipped > 0 && (
              <p className="mt-2 text-warning-700">Có {restore.summary.skipped} nhận xét hoặc bài chấm trong file thuộc về học sinh hay bài tập đã xoá nên sẽ được bỏ qua. Phần còn lại khôi phục đầy đủ.</p>
            )}
            {restore.summary.fileResources > 0 && (
              <p className="mt-2 rounded-lg bg-surface-muted p-3 text-ink-900">
                File có {restore.summary.fileResources} học liệu dạng tệp nhưng không chứa nội dung tệp. Tệp nào đang có sẵn trên máy này (cùng học liệu) được giữ; tệp còn thiếu sẽ hiện nhắc “Chọn lại tệp” ở Thư viện.
              </p>
            )}
            <div className="mt-3 flex gap-2 rounded-lg bg-warning-50 p-3 text-warning-700">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">Toàn bộ dữ liệu hiện tại trên máy này sẽ được thay bằng dữ liệu trong file.</p>
                <button type="button" onClick={doBackup} className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
                  Sao lưu dữ liệu hiện tại trước
                </button>
              </div>
            </div>
          </>
        )}
      </Modal>

      {/* ---------- Xoá dữ liệu mẫu ---------- */}
      <Modal
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Xoá dữ liệu mẫu?"
        width={600}
        footer={
          <>
            <Button variant="outline" onClick={() => setClearOpen(false)} autoFocus>
              Huỷ
            </Button>
            <Button variant="danger" onClick={doClear} disabled={!clearAck || busy === "clear"}>
              {busy === "clear" ? "Đang xoá…" : "Xoá dữ liệu mẫu"}
            </Button>
          </>
        }
      >
        <p>Học sinh mẫu và mọi thứ nhập cho các em (điểm danh, nhận xét, Sổ điểm, bài đã chấm, bài làm trắc nghiệm) sẽ bị xoá khỏi máy này, cùng lịch dạy, giáo án, học liệu và bài tập mẫu, kể cả bản mẫu cô/thầy đã sửa.</p>
        <p className="mt-2">Lớp và học sinh cô/thầy tự thêm, bài trắc nghiệm tự soạn, hồ sơ giáo viên và cài đặt được giữ nguyên.</p>
        {clearNotes && clearNotes.lost.length > 0 && (
          <div className="mt-3 flex gap-2 rounded-lg bg-warning-50 p-3 text-ink-900">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden />
            <div>
              <p className="font-semibold">Cô/thầy đã nhập thêm trên dữ liệu mẫu</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {clearNotes.lost.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {clearNotes && clearNotes.kept.length > 0 && (
          <div className="mt-3 rounded-lg bg-surface-muted p-3 text-ink-900">
            <p className="font-semibold">Phần được giữ lại từ lớp mẫu</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {clearNotes.kept.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
        {clearNotes && clearNotes.lost.length > 0 && (
          <button type="button" onClick={doBackup} disabled={busy !== null} className="mt-2 inline-flex min-h-11 items-center font-semibold text-brand-700 underline underline-offset-2">
            Sao lưu trước khi xoá
          </button>
        )}
        <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2 text-ink-900">
          <input type="checkbox" checked={clearAck} onChange={(e) => setClearAck(e.target.checked)} className="size-5 accent-brand-600" />
          Tôi đã sao lưu hoặc không cần dữ liệu mẫu nữa
        </label>
      </Modal>

      {/* ---------- Nạp lại dữ liệu mẫu ---------- */}
      <Modal
        open={reseedOpen}
        onClose={() => setReseedOpen(false)}
        title="Nạp lại dữ liệu mẫu?"
        footer={
          <>
            <Button variant="outline" onClick={() => setReseedOpen(false)} autoFocus>
              Huỷ
            </Button>
            <Button variant="danger" onClick={doReseed} disabled={busy === "reseed"}>
              {busy === "reseed" ? "Đang nạp…" : "Thay bằng dữ liệu mẫu"}
            </Button>
          </>
        }
      >
        <p>Toàn bộ dữ liệu hiện tại trên máy này (kể cả hồ sơ giáo viên) sẽ được thay bằng dữ liệu mẫu. Nên sao lưu trước nếu đã nhập dữ liệu thật.</p>
      </Modal>
    </Card>
  );
}
