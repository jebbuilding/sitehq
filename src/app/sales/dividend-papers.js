/* ================= DIVIDEND PAPERS: the board minutes and a voucher for each shareholder, for every dividend paid ================= */
import { $, esc, gbp, parse, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { openBlob } from "../files/in-app-files.js";
import { coData } from "../owner/company-details.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { acAllTx, acCfg, acSaveCfg, acUpdateTx } from "./acct-data.js";
import { lhFinish, lhFrame } from "./letterhead-setup.js";
import { sdR2 } from "./sales-calc.js";
export { DVP };
/* James, Dec 2026 ("build them" – the accounts the best they can be). A limited company has to keep, for every
   dividend, the directors' minutes declaring it and a voucher for each shareholder. On Accounts › 💰 Tax › 🙋 Your
   own pay, each bank payment marked a dividend has 📄 Minutes & voucher: the date it was declared, interim or final,
   the total (the payment, or more if it was only one shareholder's share) and who signs; the shares are split by the
   shareholders saved under 👥 Shareholders (you with 100 shares to start). The PDF is the minutes then one voucher a
   shareholder, numbered in order, on the letterhead if there is one; it opens to look at, save or print. Saved on
   the bank line: divNo, divOn, divKind, divTotal; shareholders on the accounts record (holders: [{ name, shares }]). */
const DVP = (() => {
  const holders = () => {
    const h = (acCfg().holders || []).filter((x) => x.name && +x.shares > 0);
    return h.length ? h : [{ name: coData().owner || "Director", shares: 100 }];
  };
  const nextNo = () => acAllTx().reduce((m, t) => Math.max(m, +t.divNo || 0), 0) + 1;
  /* the dividends in the list, with their paperwork */
  function listHtml(divs) {
    if (!divs.length) return "";
    return `<div class="flabel">Dividends this tax year – the paperwork</div>${divs
      .map(
        (t) =>
          `<div class="dvp-row"><span>${esc(shortDay(t.date))} · ${esc(t.desc)} <b>${gbp(-t.amt)}</b>${t.divNo ? `<br><span class="who">✓ Voucher no. ${t.divNo}, declared ${esc(shortDay(t.divOn))}</span>` : '<br><span class="who dvp-none">No minutes or voucher yet</span>'}</span><button type="button" class="btn dvp-go" data-k="${esc(t.rec + "|" + t.id)}">📄 ${t.divNo ? "See the papers" : "Minutes &amp; voucher"}</button></div>`,
      )
      .join("")}<button type="button" class="linkbtn" id="dvp-holders">👥 Shareholders: ${esc(
      holders()
        .map((h) => `${h.name} (${h.shares})`)
        .join(", "),
    )}</button>`;
  }
  function wire(redraw, afterTax) {
    document.querySelectorAll(".dvp-go").forEach(
      (b) =>
        (b.onclick = () => {
          const t = acAllTx().find((x) => x.rec + "|" + x.id === b.dataset.k);
          if (t) t.divNo ? show(t, afterTax) : ask(t, redraw, afterTax);
        }),
    );
    if ($("dvp-holders")) $("dvp-holders").onclick = () => editHolders(redraw);
  }
  function editHolders(redraw) {
    const H = holders().concat([
      { name: "", shares: "" },
      { name: "", shares: "" },
    ]);
    openSheet(
      `<h3 id="sheettitle">👥 Shareholders</h3><div class="who">Who owns the company's shares, as on the register at Companies House. Dividends are split between them by their shares.</div>
      ${H.map(
        (h, i) =>
          `<div class="grid2"><label for="dvp-n${i}">Name<input id="dvp-n${i}" maxlength="80" value="${esc(h.name)}"></label><label for="dvp-s${i}">Ordinary shares<input id="dvp-s${i}" inputmode="numeric" maxlength="9" value="${esc(String(h.shares))}"></label></div>`,
      ).join("")}
      ${formFoot(false, "Save")}`,
      async () => {
        const out = H.map((_, i) => ({
          name: $("dvp-n" + i).value.trim(),
          shares: Math.round(+$("dvp-s" + i).value || 0),
        })).filter((h) => h.name && h.shares > 0);
        if (!out.length) return showErr("Put at least one shareholder and their shares.");
        await acSaveCfg({ holders: out });
        closeForm();
        toast("Shareholders saved");
        redraw();
      },
      "dvp-n0",
    );
  }
  function ask(t, redraw, afterTax) {
    const H = holders();
    const tot = H.reduce((a, h) => a + +h.shares, 0);
    openSheet(
      `<h3 id="sheettitle">📄 Dividend minutes &amp; voucher</h3>
      <div class="who">${esc(shortDay(t.date))} · ${esc(t.desc)} · ${gbp(-t.amt)}</div>
      <div class="grid2"><label for="dvp-on">Declared on<input id="dvp-on" type="date" value="${esc(t.date)}"></label><label for="dvp-k">Kind<select id="dvp-k"><option value="interim">Interim (during the year)</option><option value="final">Final (after the year end)</option></select></label></div>
      <label for="dvp-tot">Total dividend £ – for all ${tot} shares<input id="dvp-tot" inputmode="decimal" maxlength="12" value="${(-t.amt).toFixed(2)}"></label>
      ${H.length > 1 ? `<div class="who">If this payment was only one shareholder's share, put the total for everyone.</div>` : ""}
      <label for="dvp-by">Signed by (director)<input id="dvp-by" maxlength="80" value="${esc(coData().owner || "")}"></label>
      ${afterTax != null && -t.amt > afterTax + 0.005 ? `<div class="notice ypy-warn">⚠️ This is more than the profit left after tax (${gbp(afterTax)}). Check with your accountant before signing.</div>` : ""}
      ${formFoot(false, "Make the papers")}`,
      async () => {
        const total = sdR2(+String($("dvp-tot").value).replace(/[^0-9.]/g, "") || 0);
        if (!(total > 0)) return showErr("Put the total dividend.");
        const by = $("dvp-by").value.trim();
        if (!by) return showErr("Put the director who signs.");
        const patch = {
          divNo: nextNo(),
          divOn: $("dvp-on").value || t.date,
          divKind: $("dvp-k").value,
          divTotal: total,
          divBy: by,
          divHolders: H,
        };
        try {
          await acUpdateTx({ [t.rec + "|" + t.id]: patch });
        } catch (e) {
          return showErr("Couldn't save – check your connection");
        }
        closeForm();
        redraw();
        show(Object.assign({}, t, patch), afterTax);
      },
      "dvp-on",
    );
  }
  const yearEnd = (d) => {
    const ye = acCfg().yearEnd || "03-31";
    const y = +d.slice(0, 4);
    const e = `${y}-${ye}`;
    return d <= e ? e : `${y + 1}-${ye}`;
  };
  const money = (n) =>
    "£" + (+n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const long = (d) =>
    parse(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  async function pdf(t) {
    await loadJsPdf();
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    const LH = await lhFrame();
    const co = coData();
    const M = 20,
      W = 210;
    const H = t.divHolders || holders();
    const tot = H.reduce((a, h) => a + +h.shares, 0);
    const per = tot ? t.divTotal / tot : 0;
    const perTxt = "£" + per.toFixed(per < 1 ? 4 : 2);
    const kind = t.divKind === "final" ? "final" : "interim";
    const ye = long(yearEnd(t.divOn));
    const head = async (title) => {
      let y = LH.top || 18;
      if (!LH.pics) {
        doc.setFillColor(...BRGB());
        doc.rect(0, 0, W, 6, "F");
        await pdfLogo(doc, W - M, 10, 50, 22);
        y = 40;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.text(title, M, y + 6);
      doc.setFontSize(11);
      doc.text(co.name || "", M, y + 14);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      const sub = [co.companyNo ? "Company number " + co.companyNo : "", co.address || ""]
        .filter(Boolean)
        .join(" · ");
      if (sub) doc.text(sub, M, y + 20);
      return y + 32;
    };
    const para = (txt, y) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      const L = doc.splitTextToSize(txt, W - 2 * M);
      doc.text(L, M, y);
      return y + L.length * 5.5 + 4;
    };
    const sign = (y, who) => {
      doc.line(M, y + 12, M + 70, y + 12);
      doc.setFontSize(10);
      doc.text(`${who}, Director`, M, y + 18);
      doc.text(`Date: ${long(t.divOn)}`, M + 100, y + 18);
      return y + 26;
    };
    /* the minutes */
    let y = await head("Minutes of a meeting of the directors");
    y = para(
      `Held at ${co.address || "the company's registered office"} on ${long(t.divOn)}. Present: ${t.divBy}.`,
      y,
    );
    y = para(
      `1. The directors looked at the company's up-to-date accounts and confirmed that the company has enough profits available for distribution to pay the dividend below.`,
      y,
    );
    y = para(
      `2. It was resolved that an ${kind} dividend of ${perTxt} a share on the ${tot} ordinary shares be paid on ${long(t.divOn)} to the shareholders on the register at that date, a total of ${money(t.divTotal)}, for the year ending ${ye}.`,
      y,
    );
    y = para(`3. There being no other business, the meeting closed.`, y);
    sign(y + 4, t.divBy);
    /* a voucher for each shareholder */
    for (let i = 0; i < H.length; i++) {
      const h = H[i];
      doc.addPage();
      let v = await head(`Dividend voucher no. ${t.divNo}${H.length > 1 ? "-" + (i + 1) : ""}`);
      const amt = sdR2(+h.shares * per);
      const row = (l, val) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text(l, M, v);
        doc.setFont("helvetica", "normal");
        doc.text(val, M + 70, v);
        v += 8;
      };
      row("Shareholder", h.name);
      row("Shares held", `${h.shares} ordinary shares`);
      row("Dividend", `${kind[0].toUpperCase() + kind.slice(1)}, for the year ending ${ye}`);
      row("Declared and paid", long(t.divOn));
      row("Per share", perTxt);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("Amount paid", M, v + 4);
      doc.text(money(amt), M + 70, v + 4);
      v += 16;
      v = para(
        `${co.name || "The company"} has paid the dividend above to the shareholder named. Keep this voucher with your tax records.`,
        v,
      );
      sign(v, t.divBy);
    }
    lhFinish(doc, LH);
    return { blob: doc.output("blob"), name: `Dividend ${t.divNo} – ${t.divOn}.pdf` };
  }
  async function show(t) {
    toast("Making the papers…");
    try {
      const p = await pdf(t);
      openBlob(p.blob, p.name);
    } catch (e) {
      toast("Couldn't make the PDF. Check your connection.");
    }
  }
  return { listHtml, wire, holders, pdf };
})();
