/* ================= SALES PDF: estimates as a letter on the letterhead, invoices with totals, VAT and CIS ================= */
import { gbp, iso, parse, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { getFileBlob, loadPdfJs } from "../files/in-app-files.js";
import { coData } from "../owner/company-details.js";
import { BRGB } from "../photos/photos.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { lhLogoId, lhPics, lhPutBot, lhPutTop } from "./letterhead-setup.js";
import { pplTermsText } from "./payment-plan.js";
import { srvQr, srvUrl, srvWords } from "./review-box.js";
import {
  SD_VATC,
  sdAlTxt,
  sdAllowNote,
  sdAmt,
  sdCalc,
  sdDueDate,
  sdGroups,
  sdIk,
  sdIsPf,
  sdNo,
  sdOptions,
  sdPlan,
  sdPricedHead,
  sdSet,
  sdSigned,
  sdVc,
} from "./sales-calc.js";
import { sdLetterheadAsk } from "./sales-settings.js";
import { tmsPick } from "./terms-setup.js";
export { sdHeadLines, sdImgData, sdLongDate, sdPdf, sdSavePdf, sdVatNo };
/* Set out like James's own Word estimate: the logo top left and the company's address and contacts top right in the
   brand colour, a full-width line under them; at the foot a line, the job and reference in grey, the trades line,
   the VAT number and "Page | n", all centred. The estimate: client address, estimate number, the date, Re:, Dear…,
   the wording, "Summary of Estimated Costs" with the total Ex VAT and Inc VAT, how long it's valid and a note, the
   works included and excluded as numbered lists, the closing words, the sign-off, signature and name, then the
   terms with their headings in the brand colour. The letterhead (lines, logo, footer line) and wording come from
   Estimates & invoices › Letterhead (brought in from his Word letterhead), else from Company details. */
function sdLongDate(di) {
  const d = parse(di || iso(new Date())),
    n = d.getDate();
  return n + sdOrd(n) + " " + d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
const sdOrd = (n) =>
  n % 10 === 1 && n !== 11
    ? "st"
    : n % 10 === 2 && n !== 12
      ? "nd"
      : n % 10 === 3 && n !== 13
        ? "rd"
        : "th";
/* an uploaded picture as a data URL with its size, or null */
async function sdImgData(id) {
  if (!id) return null;
  try {
    const b = await getFileBlob(id);
    const u = await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = () => res(null);
      fr.readAsDataURL(b);
    });
    if (!u) return null;
    const im = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = u;
    });
    return {
      u,
      w: im.naturalWidth,
      h: im.naturalHeight,
      f: /^data:image\/jpe?g/.test(u) ? "JPEG" : "PNG",
    };
  } catch (e) {
    return null;
  }
}
/* the letterhead's lines: from the brought-in letterhead, else Company details */
function sdHeadLines() {
  const set = sdSet(),
    co = coData();
  if (set.head) return set.head.split("\n");
  return [co.name]
    .concat(String(co.address || "").split(/\s*\n\s*/))
    .concat([""])
    .concat([co.phone || co.mobile, co.email, co.website].filter(Boolean));
}
const sdVatNo = () => sdSet().vatNo || coData().vatNo || "";
const sdVatShown = (set) => !!sdVatNo() && (set || sdSet()).vatReg !== false;
async function sdPdf(d) {
  await loadJsPdf();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const co = coData(),
    set = sdSet(),
    c = sdCalc(d),
    est = d.type === "estimate";
  const W = 210,
    M = 25,
    R = 186,
    TW = R - M;
  let BOT = 262;
  const brand = BRGB();
  const ink = () => doc.setTextColor(20, 20, 20);
  const red = () => doc.setTextColor(...brand);
  const logo = await sdImgData(lhLogoId());
  /* the signature from My signature (estimate settings), else the one on the owner's own record */
  /* no signature when the firm says so (Setup › 📄 Document style) */
  const sig = set.noSig
    ? null
    : (await sdImgData(set.sigId || "")) ||
      (await sdImgData((S.myProfile && S.myProfile.sigId) || ""));
  /* who wrote it: the name on this estimate or invoice, else the owner's */
  const byName = d.byName || co.owner;
  let terms = d.terms != null ? d.terms : est ? set.terms : set.invTerms;
  /* the terms as James uploaded them (a PDF), page for page, unless this estimate uses typed terms (James, Nov 2026:
     "why does it change it and not keep it as what is uploaded") */
  /* the set of terms this estimate uses (Setup › 📜 My terms and conditions); invoices carry no terms PDF */
  const tset = est ? tmsPick(d.termsSet) : null;
  const termsPdfId = tset && tset.pdfId && d.termsUse !== "typed" ? tset.pdfId : "";
  /* every estimate carries the terms (James, Dec 2026: "estimates should have the terms and conditions automatically
     onto the pdf"): one saved with the terms box left empty gets the standard ones */
  if (est && !String(terms || "").trim()) terms = (tset && tset.text) || set.terms || "";
  const headLines = sdHeadLines();
  const pics = await lhPics();
  if (pics && pics.bot) BOT = Math.min(BOT, pics.bot.y - 12);
  let y = 0,
    page = 1;
  const head = () => {
    if (pics) {
      y = lhPutTop(doc, pics, 0) + (page === 1 ? 14 : 8);
      return;
    }
    if (logo) {
      const k = Math.min(72 / logo.w, 40 / logo.h);
      doc.addImage(logo.u, logo.f, 16, 6, logo.w * k, logo.h * k, "sdlogo", "FAST");
    } else {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      red();
      doc.text(co.name, 19, 24);
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    red();
    let hy = 12.5;
    headLines.forEach((t) => {
      if (!t.trim()) {
        hy += 2.6;
        return;
      }
      doc.text(t, R, hy, { align: "right" });
      hy += 4.6;
    });
    const ly = Math.max(52, hy + 2);
    doc.setDrawColor(...brand);
    doc.setLineWidth(0.7);
    doc.line(2.5, ly, 207.5, ly);
    y = ly + (page === 1 ? 17 : 8);
  };
  const newPage = () => {
    doc.addPage();
    page++;
    head();
  };
  const need = (h) => {
    if (y + h > BOT) newPage();
  };
  const LH = 5.1;
  /* a paragraph: { st font style, sz size, red | grey, center | justify, u underline, x, lh line height, gap after } */
  const para = (t, o) => {
    o = o || {};
    doc.setFont("helvetica", o.st || "normal");
    doc.setFontSize(o.sz || 10.5);
    const col = () => (o.red ? red() : o.grey ? doc.setTextColor(140, 140, 140) : ink());
    const x = o.x || M,
      w = o.w || R - x;
    const lines = doc.splitTextToSize(String(t || ""), w);
    const lh = o.lh || (o.sz || 10.5) * 0.47;
    lines.forEach((ln, i) => {
      need(lh);
      col();
      doc.setFont("helvetica", o.st || "normal");
      doc.setFontSize(o.sz || 10.5);
      const last = i === lines.length - 1;
      if (o.center) doc.text(ln, W / 2, y, { align: "center" });
      else if (o.justify && !last) doc.text(ln, x, y, { align: "justify", maxWidth: w });
      else doc.text(ln, x, y);
      if (o.u) {
        doc.setLineWidth(0.25);
        doc.setDrawColor(20, 20, 20);
        doc.line(x, y + 0.8, x + doc.getTextWidth(ln), y + 0.8);
      }
      y += lh;
    });
    y += o.gap == null ? 3.2 : o.gap;
  };
  const paras = (t, o) =>
    String(t || "")
      .split(/\n\s*\n/)
      .filter((x) => x.trim())
      .forEach((b) =>
        para(
          b.trim(),
          Object.assign({ st: /^please note/i.test(b.trim()) ? "italic" : "normal" }, o),
        ),
      );
  /* a numbered (or bullet) list */
  const list = (items, o) => {
    o = o || {};
    items.forEach((it, i) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.5);
      const lines = doc.splitTextToSize(it, R - (M + 13));
      need(o.lh || LH);
      ink();
      doc.text(o.bullet ? "•" : i + 1 + ".", M + 9, y, { align: "right" });
      lines.forEach((ln) => {
        need(o.lh || LH);
        ink();
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10.5);
        doc.text(ln, M + 13, y);
        y += o.lh || LH;
      });
      y += o.gap == null ? 1.6 : o.gap;
    });
    y += 3;
  };
  const listOf = (s) =>
    String(s || "")
      .split(/\n+/)
      .map((x) => x.replace(/^\s*(\d+[.)]|[•\-*·])\s*/, "").trim())
      .filter(Boolean);
  /* a light tint of the brand colour, for table bands and the totals box */
  const tint = (k) => brand.map((v) => Math.round(255 - (255 - v) * k));
  /* the costs as a table (James, Dec 2026: "the breakdown with each cost next to it"): a brand-coloured head row with
     Description, Qty, Rate and Amount, light bands, headings across the table, a total under each heading.
     rows: { d, sub (small grey line under it), q, r, amt, h (a heading), tot (a heading's total) } */
  const costTable = (rows, o) => {
    o = o || {};
    const cQ = R - 58,
      cR = R - 29,
      dw = o.noQty ? R - 32 - (M + 2.5) : cQ - 14 - (M + 2.5);
    const headRow = () => {
      doc.setFillColor(...brand);
      doc.rect(M, y - 4.6, TW, 7, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(255, 255, 255);
      doc.text("Description", M + 2.5, y);
      if (!o.noQty) {
        doc.text("Qty", cQ, y, { align: "right" });
        doc.text("Rate", cR, y, { align: "right" });
      }
      doc.text(o.amtHead || "Amount", R - 2.5, y, { align: "right" });
      y += 7.4;
    };
    need(16);
    headRow();
    let band = 0;
    rows.forEach((r) => {
      doc.setFont("helvetica", r.h || r.tot ? "bold" : "normal");
      doc.setFontSize(10);
      const t = doc.splitTextToSize(String(r.d || "Item"), r.h ? TW - 30 : dw);
      const sub = r.sub ? doc.splitTextToSize(String(r.sub), dw) : [];
      const hgt = t.length * 4.6 + sub.length * 3.9 + 2.6;
      if (y + hgt > BOT) {
        newPage();
        headRow();
      }
      const top = y - 4.4;
      if (r.h) doc.setFillColor(...tint(0.16));
      else if (r.tot) doc.setFillColor(...tint(0.08));
      else doc.setFillColor(...(band++ % 2 ? [246, 246, 246] : [255, 255, 255]));
      doc.rect(M, top, TW, hgt, "F");
      ink();
      if (r.h) red();
      doc.setFont("helvetica", r.h || r.tot ? "bold" : "normal");
      doc.setFontSize(10);
      t.forEach((ln, i) =>
        doc.text(ln, r.tot ? cQ - 14 - doc.getTextWidth(ln) : M + 2.5, y + i * 4.6),
      );
      ink();
      if (!o.noQty && r.q !== "" && r.q != null && r.r !== "" && r.r != null) {
        doc.text(String(+r.q) + (r.u ? " " + r.u : ""), cQ, y, { align: "right" });
        doc.text(gbp(r.r), cR, y, { align: "right" });
      }
      if (r.amt != null) doc.text(sdSigned(r.amt), R - 2.5, y, { align: "right" });
      if (sub.length) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(115, 115, 115);
        sub.forEach((ln, i) => doc.text(ln, M + 2.5, y + t.length * 4.6 - 0.8 + i * 3.9));
      }
      y += hgt;
      if (r.h) band = 0;
    });
    doc.setDrawColor(...brand);
    doc.setLineWidth(0.4);
    doc.line(M, y - 4.4, R, y - 4.4);
    y += 3;
  };
  /* the totals in a box on the right, the last one filled in the brand colour: [[label, figure, bold]] */
  const totBox = (rows) => {
    const x0 = R - 86,
      h = 6.6;
    need(rows.length * h + 6);
    rows.forEach(([k, v, b], i) => {
      const last = i === rows.length - 1;
      doc.setFillColor(...(last ? brand : tint(0.07)));
      doc.rect(x0, y - 4.6, R - x0, h + (last ? 1 : 0), "F");
      doc.setFont("helvetica", b || last ? "bold" : "normal");
      doc.setFontSize(last ? 11 : 10);
      if (last) doc.setTextColor(255, 255, 255);
      else ink();
      doc.text(k, x0 + 3, y + (last ? 0.4 : 0));
      doc.text(v, R - 2.5, y + (last ? 0.4 : 0), { align: "right" });
      y += h + (last ? 1 : 0);
    });
    y += 4;
  };
  /* a section heading: bold in the brand colour with a thin line under it */
  const secHead = (t) => {
    need(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    red();
    doc.text(t, M, y);
    doc.setDrawColor(...tint(0.45));
    doc.setLineWidth(0.3);
    doc.line(M, y + 1.8, R, y + 1.8);
    y += 8;
  };
  /* a date, with "th" raised like Word does it */
  const dateLine = (di) => {
    const dd = parse(di || iso(new Date())),
      n = dd.getDate();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    ink();
    doc.text(String(n), M, y);
    let x = M + doc.getTextWidth(String(n));
    doc.setFontSize(6.5);
    doc.text(sdOrd(n), x, y - 1.6);
    x += doc.getTextWidth(sdOrd(n)) + 1;
    doc.setFontSize(10.5);
    doc.text(dd.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), x, y);
  };
  head();
  ink();
  const addrLines = [d.client, d.business]
    .concat(String(d.address || "").split(/\s*\n\s*/))
    .filter(Boolean);
  if (est) {
    addrLines.forEach((t) => para(t, { gap: 0, lh: 4.9 }));
    y += 4.3;
    para(
      "Estimate Number: " +
        (d.number || "") +
        ((+d.ver || 1) > 1 ? " (version " + d.ver + ")" : ""),
      { gap: sdVatShown(set) ? 2.2 : 4.4 },
    );
    /* James (Dec 2026): "invoices and estimates should show my vat number" – under the number, not only in the foot */
    if (sdVatShown(set)) para("VAT Registration Number: " + sdVatNo(), { gap: 4.4 });
    dateLine(d.date);
    y += 19;
    if (d.title) para("Re: " + d.title, { st: "bold", gap: 4.4 });
    para("Dear " + (d.dear || d.client || "Sir or Madam"), { gap: 4.4 });
    paras(d.intro != null ? d.intro : set.intro, { gap: 4.4 });
    y += 2;
    need(36);
    /* the costs: the total only (like James's own), each heading's total, every line under its heading, a table
       with each cost next to it, or sections like his Word estimate */
    const bd = d.bd || (d.from ? "total" : "all");
    const tbl = bd === "table";
    /* headings: underlined like his Word estimate, or in the brand colour with the table */
    const H = (t, gap) => (tbl ? secHead(t) : para(t, { st: "bold", u: 1, gap }));
    H("Summary of Estimated Costs", 4.6);
    /* optional sections are printed on their own after the total, not in it */
    const groups = sdGroups(d).filter((g) => !g.opt);
    const costLine = (txt, amt, o) => {
      o = o || {};
      doc.setFont("helvetica", o.bold ? "bold" : "normal");
      doc.setFontSize(o.sz || 10.5);
      const x = M + (o.ind || 0);
      const t = doc.splitTextToSize(txt || "Item", R - x - 42);
      need(LH * t.length);
      ink();
      t.forEach((ln, i) => doc.text(ln, x, y + i * LH));
      if (amt != null) doc.text(sdSigned(amt), R, y, { align: "right" });
      y += LH * t.length + (o.gap == null ? 1.2 : o.gap);
    };
    if (tbl) {
      const rows = [];
      groups.forEach((g) => {
        if (g.h)
          rows.push({
            d: g.h,
            h: 1,
            sub: g.lines.length ? "" : listOf(g.w).join("; "),
            amt: sdPricedHead(g.head) ? sdAmt(g.head) : null,
          });
        g.lines.forEach((l) =>
          rows.push({
            d: l.d || "Item",
            sub: sdAlTxt(l) || "",
            q: l.q,
            u: l.u,
            r: l.r,
            amt: sdAmt(l),
          }),
        );
        if (g.h && g.lines.length > 1) rows.push({ d: "Total for " + g.h, tot: 1, amt: g.sub });
      });
      if (rows.length) costTable(rows);
    } else if (
      bd !== "total" &&
      bd !== "sections" &&
      (groups.length > 1 || (groups[0] && (groups[0].h || groups[0].lines.length > 1)))
    ) {
      groups.forEach((g) => {
        if (bd === "head") return costLine(g.h || "Other works", g.sub);
        if (g.h) {
          y += 1.5;
          costLine(g.h, null, { bold: 1, gap: 0.6 });
        }
        g.lines.forEach((l) => {
          const priced = l.q !== "" && l.q != null && l.r !== "" && l.r != null;
          costLine(
            (l.d || "Item") +
              (priced ? ` (${+l.q}${l.u ? " " + l.u : ""} × ${gbp(l.r)})` : "") +
              (sdAlTxt(l) ? " – " + sdAlTxt(l) : ""),
            sdAmt(l),
            { ind: g.h ? 5 : 0 },
          );
        });
        if (g.h && g.lines.length > 1)
          costLine("Total for " + g.h, g.sub, { bold: 1, ind: 5, gap: 2 });
      });
      y += 3;
    }
    need(16);
    const vatOn = set.vatReg !== false && (c.vat || c.rcVat);
    if (tbl)
      totBox(
        c.vat
          ? [
              ["Total Ex VAT", gbp(c.net), 1],
              ["VAT", gbp(c.vat)],
              ["Total Inc VAT", gbp(c.gross)],
            ]
          : [
              [
                vatOn ? "Total Ex VAT" : "Total estimate",
                gbp(c.net) + (vatOn || set.vatReg === false ? "" : " (no VAT)"),
              ],
            ],
      );
    else {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.5);
      ink();
      /* the VAT with the words, not the figure (James, Dec 2026: "+VAT … should be next to total with Ex VAT") */
      doc.text(vatOn ? "Total Ex VAT:" : "Total estimate:", M, y);
      doc.setFont("helvetica", "bold");
      doc.text(gbp(c.net) + (vatOn || set.vatReg === false ? "" : " (no VAT)"), M + 38, y);
      y += 6.6;
      if (c.vat) {
        doc.setFont("helvetica", "normal");
        doc.text("Total Inc VAT:", M, y);
        doc.setFont("helvetica", "bold");
        doc.text(gbp(c.gross), M + 38, y);
        y += 6.6;
      }
    }
    if (c.rcVat)
      para(`Reverse charge: the ${gbp(c.rcVat)} VAT is paid by you to HMRC, not to us.`, {
        sz: 9.5,
      });
    /* optional extras: each with its work and what it adds (James, Nov 2026: "a good way to break down a job") */
    const opts = sdOptions(d);
    if (opts.length) {
      y += 3;
      need(20);
      H("Optional extras (not in the total above)", 3.6);
      if (tbl)
        costTable(
          opts.map((x) => ({
            d: x.h || "Optional extra",
            sub: listOf(x.w)
              .concat(x.lines.map((l) => l.d).filter(Boolean))
              .join("; "),
            amt: x.net,
          })),
          { noQty: 1, amtHead: opts.some((x) => x.vat) ? "Ex VAT" : "" },
        );
      else
        opts.forEach((x) => {
          need(14);
          costLine(x.h || "Optional extra", null, { bold: 1, gap: 0.8 });
          const items = listOf(x.w).concat(x.lines.map((l) => l.d).filter(Boolean));
          if (items.length) list(items, { bullet: 1, lh: 5, gap: 1 });
          costLine(
            "Adds " + gbp(x.net) + (x.vat ? " Ex VAT (" + gbp(x.gross) + " Inc VAT)" : ""),
            null,
            { ind: 5, gap: 2.4 },
          );
        });
    }
    /* how they'll pay: deposit and stages, each with its £ */
    const plan = sdPlan(d);
    if (plan.length) {
      y += 3;
      need(12 + plan.length * 6);
      H("How you'll pay", 3.6);
      plan.forEach((x) => costLine(x.l + (x.p ? " (" + x.p + "%)" : ""), x.amt, { gap: 1.4 }));
      if (c.vat) para("Amounts include VAT.", { sz: 9.5, gap: 2 });
    }
    y += 6;
    if (d.dur) para("Estimated project duration " + d.dur, { st: "bold", gap: 2.4 });
    para(`Estimate is valid for ${+d.validDays || +set.validDays || 30} Days`, {
      st: "bold",
      gap: 1.4,
    });
    const cnote = d.costNote != null ? d.costNote : set.costNote;
    if (cnote) paras(cnote, { st: "italic", gap: 4 });
    y += 6;
    const inc = listOf(d.incl),
      exc = listOf(d.excl);
    const secs = groups.filter((g) => g.h);
    if (bd === "sections" && secs.length) {
      /* like James's own: "1. Title", the work as bullet points, then that section's total Ex VAT and Inc VAT */
      need(24);
      H(d.inclHead || set.inclHead, 5);
      secs.forEach((g, n) => {
        need(18);
        para(n + 1 + ". " + g.h, { st: "bold", gap: 2.4 });
        const items = listOf(g.w).concat(g.lines.map((l) => l.d).filter(Boolean));
        if (items.length) list(items, { bullet: 1, lh: 5, gap: 1.2 });
        if (g.sub) {
          const gc = sdCalc(Object.assign({}, d, { lines: [g.head].concat(g.lines) }));
          need(14);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(10.5);
          ink();
          doc.text(gc.vat ? "Total Ex VAT:" : "Total estimate:", M, y);
          doc.text(gbp(gc.net), M + 38, y);
          y += 5.6;
          if (gc.vat) {
            doc.text("Total Inc VAT:", M, y);
            doc.text(gbp(gc.gross), M + 38, y);
            y += 5.6;
          }
        }
        y += 5;
      });
      if (inc.length) {
        list(inc, { bullet: 1, lh: 5.4, gap: 2.2 });
      }
      y += 2;
    } else if (inc.length) {
      need(20);
      H(d.inclHead || set.inclHead, 5);
      list(inc, { lh: 5.4, gap: 2.2 });
      y += 4;
    }
    if (exc.length) {
      need(20);
      H(set.exclHead, 6);
      list(exc, { lh: 5, gap: 2.2 });
      y += 4;
    }
    if (sdAllowNote(d)) paras(sdAllowNote(d), { gap: 4.4 });
    if (d.notes) paras(d.notes, { gap: 4.4 });
    /* the payment plan as the payment terms (sales/payment-plan.js) */
    if (est && pplTermsText(d)) paras(pplTermsText(d), { gap: 4.4 });
    paras(d.closing != null ? d.closing : set.closing, { gap: 5 });
    /* sign-off: e.g. "Yours sincerely," then "Kind Regards", the signature, the name */
    const so = String((d.signoff != null ? d.signoff : set.signoff) || "")
      .split("\n")
      .filter((x) => x.trim());
    /* the whole sign-off stays together (lines, signature, name), as in James's own estimates */
    need(4 + so.length * 14 + (sig ? 22 : 12) + 6);
    y += 4;
    so.forEach((t, i) => para(t, { gap: i < so.length - 1 ? 9 : 2 }));
    if (sig) {
      const k = Math.min(55 / sig.w, 16 / sig.h);
      doc.addImage(sig.u, sig.f, M - 9, y, sig.w * k, sig.h * k, "sdsig", "FAST");
      y += sig.h * k + 4;
    } else y += 12;
    para(byName, { gap: 0 });
    const rule = () => {
      doc.setDrawColor(...brand);
      doc.setLineWidth(0.3);
      doc.line(M, y - 5, R, y - 5);
    };
    if (terms && !termsPdfId)
      sdTermsPages(
        Object.assign({}, set, { terms }, tset && tset.title ? { termsTitle: tset.title } : {}),
        {
          head: newPage,
          para,
          list,
          rule,
          at: () => y,
          set: (v) => (y = v),
          M,
        },
      );
  } else {
    /* invoice: set out like the estimate letter – address, number, dates, Re:, the costs, totals, how to pay, sign-off */
    const pf = sdIsPf(d);
    const taxInv = !pf && set.vatReg !== false && sdVatNo() && c.vat > 0;
    addrLines.forEach((t) => para(t, { gap: 0, lh: 4.9 }));
    y += 6;
    para(pf ? "PRO FORMA INVOICE" : taxInv ? "TAX INVOICE" : "INVOICE", {
      st: "bold",
      sz: 14,
      red: 1,
      gap: 3,
    });
    para((pf ? "Pro forma number: " : "Invoice Number: ") + (d.number || ""), { gap: 2.2 });
    if (sdVatShown(set)) para("VAT Registration Number: " + sdVatNo(), { gap: 2.2 });
    dateLine(d.date);
    y += 5.4;
    para("Payment due: " + sdLongDate(sdDueDate(d)), { gap: 2.2 });
    if (d.ref) para("Your order / ref: " + d.ref, { gap: 2.2 });
    if (d.site) para("Site: " + d.site, { gap: 2.2 });
    y += 9;
    const kindLab = { extra: "Extra work", final: "Final payment" }[sdIk(d)] || d.part || "";
    if (d.title || kindLab)
      para("Re: " + [d.title, kindLab].filter(Boolean).join(" – "), { st: "bold", gap: 4.4 });
    if (pf)
      para(
        "This is a pro forma invoice, not a VAT invoice. A VAT invoice will follow when payment is received.",
        { st: "italic", sz: 9.5, gap: 4 },
      );
    if (set.invIntro) paras(set.invIntro, { gap: 4.4 });
    y += 2;
    need(30);
    secHead("Summary of Costs");
    /* the costs as a table, each with its quantity, rate and amount (James, Dec 2026: "make what goes on the invoice
       look better") */
    const many = Object.keys(c.byRate).length > 1;
    const rows = [];
    (d.lines || []).forEach((l) => {
      if (!l) return;
      if (l.h && !sdPricedHead(l)) {
        if (l.d) rows.push({ d: l.d, h: 1 });
        return;
      }
      if (!(l.d || sdAmt(l))) return;
      const vc = SD_VATC[sdVc(l, d)];
      rows.push({
        d: l.d || "Item",
        sub: [sdAlTxt(l), many && set.vatReg !== false ? "VAT " + vc.p : ""]
          .filter(Boolean)
          .join(" · "),
        q: l.q,
        u: l.u,
        r: l.r,
        amt: sdAmt(l),
      });
    });
    /* invoices: just what each thing is and what it costs – no Qty or Rate columns (James, Dec 2026) */
    if (rows.length) costTable(rows, { noQty: 1 });
    /* the totals in a box on the right, the amount due filled in the brand colour */
    const tb = [[c.vat ? "Total Ex VAT" : "Total", gbp(c.net), 1]];
    if (set.vatReg !== false)
      Object.keys(c.byRate).forEach((k) => {
        const v = SD_VATC[k];
        if (v.rc) tb.push([`VAT ${v.r}% (reverse charge)`, "£0.00"]);
        else if (v.r) tb.push([`VAT at ${v.r}%`, gbp(c.byRate[k].vat)]);
      });
    if (c.vat) tb.push(["Total Inc VAT", gbp(c.gross), 1]);
    if (c.cis) tb.push([`Less CIS ${d.cis}% on labour`, "-" + gbp(c.cis)]);
    if (c.ret) tb.push([`Less retention ${d.ret}%`, "-" + gbp(c.ret)]);
    if (c.paid) tb.push(["Paid so far", "-" + gbp(c.paid)]);
    tb.push(["Amount due", gbp(c.balance), 1]);
    totBox(tb);
    y += 1;
    para(`Payment is due by ${sdLongDate(sdDueDate(d))}`, { st: "bold", gap: 1.4 });
    if (c.rcVat)
      para(
        `Reverse charge: customer to account to HMRC for the VAT (VAT Act 1994 Section 55A). VAT the customer pays to HMRC: ${gbp(c.rcVat)}.`,
        { st: "italic", sz: 9.5 },
      );
    if (c.cis)
      para("CIS: please send us a payment and deduction statement for the tax taken off.", {
        st: "italic",
        sz: 9.5,
      });
    if (c.ret)
      para(`Retention of ${gbp(c.ret)} to be released at the end of the defects period.`, {
        st: "italic",
        sz: 9.5,
      });
    y += 4;
    if (set.bank) {
      need(30);
      secHead("Payment Details");
      String(set.bank)
        .split("\n")
        .forEach((t) => para(t, { gap: 0.6 }));
      para(
        "Please use " +
          (d.number ? "invoice number " + d.number : "the invoice number") +
          " as the reference.",
        { gap: 4 },
      );
    }
    if (sdAllowNote(d)) paras(sdAllowNote(d), { gap: 4.4 });
    if (d.notes) paras(d.notes, { gap: 4.4 });
    if (set.invNote) paras(set.invNote, { gap: 4 });
    need(26);
    y += 4;
    para("Kind Regards", { gap: 2 });
    if (sig) {
      const k = Math.min(55 / sig.w, 16 / sig.h);
      doc.addImage(sig.u, sig.f, M - 9, y, sig.w * k, sig.h * k, "sdsig", "FAST");
      y += sig.h * k + 4;
    } else y += 10;
    para(byName, { gap: 0 });
    /* the invoice's own terms (James, Nov 2026), under the sign-off */
    if (String(terms || "").trim()) {
      need(18);
      y += 6;
      para("Terms", { st: "bold", gap: 2 });
      paras(terms, { gap: 3 });
    }
    /* ⭐ the Google review box: his words, a QR code and a link to tap (sales/review-box.js) */
    if (d.review && srvUrl()) {
      const url = srvUrl();
      const w = srvWords();
      const qr = w.qr ? await srvQr(url) : null;
      const qs = 34,
        pad = 5,
        tw = R - M - 2 * pad - (qr ? qs + 8 : 0);
      const body = w.text.map((t) => t.replace(/\{company\}/g, co.name || "us"));
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      const bl = body.map((t) => doc.splitTextToSize(t, tw));
      const pl = w.points.map((t) => doc.splitTextToSize(t, tw - 4));
      const hl = w.head ? doc.splitTextToSize(w.head, tw) : [];
      let h =
        pad +
        4 +
        hl.length * 6.5 +
        bl.reduce((a, L) => a + L.length * 4.3 + 1.6, 0) +
        pl.reduce((a, L) => a + L.length * 4.2, 0) +
        (w.link && w.tap ? 9 : 2) +
        pad;
      if (qr) h = Math.max(h, qs + 2 * pad + 8);
      need(h + 8);
      y += 8;
      const top = y;
      doc.setDrawColor(...brand);
      doc.setLineWidth(0.5);
      doc.roundedRect(M, top, R - M, h, 3, 3);
      let ty = top + pad + 4.5;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12.5);
      red();
      hl.forEach((t) => {
        doc.text(t, M + pad, ty);
        ty += 6.5;
      });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      ink();
      bl.forEach((L) => {
        L.forEach((t) => {
          doc.text(t, M + pad, ty);
          ty += 4.3;
        });
        ty += 1.6;
      });
      pl.forEach((L) => {
        doc.text("•", M + pad + 0.5, ty);
        L.forEach((t) => {
          doc.text(t, M + pad + 4, ty);
          ty += 4.2;
        });
      });
      ty += 4;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      red();
      if (w.link && w.tap) doc.textWithLink(w.tap, M + pad, ty, { url });
      if (qr) {
        const qx = R - pad - qs,
          qy = top + (h - qs - 6) / 2;
        doc.addImage(qr, "GIF", qx, qy, qs, qs);
        doc.link(qx, qy, qs, qs, { url });
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        ink();
        if (w.scan) doc.text(w.scan, qx + qs / 2, qy + qs + 4.5, { align: "center" });
      }
      y = top + h + 4;
    }
  }
  /* footer on every page */
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    if (pics && pics.bot) {
      /* the letterhead's own foot, with the reference and page number small above it */
      const by = lhPutBot(doc, pics);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(170, 170, 170);
      doc.text(
        `${d.title || (est ? "Estimate" : "Invoice")} – Ref:${est ? (d.number || "") + ((+d.ver || 1) > 1 ? " v" + d.ver : "") : sdNo(d)} · Page ${i} of ${n}`,
        W / 2,
        by - 2.5,
        { align: "center" },
      );
      continue;
    }
    doc.setDrawColor(...brand);
    doc.setLineWidth(0.7);
    doc.line(3.5, 270.5, 208.5, 270.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(200, 200, 200);
    doc.text(
      `${d.title || (est ? "Estimate" : "Invoice")} – Ref:${est ? (d.number || "") + ((+d.ver || 1) > 1 ? " v" + d.ver : "") : sdNo(d)}`,
      W / 2,
      275.2,
      {
        align: "center",
      },
    );
    red();
    let fy = 279.8;
    if (set.tagline) {
      doc.text(set.tagline, W / 2, fy, { align: "center" });
      fy += 4.6;
    }
    if (sdVatNo() && set.vatReg !== false) {
      doc.text("VAT Number " + sdVatNo(), W / 2, fy, { align: "center" });
      fy += 4.6;
    }
    doc.text("Page | " + i, W / 2, fy, { align: "center" });
  }
  if (termsPdfId) await sdAddPdfPages(doc, termsPdfId);
  /* PDFs and pictures added to this estimate or invoice (drawings, a brochure, a supplier spec), page for page at
     the end (James, Dec 2026: "a way to add pdfs to it") */
  for (const a of d.addPdfs || []) if (a && a.id) await sdAddPdfPages(doc, a.id, a.name);
  return doc.output("blob");
}
/* every page of an uploaded PDF added as it is (drawn as a picture of each page, so it looks exactly the same) */
async function sdAddPdfPages(doc, id, name) {
  try {
    const blob = await getFileBlob(id);
    /* a picture: on a page of its own, as big as fits */
    if (/^image\//.test(blob.type || "") || /\.(jpe?g|png|webp|heic)$/i.test(name || "")) {
      const im = await sdImgData(id);
      if (!im) throw new Error("picture");
      const k = Math.min(190 / im.w, 277 / im.h);
      doc.addPage();
      doc.addImage(im.u, im.f, (210 - im.w * k) / 2, 10, im.w * k, im.h * k, "", "FAST");
      return;
    }
    await loadPdfJs();
    const pdf = await window.pdfjsLib.getDocument({
      data: new Uint8Array(await blob.arrayBuffer()),
    }).promise;
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const v1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: 1654 / v1.width });
      const cv = document.createElement("canvas");
      cv.width = Math.round(vp.width);
      cv.height = Math.round(vp.height);
      const g = cv.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: g, viewport: vp }).promise;
      const w = 210,
        h = Math.min(297, (210 * cv.height) / cv.width);
      doc.addPage();
      doc.addImage(cv.toDataURL("image/jpeg", 0.88), "JPEG", 0, 0, w, h, "", "FAST");
    }
  } catch (e) {
    toast((name ? name : "Your terms PDF") + " couldn't be added – check you have signal");
  }
}
/* the terms: company name and title centred, the version in grey, then the clauses ("# " headings, "## " sub-headings,
   "- " bullets, ">> " centred lines, lines of ____ for signing, others as justified paragraphs) */
function sdTermsPages(set, h) {
  const co = coData();
  h.head();
  h.para(co.name, { st: "bold", sz: 22, red: 1, center: 1, gap: 9, lh: 9 });
  h.para(set.termsTitle || "Terms and Conditions of Contract", {
    st: "bold",
    sz: 15,
    red: 1,
    center: 1,
    gap: set.termsVer ? 2 : 8,
    lh: 7,
  });
  if (set.termsVer) h.para(set.termsVer, { st: "italic", sz: 9, grey: 1, center: 1, gap: 9 });
  let bul = [];
  const flush = () => {
    if (bul.length) h.list(bul, { bullet: 1, lh: 4.7, gap: 0.9 });
    bul = [];
  };
  String(set.terms)
    .split("\n")
    .forEach((raw) => {
      const t = raw.trim();
      if (!t) return;
      if (/^- /.test(t)) return bul.push(t.slice(2));
      flush();
      if (/^# /.test(t)) {
        h.set(h.at() + 6);
        if (h.at() > 236) h.head();
        h.para(t.slice(2), { sz: 16, red: 1, gap: 2.5, lh: 7 });
      } else if (/^## /.test(t)) {
        h.set(h.at() + 1.5);
        if (h.at() > 244) h.head();
        h.para(t.slice(3), { sz: 13, red: 1, gap: 2, lh: 6 });
      } else if (/^### /.test(t)) {
        /* a short bold heading, e.g. Acceptance: kept with what follows (the signing lines) */
        h.set(h.at() + 6);
        if (h.at() > 190) h.head();
        h.rule();
        h.para(t.slice(4), { st: "bold", sz: 11.5, red: 1, gap: 3 });
      } else if (/^>> /.test(t)) h.para(t.slice(3), { center: 1, gap: 2 });
      else if (/^~ /.test(t)) h.para(t.slice(2), { x: h.M + 6, gap: 1.5 });
      else if (/^\d+\.\d+\.?\s+\S/.test(t) && t.length < 70) {
        h.set(h.at() + 1.5);
        if (h.at() > 244) h.head();
        h.para(t, { sz: 13, red: 1, gap: 2, lh: 6 });
      } else if (/^\d+\.?\s+[A-Z]/.test(t) && t.length < 70 && !/[.;:]$/.test(t)) {
        h.set(h.at() + 6);
        if (h.at() > 236) h.head();
        h.para(t, { sz: 16, red: 1, gap: 2.5, lh: 7 });
      } else if (/_{5,}/.test(t)) {
        h.set(h.at() + 6);
        h.para(t, { gap: 4 });
      } else h.para(t, { justify: 1, gap: 2.2 });
    });
  flush();
}
async function sdSavePdf(d) {
  if (!(await sdLetterheadAsk())) return null;
  toast("Making the PDF…");
  try {
    const blob = await sdPdf(d);
    const fn =
      `${d.type === "estimate" ? "Estimate" : sdIsPf(d) ? "Pro forma" : "Invoice"} ${d.number || ""}${d.type === "estimate" && (+d.ver || 1) > 1 ? " v" + d.ver : ""} ${d.client || ""}`
        .replace(/[\\/:*?"<>|]+/g, "")
        .trim() + ".pdf";
    await S.dl.save({ filename: fn, data: blob });
    return blob;
  } catch (e) {
    toast("Couldn't make the PDF. Check your connection.");
    return null;
  }
}
