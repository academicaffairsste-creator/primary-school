"use client";
/** Tabs Phẩm chất / Năng lực chung / Năng lực đặc thù: mỗi ô bấm để đổi (trống → T → Đ → C → trống). */
import { ListChecks } from "lucide-react";
import { useState } from "react";
import { Sensitive } from "@/components/shell/mask-toggle";
import { Modal } from "@/components/ui/modal";
import { Button, Card } from "@/components/ui/primitives";
import { emptyQualityCells, nextQualityCode, periodOf, qualityCounts } from "@/lib/assessment";
import { fullNameOf } from "@/lib/db/types";
import { useToast } from "@/components/ui/toast";
import { SELECTED_TONE } from "./bits";
import type { PanelEnv } from "./subject-panel";

const ALL = "__all__";

export function QualityPanel({ env, kind, title, items, periodId }: { env: PanelEnv; kind: "qualities" | "competencies"; title: string; items: string[]; periodId: string }) {
  const { config, students, idx } = env;
  const period = periodOf(config, periodId)!;
  const ids = students.map((s) => s.id);
  const patchType = kind === "qualities" ? "quality" : "competency";
  const [fillOpen, setFillOpen] = useState(false);
  const emptyCells = emptyQualityCells(items, kind, ids, idx, periodId);
  const counts = qualityCounts(config, items, kind, ids, idx, periodId);
  const levelOf = (code: string | undefined) => config.qualityLevels.find((l) => l.code === code);

  return (
    <div>
      <p className="mb-3 text-content text-ink-700">
        Mỗi ô bấm để đổi: trống →{" "}
        {config.qualityLevels.map((l, i) => (
          <span key={l.code}>
            <b>{l.code}</b> {l.label}
            {i < config.qualityLevels.length - 1 ? " → " : ""}
          </span>
        ))}{" "}
        → trống. {period.label}. Tự lưu từng ô trên máy.
      </p>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Button variant="outline" onClick={() => setFillOpen(true)} disabled={emptyCells === 0}>
            <ListChecks className="size-[18px]" aria-hidden /> Đặt cả cột…
          </Button>
          <p className="text-content text-ink-600" role="status">
            {emptyCells === 0 ? "Đã đủ mọi ô." : `Còn ${emptyCells} ô chưa có mức.`}
          </p>
        </div>
        <div className="relative overflow-x-auto">
          <table className="tbl text-center">
            <caption className="sr-only">
              {title}, {period.label}, {students.length} học sinh
            </caption>
            <thead>
              <tr>
                <th scope="col" className="stt">
                  STT
                </th>
                <th scope="col">Họ tên</th>
                {items.map((it) => (
                  <th key={it} scope="col" className="!text-center !whitespace-normal !text-[15px]">
                    {it}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const name = fullNameOf(s);
                const rec = idx.get(s.id, periodId);
                return (
                  <tr key={s.id}>
                    <td className="stt">{String(s.order).padStart(2, "0")}</td>
                    <td className="!text-left">
                      <span className="person-name whitespace-nowrap">{name}</span>
                    </td>
                    {items.map((it) => {
                      const code = rec?.[kind][it];
                      const lv = levelOf(code);
                      return (
                        <td key={it}>
                          <Sensitive>
                            <button
                              type="button"
                              aria-label={`${it}, ${name}: ${lv ? lv.label : "chưa chọn"}. Bấm để đổi`}
                              onClick={() => env.patch(s.id, periodId, { type: patchType, item: it, code: nextQualityCode(config, code) })}
                              className={`inline-grid size-11 place-items-center rounded-full border-2 text-content font-bold ${lv ? SELECTED_TONE[lv.tone] : "border-ink-300 bg-surface text-ink-500 hover:bg-brand-50"}`}
                            >
                              {lv ? lv.code : "–"}
                            </button>
                          </Sensitive>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-caption text-ink-600">“{config.qualityLevels.find((l) => l.tone === "support")?.label}” dùng màu xám đậm trung tính, không đỏ/cam.</p>
      </Card>

      <Card className="mt-4" aria-label="Thống kê số lượng">
        <h2 className="text-h3 font-bold text-ink-900">Thống kê số lượng · {period.label}</h2>
        <p className="mt-1 mb-2 text-caption text-ink-600">Chỉ đếm số em theo từng mục, không kèm tên.</p>
        <div className="relative overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th scope="col">Mục</th>
                {config.qualityLevels.map((l) => (
                  <th key={l.code} scope="col" className="!text-center">
                    {l.label}
                  </th>
                ))}
                <th scope="col" className="!text-center">
                  Chưa đánh giá
                </th>
              </tr>
            </thead>
            <tbody>
              {counts.map((c) => (
                <tr key={c.item}>
                  <th scope="row" className="!text-[15px] !text-ink-900">
                    {c.item}
                  </th>
                  {config.qualityLevels.map((l) => (
                    <td key={l.code} className="!h-11 text-center tabular">
                      <Sensitive>{c.counts[l.code]}</Sensitive>
                    </td>
                  ))}
                  <td className="!h-11 text-center tabular">
                    <Sensitive>{c.none}</Sensitive>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <FillModal env={env} open={fillOpen} onClose={() => setFillOpen(false)} items={items} kind={kind} periodId={periodId} />
    </div>
  );
}

function FillModal({ env, open, onClose, items, kind, periodId }: { env: PanelEnv; open: boolean; onClose: () => void; items: string[]; kind: "qualities" | "competencies"; periodId: string }) {
  const { config, students, idx } = env;
  const toast = useToast();
  const [column, setColumn] = useState(ALL);
  const [code, setCode] = useState(config.qualityLevels[0].code);
  const [busy, setBusy] = useState(false);
  const target = column === ALL ? items : [column];
  const ids = students.map((s) => s.id);
  const willSet = target.reduce((n, it) => n + emptyQualityCells([it], kind, ids, idx, periodId), 0);
  const level = config.qualityLevels.find((l) => l.code === code);

  const apply = async () => {
    setBusy(true);
    try {
      const n = await env.fill(periodId, ids, target.map((item) => ({ kind: kind === "qualities" ? ("quality" as const) : ("competency" as const), item })), code);
      toast("success", `Đã đặt “${level?.label}” cho ${n} ô còn trống. Ô đã có mức được giữ nguyên.`);
      onClose();
    } catch (e) {
      toast("error", `Chưa đặt được. ${e instanceof Error ? e.message : ""}`.trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Đặt cả cột"
      footer={
        <>
          <Button variant="outline" data-autofocus onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={() => void apply()} disabled={busy || willSet === 0}>
            Đặt cho {willSet} ô trống
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1 block font-semibold text-ink-900">Cột</span>
          <select value={column} onChange={(e) => setColumn(e.target.value)} className="min-h-11 w-full rounded-lg border border-ink-300 bg-surface px-3 text-body text-ink-900">
            <option value={ALL}>Tất cả các cột</option>
            {items.map((it) => (
              <option key={it} value={it}>
                {it}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block font-semibold text-ink-900">Mức</span>
          <select value={code} onChange={(e) => setCode(e.target.value)} className="min-h-11 w-full rounded-lg border border-ink-300 bg-surface px-3 text-body text-ink-900">
            {config.qualityLevels.map((l) => (
              <option key={l.code} value={l.code}>
                {l.code} · {l.label}
              </option>
            ))}
          </select>
        </label>
        <p>
          Chỉ đặt cho <b>{willSet}</b> ô còn trống. Không ghi đè ô đã có mức. Cô/thầy xem lại và sửa từng ô sau đó.
        </p>
      </div>
    </Modal>
  );
}
