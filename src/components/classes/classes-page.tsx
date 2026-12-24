"use client";
import { FlaskConical, Plus, Star, TriangleAlert, UserCheck, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, ButtonLink, Card, ProgressBar } from "@/components/ui/primitives";
import { Placeholder } from "@/components/ui/placeholder";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { classSize } from "@/lib/classroom";
import { programProgress } from "@/lib/lesson-plans";
import { isActiveInWeek } from "@/lib/schedule";
import { attendanceFor } from "@/lib/dashboard";
import { schoolWeekNumber, toISODate } from "@/lib/date";
import type { AppData, ClassRecord } from "@/lib/db/types";
import { subjectName } from "@/lib/subjects";
import { useRouter } from "next/navigation";
import { AddClassModal } from "./add-class-modal";
import { PageHead, useDataGate } from "./bits";

function ClassCard({ cls, data, todayISO, week }: { cls: ClassRecord; data: AppData; todayISO: string; week: number }) {
  const size = classSize(data, cls.id);
  const homeroom = cls.role === "homeroom";
  const att = homeroom ? attendanceFor(data, cls.id, todayISO) : null;
  const progress = useMemo(() => (homeroom ? programProgress(data.lessonPlans, cls.id) : null), [homeroom, data.lessonPlans, cls.id]);
  const weeklySlots = data.schedule.filter((s) => s.classId === cls.id && isActiveInWeek(s, Math.max(1, week))).length;
  const subject = cls.subjectId ? subjectName(cls.subjectId) : "";
  const headingId = `lop-${cls.id}`;

  return (
    <article className="class-card" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center gap-2">
        {homeroom ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-150 px-2.5 py-0.5 text-[14px] font-semibold text-brand-700">
            <Star className="size-3.5" aria-hidden /> Chủ nhiệm
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[14px] font-semibold text-teal-700">
            <FlaskConical className="size-3.5" aria-hidden /> Dạy {subject}
          </span>
        )}
        <span className="text-content text-ink-600">
          Khối {cls.grade}
          {cls.room ? ` · ${cls.room}` : ""}
        </span>
      </div>
      <h2 id={headingId}>
        <Link href={`/lop/${cls.id}`} className="inline-flex min-h-11 items-center rounded-md hover:underline">
          Lớp {cls.name}
        </Link>
      </h2>
      <div className="facts">
        <div className="fact">
          <b>
            {size.count}/{size.max}
          </b>
          <span>Học sinh đang học</span>
        </div>
        {homeroom && att ? (
          <div className="fact">
            <b>{att.taken ? `${att.present}/${att.total}` : "—"}</b>
            <span>{att.taken ? "Có mặt hôm nay" : "Chưa điểm danh hôm nay"}</span>
          </div>
        ) : (
          <div className="fact">
            <b>{weeklySlots} tiết</b>
            <span>{subject || "Môn"} mỗi tuần</span>
          </div>
        )}
      </div>
      {size.over && (
        <div className="flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2.5 text-content text-ink-900" role="note">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden />
          <span>
            Vượt sĩ số tối đa đã cài ({size.max}). <Link href="/cai-dat#nam-hoc" className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">Xem cài đặt</Link>
          </span>
        </div>
      )}
      {progress ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between text-content">
            <span className="text-ink-700">Tiến độ chương trình</span>
            <b className="tabular">{progress.percent}%</b>
          </div>
          <ProgressBar value={progress.done} max={progress.total} label={`Tiến độ chương trình lớp ${cls.name}`} />
          <p className="text-content text-ink-600">
            {progress.done}/{progress.total} bài đã dạy · Toán · Tiếng Việt · Mĩ thuật
          </p>
        </div>
      ) : (
        !homeroom && (
          <p className="text-content text-ink-600">
            {size.over ? "" : size.free > 0 ? `Còn ${size.free} chỗ trước khi chạm sĩ số tối đa. ` : ""}
            Chưa có dữ liệu chương trình {subject} 5 nên chưa có tiến độ.
          </p>
        )
      )}
      <div className="foot">
        <ButtonLink href={`/lop/${cls.id}`} variant="soft">
          <Users className="size-[18px]" aria-hidden /> Danh sách học sinh
        </ButtonLink>
        {homeroom && (
          <ButtonLink href={`/lop/${cls.id}/diem-danh`} variant="outline">
            <UserCheck className="size-[18px]" aria-hidden /> Điểm danh
          </ButtonLink>
        )}
      </div>
    </article>
  );
}

export function ClassesPage() {
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  const data = state.data;
  const classes = data?.classes ?? [];
  const homeroom = classes.find((c) => c.role === "homeroom");
  const total = data ? classes.reduce((n, c) => n + classSize(data, c.id).count, 0) : 0;
  const todayISO = now ? toISODate(now) : "";
  const week = data?.settings && now ? schoolWeekNumber(now, data.settings.week1Start) : 0;
  const year = data?.settings?.schoolYear.replace("-", "–");

  const ready = !gate && data && now;
  return (
    <>
      <PageHead
        title="Lớp học của tôi"
        sub={
          ready ? (
            <>
              <span lang="en">My classes</span> · {classes.length} lớp · {total} học sinh đang học · Năm học {year}
            </>
          ) : undefined
        }
        actions={
          ready && classes.length > 0 ? (
            <>
              <Button variant="outline" onClick={() => setAdding(true)}>
                <Plus className="size-[18px]" aria-hidden /> Thêm lớp
              </Button>
              {homeroom && (
                <ButtonLink href={`/lop/${homeroom.id}/diem-danh`} className="min-h-12 px-6">
                  <UserCheck className="size-[18px]" aria-hidden /> Điểm danh lớp {homeroom.name}
                </ButtonLink>
              )}
            </>
          ) : undefined
        }
      />

      {gate}
      {!gate && !ready && <div className="text-content text-ink-600" role="status">Đang tải danh sách lớp…</div>}
      {ready && classes.length === 0 && (
        <Card className="mx-auto flex max-w-[560px] flex-col items-center gap-2 p-8 text-center">
          <Placeholder id="p13" className="h-[180px] w-[240px]" />
          <h2 className="mt-2 text-h2 font-bold text-ink-900">Chưa có lớp nào</h2>
          <p className="text-content text-ink-600">Thêm lớp đầu tiên, rồi thêm từng học sinh vào lớp.</p>
          <Button className="mt-2 min-h-12 px-6" onClick={() => setAdding(true)}>
            <Plus className="size-[18px]" aria-hidden /> Thêm lớp
          </Button>
        </Card>
      )}
      {ready && classes.length > 0 && (
        <div className="class-grid">
          {classes.map((c) => (
            <ClassCard key={c.id} cls={c} data={data} todayISO={todayISO} week={week} />
          ))}
        </div>
      )}
      <AddClassModal open={adding} onClose={() => setAdding(false)} onCreated={(id) => router.push(`/lop/${id}`)} />
    </>
  );
}
