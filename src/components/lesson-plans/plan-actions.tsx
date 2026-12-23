"use client";
/** Thao tác trên một giáo án (đánh dấu đã dạy, nhân bản, xoá có hoàn tác), dùng chung cho danh sách và trang soạn. */
import { CalendarPlus, CheckCheck, Copy, Pencil, Printer, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/modal";
import type { MenuItem } from "@/components/ui/menu";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { useAppData } from "@/lib/client/data-context";
import type { AppData, LessonPlanRecord } from "@/lib/db/types";
import { duplicatePlan, hasPlanFor, makePlanId, markTaught, unmarkTaught } from "@/lib/lesson-plans";

export function usePlanActions(data: AppData | null, options: { afterDelete?: () => void } = {}) {
  const { repo, reload } = useAppData();
  const toast = useToast();
  const router = useRouter();
  const [deleting, setDeleting] = useState<LessonPlanRecord | null>(null);
  const afterDelete = options.afterDelete;

  const fail = useCallback((e: unknown) => toast("error", `Chưa lưu được: ${e instanceof Error ? e.message : String(e)}`), [toast]);

  const save = useCallback(
    async (plan: LessonPlanRecord) => {
      await repo.saveLessonPlan(plan);
      await reload();
    },
    [repo, reload],
  );

  const toggleTaught = useCallback(
    async (plan: LessonPlanRecord) => {
      const now = new Date();
      try {
        if (plan.status === "draft") {
          await save(markTaught(plan, now));
          toast("success", `Đã đánh dấu đã dạy: ${plan.title}`, { action: { label: "Hoàn tác", onClick: () => void save(plan).catch(fail) } });
        } else {
          await save(unmarkTaught(plan, now));
          toast("info", "Đã bỏ đánh dấu đã dạy", { action: { label: "Hoàn tác", onClick: () => void save(plan).catch(fail) } });
        }
      } catch (e) {
        fail(e);
      }
    },
    [save, toast, fail],
  );

  const duplicate = useCallback(
    async (plan: LessonPlanRecord, toClassId: string, toName: string) => {
      if (plan.lessonId && data && hasPlanFor(data.lessonPlans, toClassId, plan.lessonId)) {
        toast("error", `Lớp ${toName} đã có giáo án bài này.`);
        return;
      }
      const now = new Date();
      const copy = duplicatePlan(plan, toClassId, now, makePlanId(now, 1));
      try {
        await save(copy);
        toast("success", `Đã nhân bản cho lớp ${toName} (bản nháp, chưa gắn tiết).`, { action: { label: "Mở", onClick: () => router.push(`/giao-an/${copy.id}`) } });
      } catch (e) {
        fail(e);
      }
    },
    [data, save, toast, router, fail],
  );

  const confirmDelete = useCallback(async () => {
    const plan = deleting;
    if (!plan) return;
    setDeleting(null);
    try {
      const unlinked = await repo.deleteLessonPlan(plan.id);
      await reload();
      const extra = unlinked.length ? ` (${unlinked.length} bài tập được gỡ liên kết, vẫn giữ)` : "";
      toast("success", `Đã xoá giáo án: ${plan.title}${extra}`, {
        action: { label: "Hoàn tác", onClick: () => void repo.restoreLessonPlan(plan, unlinked).then(reload).catch(fail) },
      });
      afterDelete?.();
    } catch (e) {
      fail(e);
    }
  }, [deleting, repo, reload, toast, fail, afterDelete]);

  /** Mục menu "…" của một giáo án. Lớp được nhân bản tới = lớp chủ nhiệm hoặc lớp dạy cùng môn. */
  const menuItems = useCallback(
    (plan: LessonPlanRecord): MenuItem[] => {
      const targets = (data?.classes ?? []).filter((c) => c.id !== plan.classId && (c.role === "homeroom" || c.subjectId === plan.subjectId));
      return [
        { key: "open", label: "Mở và sửa", icon: <Pencil aria-hidden />, href: `/giao-an/${plan.id}` },
        { key: "print", label: "In / Lưu PDF", icon: <Printer aria-hidden />, href: `/giao-an/${plan.id}/in` },
        plan.status === "draft"
          ? { key: "taught", label: "Đánh dấu đã dạy", icon: <CheckCheck aria-hidden />, onSelect: () => void toggleTaught(plan) }
          : { key: "taught", label: "Bỏ đánh dấu đã dạy", icon: <RotateCcw aria-hidden />, onSelect: () => void toggleTaught(plan) },
        { key: "slot", label: "Gắn vào tiết…", icon: <CalendarPlus aria-hidden />, href: `/giao-an/${plan.id}#gan-lich` },
        ...targets.map((c) => ({ key: `dup-${c.id}`, label: `Nhân bản cho ${c.name}`, icon: <Copy aria-hidden />, onSelect: () => void duplicate(plan, c.id, c.name) })),
        { key: "delete", label: "Xoá giáo án", icon: <Trash2 aria-hidden />, danger: true, separatorBefore: true, onSelect: () => setDeleting(plan) },
      ];
    },
    [data, toggleTaught, duplicate],
  );

  const dialogs: ReactNode = (
    <Modal
      open={deleting !== null}
      onClose={() => setDeleting(null)}
      title="Xoá giáo án này?"
      role="alertdialog"
      width={440}
      footer={
        <>
          <Button variant="outline" data-autofocus onClick={() => setDeleting(null)}>
            Giữ lại
          </Button>
          <Button variant="danger" onClick={() => void confirmDelete()}>
            <Trash2 className="size-[18px]" aria-hidden /> Xoá giáo án
          </Button>
        </>
      }
    >
      <p>
        <b className="text-ink-900">{deleting?.title}</b>
        {deleting && deleting.periods.length > 1 ? ` (${deleting.periods.length} tiết)` : ""} sẽ bị xoá cùng nội dung đã soạn. Cô/thầy có thể bấm “Hoàn tác” ngay sau khi xoá.
      </p>
    </Modal>
  );

  return { menuItems, toggleTaught, duplicate, requestDelete: setDeleting, dialogs, save };
}
