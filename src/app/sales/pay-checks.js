/* ================= PAY CHECKS: what the app checks on everyone's pay before a pay run can be finished ================= */
import { esc, gbp } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { nameOf } from "../owner/owner.js";
import { PLN } from "./pay-lines.js";
import { PRU } from "./pay-rules.js";
import { PYR } from "./payroll.js";
export { PCK };
/* James, 23 Dec 2026: "can you not get it how it should be without the accountant". Finishing a pay run in Accounts ›
   👛 Payroll goes through here. Some things stop it: a tax year SiteHQ hasn't got the rates for, a tax code it can't work
   out. The rest – anything that doesn't look right for that person – has to be ticked one by one, and what was ticked is
   kept on the pay run (checks: ["Name: …"]). They also show on each person's card while the pay is being got ready.
   The figures from before SiteHQ are checked against each other: the tax for the pay (PYR.startOdd), the NI for the pay,
   and the pension against the settings, which is what catches a setting that isn't how the pension really works. */
const PCK = (() => {
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  const per = (f) => (f === "monthly" ? 12 : 52);
  const how = () => (S.payroll || {}).penHow || "";
  const days = (n) => n + " day" + (n === 1 ? "" : "s");
  function age(dob, day) {
    if (!/^\d{4}-\d\d-\d\d$/.test(dob || "")) return null;
    return +day.slice(0, 4) - +dob.slice(0, 4) - (day.slice(5) < dob.slice(5) ? 1 : 0);
  }
  /* NI and pension put in from before SiteHQ, against what the pay would have had. Spread evenly over the months is the
     least NI there can be on it, and 8% of the lot the most */
  function before(id, ty) {
    const p = PYR.pd(id);
    const s = PYR.startOf(id, ty);
    const { n, f } = PYR.startN(id, ty);
    if (!s || s.from !== "us" || !+s.gross || n < 1) return [];
    const P = per(f);
    const avg = +s.gross / n;
    const out = [PYR.startOdd(id, ty, s)];
    const least = PRU.ni(p.letter || "A", r2(avg), P).eeNI * n;
    if (!p.director && ((+s.eeNI || 0) < least - 2 || (+s.eeNI || 0) > +s.gross * 0.08 + 2))
      out.push(
        `Check the National Insurance from earlier this year: ${gbp(+s.eeNI || 0)} doesn't go with ${gbp(+s.gross)} of pay (about ${gbp(least)} or a bit more)`,
      );
    if (p.penBasis !== "basic") {
      const x = PRU.pen(p, avg, avg, P, how());
      const off = (a, b) => Math.abs(a - b) > Math.max(5, b * 0.05);
      if (off(+s.eePen || 0, x.ee * n))
        out.push(
          `Check their pension: ${gbp(+s.eePen || 0)} came off earlier this year, but the way it's set up now it would have been about ${gbp(x.ee * n)}. Either that figure or the pension settings are wrong, unless they joined it part way through`,
        );
      if (off(+s.erPen || 0, x.er * n))
        out.push(
          `Check your pension for them: ${+s.erPen ? gbp(+s.erPen) + " is in for" : "nothing is in for"} earlier this year, and it would be about ${gbp(x.er * n)}`,
        );
    }
    return out;
  }
  /* what doesn't look right on one person's pay. s: their days from the timesheets (SMO.sum) */
  function look(l, d, s) {
    if (!l.gross) return [];
    const p = PYR.pd(l.id);
    const det = ((S.team || {})[l.id] || {}).details || {};
    const a = age(det.dob, d.payDate);
    const L = p.letter || "A";
    const o = PLN.of(l.id, d.key);
    const hourly = p.basis !== "salary" && o.hours == null;
    const last = (S.payRuns || [])
      .filter((r) => r.freq === d.freq && r.from < d.from)
      .sort((x, y) => (x.from < y.from ? 1 : -1))
      .map((r) => (r.lines || []).find((x) => x.id === l.id))
      .find((x) => x && x.gross > 0);
    const yearly = l.gross * per(d.freq);
    return [
      ...before(l.id, d.ty),
      hourly && s.open > 0 && `${days(s.open)} never checked out, so paid as 0 hours`,
      hourly &&
        s.missing.length > 0 &&
        `${days(s.missing.length)} they normally work with nothing logged`,
      hourly && s.unapp > 0 && `${days(s.unapp)} on the timesheet not approved yet`,
      last &&
        Math.abs(l.gross - last.gross) > last.gross * 0.3 &&
        `${l.gross > last.gross ? "A lot more" : "A lot less"} than their last pay (${gbp(last.gross)})`,
      +p.eePen > 0 &&
        !how() &&
        "Say how your pension gets its tax relief, in ⚙️ Settings (your provider will tell you). Until then the full % comes off after tax",
      !+p.eePen &&
        yearly > 10000 &&
        (a == null || (a >= 22 && a < 66)) &&
        "No pension coming off. By law they should be in one unless they've opted out",
      a != null &&
        a < 21 &&
        !"MZXH".includes(L) &&
        "They're under 21, so their NI letter should probably be M",
      a != null &&
        a >= 21 &&
        "MZ".includes(L) &&
        `NI letter ${L} is only for under 21s, and they're ${a}`,
      a != null &&
        a >= 25 &&
        L === "H" &&
        `NI letter H is only for apprentices under 25, and they're ${a}`,
      a != null &&
        a >= 67 &&
        L !== "C" &&
        "They're over State Pension age, so their NI letter should be C",
      a != null && a < 66 && L === "C" && "NI letter C is only for people over State Pension age",
      !det.ni && "No NI number yet. HMRC needs it",
      a == null && "No date of birth yet, so their NI letter and minimum wage can't be checked",
    ].filter(Boolean);
  }
  /* what stops a pay run altogether */
  function stops(d) {
    return [
      d.ty !== PRU.TY &&
        `SiteHQ has the tax and NI rates for ${PRU.TY}/${String(PRU.TY + 1).slice(2)}, and this pay run is in ${d.ty}/${String(d.ty + 1).slice(2)}. It has to be updated with that year's rates first.`,
      ...d.lines
        .filter((l) => l.gross > 0 && !PYR.code(PYR.pd(l.id).taxCode))
        .map(
          (l) =>
            `${nameOf(l.id)}: SiteHQ can't work out tax code ${PYR.pd(l.id).taxCode || "(none)"}. Put the right one in 👷 Employees${/^\s*S/i.test(PYR.pd(l.id).taxCode) ? " – Scottish codes have different rates, which aren't in here" : ""}.`,
        ),
    ].filter(Boolean);
  }
  /* finishing: anything that stops it, then everything to tick, then done(what was ticked) */
  function ask(d, notes, done) {
    const st = stops(d);
    if (st.length)
      return openSheet(
        `<h3 id="sheettitle">✋ This pay run can't be finished yet</h3>${st.map((t) => `<div class="notice warn">${esc(t)}</div>`).join("")}${formFoot(false, "OK")}`,
        async () => closeForm(),
      );
    const L = d.lines
      .filter((l) => l.gross > 0)
      .map((l) => ({ id: l.id, n: notes(l) }))
      .filter((x) => x.n.length);
    if (!L.length) return done([]);
    openSheet(
      `<h3 id="sheettitle">🔎 Check these before you finish</h3>
      <div class="who">These don't look right to SiteHQ. Cancel and put right any that are wrong; tick the ones you know are fine. What you tick is kept with the pay run.</div>
      ${L.map((x) => `<div class="flabel">${esc(nameOf(x.id))}</div>${x.n.map((t) => `<label class="inl pck-l"><input type="checkbox" class="pck-t" data-t="${esc(nameOf(x.id) + ": " + t)}"> <span>${esc(t)}</span></label>`).join("")}`).join("")}
      ${formFoot(false, "They're fine – finish")}`,
      async () => {
        const T = [...document.querySelectorAll(".pck-t")];
        if (T.some((x) => !x.checked))
          return showErr("Tick each one you've checked, or cancel and put it right.");
        const c = T.map((x) => x.dataset.t);
        closeForm();
        await done(c);
      },
    );
  }
  return { look, ask };
})();
