/* ================= YEAR-END PACK: everything the accountant needs for the year, in one PDF and a set of spreadsheets ================= */
import { $, addDays, esc, iso, parse, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { csvSave } from "../files/files.js";
import { openBlob } from "../files/in-app-files.js";
import { coData } from "../owner/company-details.js";
import { allTeam, nameOf } from "../owner/owner.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { isInv } from "../purchasing/materials-receipts.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { acAllTx, acCatKind, acCatName, acCfg, acSaveCfg, acSums } from "./acct-data.js";
import { AX_KINDS, axRows } from "./acct-export.js";
import { acRcptParts, acReceipts } from "./acct-receipts.js";
import { acBalanceAt, acrSorted } from "./acct-reconcile.js";
import { lhFinish, lhFrame } from "./letterhead-setup.js";
import { MLG } from "./own-mileage.js";
import { sdCalc, sdNo, sdR2, sdSales, sdTaxYear } from "./sales-calc.js";
export { YEP };
/* James, Dec 2026 ("build them" – the accounts the best they can be). Accounts › 📦 Year-end pack. Pick the year (a
   limited company's accounting year, from its year end; a sole trader's tax year) and it makes one PDF to send to
   the accountant – profit and loss by category; money in the bank at the year end; who owed you and who you owed
   at the year end; big purchases that may be equipment rather than running costs; dividends, the director's loan
   or drawings; CIS taken off subbies and taken off you; the VAT returns; and what still needs sorting – plus the
   CSV files of every bank payment, receipt, invoice and CIS payment in the year. The year end is saved on the
   accounts record (yearEnd: "MM-DD"). */
const YEP = (() => {
  const addYr = (d, n) => {
    const x = parse(d);
    x.setFullYear(x.getFullYear() + n);
    return iso(x);
  };
  /* the last year that has finished */
  function lastYear(type) {
    const today = iso(new Date());
    if (type === "ltd") {
      const ye = acCfg().yearEnd || "03-31";
      let end = `${today.slice(0, 4)}-${ye}`;
      if (end >= today) end = addYr(end, -1);
      return { from: iso(addDays(parse(addYr(end, -1)), 1)), to: end };
    }
    const ty = sdTaxYear(today) - 1;
    return { from: `${ty}-04-06`, to: `${ty + 1}-04-05` };
  }
  function open() {
    const type = acCfg().bizType || "";
    const y = lastYear(type);
    openSheet(
      `<h3 id="sheettitle">📦 Year-end pack for your accountant</h3>
      <div class="who">One PDF with the year's figures, and spreadsheets of every payment, receipt and invoice in it – ready to send.</div>
      ${
        type === "ltd"
          ? `<label for="yep-end">Your company's year end (the last day of its accounting year)<input id="yep-end" type="date" value="${esc(y.to)}"></label>`
          : `<label for="yep-ty">Tax year<select id="yep-ty">${[0, 1, 2]
              .map((i) => {
                const t = +y.from.slice(0, 4) - i;
                return `<option value="${t}">6 April ${t} – 5 April ${t + 1}</option>`;
              })
              .join("")}</select></label>`
      }
      <label class="tick"><input type="checkbox" id="yep-csv" checked> <span>The spreadsheets too (bank, receipts, your invoices, trades' invoices, CIS)</span></label>
      ${formFoot(false, "Make the pack")}`,
      async () => {
        let from, to;
        if (type === "ltd") {
          to = $("yep-end").value;
          if (!to) return showErr("Put the year end.");
          from = iso(addDays(parse(addYr(to, -1)), 1));
          if (to.slice(5) !== (acCfg().yearEnd || "03-31"))
            await acSaveCfg({ yearEnd: to.slice(5) });
        } else {
          const t = +$("yep-ty").value;
          from = `${t}-04-06`;
          to = `${t + 1}-04-05`;
        }
        const csv = $("yep-csv").checked;
        closeForm();
        await make(from, to, csv);
      },
      type === "ltd" ? "yep-end" : "yep-ty",
    );
  }
  /* the figures for the year */
  function figures(from, to) {
    const inR = (d) => !!d && d >= from && d <= to;
    const type = acCfg().bizType || "";
    const s = acSums(from, to);
    const cats = Object.entries(s.byCat)
      .map(([k, v]) => ({ k, l: acCatName(k), kind: acCatKind(k) || (v > 0 ? "in" : "out"), v }))
      .filter((c) => Math.abs(c.v) > 0.005);
    const banks = acCfg().accounts.map((a) => ({ name: a.name, bal: acBalanceAt(a, to) }));
    const owed = sdSales()
      .filter(
        (d) => d.type === "invoice" && d.status && d.status !== "draft" && d.date && d.date <= to,
      )
      .map((d) => {
        const c = sdCalc(d);
        const paid = (d.payments || [])
          .filter((p) => p.date && p.date <= to)
          .reduce((a, p) => a + (+p.amt || 0), 0);
        return { what: `${sdNo(d)} ${d.client || ""}`.trim(), amt: sdR2(c.due - paid) };
      })
      .filter((x) => x.amt > 0.005);
    const owing = allTeam("invoices")
      .filter(isInv)
      .filter(
        (v) =>
          v.invDate &&
          v.invDate <= to &&
          v.status !== "rejected" &&
          (!v.paidOn || v.paidOn > to) &&
          +v.amount > 0,
      )
      .map((v) => ({ what: `${nameOf(v.who)} ${v.number || ""}`.trim(), amt: sdR2(+v.amount) }))
      .concat(
        acReceipts()
          .filter(
            (r) => r.status === "done" && r.paid === "acct" && !r.tx && r.date && r.date <= to,
          )
          .map((r) => ({
            what: `${r.supplier || "Bill"} ${r.ref || ""}`.trim(),
            amt: sdR2(acRcptParts(r).reduce((a, p) => a + p.net + p.vat, 0)),
          })),
      )
      .filter((x) => x.amt > 0.005);
    const tx = acAllTx().filter((t) => inR(t.date));
    const big = tx
      .filter((t) => t.amt < 0 && ["tools", "veh"].includes(t.cat) && -t.amt - (+t.vat || 0) >= 500)
      .map((t) => ({ what: `${t.date} ${t.desc}`, amt: sdR2(-t.amt - (+t.vat || 0)) }));
    const draw = tx.filter((t) => t.cat === "draw");
    const div = draw.filter((t) => t.amt < 0 && t.drw === "div");
    const loanOut = draw
      .filter((t) => t.amt < 0 && t.drw === "loan")
      .reduce((a, t) => a - t.amt, 0);
    const back = draw.filter((t) => t.amt > 0).reduce((a, t) => a + t.amt, 0);
    const cisRows = axRows("cis", from, to).slice(1);
    const cisDed = sdR2(cisRows.reduce((a, r) => a + (+r[5] || 0), 0));
    const cisOff = sdR2(
      sdSales()
        .filter((d) => d.type === "invoice" && inR(d.date) && d.status && d.status !== "draft")
        .reduce((a, d) => a + sdCalc(d).cis, 0),
    );
    const vat = (S.vatReturns || [])
      .filter((r) => r.to >= from && r.to <= to)
      .sort((a, b) => a.to.localeCompare(b.to))
      .map((r) => ({
        what: `${shortDay(r.from)} – ${shortDay(r.to)}, filed ${r.filedOn ? shortDay(r.filedOn) : ""}`,
        amt: sdR2(+((r.boxes || [])[5] || 0)),
      }));
    return {
      type,
      s,
      mil: MLG.claim(from, to),
      cats,
      banks,
      owed,
      owing,
      big,
      drawTot: sdR2(draw.filter((t) => t.amt < 0).reduce((a, t) => a - t.amt, 0)),
      div: div.map((t) => ({
        what: `${t.date} ${t.desc}${t.divNo ? ` (voucher ${t.divNo})` : " (no voucher yet)"}`,
        amt: sdR2(-t.amt),
      })),
      loan: sdR2(loanOut - back),
      cisDed,
      cisOff,
      vat,
      unsorted: tx.filter((t) => !acrSorted(t)).length,
      noRcpt: tx.filter(
        (t) =>
          t.amt < 0 &&
          !t.rcpt &&
          !t.link &&
          ["mat", "tools", "veh", "hire", "train", "oexp"].includes(t.cat),
      ).length,
    };
  }
  const money = (n) =>
    (n < 0 ? "-£" : "£") +
    Math.abs(+n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const long = (d) =>
    parse(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  async function pdf(from, to) {
    const F = figures(from, to);
    await loadJsPdf();
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    const LH = await lhFrame();
    const co = coData();
    const M = 16,
      W = 210,
      top = LH.top || 18,
      bottom = (LH.bot || 282) - 6;
    let y = top;
    if (!LH.pics) {
      doc.setFillColor(...BRGB());
      doc.rect(0, 0, W, 6, "F");
      await pdfLogo(doc, W - M, 10, 50, 22);
      y = 36;
    }
    const room = (h) => {
      if (y + h > bottom) {
        doc.addPage();
        y = top + 4;
      }
    };
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Year-end pack", M, y + 6);
    doc.setFontSize(11);
    doc.text(co.name || "", M, y + 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      `${long(from)} to ${long(to)} · ${F.type === "ltd" ? "Limited company" : F.type === "sole" ? "Sole trader" : ""}${co.companyNo ? " · Company number " + co.companyNo : ""}`,
      M,
      y + 19,
    );
    y += 28;
    const head = (t) => {
      room(16);
      y += 3;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(t, M, y);
      doc.setDrawColor(200);
      doc.line(M, y + 2, W - M, y + 2);
      y += 8;
    };
    const line = (l, v, bold) => {
      room(7);
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(10);
      const L = doc.splitTextToSize(String(l), W - 2 * M - 40);
      doc.text(L, M, y);
      if (v != null)
        doc.text(typeof v === "number" ? money(v) : String(v), W - M, y, { align: "right" });
      y += Math.max(1, L.length) * 4.6 + 1.6;
    };
    const list = (L, none) => {
      if (!L.length) return line(none);
      L.forEach((x) => line(x.what, x.amt));
      line("Total", sdR2(L.reduce((a, x) => a + x.amt, 0)), true);
    };
    if (F.unsorted || F.noRcpt) {
      head("Still to sort before this is final");
      if (F.unsorted)
        line(`${F.unsorted} bank payment${F.unsorted === 1 ? "" : "s"} not sorted into a category`);
      if (F.noRcpt) line(`${F.noRcpt} payment${F.noRcpt === 1 ? "" : "s"} out with no receipt`);
    }
    head("Profit and loss");
    const ins = F.cats.filter((c) => c.kind === "in");
    const outs = F.cats.filter((c) => c.kind === "out");
    ins.forEach((c) => line(c.l, c.v));
    line("Income", sdR2(F.s.inc), true);
    outs.forEach((c) => line(c.l, -c.v));
    if (F.mil.amt)
      line(
        `Mileage in your own vehicle (${F.mil.miles.toLocaleString("en-GB")} miles at HMRC rates)`,
        F.mil.amt,
      );
    line("Costs", sdR2(F.s.exp + F.mil.amt), true);
    line("Profit before tax", sdR2(F.s.profit - F.mil.amt), true);
    head(`In the bank on ${long(to)}`);
    F.banks.forEach((b) => line(b.name, b.bal));
    if (!F.banks.length) line("No bank accounts in SiteHQ");
    head(`Owed to you on ${long(to)} (debtors)`);
    list(F.owed, "Nothing owed to you");
    head(`You owed on ${long(to)} (creditors)`);
    list(F.owing, "Nothing owed by you");
    head(
      "Big purchases – vans, tools and equipment over £500 (may be equipment, not running costs)",
    );
    list(F.big, "None");
    if (F.type === "ltd") {
      head("Dividends and director's loan");
      list(F.div, "No dividends");
      line("Director's loan in the year (taken out less paid back)", F.loan, true);
    } else {
      head("Your drawings");
      line("Taken out in the year", F.drawTot, true);
    }
    head("CIS");
    line("Taken off subcontractors (paid to HMRC by you)", F.cisDed);
    line("Taken off you by your customers (counts against your tax)", F.cisOff);
    head("VAT returns for the year");
    list(F.vat, "No VAT returns marked as filed");
    room(14);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.text(
      doc.splitTextToSize(
        `Made by SiteHQ on ${long(iso(new Date()))} from the bank statements, receipts and invoices in it. Your accountant makes the final accounts.`,
        W - 2 * M,
      ),
      M,
      y + 4,
    );
    lhFinish(doc, LH);
    return { blob: doc.output("blob"), name: `Year-end pack ${from} to ${to}.pdf`, F };
  }
  async function make(from, to, csv) {
    toast("Making the pack…");
    let p;
    try {
      p = await pdf(from, to);
    } catch (e) {
      toast("Couldn't make the PDF. Check your connection.");
      return;
    }
    if (csv) {
      for (const [k, l] of AX_KINDS) {
        csvSave(`${l} ${from} to ${to}.csv`, axRows(k, from, to));
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    openBlob(p.blob, p.name);
  }
  return { open, figures, pdf, lastYear };
})();
