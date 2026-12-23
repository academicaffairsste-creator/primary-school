"use client";
/** Nhập / xuất danh sách lớp (mockup nhap-danh-sach.html). */
import { FileDown, FileUp } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Tabs } from "@/components/ui/tabs";
import { useAppData } from "@/lib/client/data-context";
import { classSize } from "@/lib/classroom";
import { Crumbs, NotFoundBlock, PageHead, useDataGate } from "./bits";
import { ExportPanel } from "./export-panel";
import { ImportFlow } from "./import-flow";

type Tab = "nhap" | "xuat";

export function ImportExportPage() {
  const { maLop } = useParams<{ maLop: string }>();
  const search = useSearchParams();
  const gate = useDataGate();
  const { state } = useAppData();
  const [tab, setTab] = useState<Tab>(search.get("tab") === "xuat" ? "xuat" : "nhap");
  const data = state.data;
  const cls = data?.classes.find((c) => c.id === maLop);

  if (gate) return <>{gate}</>;
  if (!data) return <div role="status" className="text-content text-ink-600">Đang tải…</div>;
  if (!cls) return <NotFoundBlock title="Không tìm thấy lớp này" hint="Có thể lớp đã bị xoá hoặc đường dẫn chưa đúng." backHref="/lop" backLabel="Về Lớp học" />;
  const size = classSize(data, cls.id);

  return (
    <>
      <Crumbs items={[{ label: "Lớp học", href: "/lop" }, { label: cls.name, href: `/lop/${cls.id}` }, { label: "Nhập / xuất danh sách" }]} />
      <PageHead
        title={`Nhập / xuất danh sách · Lớp ${cls.name}`}
        sub={
          <>
            <span lang="en">Import / export students</span> · {size.count}/{size.max} đang học · File đọc ngay trên máy, không tải lên đâu
          </>
        }
      />
      <Tabs
        label="Nhập hoặc xuất"
        idPrefix="nx"
        value={tab}
        onChange={setTab}
        items={[
          { id: "nhap", label: "Nhập từ file", icon: <FileUp className="size-[18px]" aria-hidden /> },
          { id: "xuat", label: "Xuất danh sách", icon: <FileDown className="size-[18px]" aria-hidden /> },
        ]}
      />
      <div id="nx-panel-nhap" role="tabpanel" aria-labelledby="nx-tab-nhap" hidden={tab !== "nhap"}>
        <ImportFlow classId={cls.id} />
      </div>
      <div id="nx-panel-xuat" role="tabpanel" aria-labelledby="nx-tab-xuat" hidden={tab !== "xuat"}>
        <ExportPanel classId={cls.id} />
      </div>
    </>
  );
}
