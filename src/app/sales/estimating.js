/* ================= ESTIMATING: the place kept for James's Job Pack Estimator ================= */
import { $ } from "../core/helpers.js";
import { cshListHtml, cshListWire } from "./costing-sheet.js";
import { ejpOpen } from "./estimator-page.js";
import { PRL } from "./price-lessons.js";
import { qcsListHtml, qcsListWire } from "./quick-costing.js";
import { sbsBtnHtml, sbsOpen } from "./side-by-side.js";
export { EST_LINK, estView };
/* James's estimating app (the Job Pack Estimator, a separate claude.ai page) comes in here when he says so (Nov 2026).
   Until then this page only holds its place in the menu (its own area, Estimating, apart from the money pages) and opens
   the estimator where it is now. Nothing from it is copied in and it has no data of its own here yet. */
const EST_LINK = "https://claude.ai/artifact/9f6KEUV4ZWW2dwTLR7o2Be";
function estView() {
  $("main").innerHTML = `${cshListHtml()}${qcsListHtml()}<div class="empty" style="text-align:left">
    <strong>📐 Job Pack Estimator</strong>
    Your estimator, here in SiteHQ: jobs, take-offs, rates, the price list, suppliers and the quotation, as it was. Its jobs are kept on this device; its price list and settings in SiteHQ.
    <div class="actions" style="margin-top:12px"><button type="button" class="btn primary" id="ejp-go">📐 Open the Job Pack Estimator</button><button type="button" class="btn" id="prl-go">💡 What finished jobs teach your prices</button>${sbsBtnHtml("est-sbs", "◧ Enquiry &amp; plans")}<a class="btn" href="${EST_LINK}" target="_blank" rel="noopener">The old one (for reading drawings in the background)</a></div>
    <div class="who" style="margin-top:8px">First time: in the old one tap <b>📤 Move to SiteHQ</b> (on its home page, under Price list &amp; settings) on the iPad that has your jobs, then open it here and tap <b>📥 Bring in from the old estimator</b>.</div>
    <div class="who" style="margin-top:12px">Estimates you send to clients are still made in 💰 Estimates &amp; invoices.</div>
  </div>`;
  cshListWire();
  qcsListWire();
  $("ejp-go").onclick = () => ejpOpen();
  $("prl-go").onclick = () => PRL.open();
  $("est-sbs").onclick = () => sbsOpen("", "visit");
}
