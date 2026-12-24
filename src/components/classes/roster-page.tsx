"use client";
import { EllipsisVertical, Flag, Plus, Search, SearchX, TriangleAlert, UserCheck, UserPlus, LogOut, FileUp, FileDown, BookOpenCheck, GraduationCap, UserRound } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { ActionMenu } from "@/components/ui/menu";
import { Button, ButtonLink, Card } from "@/components/ui/primitives";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { activeStudents, classSize, filterRoster, groupCounts, isLeft, markOnDate, studentsOfClass, type RosterFilter } from "@/lib/classroom";
import { concernStudents } from "@/lib/dashboard";
import { schoolWeekNumber, toISODate } from "@/lib/date";
import { fullNameOf, type StudentRecord } from "@/lib/db/types";
import { appliesToClass } from "@/lib/handover";
import { subjectName } from "@/lib/subjects";
import { AttendanceLegend, Crumbs, NotFoundBlock, PageHead, StudentAvatar, WeekCells, fmtDM, fmtDMY, stateWord, useDataGate } from "./bits";
import { useStudentActions } from "./student-actions";

function FilterChip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-content font-semibold ${
        pressed ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"
      }`}
    >
      {children}
    </button>
  );
}

const Count = ({ n }: { n: number }) => <span className="tabular font-bold">{n}</span>;

export function RosterPage() {
  const { maLop } = useParams<{ maLop: string }>();
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const [filter, setFilter] = useState<RosterFilter>("all");
  const [group, setGroup] = useState(1);
  const [query, setQuery] = useState("");
  const todayISO = now ? toISODate(now) : "";
  const actions = useStudentActions(maLop, todayISO);

  const data = state.data;
  const cls = data?.classes.find((c) => c.id === maLop);
  const all = useMemo(() => (data ? studentsOfClass(data, maLop) : []), [data, maLop]);
  const concernIds = useMemo(() => new Set(data && now ? concernStudents(data, maLop, now).map((c) => c.student.id) : []), [data, now, maLop]);
  const shown = useMemo(() => filterRoster(all, { filter, group, query, concernIds }), [all, filter, group, query, concernIds]);
  const groups = useMemo(() => groupCounts(all), [all]);

  if (gate) return <>{gate}</>;
  if (!data || !now) return <div role="status" className="text-content text-ink-600">Đang tải danh sách học sinh…</div>;
  if (!cls) {
    return <NotFoundBlock title="Không tìm thấy lớp này" hint="Có thể lớp đã bị xoá hoặc đường dẫn chưa đúng." backHref="/lop" backLabel="Về Lớp học" />;
  }

  const size = classSize(data, cls.id);
  const leftCount = all.filter(isLeft).length;
  const concernCount = activeStudents(data, cls.id).filter((s) => s.flagged || concernIds.has(s.id)).length;
  const week = data.settings ? schoolWeekNumber(now, data.settings.week1Start) : 0;
  const teacher = data.teacher;
  const homeroom = cls.role === "homeroom";
  const t = `${teacher?.honorific ?? "Cô"} ${teacher?.displayName ?? ""}`.trim();

  const todayWord = (s: StudentRecord) => stateWord(markOnDate(data, s, cls.id, todayISO));
  const groupActive = filter === "group";

  const emptyTitle =
    filter === "concern" ? "Không có em nào cần quan tâm. Tuyệt vời!" : filter === "left" ? "Chưa có em nào chuyển đi." : all.length === 0 ? "Lớp chưa có học sinh" : "Không thấy học sinh nào khớp";
  const emptyHint =
    filter === "concern" || filter === "left" ? null : all.length === 0 ? "Thêm học sinh đầu tiên của lớp, từng em một." : "Thử gõ tên gọi (ví dụ “Khang”), hoặc chọn “Tất cả”.";

  return (
    <>
      <Crumbs items={[{ label: "Lớp học", href: "/lop" }, { label: cls.name }]} />
      <PageHead
        title={`Lớp ${cls.name} · Danh sách học sinh`}
        sub={
          <>
            <span lang="en">Students</span> · {size.count}/{size.max} đang học{cls.room ? ` · ${cls.room}` : ""} ·{" "}
            {homeroom ? `GV chủ nhiệm ${t}` : `${t} dạy ${cls.subjectId ? subjectName(cls.subjectId) : "môn"}`}
          </>
        }
        actions={
          <>
            <Button variant="outline" onClick={actions.openAdd}>
              <UserPlus className="size-[18px]" aria-hidden /> Thêm học sinh
            </Button>
            <ActionMenu
              trigger={<>Thêm ▾</>}
              triggerClassName="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-200 bg-surface px-5 text-content font-semibold text-ink-900 hover:bg-brand-50"
              width={260}
              items={[
                { key: "imp", label: "Nhập từ file", icon: <FileUp />, href: `/lop/${cls.id}/nhap-xuat` },
                { key: "exp", label: "Xuất danh sách", icon: <FileDown />, href: `/lop/${cls.id}/nhap-xuat?tab=xuat` },
                ...(homeroom ? [{ key: "book", label: "Sổ chủ nhiệm", icon: <BookOpenCheck />, href: `/lop/${cls.id}/so-chu-nhiem` }] : []),
                ...(appliesToClass(cls) ? [{ key: "handover", label: "Bàn giao lên lớp 6", icon: <GraduationCap />, href: `/lop/${cls.id}/ban-giao` }] : []),
              ]}
            />
            {homeroom && (
              <ButtonLink href={`/lop/${cls.id}/diem-danh`} className="min-h-12 px-6">
                <UserCheck className="size-[18px]" aria-hidden /> Điểm danh hôm nay
              </ButtonLink>
            )}
          </>
        }
      />

      {size.over && (
        <div role="note" className="mb-4 flex items-start gap-2 rounded-lg bg-warning-50 px-4 py-3 text-content text-ink-900">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
          <span>
            Lớp đang có {size.count}/{size.max} em, vượt sĩ số tối đa đã cài. Đây chỉ là nhắc nhẹ, cô vẫn dùng bình thường.{" "}
            <Link href="/cai-dat#nam-hoc" className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
              Xem cài đặt
            </Link>
          </span>
        </div>
      )}

      <Card aria-label={`Danh sách học sinh lớp ${cls.name}`}>
        <div className="mb-3.5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <div role="group" aria-label="Lọc học sinh" className="flex flex-wrap items-center gap-2">
            <FilterChip pressed={filter === "all"} onClick={() => setFilter("all")}>
              Tất cả <Count n={size.count} />
            </FilterChip>
            <FilterChip pressed={filter === "concern"} onClick={() => setFilter("concern")}>
              <Flag className="size-4" aria-hidden /> Cần quan tâm <Count n={concernCount} />
            </FilterChip>
            <ActionMenu
              alignLeft
              width={200}
              trigger={<>{groupActive ? `Tổ ${group}` : "Tổ"} ▾</>}
              triggerClassName={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-content font-semibold ${
                groupActive ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"
              }`}
              items={[1, 2, 3, 4].map((g) => ({
                key: `t${g}`,
                label: `Tổ ${g} · ${groups.get(g) ?? 0} em`,
                onSelect: () => {
                  setGroup(g);
                  setFilter("group");
                },
              }))}
            />
            <FilterChip pressed={filter === "left"} onClick={() => setFilter("left")}>
              <LogOut className="size-4" aria-hidden /> Đã chuyển đi <Count n={leftCount} />
            </FilterChip>
          </div>
          <div className="grow" />
          <label className="relative block w-full sm:w-60">
            <span className="sr-only">Tìm tên trong lớp</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-500" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên trong lớp…"
              className="min-h-11 w-full rounded-full border border-ink-300 bg-surface pr-4 pl-10 text-content text-ink-900 outline-none placeholder:text-ink-400 focus-visible:border-brand-600"
            />
          </label>
        </div>

        {shown.length > 0 && (
          <div className="overflow-x-auto">
            <table className="tbl roster stack-sm">
              <caption className="sr-only">
                Học sinh lớp {cls.name}, xếp theo số thứ tự. Đang hiển thị {shown.length} em.
              </caption>
              <thead>
                <tr>
                  <th className="stt" scope="col">
                    STT
                  </th>
                  <th scope="col">Họ tên</th>
                  <th scope="col" className="sm-hide">
                    Điểm danh tuần {week || ""} <span className="font-normal">(T2–T6)</span>
                  </th>
                  <th className="act" scope="col">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s, i) => {
                  const left = isLeft(s);
                  const concern = !left && (s.flagged || concernIds.has(s.id));
                  const name = fullNameOf(s);
                  const href = `/lop/${cls.id}/hoc-sinh/${s.id}`;
                  return (
                    <tr key={s.id}>
                      <td className="stt">{left ? "—" : String(s.order).padStart(2, "0")}</td>
                      <td>
                        <Link href={href} className="person">
                          <StudentAvatar student={s} size={36} />
                          <span>
                            <span className="person-name">{name}</span>
                            <span className="person-sub">
                              {left ? (
                                <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 text-[14px] font-semibold text-ink-600">Đã chuyển đi {fmtDMY(s.leftAt!)}</span>
                              ) : (
                                <>
                                  {s.group ? `Tổ ${s.group}` : "Chưa chia tổ"}
                                  {s.transferredIn && s.joinedAt && (
                                    <>
                                      {" · "}
                                      <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-0.5 text-[14px] font-semibold text-teal-700">Chuyển đến {fmtDM(s.joinedAt)}</span>
                                    </>
                                  )}
                                  {concern && (
                                    <>
                                      {" "}
                                      <span className="inline-flex items-center gap-1 rounded-full bg-warning-50 px-2 py-0.5 text-[14px] font-semibold text-warning-700">
                                        <Sensitive>
                                          <Flag className="size-3.5" aria-hidden /> Cần quan tâm
                                        </Sensitive>
                                      </span>
                                    </>
                                  )}
                                  <span className="md:hidden"> · Hôm nay: {todayWord(s)}</span>
                                </>
                              )}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="sm-hide">
                        {left ? <span className="text-ink-600">Không điểm danh từ ngày chuyển</span> : <WeekCells data={data} student={s} todayISO={todayISO} />}
                      </td>
                      <td className="act">
                        <span className="row-act">
                          <ButtonLink href={href} variant="soft" className="max-md:hidden">
                            Hồ sơ
                          </ButtonLink>
                          <ActionMenu
                            up={i >= shown.length - 3 && shown.length > 4}
                            trigger={<EllipsisVertical className="size-5" aria-hidden />}
                            triggerLabel={`Thêm thao tác: ${name}`}
                            triggerClassName="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100"
                            items={[{ key: "open", label: "Mở hồ sơ", icon: <UserRound />, href }, ...actions.menuItems(s)]}
                          />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {shown.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <SearchX className="size-9 text-ink-500" aria-hidden />
            <h2 className="mt-1 text-h3 font-bold text-ink-900">{emptyTitle}</h2>
            {emptyHint && <p className="max-w-[420px] text-content text-ink-600">{emptyHint}</p>}
            {all.length === 0 ? (
              <Button className="mt-2" onClick={actions.openAdd}>
                <Plus className="size-[18px]" aria-hidden /> Thêm học sinh
              </Button>
            ) : (
              filter !== "all" || query ? (
                <Button
                  variant="outline"
                  className="mt-2"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  Xem tất cả
                </Button>
              ) : null
            )}
          </div>
        )}

        {homeroom && shown.length > 0 && filter !== "left" && <AttendanceLegend />}
      </Card>
      {actions.node}
    </>
  );
}
