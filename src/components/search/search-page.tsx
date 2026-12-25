"use client";
/** Trang kết quả tìm kiếm (mockup tim-kiem.html): nhóm Học sinh / Giáo án / Học liệu / Bài tập, nhóm rỗng vẫn hiện. */
import { Search, SearchX } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { LoadingBlock, PageHead, useDataGate } from "@/components/classes/bits";
import { ButtonLink, Card } from "@/components/ui/primitives";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { GROUP_EMPTY_HINT, GROUP_LABEL, GROUP_ORDER, MIN_QUERY_LENGTH, searchAll, type SearchGroup, type SearchHit } from "@/lib/search";
import { GROUP_ICON, HitRow } from "./bits";

const ADD_LINK: Partial<Record<SearchGroup, { href: string; label: string }>> = {
  resources: { href: "/hoc-lieu?them=1", label: "Thêm học liệu" },
  plans: { href: "/giao-an", label: "Mở Giáo án" },
  assignments: { href: "/bai-tap", label: "Mở Bài tập" },
  quizzes: { href: "/bai-tap?muc=de-thi", label: "Mở Đề thi thử" },
};

export function SearchPage() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const gate = useDataGate();
  const { state } = useAppData();
  const masked = useMaskResults();
  const q = params.get("q") ?? "";
  const [draft, setDraft] = useState(q);
  const [only, setOnly] = useState<SearchGroup | "all">("all");

  const data = state.data;
  const result = useMemo(() => (data ? searchAll(data, q, { masked }) : null), [data, q, masked]);

  if (gate) {
    return (
      <>
        <PageHead title="Tìm kiếm" />
        {gate}
      </>
    );
  }
  if (!data || !result) return <LoadingBlock label="Đang tìm…" />;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.replace(`${pathname}?q=${encodeURIComponent(draft.trim())}`);
    setOnly("all");
  };

  const shownGroups = GROUP_ORDER.filter((g) => only === "all" || only === g);
  const trimmed = q.trim();

  return (
    <>
      <PageHead
        title={trimmed ? `Kết quả cho “${trimmed}”` : "Tìm kiếm"}
        sub={
          result.tooShort ? (
            <>
              <span lang="en">Search</span> · Gõ ít nhất {MIN_QUERY_LENGTH} ký tự để tìm học sinh, giáo án, học liệu, bài tập
            </>
          ) : (
            <>
              <span lang="en">Search</span> · {result.total} kết quả · tìm được cả khi gõ không dấu
            </>
          )
        }
      />

      <form onSubmit={submit} role="search" className="mb-4 flex max-w-[640px] items-center gap-2">
        <label className="flex h-11 min-w-0 grow items-center gap-2 rounded-full border border-line-200 bg-surface pr-4 pl-4 focus-within:border-brand-600 focus-within:shadow-[var(--sp-focus)]">
          <Search className="size-[18px] shrink-0 text-ink-500" aria-hidden />
          <span className="sr-only">Từ khoá tìm kiếm</span>
          <input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Tên học sinh, bài, học liệu…"
            className="h-full min-w-0 flex-1 bg-transparent text-body-sm text-ink-900 outline-none placeholder:text-ink-400 focus-visible:shadow-none!"
          />
        </label>
        <button type="submit" className="inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 text-content font-semibold text-white hover:bg-brand-fill-hover">
          Tìm
        </button>
      </form>

      {result.tooShort ? (
        <Card className="max-w-[880px] text-content text-ink-700">
          {trimmed ? "Gõ ít nhất 2 ký tự để tìm." : "Gõ tên học sinh (không dấu cũng được, ví dụ “nguyen khang”), tên bài giáo án, học liệu hoặc bài tập."}
        </Card>
      ) : (
        <>
          <div role="group" aria-label="Lọc theo nhóm" className="mb-4 flex flex-wrap gap-2">
            {(["all", ...GROUP_ORDER] as const).map((g) => {
              const Icon = g === "all" ? null : GROUP_ICON[g];
              const n = g === "all" ? result.total : result.totals[g];
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={only === g}
                  onClick={() => setOnly(g)}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-content font-semibold ${only === g ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"}`}
                >
                  {Icon && <Icon className="size-4" aria-hidden />}
                  {g === "all" ? "Tất cả" : GROUP_LABEL[g]} <span className="tabular font-bold">{n}</span>
                </button>
              );
            })}
          </div>

          {result.total === 0 && (
            <Card className="mb-4 flex max-w-[880px] flex-col items-center gap-2 py-8 text-center">
              <SearchX className="size-8 text-ink-500" aria-hidden />
              <p className="text-h3 font-bold text-ink-900">Không thấy kết quả cho “{trimmed}”</p>
              <p className="text-content text-ink-700">Thử gõ tên gọi, ví dụ “an”, hoặc bớt một chữ.</p>
            </Card>
          )}

          <div className="flex max-w-[880px] flex-col gap-[18px]">
            {shownGroups.map((g) => {
              const Icon = GROUP_ICON[g];
              const list = result[g] as SearchHit[];
              const total = result.totals[g];
              const add = ADD_LINK[g];
              return (
                <Card key={g} as="section" aria-labelledby={`g-${g}`}>
                  <div className="mb-1 flex items-center gap-2">
                    <Icon className="size-5 text-brand-700" aria-hidden />
                    <h2 id={`g-${g}`} className="text-h3 font-bold text-ink-900">
                      {GROUP_LABEL[g]} <span className="text-content font-normal text-ink-600">· {total}</span>
                    </h2>
                  </div>
                  {list.length > 0 ? (
                    <div className="flex flex-col">
                      {list.map((h) => (
                        <HitRow key={`${h.group}-${h.id}`} hit={h} />
                      ))}
                      {total > list.length && <p className="px-3 py-2 text-content text-ink-600">Còn {total - list.length} kết quả nữa. Gõ thêm chữ để thu hẹp.</p>}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 px-3 py-2">
                      <p className="grow text-content text-ink-700">
                        {GROUP_EMPTY_HINT[g]} “{trimmed}”.
                      </p>
                      {add && (
                        <ButtonLink href={add.href} variant="soft">
                          {add.label}
                        </ButtonLink>
                      )}
                    </div>
                  )}
                  {g === "students" && result.similar.length > 0 && (
                    <p className="mt-2 px-3 text-content text-ink-600">
                      Tên gần giống:{" "}
                      {result.similar.map((h, i) => (
                        <span key={h.id}>
                          {i > 0 && " · "}
                          <Link href={h.href} className="font-semibold text-brand-700 underline underline-offset-2">
                            {h.title}
                          </Link>
                        </span>
                      ))}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
