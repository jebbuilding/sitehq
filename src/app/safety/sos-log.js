/* ================= SOS LOG: every time SOS was opened – who, when, where and what they tapped ================= */
import { $, esc } from "../core/helpers.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { nameOf } from "../owner/owner.js";
import { SOS_ACTS } from "./sos.js";
import { siteLabel } from "../sites/job-details.js";
export { SOSLOG };
/* James (Dec 2026): "can we keep a log of sos somewhere when they click on where, who and what they did on it". On James's
   SOS screen, 📋 SOS log lists every use, newest first: who, the date and time, the site they were on, where the phone
   was (a map link) and each thing they tapped with its time (Rang 999, Directions to A&E…). Filter by person.
   Read from the trades' own records (sheets/{uid}.sosLog, plus .sos for uses from before the log) and James's
   (todos/sos-*, kind "soslog"); nothing is written here. Owner only. */
const SOSLOG = (() => {
  function all() {
    const L = [];
    const seen = new Set();
    Object.entries(S.team || {}).forEach(([id, t]) => {
      if (!t) return;
      const recs = Object.values(t.sosLog || {});
      if (t.sos && t.sos.id) recs.push(t.sos);
      recs.forEach((r) => {
        if (!r || !r.id || seen.has(r.id)) return;
        seen.add(r.id);
        L.push(Object.assign({ who: id }, r));
      });
    });
    (S.sosOwn || []).forEach((r) => {
      if (r && r.id && !seen.has(r.id)) {
        seen.add(r.id);
        L.push(Object.assign({}, r, { who: r.who || S.me, mine: true }));
      }
    });
    return L.sort((a, b) => (b.at || 0) - (a.at || 0));
  }
  const count = () => all().length;
  const when = (t) =>
    new Date(t).toLocaleString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  const hm = (t) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const whoOf = (r) => (r.mine ? "You" : r.name || nameOf(r.who));
  function open(f) {
    const L0 = all();
    const people = [...new Map(L0.map((r) => [r.who, whoOf(r)])).entries()];
    const L = f ? L0.filter((r) => r.who === f) : L0;
    openViewer(`<h3 style="margin:0">📋 SOS log</h3>
      <div class="who">Every time someone opened 🆘 SOS: who, when, where they were and what they tapped.</div>
      ${people.length > 1 ? `<label for="sosl-f" class="sosl-f">Person<select id="sosl-f"><option value="">Everyone (${L0.length})</option>${people.map(([id, n]) => `<option value="${esc(id)}" ${f === id ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` : ""}
      ${
        L.length
          ? `<div class="sosl-list">${L.map((r) => {
              const ll = r.lat != null ? (+r.lat).toFixed(5) + "," + (+r.lon).toFixed(5) : "";
              return `<div class="card sosl-row"><div class="sosl-top"><b>🆘 ${esc(whoOf(r))}</b><span class="who">${esc(when(r.at))}</span></div>
              ${r.site ? `<div>📍 ${esc(siteLabel(r.site))}</div>` : ""}
              ${ll ? `<div>🛰️ <a href="https://maps.google.com/?q=${esc(ll)}" target="_blank" rel="noopener">${esc(ll)}</a>${r.acc ? ` <span class="who">to about ${Math.round(r.acc)} m</span>` : ""}</div>` : `<div class="who">Phone location not found</div>`}
              <div class="sosl-acts">${(r.acts || []).length ? (r.acts || []).map((x) => `<span class="tag">${esc(hm(x.t))} ${esc(SOS_ACTS[x.k] || x.k)}</span>`).join("") : `<span class="who">Opened it, nothing tapped</span>`}</div></div>`;
            }).join("")}</div>`
          : `<div class="empty"><strong>No SOS uses yet</strong>When anyone opens 🆘 SOS it's kept here.</div>`
      }`);
    if ($("sosl-f")) $("sosl-f").onchange = () => open($("sosl-f").value);
  }
  return { open, count, all };
})();
