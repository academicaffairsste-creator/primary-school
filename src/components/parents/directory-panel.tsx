"use client";
/** Tab Danh bạ: mỗi em đang học một dòng, tìm theo tên em / tên phụ huynh / số điện thoại, lọc "Chưa có số". */
import { NotebookPen, Pencil, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StudentAvatar } from "@/components/classes/bits";
import { FilterChip } from "@/components/lesson-plans/bits";
import { Button, ButtonLink, Card } from "@/components/ui/primitives";
import { useMaskResults } from "@/lib/client/prefs";
import { fullNameOf, type ClassRecord, type StudentRecord } from "@/lib/db/types";
import { filterDirectory, hasPhone, searchTextFor, zaloDigits } from "@/lib/parents";
import { CallLink, PhoneReveal, ZaloLink } from "./bits";

export function DirectoryPanel({ cls, students, onLog, onEditGuardian }: { cls: ClassRecord; students: StudentRecord[]; onLog: (s: StudentRecord) => void; onEditGuardian: (s: StudentRecord) => void }) {
  const masked = useMaskResults();
  const [query, setQuery] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const list = filterDirectory(students, { query, onlyMissing, masked });
  const shownQuery = searchTextFor(query, masked);

  if (students.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3 p-8 text-center">
        <h2 className="text-h3 font-bold text-ink-900">Lớp {cls.name} chưa có học sinh</h2>
        <p className="text-content text-ink-600">Thêm học sinh vào lớp trước, danh bạ phụ huynh sẽ hiện ở đây.</p>
        <ButtonLink href={`/lop/${cls.id}`}>Mở danh sách lớp</ButtonLink>
      </Card>
    );
  }

  return (
    <Card aria-label={`Danh bạ phụ huynh lớp ${cls.name}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <label className="flex h-11 min-w-0 grow items-center gap-2 rounded-full border border-ink-300 bg-surface px-4 focus-within:border-brand-600 focus-within:shadow-[var(--sp-focus)] md:max-w-[420px]">
          <Search className="size-[18px] shrink-0 text-ink-500" aria-hidden />
          <span className="sr-only">Tìm trong danh bạ</span>
          <input
            type="search"
            autoComplete="off"
            value={shownQuery}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={masked ? "Tên em, tên phụ huynh" : "Tên em, tên phụ huynh, số điện thoại"}
            className="h-full min-w-0 flex-1 bg-transparent text-body text-ink-900 outline-none placeholder:text-ink-400 focus-visible:shadow-none!"
          />
        </label>
        <FilterChip pressed={onlyMissing} onClick={() => setOnlyMissing(!onlyMissing)}>
          Chưa có số
        </FilterChip>
      </div>

      {list.length === 0 ? (
        <div role="status" className="flex flex-col items-center gap-1 px-4 py-10 text-center">
          <h2 className="text-h3 font-bold text-ink-900">{onlyMissing && !shownQuery.trim() ? "Em nào cũng đã có số liên hệ." : "Không thấy ai khớp."}</h2>
          <p className="text-content text-ink-600">{onlyMissing && !shownQuery.trim() ? "Bỏ lọc “Chưa có số” để xem cả lớp." : "Thử gõ tên không dấu, hoặc bớt một chữ."}</p>
        </div>
      ) : (
        <ul>
          {list.map((s) => (
            <DirectoryRow key={s.id} student={s} masked={masked} onLog={() => onLog(s)} onEdit={() => onEditGuardian(s)} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function DirectoryRow({ student, masked, onLog, onEdit }: { student: StudentRecord; masked: boolean; onLog: () => void; onEdit: () => void }) {
  const name = fullNameOf(student);
  const g = student.guardian;
  const who = `cho phụ huynh em ${name}`;
  const off = masked ? "Đang che kết quả: tắt che để nhập" : undefined;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 border-b border-line-100 py-3 last:border-b-0 md:grid-cols-2 xl:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)_176px_auto]">
      <Link href={`/lop/${student.classId}/hoc-sinh/${student.id}`} title="Mở hồ sơ học sinh" className="group flex min-h-11 min-w-0 items-center gap-3 rounded-lg">
        <StudentAvatar student={student} size={40} />
        <span className="min-w-0">
          <span className="block text-body font-semibold break-words text-ink-900 group-hover:underline">{name}</span>
          <span className="block text-[15px] leading-5 text-ink-600">Xem hồ sơ</span>
        </span>
      </Link>

      <div className="flex min-w-0 items-center gap-1">
        {g?.name ? (
          <p className="min-w-0 text-content break-words text-ink-900">
            {g.name} <span className="text-ink-600">· {g.relation}</span>
          </p>
        ) : (
          <p className="text-content text-ink-600">{g ? `Chưa nhập tên · ${g.relation}` : "Chưa có người liên hệ"}</p>
        )}
        {g && (
          <button type="button" onClick={onEdit} disabled={masked} title={off ?? "Sửa người liên hệ"} aria-label={`Sửa người liên hệ của ${name}`} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-700 hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50">
            <Pencil className="size-[18px]" aria-hidden />
          </button>
        )}
      </div>

      <div className="flex min-h-11 items-center">
        {g?.phone ? (
          <PhoneReveal phone={g.phone} className="text-body" />
        ) : (
          <Button variant="outline" onClick={onEdit} disabled={masked} title={off} className="px-4">
            <Plus className="size-4" aria-hidden /> {g?.name ? "Thêm số" : "Thêm liên hệ"} <span className="sr-only">của {name}</span>
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 xl:w-[388px] xl:justify-end">
        {hasPhone(student) && <CallLink guardian={g} who={who} />}
        {zaloDigits(g) && <ZaloLink guardian={g} who={who} />}
        <Button variant="outline" onClick={onLog} disabled={masked} title={off} className="px-4 whitespace-nowrap">
          <NotebookPen className="size-[18px]" aria-hidden /> Ghi lại trao đổi <span className="sr-only">với phụ huynh em {name}</span>
        </Button>
      </div>
    </li>
  );
}
