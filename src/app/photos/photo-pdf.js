/* ================= PHOTO PDF: a photo, a marked-up photo or a drawing on one A4 page, to download or print ================= */
import { $, esc, stamp, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { getFileBlob } from "../files/in-app-files.js";
import { printBlob } from "../files/print.js";
import { coData } from "../owner/company-details.js";
import { BRGB, pdfLogo } from "./photos.js";
import { loadJsPdf } from "../safety/site-inductions.js";
export { phpdfBtns, phpdfWirePhoto };
/* James, Dec 2026: "The photos on drawing also needs to be able to go on pdf and print". The photo page, each mark-up
   sent back on a photo, and each drawing a trade sends have 📄 PDF and 🖨 Print: one A4 page with the logo and the
   company at the top, the title, the picture as big as fits, and its details (address, date, who took it, note…)
   under it. */
async function phpdfMake(o) {
  await loadJsPdf();
  const b = await getFileBlob(o.assetId);
  const url = await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(b);
  });
  const im = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
  const clean = (t) =>
    String(t || "")
      .replace(/[–—]/g, "-")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[^\x09\x0A\x0D\x20-\x7E£·•°]/g, "");
  const land = im.naturalWidth > im.naturalHeight * 1.15;
  const doc = new window.jspdf.jsPDF({
    unit: "mm",
    format: "a4",
    orientation: land ? "landscape" : "portrait",
  });
  const W = doc.internal.pageSize.getWidth(),
    H = doc.internal.pageSize.getHeight(),
    M = 12;
  const co = coData();
  const [r, g, bl] = BRGB();
  doc.setFillColor(r, g, bl);
  doc.rect(0, 0, W, 3, "F");
  await pdfLogo(doc, W - M, 7, 40, 16);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(40);
  doc.text(clean(co.name || ""), M, 12);
  doc.setFontSize(15);
  doc.setTextColor(r, g, bl);
  const tl = doc.splitTextToSize(clean(o.title || "Photo"), W - 2 * M - 44).slice(0, 3);
  doc.text(tl, M, 21);
  const rows = (o.rows || []).filter((x) => x[1]);
  const rowH = 5.2;
  const foot = rows.length * rowH + (o.note ? 12 : 0) + 6;
  const top = 28 + (tl.length - 1) * 6.5,
    maxW = W - 2 * M,
    maxH = H - top - M - foot;
  const k = Math.min(maxW / im.naturalWidth, maxH / im.naturalHeight);
  const iw = im.naturalWidth * k,
    ih = im.naturalHeight * k;
  doc.addImage(url, "JPEG", M + (maxW - iw) / 2, top, iw, ih);
  let y = top + ih + 7;
  doc.setFontSize(9.5);
  if (o.note) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30);
    const L = doc.splitTextToSize(clean(o.note), maxW).slice(0, 2);
    doc.text(L, M, y);
    y += L.length * 5 + 2;
  }
  rows.forEach(([l, v]) => {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(90);
    doc.text(clean(l), M, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30);
    doc.text(clean(v), M + 34, y, { maxWidth: maxW - 34 });
    y += rowH;
  });
  return doc.output("blob");
}
/* the buttons, and what they do: o is { assetId, title, rows, note, file } */
function phpdfBtns(id) {
  return `<button type="button" class="btn phpdf-pdf" data-k="${esc(id)}">📄 PDF</button><button type="button" class="btn phpdf-print" data-k="${esc(id)}">🖨 Print</button>`;
}
function phpdfWire(root, get) {
  const run = async (b, print) => {
    const o = get(b.dataset.k);
    if (!o) return;
    const old = b.textContent;
    b.disabled = true;
    b.textContent = "Making…";
    try {
      const blob = await phpdfMake(o);
      const fn = (phpdfClean(o.file || o.title || "Photo") || "Photo") + ".pdf";
      if (print) await printBlob(blob, fn);
      else await S.dl.save({ filename: fn, data: blob });
    } catch (e) {
      toast("Couldn't make the PDF");
    }
    b.disabled = false;
    b.textContent = old;
  };
  (root || document)
    .querySelectorAll(".phpdf-pdf")
    .forEach((b) => (b.onclick = () => run(b, false)));
  (root || document)
    .querySelectorAll(".phpdf-print")
    .forEach((b) => (b.onclick = () => run(b, true)));
}
const phpdfClean = (t) =>
  String(t || "")
    .replace(/[^\w\s,.()-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
/* the photo page and a drawing's page: the picture itself ("main") and each mark-up sent back on it ("mk0", "mk1"…) */
function phpdfWirePhoto(p, rows, title) {
  phpdfWire($("viewer"), (k) => {
    if (k === "main") return { assetId: p.assetId, title, rows, note: p.caption, file: title };
    const m = /^mk\d+$/.test(k) ? (p.markups || [])[+k.slice(2)] : null;
    return m
      ? {
          assetId: m.assetId,
          title: title + " - marked up",
          note: m.note,
          rows: [["Marked up", stamp(m.created)]].concat(rows || []),
          file: title + " marked up",
        }
      : null;
  });
}
