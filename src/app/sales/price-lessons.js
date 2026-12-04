/* ================= PRICE LESSONS: what finished jobs say about your prices – labour and materials against what was priced, the profit made, and the mark-up to use ================= */
import { $, esc, gbp, store, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { JRV } from "./job-review.js";
import { siteLabel } from "../sites/job-details.js";
export { PRL };
/* James, Dec 2026 ("all" – the accounts joined up). 📐 Estimating › 💡 What finished jobs teach your prices. Every
   finished job with a price (the numbers saved with its 📝 job review, else worked out now from its costs) from the
   last 3 years: labour and materials each against their share of the price, and the profit against what you aim
   for. If labour or materials have run over, it says by how much to allow more; if the profit is short, the mark-up
   that would have made it (on the costs, as 🧮 Quick costing uses it), with ✓ Use it to make that the mark-up for new
   quick costings. The 💷 Pricing lessons from the reviews are listed underneath. */
const PRL = (() => {
  const isLab = (p) => /^labour/i.test(p.name || "");
  const isMat = (p) => /^materials/i.test(p.name || "");
  function jobs() {
    const since = Date.now() - 3 * 365 * 86400000;
    return (S.clients || [])
      .filter((c) => c.stage === "done" && c.site && (c.doneAt || c.updated || 0) >= since)
      .map((c) => ({ c, n: (c.review && c.review.nums) || JRV.nums(c) }))
      .filter((x) => x.n && x.n.price > 0);
  }
  function lessons() {
    const J = jobs();
    if (!J.length) return null;
    const sum = (f) => J.reduce((a, x) => a + (+f(x) || 0), 0);
    const ratio = (f) => {
      const L = J.map((x) => part(x, f)).filter((p) => p && p.budget > 0);
      const b = L.reduce((a, p) => a + p.budget, 0);
      return b > 0
        ? {
            pct: Math.round((L.reduce((a, p) => a + p.spent, 0) / b) * 100),
            over: L.filter((p) => p.spent > p.budget * 1.05).length,
            of: L.length,
          }
        : null;
    };
    const price = sum((x) => x.n.price);
    const cost = sum((x) => x.n.cost);
    const pct = price ? Math.round(((price - cost) / price) * 1000) / 10 : 0;
    const tgts = J.map((x) => x.n.target).filter((t) => t != null);
    const target = tgts.length
      ? Math.round((tgts.reduce((a, t) => a + +t, 0) / tgts.length) * 10) / 10
      : 20;
    /* what the costs came to against what the prices allowed for them (the price less the profit aimed for) */
    const allowed = sum((x) => x.n.price * (1 - (x.n.target != null ? x.n.target : target) / 100));
    const r = allowed > 0 ? cost / allowed : 1;
    const mk = Math.max(0, Math.ceil((r / (1 - target / 100) - 1) * 100));
    return { J, lab: ratio(isLab), mat: ratio(isMat), price, cost, pct, target, mk };
  }
  function open() {
    const L = lessons();
    const cur = +store.get("jeb.qcMk", 20) || 0;
    const notes = (L ? L.J : []).filter((x) => x.c.review && x.c.review.price);
    const line = (r, what) =>
      !r
        ? ""
        : r.pct > 105
          ? `<div class="prl-l prl-bad">${what} came to <b>${r.pct}%</b> of what was priced for it${r.of > 1 ? ` (over on ${r.over} of ${r.of} jobs)` : ""} – allow about <b>${r.pct - 100}% more</b> next time.</div>`
          : r.pct < 90
            ? `<div class="prl-l prl-ok">${what} came to <b>${r.pct}%</b> of what was priced for it – there's room in it.</div>`
            : `<div class="prl-l prl-ok">${what} came to <b>${r.pct}%</b> of what was priced for it – about right.</div>`;
    openViewer(`<div class="prl"><div class="vhead"><b>💡 What finished jobs teach your prices</b></div>
      ${
        !L
          ? '<div class="empty"><strong>No finished jobs with a price yet</strong>When a job is finished (and has its estimate or invoices), its labour, materials and profit show here against what you priced.</div>'
          : `<div class="who">${L.J.length} finished job${L.J.length === 1 ? "" : "s"} from the last 3 years, from their costs in SiteHQ.</div>
      <div class="prl-tiles"><div class="prl-t"><small>Price of them all</small><b>${gbp(L.price)}</b></div><div class="prl-t"><small>Profit made</small><b>${L.pct}%</b></div><div class="prl-t"><small>Aiming for</small><b>${L.target}%</b></div></div>
      ${line(L.lab, "👷 Labour (your team and subbies)")}${line(L.mat, "🧱 Materials and hire")}
      ${
        L.pct < L.target - 0.5
          ? `<div class="card prl-mk"><div class="cardbody"><b>Mark-up to make ${L.target}%</b><div class="who">With costs running as they have, a mark-up of <b>${L.mk}%</b> on the costs would have made ${L.target}% profit. Your quick costings use <b>${cur}%</b>.</div>${L.mk > cur ? `<div class="actions"><button type="button" class="btn primary" id="prl-use">✓ Use ${L.mk}% on new quick costings</button></div>` : ""}</div></div>`
          : `<div class="prl-l prl-ok">✓ You're making what you aim for – keep pricing as you are.</div>`
      }
      <div class="flabel" style="margin-top:14px">The jobs</div>
      ${L.J.map((x) => {
        const lb = part(x, isLab),
          mt = part(x, isMat);
        const pc = (p) => (p && p.budget > 0 ? Math.round((p.spent / p.budget) * 100) + "%" : "–");
        return `<div class="prl-job"><span><b>${esc(x.c.name || "")}</b><br><span class="who">${esc(x.c.work || siteLabel(x.c.site))}</span></span><span class="who">price ${gbp(x.n.price)} · profit ${x.n.pct}% · labour ${pc(lb)} · materials ${pc(mt)}</span></div>`;
      }).join("")}
      ${notes.length ? `<div class="flabel" style="margin-top:14px">💷 Pricing lessons from your job reviews</div>${notes.map((x) => `<div class="prl-note"><b>${esc(x.c.name || "")}:</b> ${esc(x.c.review.price)}</div>`).join("")}` : ""}`
      }</div>`);
    if ($("prl-use"))
      $("prl-use").onclick = () => {
        store.set("jeb.qcMk", L.mk);
        toast(`New quick costings start at ${L.mk}% mark-up`);
        open();
      };
  }
  function part(x, f) {
    return (x.n.parts || []).find(f) || null;
  }
  return { open, lessons };
})();
