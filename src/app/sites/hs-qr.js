/* ================= H&S QR: a QR poster per site that opens its health and safety page – emergency details, RAMS and H&S documents, the company ================= */
import { $, esc, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { openFile } from "../files/in-app-files.js";
import { coData } from "../owner/company-details.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { indFor, loadJsPdf } from "../safety/site-inductions.js";
import { siteFull, siteLabel } from "./job-details.js";
import { docSite } from "./plans-specs.js";
import { QRSITE } from "./qr-sign-in.js";
import { emgHosp, emgHtml } from "./site-emergency.js";
export { HSQ_BASE, hsqPoster, hsqView, initHsQr, qrpDraw };
/* James (Nov 2026): "also for the qr code for the sites, a qr code that is on the same page that just brings up the
   health and safety documents and rams for that site … and my company details and emergency details". The site's QR
   card has 🦺 H&S QR poster: a poster whose code opens SiteHQ (our own website, sitehq.jevul.com) straight on that
   site's 🦺 Health & safety page – 🚑 In an emergency (sites/site-emergency.js), the site's RAMS and health and safety
   documents (Plans & docs › RAMS, filed CDM and RAMS from the app included) to open, a button to its site induction,
   and the company's details. Whoever scans it signs in as usual first; the page is what they can see on the site.
   The link is the website with #hs=<site id>; initHsQr() (core/boot.js) opens the page once the app has loaded. */
const HSQ_BASE = "https://sitehq.jevul.com/";
const hsqLink = (site) => HSQ_BASE + "#hs=" + QRSITE.sid(site);
function hsqView(site) {
  const docs = (S.docs || []).filter((d) => docSite(d) === site && d.cat === "rams");
  /* the company's own: its health and safety policy and anything else about safety, and the liability insurance –
     only what whoever is looking can already see in Policies & insurance */
  const pols = (S.policies || []).filter(
    (d) =>
      d.assetId &&
      (["hs", "el", "pl"].includes(d.need) ||
        /health|safety|\brams\b|coshh|risk assess|first aid|\bfire\b|accident|asbestos|liability/i.test(
          d.title || d.fileName || "",
        )),
  );
  const list = (L) =>
    `<div class="hsq-docs">${L.sort((a, b) =>
      String(a.title || "").localeCompare(String(b.title || "")),
    )
      .map(
        (d) =>
          `<button type="button" class="btn sjbig hsq-doc" data-id="${esc(d.id)}"><span>📄 <b>${esc(d.title || d.fileName || "Document")}</b>${d.path ? `<span class="who"> · ${esc(d.path)}</span>` : ""}</span><span aria-hidden="true">›</span></button>`,
      )
      .join("")}</div>`;
  const co = coData();
  const row = (l, v) =>
    v ? `<div class="drow"><span>${esc(l)}</span><span>${v}</span></div>` : "";
  const tel = (t) => String(t || "").replace(/[^\d+]/g, "");
  openViewer(`<h2 class="hsq-h">🦺 Health &amp; safety</h2><div class="who">${esc(siteFull(site))}</div>
    ${emgHtml(site, false)}
    <section class="card"><div class="cardbody"><b>📑 RAMS and health &amp; safety documents</b>${
      docs.length
        ? list(docs)
        : `<div class="who">No RAMS or health and safety documents filed for this site yet.</div>`
    }
      ${indFor(site) ? `<div class="actions"><button type="button" class="btn primary" id="hsq-ind">📋 Read the site induction</button></div>` : ""}</div></section>
    ${pols.length ? `<section class="card"><div class="cardbody"><b>🛡 Company health &amp; safety and insurance</b>${list(pols)}</div></section>` : ""}
    <section class="card"><div class="cardbody"><b>🏢 ${esc(co.name || "The company")}</b>
      ${row("Address", esc(co.address || ""))}${row("Contact", esc(co.owner || ""))}${row("Mobile", co.mobile ? `<a href="tel:${esc(tel(co.mobile))}">${esc(co.mobile)}</a>` : "")}${row("Office", co.phone ? `<a href="tel:${esc(tel(co.phone))}">${esc(co.phone)}</a>` : "")}${row("Email", co.email ? `<a href="mailto:${esc(co.email)}">${esc(co.email)}</a>` : "")}${row("Website", esc(co.website || ""))}${row("Public liability", esc([co.plInsurer, co.plCover].filter(Boolean).join(", ")))}
    </div></section>`);
  document.querySelectorAll("#viewer-body .hsq-doc").forEach(
    (b) =>
      (b.onclick = () => {
        const d = docs.concat(pols).find((x) => x.id === b.dataset.id);
        if (d) openFile(d.assetId, d.fileName || d.title || "document", d.contentType);
      }),
  );
  if ($("hsq-ind"))
    $("hsq-ind").onclick = () => {
      closeViewer();
      if (S.owner) {
        S.otab = "projects";
        S.f.proj = site;
        S.f.projList = false;
        S.f.pjtab = "overview";
      } else {
        S.tab = "sites";
        S.f.folder = site;
        S.f.stab = "induction";
      }
      render();
    };
}
/* the top of both QR posters (James, Dec 2026: "the writing covers up my logo"): the colour bar with the title, the
   logo in the middle in a row of its own, then the site (as many lines as it needs), what the code does and the code
   itself – each starting under the one before, the code shrinking if the address is long. Gives back where the code
   ends; bottom is the lowest it may go. */
async function qrpDraw(doc, q, title, site, subs, maxSize, bottom) {
  const W = 210;
  doc.setFillColor(...BRGB());
  doc.rect(0, 0, W, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(title, W / 2, 20, { align: "center" });
  try {
    await pdfLogo(doc, W / 2 + 45, 34, 90, 20, true);
  } catch (e) {}
  doc.setTextColor(25, 22, 21);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  let y = 64;
  doc.splitTextToSize(siteFull(site), W - 40).forEach((t) => {
    doc.text(t, W / 2, y, { align: "center" });
    y += 8.5;
  });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  subs.forEach((t) => {
    doc.text(t, W / 2, y, { align: "center" });
    y += 6.5;
  });
  const y0 = y + 3,
    size = Math.min(maxSize, bottom - y0),
    n = q.getModuleCount(),
    cell = size / n,
    x0 = (W - size) / 2;
  doc.setFillColor(0, 0, 0);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (q.isDark(r, c)) doc.rect(x0 + c * cell, y0 + r * cell, cell + 0.05, cell + 0.05, "F");
  return y0 + size;
}
/* the poster: the QR code big, the site, and what it opens */
async function hsqPoster(site, btn) {
  const lab = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Making the poster…";
  try {
    const q = await QRSITE.qrOf(hsqLink(site));
    await loadJsPdf();
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    const W = 210,
      co = coData(),
      BR = BRGB();
    let y =
      (await qrpDraw(
        doc,
        q,
        "HEALTH & SAFETY",
        site,
        [
          "Scan with your phone camera for this site's RAMS,",
          "health & safety documents and emergency details",
        ],
        130,
        238,
      )) + 16;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...BR);
    doc.text("In an emergency ring 999", W / 2, y, { align: "center" });
    y += 9;
    doc.setTextColor(60, 55, 55);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    const h = emgHosp(site);
    if (h) {
      doc.text(`Nearest A&E: ${h.name}`, W / 2, y, { align: "center" });
      y += 6;
      doc.text(`${h.addr || ""}${h.tel ? " · " + h.tel : ""}`, W / 2, y, { align: "center" });
      y += 8;
    }
    doc.text(`${co.name || ""}${co.mobile ? " · " + co.mobile : ""}`, W / 2, y, {
      align: "center",
    });
    const blob = doc.output("blob");
    const name = `H&S QR poster - ${siteLabel(site)}.pdf`.replace(/[\\/:*?"<>|]/g, "");
    if (S.dl) await S.dl.save({ filename: name, data: blob });
    else toast("Downloads only work when the app is open in claude.ai or on the website");
  } catch (e) {
    toast("Couldn't make the poster. Check your connection.");
  }
  btn.disabled = false;
  btn.textContent = lab;
}
/* opened from the QR code: #hs=<site id> once the sites have loaded */
function initHsQr() {
  hsqOpen();
  /* scanned again with the app already open in the browser */
  addEventListener("hashchange", hsqOpen);
}
function hsqOpen() {
  const m = /#hs=([\w-]+)/.exec(location.hash || "");
  if (!m) return;
  let tries = 0;
  const go = () => {
    const s = (S.sites || []).find((x) => QRSITE.sid(x.name) === m[1]);
    if (s && S.db) {
      try {
        history.replaceState(history.state, "", location.pathname + location.search);
      } catch (e) {}
      hsqView(s.name);
    } else if (++tries < 60) setTimeout(go, 500);
  };
  setTimeout(go, 800);
}
