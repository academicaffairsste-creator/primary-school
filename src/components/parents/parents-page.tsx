"use client";
/**
 * Trang Phụ huynh: Danh bạ, Sổ liên lạc, Mẫu tin nhắn. Công cụ của giáo viên: không có tài khoản phụ huynh, app không gửi/nhận tin.
 * Lớp, tab và bộ lọc nằm trong địa chỉ (?lop=&muc=&hs=&loc=) nên tải lại trang vẫn giữ, và nơi khác liên kết thẳng tới được.
 */
import { BookUser, MessageSquareText, NotebookPen, School } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LoadingBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { ButtonLink, Card } from "@/components/ui/primitives";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { activeStudents } from "@/lib/classroom";
import { toISODate } from "@/lib/date";
import type { AppData, StudentRecord } from "@/lib/db/types";
import { homeroomOf } from "@/components/lesson-plans/bits";
import { ContactFormModal, type ContactFormTarget } from "./contact-form-modal";
import { DirectoryPanel } from "./directory-panel";
import { GuardianModal } from "./guardian-modal";
import { LogPanel } from "./log-panel";
import { TemplatesPanel } from "./templates-panel";

type TabId = "danh-ba" | "so-lien-lac" | "mau-tin";
const TABS: TabItem<TabId>[] = [
  { id: "danh-ba", label: "Danh bạ", icon: <BookUser className="size-[18px] max-sm:hidden" aria-hidden /> },
  { id: "so-lien-lac", label: "Sổ liên lạc", icon: <NotebookPen className="size-[18px] max-sm:hidden" aria-hidden /> },
  { id: "mau-tin", label: "Mẫu tin nhắn", icon: <MessageSquareText className="size-[18px] max-sm:hidden" aria-hidden /> },
];

const SUB = (
  <>
    <span lang="en">Parents</span> · Danh bạ và ghi chép của giáo viên. Sprout không gửi tin, chỉ mở Zalo hoặc điện thoại trên máy.
  </>
);

export function ParentsPage() {
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  if (gate || !state.data || !now) {
    return (
      <>
        <PageHead title="Phụ huynh" sub={SUB} />
        {gate ?? <LoadingBlock label="Đang tải danh bạ…" />}
      </>
    );
  }
  if (state.data.classes.length === 0) {
    return (
      <>
        <PageHead title="Phụ huynh" sub={SUB} />
        <Card className="mx-auto mt-6 flex max-w-[520px] flex-col items-center gap-3 p-8 text-center">
          <School className="size-10 text-ink-500" aria-hidden />
          <h2 className="text-h3 font-bold text-ink-900">Chưa có lớp nào</h2>
          <p className="text-content text-ink-600">Cô/thầy thêm lớp và học sinh trước, danh bạ phụ huynh sẽ hiện ở đây.</p>
          <ButtonLink href="/lop">Về Lớp học</ButtonLink>
        </Card>
      </>
    );
  }
  return <Parents data={state.data} todayISO={toISODate(now)} />;
}

/** Đổi tham số trên địa chỉ mà không tải lại trang (Next đồng bộ replaceState với useSearchParams). "" = bỏ tham số. */
function updateUrl(patch: Record<string, string>) {
  const params = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(patch)) {
    if (v) params.set(k, v);
    else params.delete(k);
  }
  const qs = params.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

function Parents({ data, todayISO }: { data: AppData; todayISO: string }) {
  const search = useSearchParams();
  const [form, setForm] = useState<ContactFormTarget | null>(null);
  const [guardianOf, setGuardianOf] = useState<StudentRecord | null>(null);

  const picked = data.students.find((s) => s.id === search.get("hs"));
  const cls = data.classes.find((c) => c.id === (picked?.classId ?? search.get("lop"))) ?? homeroomOf(data)!;
  const tab = TABS.find((t) => t.id === search.get("muc"))?.id ?? "danh-ba";
  const students = activeStudents(data, cls.id);
  const logFor = (s: StudentRecord) => setForm({ studentId: s.id, method: tab === "mau-tin" ? "zalo" : undefined });

  return (
    <>
      <PageHead
        title={`Phụ huynh · Lớp ${cls.name}`}
        sub={SUB}
        actions={
          data.classes.length > 1 ? (
            <label className="flex items-center gap-2">
              <span className="text-content font-semibold text-ink-900">Lớp</span>
              <select value={cls.id} onChange={(e) => updateUrl({ lop: e.target.value, hs: "" })} aria-label="Chọn lớp" className="min-h-11 rounded-full border border-ink-300 bg-surface px-4 text-body text-ink-900 outline-none focus-visible:border-brand-600">
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : undefined
        }
      />
      <Tabs label="Các phần của trang Phụ huynh" value={tab} items={TABS} onChange={(id) => updateUrl({ muc: id === "danh-ba" ? "" : id })} idPrefix="ph" />

      {/* Giữ cả ba phần trong trang (ẩn phần không xem) để chữ đang soạn, từ khoá tìm không mất khi đổi tab */}
      <div role="tabpanel" id="ph-panel-danh-ba" aria-labelledby="ph-tab-danh-ba" hidden={tab !== "danh-ba"}>
        <DirectoryPanel cls={cls} students={students} onLog={logFor} onEditGuardian={setGuardianOf} />
      </div>
      <div role="tabpanel" id="ph-panel-so-lien-lac" aria-labelledby="ph-tab-so-lien-lac" hidden={tab !== "so-lien-lac"}>
        <LogPanel
          data={data}
          cls={cls}
          todayISO={todayISO}
          studentId={picked?.id ?? ""}
          followUpOnly={search.get("loc") === "theo-doi"}
          onStudent={(id) => updateUrl({ hs: id, lop: cls.id })}
          onFollowUpOnly={(on) => updateUrl({ loc: on ? "theo-doi" : "" })}
          onForm={setForm}
        />
      </div>
      <div role="tabpanel" id="ph-panel-mau-tin" aria-labelledby="ph-tab-mau-tin" hidden={tab !== "mau-tin"}>
        <TemplatesPanel cls={cls} teacher={data.teacher} students={students} onLog={logFor} onEditGuardian={setGuardianOf} />
      </div>

      <ContactFormModal target={form} classId={cls.id} todayISO={todayISO} onClose={() => setForm(null)} />
      <GuardianModal student={guardianOf} onClose={() => setGuardianOf(null)} />
    </>
  );
}
