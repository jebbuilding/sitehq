/* ================= WAGES FROM THE TIMESHEETS: a closed week's pay found on the bank statement ================= */
import { addDays, iso, parse, shortDay } from "../core/helpers.js";
import { S } from "../core/state.js";
import { nameOf } from "../owner/owner.js";
import { acAllTx, acUpdateTx } from "../sales/acct-data.js";
import { acLockedRec } from "../sales/acct-reconcile.js";
import { empTypeOf } from "../sites/job-details.js";
export { WGB };
/* James, Dec 2026 ("all" – the accounts joined up). Timesheets › ✅ Close the week keeps what each person was paid for
   the week (hours × rate, CIS taken off). When a bank statement comes in, each payment out to them is found and
   linked: for a subcontractor the exact amount to pay (their name in the bank's words if two are the same); for an
   employee, whose pay has tax and NI off, their surname in the bank's words – from 3 days before the Friday to 10 days
   after. The bank line is sorted as Wages (employees) or Subcontractors and linked { t: "wage", week, id }, and the
   week's pay table shows ✓ paid with the day. */
const WGB = (() => {
  const surname = (id) => {
    const w = String(nameOf(id) || "")
      .trim()
      .split(/\s+/)
      .filter((x) => x.length >= 3);
    return w.length ? w[w.length - 1].toUpperCase() : "";
  };
  const employed = (id) => empTypeOf(id) === "employed";
  /* the bank payment linked to this person's pay for the week (monday), or null */
  function paidOf(week, id) {
    return (
      acAllTx().find(
        (t) => t.link && t.link.t === "wage" && t.link.week === week && t.link.id === id,
      ) || null
    );
  }
  /* after a statement comes in: link the closed weeks' pay. Returns how many were linked. */
  async function match() {
    const weeks = (S.weekCloses || []).filter((w) => w.week && (w.rows || []).length);
    if (!weeks.length) return 0;
    const all = acAllTx();
    const done = new Set(
      all.filter((t) => t.link && t.link.t === "wage").map((t) => t.link.week + "|" + t.link.id),
    );
    const used = new Set();
    const free = (t) =>
      t.amt < 0 &&
      !t.link &&
      !t.rcpt &&
      !(t.split && t.split.length) &&
      (!t.cat || t.cat === "wages" || t.cat === "subs") &&
      !acLockedRec(t.rec) &&
      !used.has(t.rec + "|" + t.id);
    const changes = {};
    let n = 0;
    weeks.forEach((w) => {
      const fri = addDays(parse(w.week), 4);
      const lo = iso(addDays(fri, -3)),
        hi = iso(addDays(fri, 10));
      w.rows.forEach((r) => {
        if (done.has(w.week + "|" + r.id)) return;
        const emp = employed(r.id) && r.cis == null;
        const pay = r.cis != null ? +r.net : +r.gross;
        if (!(pay > 0)) return;
        const sn = surname(r.id);
        const near = all.filter((t) => free(t) && t.date >= lo && t.date <= hi);
        const named = near.filter((t) => sn && String(t.desc).toUpperCase().includes(sn));
        let t = null;
        if (emp) t = named.length === 1 ? named[0] : null;
        else {
          const exact = near.filter((x) => Math.abs(Math.abs(x.amt) - pay) < 0.015);
          const both = exact.filter((x) => named.includes(x));
          t = both.length === 1 ? both[0] : exact.length === 1 ? exact[0] : null;
        }
        if (!t) return;
        const k = t.rec + "|" + t.id;
        used.add(k);
        changes[k] = {
          cat: emp ? "wages" : "subs",
          link: {
            t: "wage",
            week: w.week,
            id: r.id,
            label: `Pay – ${nameOf(r.id)}, week of ${shortDay(w.week)}`,
          },
        };
        n++;
      });
    });
    if (n) await acUpdateTx(changes);
    return n;
  }
  return { paidOf, match };
})();
