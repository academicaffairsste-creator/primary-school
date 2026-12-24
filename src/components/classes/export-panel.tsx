"use client";
/** Xuất danh sách lớp ra CSV (UTF-8 có BOM, mở được bằng Excel tiếng Việt). Tạo file ngay trên máy. */
import { BookOpenCheck, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, ButtonLink, Card } from "@/components/ui/primitives";
import { CheckBox } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import { downloadText } from "@/lib/client/download";
import { studentsOfClass } from "@/lib/classroom";
import { fullNameOf } from "@/lib/db/types";
import { fmtDMY } from "./bits";
import { DEFAULT_EXPORT_COLUMNS, EXPORT_COLUMNS, exportFileName, exportRows, exportStudentsCsv, type ExportColumn } from "@/lib/roster-io";

export function ExportPanel({ classId }: { classId: string }) {
  const { state } = useAppData();
  const toast = useToast();
  const [columns, setColumns] = useState<ExportColumn[]>(DEFAULT_EXPORT_COLUMNS);
  const [includeLeft, setIncludeLeft] = useState(false);
  const data = state.data;
  const cls = data?.classes.find((c) => c.id === classId);
  const all = useMemo(() => (data ? studentsOfClass(data, classId) : []), [data, classId]);
  const left = all.filter((s) => s.leftAt);
  const opts = { columns: EXPORT_COLUMNS.map((c) => c.id).filter((c) => columns.includes(c)), includeLeft };
  const header = useMemo(() => exportRows([], opts)[0].join(","), [columns]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = all.filter((s) => includeLeft || !s.leftAt).length;
  const homeroom = cls?.role === "homeroom";

  if (!data || !cls) return null;

  const toggle = (id: ExportColumn, on: boolean) => setColumns((cur) => (on ? [...cur, id] : cur.filter((c) => c !== id)));
  const download = () => {
    const { csv, count: n } = exportStudentsCsv(all, opts);
    downloadText(exportFileName(cls.name, new Date()), csv);
    toast("success", `Đã tạo file ${n} học sinh. Cô xem file trong thư mục Tải xuống.`);
  };

  return (
    <div className="grid gap-[18px] lg:grid-cols-2">
      <Card aria-label={`Xuất danh sách lớp ${cls.name}`}>
        <h2 className="mb-3 text-h3 font-bold">Xuất danh sách lớp {cls.name}</h2>
        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-1 text-content font-semibold text-ink-900">Định dạng</p>
            <p className="text-content text-ink-800">CSV (UTF-8). Mở được bằng Excel, giữ đúng dấu tiếng Việt.</p>
            <p className="text-[15px] leading-5 text-ink-600">Muốn dạng .xlsx: mở file CSV bằng Excel rồi Lưu thành .xlsx.</p>
          </div>
          <fieldset>
            <legend className="text-content font-semibold text-ink-900">Cột</legend>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {EXPORT_COLUMNS.map((c) => (
                <CheckBox key={c.id} label={c.label} hint={c.hint} checked={columns.includes(c.id)} onChange={(e) => toggle(c.id, e.target.checked)} />
              ))}
            </div>
          </fieldset>
          <CheckBox
            label="Gồm học sinh đã chuyển đi"
            hint={left.length ? `${left.length} em · ${left.map((s) => `${fullNameOf(s)} (${fmtDMY(s.leftAt!)})`).join(", ")}` : "Lớp chưa có em nào chuyển đi"}
            checked={includeLeft}
            onChange={(e) => setIncludeLeft(e.target.checked)}
            disabled={left.length === 0}
          />
          <div>
            <p className="mb-1 text-content font-semibold text-ink-900">Dòng đầu file</p>
            <p className="overflow-x-auto rounded-lg bg-surface-muted px-3 py-2.5 font-mono text-[15px] whitespace-nowrap text-ink-900">{header || "(chưa chọn cột nào)"}</p>
          </div>
          <Button className="w-fit" disabled={columns.length === 0 || count === 0} onClick={download}>
            <Download className="size-[18px]" aria-hidden /> Tải file ({count} dòng)
          </Button>
          {columns.length === 0 && <p className="text-content text-danger-700">Cô chọn ít nhất một cột.</p>}
        </div>
      </Card>
      <Card aria-label="Lưu ý dữ liệu cá nhân">
        <h2 className="mb-3 text-h3 font-bold">Lưu ý dữ liệu cá nhân</h2>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-content text-ink-800">
          <li>File tạo ngay trên máy, không gửi đi đâu.</li>
          <li>Cột mức đánh giá, điểm, nhận xét không có ở đây. Xuất cho học bạ số sẽ nằm trong Sổ theo dõi kết quả (bản sau).</li>
          <li>Danh bạ phụ huynh chỉ xuất khi cô bật cột SĐT. Cất file ở nơi an toàn, không gửi vào nhóm chung của lớp.</li>
        </ul>
        {homeroom && (
          <ButtonLink href={`/lop/${classId}/so-chu-nhiem`} variant="outline" className="mt-4">
            <BookOpenCheck className="size-[18px]" aria-hidden /> In Sổ chủ nhiệm
          </ButtonLink>
        )}
      </Card>
    </div>
  );
}
