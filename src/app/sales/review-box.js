/* ================= REVIEW BOX: a Google review box at the end of an invoice – James's own wording, a QR code and a link the client can tap ================= */
import { $, esc, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { coData } from "../owner/company-details.js";
import { sdIk, sdIsPf, sdSet } from "./sales-calc.js";
import { sdSaveSet } from "./sales-settings.js";
import { QRSITE } from "../sites/qr-sign-in.js";
export { srvEdit, srvFormHtml, srvQr, srvSaveUrl, srvUrl, srvWords };
/* James, Dec 2026: "in an invoice i want to be able to add about doing a review with a qr and they can click on it to
   take them to google review" – with his Google Review Guide (its wording below). The invoice editor has
   ⭐ Add the Google review box (d.review); a final or one-off invoice starts with it ticked once the Google review link
   is set (Company details › reviewUrl, also set from Reviews › 🔗 Review links or typed here). The PDF ends with a box:
   the heading, his words, a QR code of the link and "Tap here to leave your review", which opens it.
   James, Dec 2026: "i want to be able to add or take away full adjustments needed for the invoices review" – ✏️ Change the
   wording: the heading, the words, the things to mention (add or take away lines), the tap-here and scan lines, and
   whether the QR code and the tap-here link show; ↩ goes back to his guide. Kept in the sales settings (rev). */
const SRV_HEAD = "We'd really appreciate a Google review";
const SRV_TEXT = [
  "Your feedback means a lot to us and helps other potential clients find {company} when searching for a reliable, professional building company in Devon.",
  "If possible, it would help to mention a few details about your experience, such as:",
];
const SRV_POINTS = [
  "The type of project we completed for you",
  "The location of the project",
  "The quality of our workmanship",
  "How you found communication and project management",
  "Our reliability, professionalism and attention to detail",
  "Any particular aspect of the project you were especially pleased with",
];
/* the wording in use: his own changes (sales settings › rev), else the guide's */
function srvWords() {
  const r = sdSet().rev || {};
  const has = (k) => r[k] != null;
  return {
    head: has("head") ? r.head : SRV_HEAD,
    text: has("text") ? r.text : SRV_TEXT,
    points: has("points") ? r.points : SRV_POINTS,
    tap: has("tap") ? r.tap : "Tap here to leave your review",
    scan: has("scan") ? r.scan : "Scan to start your review",
    qr: r.qr !== false,
    link: r.link !== false,
  };
}
function srvEdit() {
  const w = srvWords();
  openSheet(
    `<h3 id="sheettitle">✏️ The review box wording</h3>
    <div class="who">It's the same on every invoice with the review box ticked. {company} is replaced with your company name.</div>
    <label for="srv-head">Heading<input id="srv-head" maxlength="120" value="${esc(w.head)}"></label>
    <label for="srv-text">The words (a blank line between paragraphs)<textarea id="srv-text" rows="6" maxlength="2000">${esc(w.text.join("\n\n"))}</textarea></label>
    <label for="srv-pts">Things to mention – one per line; add or take away lines, or clear it to leave the list off<textarea id="srv-pts" rows="7" maxlength="2000">${esc(w.points.join("\n"))}</textarea></label>
    <label for="srv-tap">The tap-here line<input id="srv-tap" maxlength="80" value="${esc(w.tap)}"></label>
    <label for="srv-scan">Under the QR code<input id="srv-scan" maxlength="60" value="${esc(w.scan)}"></label>
    <label class="tick"><input type="checkbox" id="srv-qr" ${w.qr ? "checked" : ""}> <span>Show the QR code</span></label>
    <label class="tick"><input type="checkbox" id="srv-link" ${w.link ? "checked" : ""}> <span>Show the tap-here link</span></label>
    <button type="button" class="linkbtn" id="srv-reset">↩ Back to the wording from my review guide</button>
    ${formFoot(false, "Save the wording")}`,
    async () => {
      const rev = {
        head: $("srv-head").value.trim(),
        text: $("srv-text")
          .value.split(/\n\s*\n/)
          .map((t) => t.trim())
          .filter(Boolean),
        points: $("srv-pts")
          .value.split("\n")
          .map((t) => t.replace(/^[\s•*-]+/, "").trim())
          .filter(Boolean),
        tap: $("srv-tap").value.trim(),
        scan: $("srv-scan").value.trim(),
        qr: $("srv-qr").checked,
        link: $("srv-link").checked,
      };
      if (!rev.head && !rev.text.length && !rev.points.length)
        return showErr("Put a heading or some words in the box.");
      if (!rev.qr && !(rev.link && rev.tap))
        return showErr(
          "Keep the QR code or the tap-here link, so they can get to the review page.",
        );
      try {
        await sdSaveSet({ rev });
        closeForm();
        toast("Review box wording saved");
      } catch (e) {
        showErr("Couldn't save. Check your connection.");
      }
    },
    "srv-head",
  );
  $("srv-reset").onclick = () => {
    $("srv-head").value = SRV_HEAD;
    $("srv-text").value = SRV_TEXT.join("\n\n");
    $("srv-pts").value = SRV_POINTS.join("\n");
    $("srv-tap").value = "Tap here to leave your review";
    $("srv-scan").value = "Scan to start your review";
    $("srv-qr").checked = true;
    $("srv-link").checked = true;
  };
}
const srvUrl = () => String(coData().reviewUrl || "").trim();
/* ticked to start with on a new final or one-off invoice, once the link is set */
function srvDefault(d) {
  if (d.review != null) return !!d.review;
  return !!srvUrl() && ["final", "oneoff"].includes(sdIk(d)) && !sdIsPf(d);
}
function srvFormHtml(d) {
  const has = !!srvUrl();
  return `<div class="srv-f"><label class="tick"><input type="checkbox" id="sd-rev" ${srvDefault(d) ? "checked" : ""}> <span>⭐ Add the Google review box at the end – your words, a QR code and a link they can tap</span></label> <button type="button" class="linkbtn" id="srv-edit">✏️ Change the wording</button>
    ${has ? "" : `<label for="sd-revurl" class="srv-url">Your Google review link (needed for the QR code)<input id="sd-revurl" maxlength="300" inputmode="url" placeholder="e.g. https://g.page/r/…/review"></label><div class="who">In Google Business Profile, tap "Ask for reviews" and copy the link. It's kept in Company details for next time.</div>`}</div>`;
}
/* the editor's Save: store a newly typed link in Company details */
async function srvSaveUrl() {
  const i = $("sd-revurl");
  const url = i ? i.value.trim() : "";
  if (!url || !/^https?:\/\/\S+$/.test(url) || !S.owner) return;
  const company = Object.assign({}, (S.settings || {}).company || {}, { reviewUrl: url });
  await S.db.doc("settings/app").update({ company });
  S.settings = Object.assign({}, S.settings, { company });
}
/* the QR code as a picture for the PDF (null if it can't be made, e.g. with no signal) */
async function srvQr(url) {
  try {
    const q = await QRSITE.qrOf(url);
    return q.createDataURL(8, 2);
  } catch (e) {
    return null;
  }
}
