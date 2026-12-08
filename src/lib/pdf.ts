import html2canvas from "html2canvas";

/** 预览 iframe 同源 CSS 像素宽（794 ≈ 210mm@96dpi）；栅格化倍率 2 保证中文清晰 */
const PAGE_W_CSS = 794;
const SCALE = 2;
const PAGE_PT_W = 595.28;
const PAGE_PT_H = 841.89;
const MAX_PAGES = 6;

/** 隐藏的临时 iframe 渲染同一份简历 HTML，等字体和证件照加载完成 */
function mountDoc(html: string): Promise<HTMLIFrameElement> {
  return new Promise((resolve, reject) => {
    const f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.style.cssText = `position:fixed;left:-12000px;top:0;width:${PAGE_W_CSS}px;height:1123px;border:0;`;
    f.srcdoc = html;
    f.addEventListener("load", () => resolve(f), { once: true });
    f.addEventListener("error", () => reject(new Error("简历页面初始化失败。")), { once: true });
    document.body.appendChild(f);
  });
}

async function waitAssets(doc: Document): Promise<void> {
  try {
    await doc.fonts?.ready;
  } catch {
    /* 字体 API 不可用就直接画 */
  }
  await Promise.all(
    [...doc.images]
      .filter((img) => !img.complete)
      .map(
        (img) =>
          new Promise<void>((res) => {
            img.addEventListener("load", () => res(), { once: true });
            img.addEventListener("error", () => res(), { once: true });
          })
      )
  );
}

/** object-fit:cover 手动落成等比裁剪图，避免截图引擎对 cover 的支持差异 */
function fixPhoto(doc: Document): void {
  const img = doc.querySelector<HTMLImageElement>("img.r-photo");
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const boxW = img.clientWidth || 118;
  const boxH = img.clientHeight || 165;
  const k = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight);
  const cw = boxW / k;
  const ch = boxH / k;
  const cv = doc.createElement("canvas");
  cv.width = Math.round(boxW * SCALE);
  cv.height = Math.round(boxH * SCALE);
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(
    img,
    (img.naturalWidth - cw) / 2,
    (img.naturalHeight - ch) / 2,
    cw,
    ch,
    0,
    0,
    cv.width,
    cv.height
  );
  img.src = cv.toDataURL("image/jpeg", 0.92);
}

/** 元素顶边（文档 CSS px × SCALE）：分页只落在块与块之间，不裁字 */
function blockBounds(doc: Document): number[] {
  const top0 = doc.documentElement.getBoundingClientRect().top;
  const ys: number[] = [];
  doc
    .querySelectorAll("h3, .r-proj, .r-line, .r-head, li")
    .forEach((e) => ys.push((e.getBoundingClientRect().top - top0) * SCALE));
  return [...new Set(ys.map((y) => Math.round(y)))].sort((a, b) => a - b);
}

/** 高清栅格化并按 A4 分页裁切（末页白底补齐，分页只落在块边界，不出现半行字） */
async function pdfPages(
  frame: HTMLIFrameElement,
  doc: Document
): Promise<{ jpeg: Uint8Array; w: number; h: number }[]> {
  const contentH = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight, 1123);
  frame.style.height = contentH + "px";
  const canvas = await html2canvas(doc.documentElement, {
    scale: SCALE,
    backgroundColor: "#ffffff",
    width: PAGE_W_CSS,
    height: contentH,
    windowWidth: PAGE_W_CSS,
    windowHeight: contentH,
    logging: false,
  });
  const pageW = canvas.width;
  const pageH = Math.round((pageW * 841.89) / 595.28);
  const total = canvas.height;
  const bounds = blockBounds(doc);
  const ranges: Array<[number, number]> = [];
  let prev = 0;
  while (prev < total && ranges.length < MAX_PAGES) {
    const ideal = prev + pageH;
    if (ideal >= total) {
      ranges.push([prev, total]);
      break;
    }
    let cut = 0;
    for (const b of bounds) {
      if (b > prev + 80 && b <= ideal) cut = Math.max(cut, b);
      if (b > ideal) break;
    }
    if (!cut) cut = ideal;
    ranges.push([prev, cut]);
    prev = cut;
  }
  return ranges.map(([start, end]) => {
    const cv = document.createElement("canvas");
    cv.width = pageW;
    cv.height = pageH;
    const ctx = cv.getContext("2d");
    if (!ctx) throw new Error("当前浏览器不支持画布导出。");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, pageW, pageH);
    ctx.drawImage(canvas, 0, start, pageW, end - start, 0, 0, pageW, end - start);
    const data = cv.toDataURL("image/jpeg", 0.92);
    const bin = atob(data.slice(data.indexOf(",") + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { jpeg: bytes, w: cv.width, h: cv.height };
  });
}

function strBytes(s: string): Uint8Array {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff;
  return b;
}

/** 最小 PDF 1.4 写入器：每页一张全页 JPEG（DCTDecode），无字体、无页脚 */
function buildPdf(pages: { jpeg: Uint8Array; w: number; h: number }[]): Blob {
  const n = pages.length;
  type Obj = { s: string } | { pre: Uint8Array; bin: Uint8Array; post: Uint8Array };
  const objects: Obj[] = [];
  const pageFirst = 3;
  const kids = pages
    .map((_, i) => `${pageFirst + i * 3} 0 R`)
    .join(" ");
  objects.push({ s: "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n" });
  objects.push({ s: `2 0 obj\n<< /Type /Pages /Count ${n} /Kids [ ${kids} ] >>\nendobj\n` });
  pages.forEach((pg, i) => {
    const pid = pageFirst + i * 3;
    const cid = pid + 1;
    const iid = pid + 2;
    const content = `q ${PAGE_PT_W} 0 0 ${PAGE_PT_H} 0 0 cm /Im0 Do Q\n`;
    objects.push({
      s: `${pid} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_PT_W} ${PAGE_PT_H}] /Resources << /XObject << /Im0 ${iid} 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ${cid} 0 R >>\nendobj\n`,
    });
    objects.push({
      s: `${cid} 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`,
    });
    objects.push({
      pre: strBytes(
        `${iid} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.w} /Height ${pg.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpeg.length} >>\nstream\n`
      ),
      bin: pg.jpeg,
      post: strBytes("\nendstream\nendobj\n"),
    });
  });
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let pos = 0;
  const header = strBytes("%PDF-1.4\n");
  chunks.push(header);
  pos += header.length;
  objects.forEach((o) => {
    offsets.push(pos);
    let len = 0;
    if ("s" in o) {
      const b = strBytes(o.s);
      chunks.push(b);
      len = b.length;
    } else {
      chunks.push(o.pre, o.bin, o.post);
      len = o.pre.length + o.bin.length + o.post.length;
    }
    pos += len;
  });
  const count = objects.length + 1;
  let xref = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += String(off).padStart(10, "0") + " 00000 n \n";
  const trailer = `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`;
  const t = strBytes(xref + trailer);
  chunks.push(t);
  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

/** 把 buildResumeHtml 那份 A4 HTML 在本地转成 PDF 并触发下载 */
export async function downloadResumePdf(html: string, filename: string): Promise<void> {
  const frame = await mountDoc(html);
  try {
    const doc = frame.contentDocument;
    if (!doc) throw new Error("简历渲染上下文不可用。");
    await waitAssets(doc);
    fixPhoto(doc);
    await waitAssets(doc);
    const pages = await pdfPages(frame, doc);
    if (!pages.length) throw new Error("简历内容为空，无法生成 PDF。");
    const blob = buildPdf(pages);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    frame.remove();
  }
}
