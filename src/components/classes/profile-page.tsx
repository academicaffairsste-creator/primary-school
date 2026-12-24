"use client";
import { Archive, ChevronLeft, ChevronRight, Eye, EyeOff, EllipsisVertical, FileDown, GraduationCap, MessageCircle, Phone, Plus, Printer, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Field, TextArea, TextInput } from "@/components/ui/form";
import { ActionMenu } from "@/components/ui/menu";
import { Button, Card, ProgressBar } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { appliesToClass } from "@/lib/handover";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { activeStudents, isLeft, maskPhone, studentMonthlyAttendance, tagTone } from "@/lib/classroom";
import { toISODate } from "@/lib/date";
import { fullNameOf, type StudentRecord } from "@/lib/db/types";
import { StudentResults } from "@/components/gradebook/student-results";
import { AttendanceLegend, Crumbs, NotFoundBlock, StudentAvatar, fmtDM, fmtDMY, useDataGate } from "./bits";
import { useStudentActions } from "./student-actions";

const TABS = [
  { id: "chung", label: "Thông tin chung" },
  { id: "ph", label: "Phụ huynh" },
  { id: "dd", label: "Điểm danh" },
  { id: "nx", label: "Ghi chú" },
  { id: "kq", label: "Kết quả" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const TAG_CLASS = { positive: "bg-success-50 text-success-700", support: "bg-violet-50 text-violet-700", neutral: "bg-surface-muted text-ink-700" };
const QUICK = [
  { label: "+ Tiến bộ", text: "Em có tiến bộ rõ rệt." },
  { label: "+ Tích cực", text: "Em tích cực tham gia hoạt động của lớp." },
  { label: "+ Giúp đỡ bạn", text: "Em biết giúp đỡ bạn trong học tập." },
];

export function ProfilePage() {
  const { maLop, maHs } = useParams<{ maLop: string; maHs: string }>();
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const router = useRouter();
  const todayISO = now ? toISODate(now) : "";
  const actions = useStudentActions(maLop, todayISO, { onDeleted: () => router.replace(`/lop/${maLop}`) });
  const masked = useMaskResults();
  const [tab, setTab] = useState<TabId>("chung");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const data = state.data;
  const student = data?.students.find((s) => s.id === maHs && s.classId === maLop);
  const cls = data?.classes.find((c) => c.id === maLop);

  const comments = useMemo(
    () => (data ? data.comments.filter((c) => c.studentId === maHs).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)) : []),
    [data, maHs],
  );
  const months = useMemo(() => (data && student ? studentMonthlyAttendance(data, student) : []), [data, student]);

  if (gate) return <>{gate}</>;
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang tải hồ sơ…</div>;
  if (!student || !cls) {
    return <NotFoundBlock title="Không tìm thấy học sinh này" hint="Có thể em đã bị xoá hoặc đường dẫn chưa đúng." backHref={cls ? `/lop/${cls.id}` : "/lop"} backLabel={cls ? `Về lớp ${cls.name}` : "Về Lớp học"} />;
  }

  const name = fullNameOf(student);
  const left = isLeft(student);
  const roster = activeStudents(data, cls.id);
  const idx = roster.findIndex((s) => s.id === student.id);
  const prev = idx > 0 ? roster[idx - 1] : null;
  const next = idx >= 0 && idx < roster.length - 1 ? roster[idx + 1] : null;
  const hrefOf = (id: string) => `/lop/${cls.id}/hoc-sinh/${id}`;
  const concern = !left && student.flagged;

  const onTabKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const n = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : (i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[n].id);
    tabRefs.current[n]?.focus();
  };

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Crumbs items={[{ label: "Lớp học", href: "/lop" }, { label: cls.name, href: `/lop/${cls.id}` }, { label: name }]} />
        <div className="flex items-center gap-1">
          {prev ? (
            <Link href={hrefOf(prev.id)} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-content font-semibold text-brand-700 hover:bg-brand-100">
              <ChevronLeft className="size-4" aria-hidden /> Em trước
            </Link>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-1 px-3 text-content text-ink-500">
              <ChevronLeft className="size-4" aria-hidden /> Em trước
            </span>
          )}
          {next ? (
            <Link href={hrefOf(next.id)} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-content font-semibold text-brand-700 hover:bg-brand-100">
              Em sau · {String(next.order).padStart(2, "0")} <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : (
            <span className="inline-flex min-h-11 items-center gap-1 px-3 text-content text-ink-500">
              Em sau <ChevronRight className="size-4" aria-hidden />
            </span>
          )}
        </div>
      </div>

      {left && (
        <div className="mb-4 flex flex-wrap items-start gap-3 rounded-lg bg-brand-150 px-4 py-3 text-content text-ink-900" role="status">
          <Archive className="mt-0.5 size-5 shrink-0 text-brand-700" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-bold">
              {name} đã chuyển đi ngày {fmtDMY(student.leftAt!)}
            </p>
            <p className="text-ink-700">
              {student.toSchool ? `Đến ${student.toSchool}. ` : ""}Hồ sơ chỉ xem: điểm danh, nhận xét trước ngày chuyển vẫn được giữ, không thêm điểm danh mới. Mã HS {student.code}.
            </p>
          </div>
          <Button variant="outline" onClick={() => void actions.undoTransfer(student)}>
            <Undo2 className="size-4" aria-hidden /> Hoàn tác chuyển đi
          </Button>
        </div>
      )}

      <header className="prof-head">
        <StudentAvatar student={student} size={96} />
        <div className="id">
          <h1>{name}</h1>
          <p className="mt-1 text-content text-ink-700">
            Lớp {cls.name}
            {student.group ? ` · Tổ ${student.group}` : ""} · STT {String(student.order).padStart(2, "0")} · Mã HS <b className="tabular">{student.code}</b>
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            {left ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-[14px] font-semibold text-ink-600">Đã chuyển đi · {fmtDMY(student.leftAt!)}</span>
            ) : student.transferredIn ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[14px] font-semibold text-teal-700">Chuyển đến · {student.joinedAt ? fmtDMY(student.joinedAt) : ""}</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-1 text-[14px] font-semibold text-success-700">Đang học</span>
            )}
            {concern && (
              <span className="inline-flex items-center rounded-full bg-warning-50 px-2.5 py-1 text-[14px] font-semibold text-warning-700">
                <Sensitive>Cần quan tâm</Sensitive>
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {!left && (
            <Button
              className="min-h-12 px-6"
              onClick={() => {
                // "Thêm nhận xét" mở thẻ Ghi chú rồi đưa con trỏ vào ô nhập (sau khi thẻ hiện ra)
                setTab("nx");
                setTimeout(() => {
                  noteRef.current?.focus();
                  noteRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
                }, 0);
              }}
            >
              <Plus className="size-[18px]" aria-hidden /> Thêm nhận xét
            </Button>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-[18px]" aria-hidden /> In
          </Button>
          <ActionMenu
            trigger={<EllipsisVertical className="size-5" aria-hidden />}
            triggerLabel="Thao tác khác"
            triggerClassName="grid size-11 place-items-center rounded-full border border-line-200 bg-surface text-ink-700 hover:bg-brand-100"
            items={[{ key: "pdf", label: "Báo cáo học sinh (in / PDF)", icon: <FileDown />, href: `/lop/${cls.id}/hoc-sinh/${student.id}/bao-cao` }, ...(appliesToClass(cls) && !isLeft(student) ? [{ key: "handover", label: "Phiếu bàn giao lên lớp 6", icon: <GraduationCap />, href: `/lop/${cls.id}/ban-giao/${student.id}` }] : []), ...actions.menuItems(student)]}
          />
        </div>
      </header>

      <Card aria-label="Hồ sơ chi tiết">
        <div role="tablist" aria-label="Các mục hồ sơ" className="mb-4 flex gap-1 overflow-x-auto border-b border-line-100 no-print">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              aria-controls={`tp-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`min-h-11 shrink-0 border-b-[3px] px-4 text-content font-semibold ${tab === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-ink-700 hover:bg-brand-50"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 1. Thông tin chung */}
        <div id="tp-chung" role="tabpanel" aria-labelledby="tab-chung" hidden={tab !== "chung"}>
          <GeneralTab student={student} classLabel={cls.name} disabled={left} masked={masked} onTags={(tags) => actions.saveTags(student.id, tags)} />
        </div>

        {/* 2. Phụ huynh */}
        <div id="tp-ph" role="tabpanel" aria-labelledby="tab-ph" hidden={tab !== "ph"}>
          <GuardianTab student={student} onEdit={() => actions.openEdit(student)} />
        </div>

        {/* 3. Điểm danh */}
        <div id="tp-dd" role="tabpanel" aria-labelledby="tab-dd" hidden={tab !== "dd"}>
          <p className="mb-2 text-content text-ink-700">Chỉ so em với chính em theo tháng.{student.joinedAt ? ` Tính từ ngày vào lớp ${fmtDMY(student.joinedAt)}.` : ""}</p>
          {months.length === 0 ? (
            <p className="py-6 text-content text-ink-600">Chưa có buổi điểm danh nào.</p>
          ) : (
            months.map((m) => {
              const mm = Number(m.month.slice(5));
              const isCurrent = m.month === todayISO.slice(0, 7);
              return (
                <div key={m.month} className="month-row">
                  <b className="text-content">Tháng {mm}</b>
                  <div>
                    <ProgressBar value={m.present} max={m.days} label={`Tháng ${mm}: có mặt ${m.present}/${m.days} buổi`} />
                    <p className="mt-1 text-content text-ink-700">
                      <b>
                        {m.present}/{m.days}
                      </b>{" "}
                      buổi có mặt{isCurrent ? " (đến hôm nay)" : ""}
                      {m.absences.length === 0 && m.late.length === 0 && " · không vắng"}
                      {m.absences.length > 0 && (
                        <>
                          {" · vắng "}
                          {m.absences.map((a, i) => (
                            <span key={a.date}>
                              {i > 0 && "; "}
                              {a.mark === "P" ? "có phép" : "không phép"} {fmtDM(a.date)}
                              {a.reason && (
                                <>
                                  {" ("}
                                  <Sensitive>{a.reason}</Sensitive>
                                  {")"}
                                </>
                              )}
                            </span>
                          ))}
                        </>
                      )}
                      {m.late.length > 0 && ` · đi muộn ${m.late.length} (${m.late.map((l) => fmtDM(l.date)).join(", ")})`}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <AttendanceLegend />
        </div>

        {/* 4. Ghi chú / nhận xét */}
        <div id="tp-nx" role="tabpanel" aria-labelledby="tab-nx" hidden={tab !== "nx"}>
          <NotesTab studentId={student.id} comments={comments} todayISO={todayISO} noteRef={noteRef} canAdd={!left} />
        </div>

        {/* 5. Kết quả */}
        <div id="tp-kq" role="tabpanel" aria-labelledby="tab-kq" hidden={tab !== "kq"}>
          <StudentResults data={data} student={student} classGrade={cls.grade} />
        </div>
      </Card>
      {actions.node}
    </>
  );
}

function GeneralTab({ student, classLabel, disabled, masked, onTags }: { student: StudentRecord; classLabel: string; disabled: boolean; masked: boolean; onTags: (tags: string[]) => Promise<void> }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const add = async () => {
    const t = draft.trim();
    setDraft("");
    setAdding(false);
    if (t && !student.tags.includes(t)) await onTags([...student.tags, t]);
  };
  return (
    <>
      <dl className="kv">
        <dt>Họ và tên</dt>
        <dd>{fullNameOf(student)}</dd>
        <dt>Ngày sinh</dt>
        <dd>{student.dob ? fmtDMY(student.dob) : "Chưa nhập"}</dd>
        <dt>Giới tính</dt>
        <dd>{student.gender === "nam" ? "Nam" : student.gender === "nu" ? "Nữ" : "Chưa nhập"}</dd>
        <dt>Lớp · Tổ</dt>
        <dd>
          {classLabel}
          {student.group ? ` · Tổ ${student.group}` : ""}
        </dd>
        <dt>Mã học sinh</dt>
        <dd className="tabular">{student.code}</dd>
        <dt>Ngày vào lớp</dt>
        <dd>
          {student.joinedAt ? fmtDMY(student.joinedAt) : "Từ đầu năm"}
          {student.transferredIn && student.fromSchool ? ` · từ ${student.fromSchool}` : ""}
        </dd>
        {student.leftAt && (
          <>
            <dt>Chuyển đi</dt>
            <dd>
              {fmtDMY(student.leftAt)}
              {student.toSchool ? ` · đến ${student.toSchool}` : ""}
              {student.leaveNote ? ` · ${student.leaveNote}` : ""}
            </dd>
          </>
        )}
      </dl>
      <h2 className="mt-6 text-h3 font-bold text-ink-900">
        Thẻ ghi nhận <span className="font-normal text-ink-600">· Tags</span>
      </h2>
      <p className="mb-2 text-content text-ink-600">Chỉ giáo viên thấy. Dùng để nhớ nhanh, không hiển thị cho ai khác.</p>
      <div className="flex flex-wrap items-center gap-2">
        {student.tags.length === 0 && !adding && <p className="text-content text-ink-600">Chưa có thẻ nào.</p>}
        {student.tags.map((t) => (
          <span key={t} className={`inline-flex items-center gap-1 rounded-full py-1 pl-3 text-[14px] font-semibold ${masked ? "pr-3" : "pr-1"} ${masked ? "bg-surface-muted text-ink-600" : TAG_CLASS[tagTone(t)]}`}>
            <Sensitive>{t}</Sensitive>
            {!masked && !disabled && (
              <button type="button" onClick={() => void onTags(student.tags.filter((x) => x !== t))} aria-label={`Bỏ thẻ ${t}`} className="grid size-8 place-items-center rounded-full hover:bg-black/10">
                <X className="size-3.5" aria-hidden />
              </button>
            )}
          </span>
        ))}
        {!masked && !disabled && !adding && (
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden /> Thêm thẻ
          </Button>
        )}
        {!masked && !disabled && adding && (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void add();
            }}
          >
            <label className="sr-only" htmlFor="new-tag">
              Thẻ mới
            </label>
            <TextInput id="new-tag" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ví dụ: Chăm chỉ" maxLength={30} className="w-48" autoFocus />
            <Button type="submit">Lưu</Button>
            <Button variant="ghost" onClick={() => (setAdding(false), setDraft(""))}>
              Huỷ
            </Button>
          </form>
        )}
      </div>
    </>
  );
}
function GuardianTab({ student, onEdit }: { student: StudentRecord; onEdit: () => void }) {
  const g = student.guardian;
  const [shown, setShown] = useState(false);
  const masked = useMaskResults();
  // Số đầy đủ chỉ hiện 30 giây rồi tự che lại
  useEffect(() => {
    if (!shown) return;
    const id = setTimeout(() => setShown(false), 30_000);
    return () => clearTimeout(id);
  }, [shown]);
  const revealed = shown && !masked;
  if (!g || (!g.name && !g.phone)) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <p className="text-content text-ink-600">Chưa có thông tin phụ huynh của em này.</p>
        <Button variant="outline" onClick={onEdit}>
          Thêm thông tin phụ huynh
        </Button>
      </div>
    );
  }
  const initials = g.name.split(/\s+/).filter(Boolean).slice(-2).map((p) => p[0]).join("").toUpperCase() || "PH";
  const zalo = (g.zalo || g.phone || "").replace(/\D/g, "");
  return (
    <>
      <div className="flex items-center gap-3">
        <span aria-hidden className="inline-grid size-12 shrink-0 place-items-center rounded-full bg-avatar-1 text-content font-bold text-ink-900">
          {initials}
        </span>
        <div>
          <p className="text-body font-semibold text-ink-900">{g.name || "Chưa nhập tên"}</p>
          <p className="text-content text-ink-600">{g.relation} · người liên hệ chính</p>
        </div>
      </div>
      {g.phone ? (
        <>
          <div className="mt-3 flex items-center gap-2">
            <span className="tabular text-[18px] font-semibold text-ink-900" aria-label={revealed ? "Số điện thoại" : "Số điện thoại đang che bớt"}>
              <Sensitive>{revealed ? g.phone : maskPhone(g.phone)}</Sensitive>
            </span>
            {!masked && (
              <button
                type="button"
                onClick={() => setShown(!revealed)}
                aria-label={revealed ? "Che số lại" : "Hiện số đầy đủ trong 30 giây"}
                title={revealed ? "Che số lại" : "Hiện số trong 30 giây"}
                className="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
              >
                {revealed ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {/* QA N-04: đang che thì KHÔNG đưa số vào href (rê chuột lộ số ở thanh trạng thái). Nút tắt, bỏ che để gọi. */}
            {masked ? (
              <>
                <button type="button" disabled title="Đang che kết quả: tắt che để gọi" className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full bg-surface-muted px-5 text-content font-semibold text-ink-600">
                  <Phone className="size-[18px]" aria-hidden /> Gọi
                </button>
                {zalo && (
                  <button type="button" disabled title="Đang che kết quả: tắt che để nhắn Zalo" className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full bg-surface-muted px-5 text-content font-semibold text-ink-600">
                    <MessageCircle className="size-[18px]" aria-hidden /> Nhắn Zalo
                  </button>
                )}
              </>
            ) : (
              <>
                <a href={`tel:${g.phone}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-150 px-5 text-content font-semibold text-brand-700 hover:bg-brand-200">
                  <Phone className="size-[18px]" aria-hidden /> Gọi
                </a>
                {zalo && (
                  <a href={`https://zalo.me/${zalo}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-150 px-5 text-content font-semibold text-brand-700 hover:bg-brand-200">
                    <MessageCircle className="size-[18px]" aria-hidden /> Nhắn Zalo <span className="sr-only">(mở trong tab mới)</span>
                  </a>
                )}
              </>
            )}
          </div>
          <p className="mt-3 text-content text-ink-600">Nút sẽ mở ứng dụng điện thoại hoặc Zalo trên máy. Sprout không tự gửi tin. Số điện thoại che 3 số giữa theo mặc định.</p>
        </>
      ) : (
        <p className="mt-3 text-content text-ink-600">
          Chưa có số điện thoại.{" "}
          <button type="button" onClick={onEdit} className="font-semibold text-brand-700 underline underline-offset-2">
            Thêm số
          </button>
        </p>
      )}
    </>
  );
}

function NotesTab({ studentId, comments, todayISO, noteRef, canAdd }: { studentId: string; comments: { id: string; date: string; text: string }[]; todayISO: string; noteRef: React.RefObject<HTMLTextAreaElement | null>; canAdd: boolean }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const [text, setText] = useState("");
  const [date, setDate] = useState(todayISO);
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const effectiveDate = date || todayISO;

  const save = async () => {
    if (!text.trim()) return setError("Cô viết vài chữ trước khi lưu nhé.");
    if (effectiveDate > todayISO) return setError("Ngày chưa tới.");
    setSaving(true);
    try {
      await repo.addComment(studentId, effectiveDate, text, new Date());
      await reload();
      setText("");
      setError(undefined);
      toast("success", "Đã lưu nhận xét.");
    } catch {
      toast("error", "Chưa lưu được. Nội dung vẫn còn trong ô, cô bấm Lưu lại nhé.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {canAdd && (
        <form
          className="flex flex-col gap-3 rounded-lg bg-brand-50 p-4 no-print"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Field label="Ngày">{(a) => <TextInput {...a} type="date" value={effectiveDate} max={todayISO} onChange={(e) => setDate(e.target.value)} className="max-w-[200px]" />}</Field>
          <Field label="Nhận xét (không bắt buộc phải viết thường xuyên)" error={error}>
            {(a) => <TextArea {...a} ref={noteRef} value={text} onChange={(e) => (setText(e.target.value), setError(undefined))} placeholder="Ví dụ: Em đọc to, rõ hơn trong giờ Tiếng Việt." maxLength={1000} />}
          </Field>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chèn nhanh">
            {QUICK.map((q) => (
              <button key={q.label} type="button" onClick={() => setText((t) => (t ? `${t.trimEnd()} ${q.text}` : q.text))} className="min-h-11 rounded-full border border-line-200 bg-surface px-4 text-content font-semibold text-ink-900 hover:bg-brand-100">
                {q.label}
              </button>
            ))}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              Lưu nhận xét
            </Button>
          </div>
        </form>
      )}
      {comments.length === 0 ? (
        <div className="flex flex-col items-center gap-1 px-4 py-8 text-center">
          <h2 className="text-h3 font-bold text-ink-900">Chưa có nhận xét nào.</h2>
          <p className="text-content text-ink-600">Khi cần ghi nhớ điều gì về em, viết vào ô phía trên.</p>
        </div>
      ) : (
        <div className="mt-3">
          {comments.map((c) => (
            <article key={c.id} className="comment-item">
              <time dateTime={c.date} className="text-content font-bold">
                {fmtDMY(c.date)}
              </time>
              <p className="mt-1 text-content text-ink-900">
                <Sensitive>{c.text}</Sensitive>
              </p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
