/**
 * Script chạy NGAY khi trình duyệt đọc HTML (trước khi vẽ) để gắn data-daypart lên phần tử cha,
 * tránh nháy giao diện ngày → đêm lúc tải trang (xem docs Next.js "preventing-flash-before-hydration").
 * Mốc giờ lấy từ cùng hằng số với lib/daypart.ts.
 */
import { DAY_START_HOUR, NIGHT_START_HOUR } from "@/lib/daypart";

export function DaypartScript({ storageKey }: { storageKey: string }) {
  const js = `(function(){try{var el=document.currentScript&&document.currentScript.parentElement;if(!el)return;var m=null;try{m=localStorage.getItem(${JSON.stringify(
    storageKey,
  )})}catch(e){}var h=new Date().getHours();var d=(m==="day"||m==="night")?m:((h>=${DAY_START_HOUR}&&h<${NIGHT_START_HOUR})?"day":"night");el.setAttribute("data-daypart",d);}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
