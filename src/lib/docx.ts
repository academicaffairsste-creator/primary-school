/**
 * Tạo file Word (.docx) ngay trên máy, không thêm thư viện và không gửi dữ liệu đi đâu.
 * .docx là một file ZIP chứa XML; ở đây ZIP không nén, đủ cho văn bản ngắn như giáo án.
 */

export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Một đoạn chữ, có thể đậm/nghiêng. */
export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export interface ParaOptions {
  align?: "left" | "center" | "both";
  /** "title" = tên văn bản, "heading" = đề mục */
  style?: "title" | "heading";
  /** Gạch đầu dòng */
  bullet?: boolean;
  pageBreakBefore?: boolean;
}

/** Bỏ ký tự điều khiển mà XML không nhận, rồi thoát các ký tự đặc biệt. */
function esc(s: string): string {
  return s
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function run(r: Run): string {
  const props = `${r.bold ? "<w:b/>" : ""}${r.italic ? "<w:i/>" : ""}`;
  // Xuống dòng trong một đoạn → <w:br/>
  const body = r.text
    .split(/\r?\n/)
    .map((line) => `<w:t xml:space="preserve">${esc(line)}</w:t>`)
    .join("<w:br/>");
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}${body}</w:r>`;
}

export function para(content: string | Run[], o: ParaOptions = {}): string {
  const runs = typeof content === "string" ? [{ text: content }] : content;
  const props = [
    o.style ? `<w:pStyle w:val="${o.style === "title" ? "Title" : "Heading1"}"/>` : "",
    o.pageBreakBefore ? "<w:pageBreakBefore/>" : "",
    o.bullet ? '<w:ind w:left="567" w:hanging="283"/>' : "",
    o.align ? `<w:jc w:val="${o.align}"/>` : "",
  ].join("");
  const all = o.bullet ? [{ text: "• " }, ...runs] : runs;
  return `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${all.map(run).join("")}</w:p>`;
}

export interface Cell {
  paragraphs: string[];
  /** Gộp mấy cột */
  span?: number;
}

/** Bảng. `widths` tính bằng twip (1 cm = 567). `border: false` cho bảng chỉ để chia cột. */
export function table(widths: number[], rows: Cell[][], o: { border?: boolean; headerRow?: boolean } = {}): string {
  const line = o.border === false ? 'w:val="nil"' : 'w:val="single" w:sz="4" w:space="0" w:color="000000"';
  const borders = ["top", "left", "bottom", "right", "insideH", "insideV"].map((k) => `<w:${k} ${line}/>`).join("");
  const body = rows
    .map((cells, r) => {
      let col = 0;
      const tc = cells.map((c) => {
        const span = c.span ?? 1;
        const w = widths.slice(col, col + span).reduce((a, b) => a + b, 0);
        col += span;
        return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ""}</w:tcPr>${c.paragraphs.join("") || para("")}</w:tc>`;
      });
      const head = o.headerRow && r === 0 ? "<w:trPr><w:tblHeader/></w:trPr>" : "";
      return `<w:tr>${head}${tc.join("")}</w:tr>`;
    })
    .join("");
  const total = widths.reduce((a, b) => a + b, 0);
  return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${body}</w:tbl>`;
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

/** Times New Roman 13pt như văn bản nhà trường. */
const STYLES = `${XML}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="160" w:after="80"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:caps/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/></w:rPr></w:style></w:styles>`;

/** Khổ A4 dọc, lề trái 3 cm, phải 1,5 cm, trên dưới 2 cm. */
export const TEXT_WIDTH = 11906 - 1701 - 851;
const SECTION = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="851" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** ZIP không nén (phương thức "stored"). Tên file trong gói chỉ dùng ASCII. */
export function zipStored(files: [name: string, content: string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const header = (size: number, fill: (v: DataView) => void) => {
    const bytes = new Uint8Array(size);
    fill(new DataView(bytes.buffer));
    return bytes;
  };
  for (const [name, content] of files) {
    const n = enc.encode(name);
    const data = enc.encode(content);
    const crc = crc32(data);
    const common = (v: DataView, at: number) => {
      v.setUint16(at, 20, true); // phiên bản cần để giải
      v.setUint16(at + 8, 0x21, true); // ngày DOS hợp lệ (01/01/1980)
      v.setUint32(at + 10, crc, true);
      v.setUint32(at + 14, data.length, true);
      v.setUint32(at + 18, data.length, true);
      v.setUint16(at + 22, n.length, true);
    };
    const local = header(30, (v) => {
      v.setUint32(0, 0x04034b50, true);
      common(v, 4);
    });
    const entry = header(46, (v) => {
      v.setUint32(0, 0x02014b50, true);
      v.setUint16(4, 20, true);
      common(v, 6);
      v.setUint32(42, offset, true);
    });
    parts.push(local, n, data);
    central.push(entry, n);
    offset += local.length + n.length + data.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0);
  const end = header(22, (v) => {
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, files.length, true);
    v.setUint16(10, files.length, true);
    v.setUint32(12, size, true);
    v.setUint32(16, offset, true);
  });
  const all = [...parts, ...central, end];
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Ghép các đoạn/bảng đã dựng thành một file .docx. */
export function buildDocx(blocks: string[]): Uint8Array<ArrayBuffer> {
  return zipStored([
    [
      "[Content_Types].xml",
      `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    ],
    [
      "word/_rels/document.xml.rels",
      `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ],
    ["word/styles.xml", STYLES],
    ["word/document.xml", `${XML}<w:document ${W}><w:body>${blocks.join("")}${SECTION}</w:body></w:document>`],
  ]);
}
