/* ================= SITE ENQUIRY INFO: on James's site page, everything from the enquiry – the job, the house, job notes and the site checklist ================= */
import { CL_STAGES } from "../clients/clients.js";
import { EHS } from "../clients/enquiry-house.js";
import { JBN } from "../clients/job-notes.js";
import { viewClient } from "../clients/quick-enquiry.js";
import { SCHK } from "../clients/site-check.js";
import { $, esc, gbp, shortDay } from "../core/helpers.js";
import { siteClient } from "./summary.js";
export { SEI };
/* James (Dec 2026): "on the site page of each site it should come up with all the information of the job job details and
   the information that is filled out in job site checklist". Its own card near the top of the owner's site page (moved up
   from inside 📋 Job details, where it sat below the emergency and QR boxes and was missed) (owner only –
   the client record is owner-private; trades never see this part): what the client wants done, budget, timescale,
   planning, the visit and estimate; who owns it, the house and who's in it (clients/enquiry-house.js); 🗒️ Job notes
   (clients/job-notes.js); and every answer on the 📋 Site checklist (clients/site-check.js), grouped as on the checklist.
   ✎ Checklist opens it, 👤 Client opens the client. Nothing is stored here – it reads the client record. */
const SEI = (() => {
  const kvHtml = (rows) =>
    rows.length
      ? `<dl class="sei-kv">${rows.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(String(v))}</dd>`).join("")}</dl>`
      : "";
  function html(site) {
    const c = siteClient(site);
    if (!c) return "";
    const stg = (CL_STAGES.find((s) => s[0] === c.stage) || [])[1];
    const job = [
      ["Client", c.name],
      ["Stage", stg],
      ["Work", c.work],
      ["What they want done", c.desc],
      ["Budget", c.budget],
      ["Timescale", c.timescale],
      ["Planning / drawings", c.planning],
      ["Visit", c.visit && c.visit.date ? shortDay(c.visit.date) + " " + (c.visit.time || "") : ""],
      ["Estimate", c.quote ? gbp(+c.quote) : ""],
      ...EHS.rows(c),
    ].filter((r) => r[1] && String(r[1]).trim());
    const notes = JBN.textOf(c).trim();
    const chk = SCHK.lines(c);
    const st = SCHK.statusTxt(c);
    const any = job.length || notes || chk.length;
    return `<details class="card sei" open><summary><b>📝 From the enquiry</b> <span class="who">${esc(c.name || "")}${st ? " · checklist " + esc(st) : ""}</span></summary><div class="sei-in">
      ${any ? "" : `<div class="who">Nothing filled in on ${esc(c.name || "the client")}'s enquiry yet.</div>`}
      ${kvHtml(job)}
      ${notes ? `<div class="flabel">🗒️ Job notes</div><div class="sei-notes">${esc(notes)}</div>` : ""}
      ${chk.length ? `<div class="flabel">📋 Site checklist</div>${chk.map(([g, rows]) => `<div class="sei-g">${esc(g)}</div>${kvHtml(rows)}`).join("")}` : ""}
      <div class="actions"><button type="button" class="pillbtn" id="sei-chk">📋 ${chk.length ? "Change the" : "Fill in the"} site checklist</button><button type="button" class="pillbtn" id="sei-cl">👤 Open ${esc(c.name || "the client")}</button></div></div></details>`;
  }
  function wire(site) {
    const c = siteClient(site);
    if (!c) return;
    if ($("sei-chk")) $("sei-chk").onclick = () => SCHK.open(c);
    if ($("sei-cl")) $("sei-cl").onclick = () => viewClient(c);
  }
  return { html, wire };
})();
