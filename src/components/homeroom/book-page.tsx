"use client";
/** Sổ chủ nhiệm (mockup so-chu-nhiem.html): tuỳ chọn nội dung, xem trước A4, in / Lưu PDF bằng hộp in của trình duyệt. */
import { FileText, NotebookText, Printer, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { Button, Card } from "@/components/ui/primitives";
import { SelectInput, TextInput } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { formatDateVN, parseISODate, toISODate } from "@/lib/date";
import { BOOK_SECTIONS, DEFAULT_BOOK_SECTIONS, buildHomeroomBook, docHeader, resolveRange, type BookSection, type PeriodKind, type PhoneMode } from "@/lib/homeroom-book";
import { BookPapers } from "./book-papers";
import { NotesPanel } from "./notes-panel";

type Tab = "xem" | "ghi-chep";

const PERIODS: { id: PeriodKind; label: string }[] = [
  { id: "hk1", label: "Học kỳ 1" },
  { id: "hk2", label: "Học kỳ 2" },
  { id: "year", label: "Cả năm học" },
  { id: "custom", label: "Từ ngày… đến ngày…" },
];

const fmt = (iso: string) => formatDateVN(parseISODate(iso));

export function HomeroomBookPage() {
  const { maLop } = useParams<{ maLop: string }>();
  const search = useSearchParams();
  const gate = useDataGate();
  const { state } = useAppData();
  const now = useNow();
  const [tab, setTab] = useState<Tab>(search.get("tab") === "ghi-chep" ? "ghi-chep" : "xem");
  const [period, setPeriod] = useState<PeriodKind | null>(null);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [sections, setSections] = useState<Set<BookSection>>(new Set(DEFAULT_BOOK_SECTIONS));
  const [phone, setPhone] = useState<PhoneMode>("full");

  const data = state.data;
  const settings = data?.settings;
  const todayISO = now ? toISODate(now) : "";
  const kind: PeriodKind = period ?? (settings?.semester === 2 ? "hk2" : "hk1");

  const range = useMemo(() => {
    if (!settings || !todayISO) return null;
    return resolveRange(settings, { kind, custom: kind === "custom" && customFrom && customTo ? { from: customFrom, to: customTo } : undefined }, todayISO);
  }, [settings, todayISO, kind, customFrom, customTo]);
  const book = useMemo(() => (data && range ? buildHomeroomBook(data, maLop, range) : null), [data, range, maLop]);

  if (gate) return <>{gate}</>;
  if (!data || !now || !range) return <div role="status" className="text-content text-ink-600">Đang chuẩn bị Sổ chủ nhiệm…</div>;
  const cls = data.classes.find((c) => c.id === maLop);
  if (!cls || !book) return <NotFoundBlock title="Không tìm thấy lớp này" hint="Có thể lớp đã bị xoá hoặc đường dẫn chưa đúng." backHref="/lop" backLabel="Về Lớp học" />;
  if (cls.role !== "homeroom") {
    return (
      <NotFoundBlock
        title={`Sổ chủ nhiệm chỉ dành cho lớp chủ nhiệm`}
        hint={`Lớp ${cls.name} là lớp dạy bộ môn nên không có Sổ chủ nhiệm.`}
        backHref={`/lop/${cls.id}`}
        backLabel={`Về lớp ${cls.name}`}
      />
    );
  }

  const header = docHeader(settings);
  const periodName = kind === "custom" ? `Từ ${fmt(range.from)} đến ${fmt(range.to)}` : (PERIODS.find((p) => p.id === kind)?.label ?? "");
  const toggle = (id: BookSection, on: boolean) =>
    setSections((cur) => {
      const n = new Set(cur);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
  const print = () => {
    if (tab !== "xem") {
      setTab("xem");
      setTimeout(() => window.print(), 150);
    } else window.print();
  };
  const customInvalid = kind === "custom" && (!customFrom || !customTo);
  const noSection = sections.size === 0;

  return (
    <>
      <div className="no-print">
        <Crumbs items={[{ label: "Lớp học", href: "/lop" }, { label: cls.name, href: `/lop/${cls.id}` }, { label: "Sổ chủ nhiệm" }]} />
        <PageHead
          title={`Sổ chủ nhiệm · Lớp ${cls.name}`}
          sub={
            <>
              <span lang="en">Homeroom record</span> · Hồ sơ của giáo viên chủ nhiệm (khoản 2 Điều 21, TT15/2026) · Mẫu đề xuất, bật/tắt từng mục
            </>
          }
          actions={
            <Button onClick={print} disabled={noSection || customInvalid}>
              <Printer className="size-[18px]" aria-hidden /> In / Lưu PDF
            </Button>
          }
        />
        <Tabs
          label="Sổ chủ nhiệm"
          idPrefix="sc"
          value={tab}
          onChange={setTab}
          items={[
            { id: "xem", label: "Xem trước & in", icon: <FileText className="size-[18px]" aria-hidden /> },
            { id: "ghi-chep", label: "Ghi chép công tác chủ nhiệm", icon: <NotebookText className="size-[18px]" aria-hidden /> },
          ]}
        />
      </div>

      <div id="sc-panel-xem" role="tabpanel" aria-labelledby="sc-tab-xem" hidden={tab !== "xem"}>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-[18px] lg:grid-cols-[300px_minmax(0,1fr)] print:block">
          <Card as="div" className="no-print" aria-label="Tuỳ chọn bản in">
            <div className="flex flex-col gap-4">
              <div>
                <label htmlFor="sc-period" className="mb-1.5 block text-content font-semibold text-ink-900">
                  Khoảng thời gian
                </label>
                <SelectInput id="sc-period" value={kind} onChange={(e) => setPeriod(e.target.value as PeriodKind)}>
                  {PERIODS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </SelectInput>
                {kind === "custom" ? (
                  <div className="mt-2 flex flex-col gap-2">
                    <label className="text-content">
                      <span className="mb-1 block font-semibold">Từ ngày</span>
                      <TextInput type="date" value={customFrom} max={todayISO} onChange={(e) => setCustomFrom(e.target.value)} />
                    </label>
                    <label className="text-content">
                      <span className="mb-1 block font-semibold">Đến ngày</span>
                      <TextInput type="date" value={customTo} max={todayISO} onChange={(e) => setCustomTo(e.target.value)} />
                    </label>
                    {customInvalid && <p className="text-content text-ink-600">Cô chọn cả hai ngày để xem trước.</p>}
                  </div>
                ) : (
                  <p className="mt-1.5 text-[15px] leading-5 text-ink-600">
                    {fmt(range.from)} – {range.to === todayISO ? "nay" : fmt(range.to)}. Học kỳ 1 tính 18 tuần, học kỳ 2 tính 17 tuần từ tuần 1 ({fmt(settings!.week1Start)}).
                  </p>
                )}
              </div>
              <div>
                <p className="mb-1 text-content font-semibold text-ink-900">Các mục (theo thứ tự in)</p>
                <ul>
                  {BOOK_SECTIONS.map((s) => (
                    <li key={s.id}>
                      <Switch checked={sections.has(s.id)} onChange={(v) => toggle(s.id, v)} label={s.label} hint={s.hint} className="w-full" />
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <label htmlFor="sc-phone" className="mb-1.5 block text-content font-semibold text-ink-900">
                  SĐT phụ huynh trong bản in
                </label>
                <SelectInput id="sc-phone" value={phone} onChange={(e) => setPhone(e.target.value as PhoneMode)}>
                  <option value="full">Đầy đủ</option>
                  <option value="masked">Che 3 số giữa</option>
                  <option value="none">Không in</option>
                </SelectInput>
              </div>
              <p className="text-[15px] leading-5 text-ink-600">Bản xem trước chia theo nhóm mục; số trang A4 thật do trình duyệt chia khi in. Đang bật “Che kết quả” thì SĐT và nội dung về từng em cũng in thành “•••”.</p>
              <Button onClick={print} disabled={noSection || customInvalid} className="w-full">
                <Printer className="size-[18px]" aria-hidden /> In / Lưu PDF
              </Button>
            </div>
          </Card>

          <div>
            {header.missing && (
              <p role="note" className="no-print mb-3 flex items-start gap-2 rounded-xl bg-warning-50 px-4 py-3 text-content text-ink-900">
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning-700" aria-hidden />
                <span>
                  Đầu tờ in còn để trống tên trường hoặc phòng GD&amp;ĐT.{" "}
                  <Link href="/cai-dat#truong" className="-my-3 inline-block py-3 font-semibold text-brand-700 underline underline-offset-2">
                    Nhập ở Cài đặt
                  </Link>{" "}
                  để tự điền vào mọi bản in.
                </span>
              </p>
            )}
            {noSection ? (
              <p className="no-print py-10 text-center text-content text-ink-600">Cô bật ít nhất một mục ở bên cạnh để xem trước.</p>
            ) : customInvalid ? (
              <p className="no-print py-10 text-center text-content text-ink-600">Cô chọn khoảng ngày để xem trước.</p>
            ) : (
              <div className="paper-stack book-doc">
                <BookPapers book={book} data={data} header={header} options={{ sections, phone }} periodName={periodName} printedOn={now} />
              </div>
            )}
          </div>
        </div>
      </div>

      <div id="sc-panel-ghi-chep" role="tabpanel" aria-labelledby="sc-tab-ghi-chep" hidden={tab !== "ghi-chep"} className="no-print">
        {tab === "ghi-chep" && <NotesPanel classId={cls.id} now={now} todayISO={todayISO} />}
      </div>
    </>
  );
}
