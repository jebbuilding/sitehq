/* ================= PAY RULES: directors' National Insurance, student loans, pension on part of the pay, minimum wage, maternity pay claimed back ================= */
import { parse } from "../core/helpers.js";
import { WC_RATES } from "../people/wage-calc.js";
import { sdTaxYear } from "./sales-calc.js";
export { PRU };
/* James, 23 Dec 2026: "Yes, build them". The sums behind Accounts › 👛 Payroll that aren't plain tax and NI. All the figures
   are GOV.UK's and The Pensions Regulator's for 6 April 2026 to 5 April 2027 and change each April (payroll.js says so when
   a pay run is in another tax year). */
const PRU = (() => {
  const TY = 2026;
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  /* ---------- directors: CA44 (2026), paragraphs 23–26 and 38–40 ---------- */
  /* to the nearest penny, half a penny or less dropped */
  const hd = (n) => Math.ceil(r6(n * 100) - 0.5) / 100 + 0;
  const r6 = (n) => Math.round(n * 1e6) / 1e6;
  /* made a director part way through this tax year: the tax weeks left, counting the one they were appointed in */
  function weeks(from, ty) {
    if (!from || from <= `${ty}-04-06` || sdTaxYear(from) !== ty) return 52;
    const days = Math.round((parse(from) - parse(`${ty}-04-06`)) / 864e5);
    return Math.max(1, 52 - Math.floor(days / 7));
  }
  /* the letters: what an employee pays between the two limits, and the ones with no employer's NI under the upper one.
     Checked against HMRC's own examples (tests/features/h861.js) */
  const niRate = (L) =>
    L === "X" || L === "C" ? 0 : L === "B" ? 0.0185 : L === "J" || L === "Z" ? 0.02 : WC_RATES.eeNI;
  const niNoEr = (L) => "MHVZ".includes(L);
  /* the ordinary way, for one pay period of P in the year */
  function ni(L, gross, P) {
    const R = WC_RATES;
    if (L === "X") return { eeNI: 0, erNI: 0 };
    const PT = Math.round(R.eePT / P),
      U = Math.round(R.eeUEL / P),
      ST = Math.round(R.erST / P);
    const over = Math.max(0, r2(gross - U));
    return {
      eeNI:
        L === "C"
          ? 0
          : r2(hd(Math.max(0, r2(Math.min(gross, U) - PT)) * niRate(L)) + hd(over * R.eeNI2)),
      erNI: r2(
        (niNoEr(L) ? 0 : hd(Math.max(0, r2(Math.min(gross, U) - ST)) * R.erNI)) + hd(over * R.erNI),
      ),
    };
  }
  /* what's due on everything paid to them so far this tax year, over the year's limits */
  function dirDue(L, total, wk) {
    const R = WC_RATES;
    const lim = (y) => (wk >= 52 ? y : Math.ceil(r6((y / 52) * wk)));
    const PT = lim(R.eePT),
      ST = lim(R.erST),
      U = lim(R.eeUEL);
    const over = Math.max(0, r2(total - U));
    const ee =
      L === "X" || L === "C"
        ? 0
        : hd(Math.max(0, r2(Math.min(total, U) - PT)) * niRate(L)) + hd(over * R.eeNI2);
    const er =
      L === "X"
        ? 0
        : (niNoEr(L) ? 0 : hd(Math.max(0, r2(Math.min(total, U) - ST)) * R.erNI)) +
          hd(over * R.erNI);
    return { ee: r2(ee), er: r2(er) };
  }
  /* so: what's due on the year so far, less what's been paid */
  function dirNI(L, gross, ni, wk) {
    const d = dirDue(L, r2(ni.gross + gross), wk);
    return { eeNI: r2(d.ee - ni.eeNI), erNI: r2(d.er - ni.erNI) };
  }
  /* ---------- student loans: over the limit for the pay period, down to the whole pound, each kind by itself ---------- */
  const SL = {
    1: ["Plan 1", 26900],
    2: ["Plan 2", 29385],
    4: ["Plan 4 (Scotland)", 33795],
    5: ["Plan 5", 25000],
  };
  const PGL = 21000;
  const loan = (gross, yearly, P, rate) =>
    Math.max(0, Math.floor(r6((gross - Math.floor(r6((yearly * 100) / P)) / 100) * rate)));
  const loans = (p, gross, P) => ({
    sl: SL[p.sl] ? loan(gross, SL[p.sl][1], P, 0.09) : 0,
    pgl: p.pgl ? loan(gross, PGL, P, 0.06) : 0,
  });
  /* ---------- the pay a pension percentage is of ---------- */
  const PEN = [
    ["", "All their pay"],
    ["band", "Only the part between £6,240 and £50,270 a year (“qualifying earnings”)"],
    ["basic", "Basic pay and holiday only, not overtime or bonuses"],
  ];
  const BAND = { 12: [520, 4189], 52: [120, 967] };
  function penBase(kind, gross, basic, P) {
    if (kind === "band") return r2(Math.max(0, Math.min(gross, BAND[P][1]) - BAND[P][0]));
    if (kind === "basic" && basic != null) return Math.min(gross, r2(basic));
    return gross;
  }
  /* a period's pension: theirs (less the 20% when the provider adds it) and the firm's */
  function pen(p, gross, basic, P, how) {
    const base = penBase(p.penBasis, gross, basic, P);
    return {
      ee: r2(((base * (+p.eePen || 0)) / 100) * (how === "ras" ? 0.8 : 1)),
      er: r2((base * (+p.erPen || 0)) / 100),
    };
  }
  /* ---------- minimum wage from 1 April 2026: null when there's no rate for them or that date ---------- */
  function minWage(dob, day, appr) {
    if (day < "2026-04-01" || day > "2027-03-31") return null;
    let age = null;
    if (/^\d{4}-\d\d-\d\d$/.test(dob || "")) {
      age = +day.slice(0, 4) - +dob.slice(0, 4) - (day.slice(5) < dob.slice(5) ? 1 : 0);
      if (age < 16) return null;
    }
    if (appr) return { rate: 8, who: "for an apprentice" };
    if (age == null)
      return { rate: 12.71, who: "if they're 21 or over – no date of birth in their details" };
    if (age >= 21) return { rate: 12.71, who: "for 21 and over" };
    return age >= 18 ? { rate: 10.85, who: "for 18 to 20" } : { rate: 8, who: "for under 18" };
  }
  /* ---------- maternity and paternity pay claimed back from HMRC ---------- */
  const spBack = (L, small) =>
    r2(L.reduce((a, l) => a + r2(((+l.smp || 0) + (+l.spp || 0)) * (small ? 1.09 : 0.92)), 0));
  return { TY, weeks, dirNI, ni, SL, loans, PEN, pen, minWage, spBack };
})();
