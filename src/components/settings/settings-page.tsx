"use client";
/** Cài đặt (03-design.md mục 7.6). */
import { Info, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button, Card, Chip } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { ACTIVE_ASSESSMENT_CONFIG, TONE_CLASSES } from "@/config/assessment";
import { SCHOOL_RULES, effectiveMaxClassSize } from "@/config/school-rules";
import { useAppData } from "@/lib/client/data-context";
import { setBannerMode, setLoginMode, useBannerMode, useLoginMode } from "@/lib/client/prefs";
import { signOut } from "@/lib/client/session";
import { checkDeadlineInput } from "@/lib/handover";
import { HANDOVER } from "@/config/handover";
import { formatDateVN, parseISODate } from "@/lib/date";
import type { TeacherRecord } from "@/lib/db/types";
import { DataSection } from "./data-section";
import { SchoolYearForm } from "./school-year-form";
import { Segmented } from "./segmented";

const TOC = [
  { id: "du-lieu", label: "Dữ liệu" },
  { id: "ho-so", label: "Hồ sơ GV" },
  { id: "truong", label: "Trường" },
  { id: "nam-hoc", label: "Năm học" },
  { id: "quy-dinh", label: "Quy định" },
  { id: "danh-gia", label: "Đánh giá" },
  { id: "giao-dien", label: "Giao diện" },
  { id: "gioi-thieu", label: "Giới thiệu" },
];

function ProfileForm({ teacher }: { teacher: TeacherRecord }) {
  const { state, repo, reload } = useAppData();
  const toast = useToast();
  const [honorific, setHonorific] = useState<TeacherRecord["honorific"]>(teacher.honorific);
  const [displayName, setDisplayName] = useState(teacher.displayName);
  const [fullName, setFullName] = useState(teacher.fullName);
  const [homeroom, setHomeroom] = useState(teacher.homeroomClassId ?? "");
  const [error, setError] = useState<string | null>(null);
  const ids = { name: useId(), err: useId(), cls: useId(), full: useId() };
  const classes = state.data?.classes ?? [];

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError("Nhập tên gọi, ví dụ “Lan Anh”.");
      return;
    }
    setError(null);
    await repo.updateTeacher({ honorific, displayName: displayName.trim(), fullName: fullName.trim() || displayName.trim(), homeroomClassId: homeroom || undefined });
    await reload();
    toast("success", "Đã lưu hồ sơ giáo viên.");
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <div>
        <p className="mb-1.5 text-caption font-semibold text-ink-900">Xưng hô</p>
        <Segmented
          label="Xưng hô"
          value={honorific}
          options={[
            { value: "Cô", label: "Cô" },
            { value: "Thầy", label: "Thầy" },
          ]}
          onChange={setHonorific}
        />
      </div>
      <div className="max-w-sm">
        <label htmlFor={ids.name} className="mb-1.5 block text-caption font-semibold text-ink-900">
          Tên gọi <span aria-hidden>*</span>
        </label>
        <input
          id={ids.name}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? ids.err : undefined}
          className={`h-[46px] w-full rounded-lg border bg-surface px-4 text-body outline-none focus-visible:border-brand-600 ${error ? "border-danger-700" : "border-ink-300"}`}
        />
        {error && (
          <p id={ids.err} className="mt-1 text-caption text-danger-700">
            {error}
          </p>
        )}
        <p className="mt-1 text-caption text-ink-500">Dùng trong lời chào: “Chào buổi sáng, {honorific} {displayName || "…"}!”</p>
      </div>
      <div className="max-w-sm">
        <label htmlFor={ids.full} className="mb-1.5 block text-caption font-semibold text-ink-900">
          Họ và tên đầy đủ (in trên hồ sơ)
        </label>
        <input
          id={ids.full}
          value={fullName}
          maxLength={80}
          autoComplete="off"
          placeholder="Ví dụ: Trần Lan Anh"
          onChange={(e) => setFullName(e.target.value)}
          className="h-[46px] w-full rounded-lg border border-ink-300 bg-surface px-4 text-body outline-none placeholder:text-ink-400 focus-visible:border-brand-600"
        />
        <p className="mt-1 text-caption text-ink-500">In ở cuối giáo án, Sổ chủ nhiệm, báo cáo học sinh và phiếu bàn giao.</p>
      </div>
      <div className="max-w-sm">
        <label htmlFor={ids.cls} className="mb-1.5 block text-caption font-semibold text-ink-900">
          Lớp chủ nhiệm
        </label>
        <select id={ids.cls} value={homeroom} onChange={(e) => setHomeroom(e.target.value)} className="h-[46px] w-full rounded-lg border border-ink-300 bg-surface px-3 text-body">
          <option value="">(Chưa chọn)</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Button type="submit">Lưu hồ sơ</Button>
      </div>
    </form>
  );
}

/** Tên trường và phòng GD&ĐT: in ở đầu tờ giáo án, Sổ chủ nhiệm, báo cáo học sinh. Để trống = in chỗ trống để điền tay. */
function SchoolForm({ schoolName, districtOffice }: { schoolName: string; districtOffice: string }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const [school, setSchool] = useState(schoolName);
  const [office, setOffice] = useState(districtOffice);
  const ids = { school: useId(), office: useId(), hint: useId() };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await repo.updateSettings({ schoolName: school.trim() || undefined, districtOffice: office.trim() || undefined });
      await reload();
      toast("success", "Đã lưu thông tin trường. Tên này sẽ tự điền vào bản in.");
    } catch {
      toast("error", "Chưa lưu được. Cô thử lại nhé.");
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <div className="max-w-md">
        <label htmlFor={ids.school} className="mb-1.5 block text-caption font-semibold text-ink-900">
          Tên trường
        </label>
        <input
          id={ids.school}
          value={school}
          maxLength={120}
          autoComplete="off"
          placeholder="Ví dụ: Trường Tiểu học Sao Mai"
          onChange={(e) => setSchool(e.target.value)}
          aria-describedby={ids.hint}
          className="h-[46px] w-full rounded-lg border border-ink-300 bg-surface px-4 text-body outline-none placeholder:text-ink-400 focus-visible:border-brand-600"
        />
      </div>
      <div className="max-w-md">
        <label htmlFor={ids.office} className="mb-1.5 block text-caption font-semibold text-ink-900">
          Phòng GD&amp;ĐT (cơ quan quản lý)
        </label>
        <input
          id={ids.office}
          value={office}
          maxLength={120}
          autoComplete="off"
          placeholder="Ví dụ: Phòng GD&ĐT Quận 1"
          onChange={(e) => setOffice(e.target.value)}
          aria-describedby={ids.hint}
          className="h-[46px] w-full rounded-lg border border-ink-300 bg-surface px-4 text-body outline-none placeholder:text-ink-400 focus-visible:border-brand-600"
        />
      </div>
      <p id={ids.hint} className="text-caption text-ink-600">
        Nhập đầy đủ như muốn in (app tự viết hoa ở đầu tờ). Dùng cho bản in giáo án, Sổ chủ nhiệm và báo cáo học sinh. Để trống thì bản in chừa chỗ “[Tên trường]” để điền tay.
      </p>
      <div>
        <Button type="submit">Lưu thông tin trường</Button>
      </div>
    </form>
  );
}

/** Sĩ số tối đa/lớp: mặc định 35 (khoản 3 Điều 16 Điều lệ trường), tỉnh có thể quy định thấp hơn. */
function MaxClassSizeForm({ current }: { current: number }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const [value, setValue] = useState(String(current));
  const [error, setError] = useState<string | null>(null);
  const ids = { input: useId(), err: useId(), hint: useId() };
  const { min, max } = SCHOOL_RULES.maxClassSizeLimits;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(value.trim());
    if (!/^\d+$/.test(value.trim()) || n < min || n > max) {
      setError(`Nhập số nguyên từ ${min} đến ${max}.`);
      return;
    }
    setError(null);
    await repo.updateSettings({ maxClassSize: n });
    await reload();
    toast("success", `Đã lưu sĩ số tối đa: ${n} học sinh/lớp.`);
  };

  return (
    <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3 border-t border-line-100 pt-4">
      <div>
        <label htmlFor={ids.input} className="mb-1.5 block text-caption font-semibold text-ink-900">
          Sĩ số tối đa mỗi lớp
        </label>
        <input
          id={ids.input}
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${ids.hint} ${ids.err}` : ids.hint}
          className={`h-[46px] w-24 rounded-lg border bg-surface px-3 text-center text-body tabular outline-none focus-visible:border-brand-600 ${error ? "border-danger-700" : "border-ink-300"}`}
        />
      </div>
      <Button type="submit" variant="soft">
        Lưu
      </Button>
      <p id={ids.hint} className="w-full text-caption text-ink-500">
        Mặc định {SCHOOL_RULES.maxClassSize} theo khoản 3 Điều 16 Điều lệ trường (TT15/2026). Nếu tỉnh/thành quy định thấp hơn, nhập mức của địa phương. Lớp vượt mức chỉ bị nhắc nhẹ ở Trang chủ, không bị chặn.
      </p>
      {error && (
        <p id={ids.err} className="w-full text-caption text-danger-700">
          {error}
        </p>
      )}
    </form>
  );
}

/** Hạn bàn giao học sinh lên lớp 6: do giáo viên tự nhập theo hướng dẫn của Sở. Mặc định để trống và app không nhắc. */
function HandoverDeadlineForm({ current }: { current: string }) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const [value, setValue] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const ids = { input: useId(), err: useId(), hint: useId() };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = checkDeadlineInput(value);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setError(null);
    try {
      await repo.updateSettings({ handoverDeadline: r.value });
      await reload();
      toast("success", r.value ? "Đã lưu hạn bàn giao. App sẽ nhắc ở Trang chủ trước hạn." : "Đã bỏ hạn bàn giao. App sẽ không nhắc.");
    } catch {
      toast("error", "Chưa lưu được. Cô thử lại nhé.");
    }
  };

  return (
    <form onSubmit={save} id="han-ban-giao" className="mt-4 flex scroll-mt-24 flex-wrap items-end gap-3 border-t border-line-100 pt-4">
      <div>
        <label htmlFor={ids.input} className="mb-1.5 block text-caption font-semibold text-ink-900">
          Hạn bàn giao học sinh lên lớp 6
        </label>
        <input
          id={ids.input}
          type="date"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${ids.hint} ${ids.err}` : ids.hint}
          className={`h-[46px] rounded-lg border bg-surface px-3 text-body outline-none focus-visible:border-brand-600 ${error ? "border-danger-700" : "border-ink-300"}`}
        />
      </div>
      <Button type="submit" variant="soft">
        Lưu hạn
      </Button>
      {current !== "" && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setValue("");
            setError(null);
            void repo.updateSettings({ handoverDeadline: undefined }).then(reload).then(() => toast("success", "Đã bỏ hạn bàn giao. App sẽ không nhắc."));
          }}
        >
          Bỏ hạn
        </Button>
      )}
      <p id={ids.hint} className="w-full text-caption text-ink-500">
        Hạn do Sở GD&amp;ĐT địa phương quy định, cô nhập khi có hướng dẫn. Để trống thì app không nhắc. Có hạn thì Trang chủ nhắc từ {HANDOVER.remindDaysBefore} ngày trước hạn, nếu còn phiếu bàn giao chưa xong.
      </p>
      {error && (
        <p id={ids.err} className="w-full text-caption text-danger-700">
          {error}
        </p>
      )}
    </form>
  );
}

export function SettingsPage() {
  const { state } = useAppData();
  const router = useRouter();
  const bannerMode = useBannerMode();
  const loginMode = useLoginMode();
  const cfg = ACTIVE_ASSESSMENT_CONFIG;
  const data = state.data;
  const s = data?.settings;

  return (
    <div>
      <h1 className="mb-4 font-display text-h1 font-extrabold">
        Cài đặt <span className="text-body font-normal text-ink-500">· Settings</span>
      </h1>
      <div className="grid gap-[18px] lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Mục lục cài đặt" className="hidden lg:block">
          <ul className="sticky top-4 flex flex-col gap-1">
            {TOC.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className="flex min-h-11 items-center rounded-lg px-3 text-body-sm font-semibold text-ink-600 hover:bg-brand-100">
                  {t.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-[18px]">
          <DataSection />

          <Card id="ho-so" aria-labelledby="ho-so-title" className="scroll-mt-24">
            <h2 id="ho-so-title" className="mb-3 text-h3 font-bold">
              Hồ sơ giáo viên
            </h2>
            {data?.teacher ? <ProfileForm key={JSON.stringify(data.teacher)} teacher={data.teacher} /> : <p className="text-body-sm text-ink-500">Đang tải…</p>}
          </Card>

          <Card id="truong" aria-labelledby="truong-title" className="scroll-mt-24">
            <h2 id="truong-title" className="mb-3 text-h3 font-bold">
              Trường
            </h2>
            {s ? <SchoolForm key={`${s.schoolName ?? ""}|${s.districtOffice ?? ""}`} schoolName={s.schoolName ?? ""} districtOffice={s.districtOffice ?? ""} /> : <p className="text-body-sm text-ink-500">Đang tải…</p>}
          </Card>

          <Card id="nam-hoc" aria-labelledby="nam-hoc-title" className="scroll-mt-24">
            <h2 id="nam-hoc-title" className="mb-3 text-h3 font-bold">
              Năm học
            </h2>
            {s ? (
              <dl className="grid gap-x-6 gap-y-2 text-body-sm sm:grid-cols-[220px_1fr]">
                <dt className="text-ink-500">Năm học</dt>
                <dd>{s.schoolYear.replace("-", "–")}</dd>
                <dt className="text-ink-500">Học kỳ hiện tại</dt>
                <dd>Học kỳ {s.semester} (đổi ở thanh trên)</dd>
                <dt className="text-ink-500">Ngày bắt đầu tuần 1</dt>
                <dd>{formatDateVN(parseISODate(s.week1Start))}</dd>
                <dt className="text-ink-500">Giờ các tiết ({s.periodMinutes} phút)</dt>
                <dd className="tabular">
                  Sáng {s.periodTimes.slice(0, 4).join(", ")} · Chiều {s.periodTimes.slice(4).join(", ")}
                </dd>
                <dt className="text-ink-500">Ngưỡng “Cần quan tâm”</dt>
                <dd>Vắng ≥ {s.concernAbsenceThreshold} buổi/tháng</dd>
              </dl>
            ) : null}
            <p className="mt-3 text-caption text-ink-500">Lịch dạy, Giáo án và Trang chủ đọc ngày bắt đầu tuần 1 và giờ các tiết từ đây.</p>
            {s && data && <SchoolYearForm key={JSON.stringify([s.week1Start, s.periodTimes, s.periodMinutes, s.concernAbsenceThreshold])} settings={s} data={data} />}
          </Card>

          <Card id="quy-dinh" aria-labelledby="quy-dinh-title" className="scroll-mt-24">
            <h2 id="quy-dinh-title" className="mb-1 text-h3 font-bold">
              Quy định nhà trường
            </h2>
            <p className="text-caption text-ink-600">
              Các con số theo Điều lệ trường tiểu học 2026 (TT15/2026). Cô/thầy đối chiếu văn bản gốc hoặc hướng dẫn của Sở/Phòng GD&amp;ĐT rồi sửa nếu địa phương quy định khác.
            </p>
            {s && <MaxClassSizeForm key={s.maxClassSize ?? "mac-dinh"} current={effectiveMaxClassSize(s.maxClassSize)} />}
            {s && <HandoverDeadlineForm key={s.handoverDeadline ?? "chua-dat"} current={s.handoverDeadline ?? ""} />}
          </Card>

          <Card id="danh-gia" aria-labelledby="danh-gia-title" className="scroll-mt-24">
            <h2 id="danh-gia-title" className="mb-3 text-h3 font-bold">
              Đánh giá
            </h2>
            <p className="flex flex-wrap items-center gap-2 text-body-sm">
              Bộ quy tắc: <strong>{cfg.meta.label}</strong>
              {cfg.meta.provisional && <Chip className="bg-warning-50 text-warning-700">bản tạm</Chip>}
            </p>
            <p className="mt-1 flex gap-1.5 text-caption text-ink-500">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {cfg.meta.sourceNote}
            </p>
            <details className="mt-3 text-body-sm">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-brand-700">Xem chi tiết cấu hình</summary>
              <div className="mt-2 flex flex-col gap-3">
                <p>
                  <span className="text-ink-500">Kỳ đánh giá: </span>
                  {cfg.periods.map((p) => p.label).join(" · ")}
                </p>
                <p className="flex flex-wrap items-center gap-1.5">
                  <span className="text-ink-500">Mức môn học: </span>
                  {cfg.subjectLevels.map((l) => (
                    <Chip key={l.code} className={TONE_CLASSES[l.tone]}>
                      {l.code} · {l.label}
                    </Chip>
                  ))}
                </p>
                <p className="flex flex-wrap items-center gap-1.5">
                  <span className="text-ink-500">Phẩm chất, năng lực: </span>
                  {cfg.qualityLevels.map((l) => (
                    <Chip key={l.code} className={TONE_CLASSES[l.tone]}>
                      {l.code} · {l.label}
                    </Chip>
                  ))}
                </p>
                <p>
                  <span className="text-ink-500">Điểm KTĐK: </span>thang {cfg.score.min}–{cfg.score.max}
                  {cfg.score.integerOnly && ", số nguyên"}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-body-sm">
                    <caption className="sr-only">Môn học và kỳ có bài kiểm tra định kỳ</caption>
                    <thead>
                      <tr className="text-caption text-ink-500">
                        <th className="py-1 pr-3 font-semibold">Môn</th>
                        {cfg.periods.map((p) => (
                          <th key={p.id} className="px-2 py-1 text-center font-semibold">
                            {p.short}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {cfg.subjects.map((sub, i) => (
                        <tr key={sub.id} className={i % 2 ? "bg-surface-alt" : ""}>
                          <td className="py-1.5 pr-3">{sub.name}</td>
                          {cfg.periods.map((p) => (
                            <td key={p.id} className="px-2 text-center">
                              {sub.tests.includes(p.id) ? <span title="Có bài kiểm tra định kỳ">✓</span> : <span className="text-ink-600">—</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-caption text-ink-500">Màn Sổ theo dõi kết quả (mục Sổ điểm) đọc mọi mức, kỳ, môn, thang điểm từ cấu hình này. File: src/config/assessment/{cfg.id}.json</p>
              </div>
            </details>
          </Card>

          <Card id="giao-dien" aria-labelledby="giao-dien-title" className="scroll-mt-24">
            <h2 id="giao-dien-title" className="mb-3 text-h3 font-bold">
              Giao diện
            </h2>
            <div className="flex flex-col gap-4">
              <div>
                <p className="mb-1.5 text-caption font-semibold text-ink-900">Banner chào ở Trang chủ</p>
                <Segmented
                  label="Banner chào ở Trang chủ"
                  value={bannerMode}
                  options={[
                    { value: "auto", label: "Theo giờ" },
                    { value: "day", label: "Luôn ban ngày" },
                    { value: "night", label: "Luôn ban đêm" },
                  ]}
                  onChange={setBannerMode}
                />
              </div>
              <div>
                <p className="mb-1.5 text-caption font-semibold text-ink-900">Trang đăng nhập</p>
                <Segmented
                  label="Giao diện trang đăng nhập"
                  value={loginMode}
                  options={[
                    { value: "auto", label: "Tự động" },
                    { value: "day", label: "Ngày" },
                    { value: "night", label: "Đêm" },
                  ]}
                  onChange={setLoginMode}
                />
                <p className="mt-1 text-caption text-ink-500">Tự động: ban ngày 06:00–17:59, ban đêm 18:00–05:59 theo đồng hồ máy.</p>
              </div>
            </div>
          </Card>

          <Card id="gioi-thieu" aria-labelledby="gioi-thieu-title" className="scroll-mt-24">
            <h2 id="gioi-thieu-title" className="mb-3 text-h3 font-bold">
              Giới thiệu
            </h2>
            <ul className="flex flex-col gap-1.5 text-body-sm text-ink-700">
              <li>
                <strong className="text-ink-900">Sprout</strong> · Grow every lesson · phiên bản 0.1.0 (bản dùng thử)
              </li>
              <li>Quyền riêng tư: không gửi dữ liệu ra ngoài, không theo dõi, không dùng công cụ thống kê truy cập. Dữ liệu chỉ nằm trong trình duyệt của máy này.</li>
              <li>Đăng nhập hiện là giả lập, chưa có tài khoản thật.</li>
              <li>Giấy phép: font Be Vietnam Pro, Nunito (SIL Open Font License 1.1); icon Lucide (ISC); Dexie (Apache-2.0).</li>
              <li>Ảnh nền trang đăng nhập là ảnh TẠM, chưa rõ giấy phép — không dùng cho bản công khai.</li>
            </ul>
            <Button
              variant="danger-outline"
              className="mt-4"
              onClick={() => {
                signOut();
                router.replace("/login");
              }}
            >
              <LogOut className="size-4" aria-hidden /> Đăng xuất
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
