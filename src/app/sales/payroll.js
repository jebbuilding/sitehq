/* ================= PAYROLL: pay employees each week or month – tax, NI and pension worked out, payslips, P60s, what's owed to HMRC ================= */
import { $, addDays, esc, gbp, iso, parse, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, sheetEnterNext, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { csvSave } from "../files/files.js";
import { openBlob } from "../files/in-app-files.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { PSL } from "../people/payslips.js";
import { WC_RATES } from "../people/wage-calc.js";
import { BRGB } from "../photos/photos.js";
import { ukDate } from "../safety/rams-maker.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { lhPics, lhPutTop } from "./letterhead-setup.js";
import { PCK } from "./pay-checks.js";
import { PLN } from "./pay-lines.js";
import { PRU } from "./pay-rules.js";
import { PYO } from "./payroll-overview.js";
import { PSS } from "./payslip-send.js";
import { sdTaxYear } from "./sales-calc.js";
import { SMO } from "./staff-month.js";
import { empTypeOf } from "../sites/job-details.js";
import { wdWeekHrs } from "../timesheets/working-day.js";
export { PYR };
/* James, Dec 2026: "in accounts do we have an employee payroll" – laid out like an accounts package's payroll menu.
   Kept simple (James: "we need it simple"). Accounts › 👛 Payroll has five parts: Staff month (sales/staff-month.js),
   Pay employees (the next pay run – hours from the timesheets, or a salary; tax, NI and pension worked out; finish it and the
   payslips are made – and the pay runs done), Employees (each one's pay, tax code, NI letter and pension), HMRC and
   pension (what to pay HMRC each tax month by the 22nd, each pay run's FPS figures and pension spreadsheet, P60s) and
   Settings (weekly or monthly, the employer PAYE and Accounts Office references). The tax and NI rates are the wage
   calculator's (WC_RATES). Tax is worked out the HMRC way, cumulatively through the tax year from the tax code (L/M/N/T,
   K with the 50% limit, BR, D0, D1, 0T, NT, week 1 / month 1); NI per pay period by letter (A, M, H, C, X); pension
   as a % of pay. Filing with HMRC (RTI) needs SiteHQ on its own hosting, so until then the FPS
   figures are shown to type into HMRC's Basic PAYE Tools (or give to the accountant).
   Owner-private records: todos/payroll (kind "payroll": settings and each person's pay details) and
   todos/payrun-{taxYear}-{w|m}{nn} (kind "payrun": one finished pay run, its lines frozen). */
const PYR = (() => {
  const cfg = () =>
    Object.assign(
      { freq: "weekly", empRef: "", aoRef: "", people: {}, rates: {} },
      S.payroll || {},
    );
  const R = () => WC_RATES;
  const PER = (f) => (f === "monthly" ? 12 : 52);
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  const tyLab = (ty) => `${ty}/${String(ty + 1).slice(2)}`;
  const LETTERS = [
    ["A", "A – most employees"],
    ["M", "M – under 21"],
    ["H", "H – apprentice under 25"],
    ["C", "C – over State Pension age (no NI from them)"],
    ["X", "X – no NI at all (under 16)"],
    ["J", "J – already pays full NI in another job"],
    ["Z", "Z – under 21, and pays full NI in another job"],
    ["V", "V – left the armed forces, first year in a civilian job"],
    ["B", "B – married women's reduced rate"],
  ];
  /* the employees: people whose employment type is employed, and anyone already set up on the payroll */
  function staff() {
    const P = cfg().people;
    const ids = Object.keys(S.team || {}).filter(
      (id) => empTypeOf(id) === "employed" || (P[id] && P[id].on),
    );
    return ids
      .filter((id) => !(P[id] && P[id].left))
      .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
  }
  /* people who've left but were on the payroll: their last pay still has to be run, then their P45 */
  const leavers = () =>
    Object.keys(cfg().people)
      .filter((id) => cfg().people[id].left && (S.team || {})[id])
      .sort((a, b) => (cfg().people[a].left < cfg().people[b].left ? 1 : -1));
  const anyOn = () => staff().some((id) => pd(id).on) || leavers().some((id) => pd(id).wasOn);
  const pd = (id) =>
    Object.assign(
      {
        on: false,
        basis: "hours",
        rate: "",
        salary: "",
        taxCode: "1257L",
        wk1: false,
        letter: "A",
        eePen: 5,
        erPen: 3,
        payId: "",
      },
      cfg().people[id] || {},
    );
  /* the hourly rate lives in one place for everyone: the one typed in Timesheets › Close the week (todos/payrates) */
  const rateOf = (id) => +((S.payRates || {}).per || {})[id] || +pd(id).rate || 0;
  const det = (id) => ((S.team || {})[id] || {}).details || {};
  /* period n of the tax year starting 6 April ty: its first and last day */
  function period(ty, f, n) {
    const s = parse(`${ty}-04-06`);
    if (f === "monthly") {
      const a = new Date(ty, 3 + n - 1, 6),
        b = new Date(ty, 3 + n, 5);
      return { from: iso(a), to: iso(b) };
    }
    const a = addDays(s, (n - 1) * 7);
    return { from: iso(a), to: iso(addDays(a, 6)) };
  }
  function periodOf(di, f) {
    const ty = sdTaxYear(di);
    for (let n = 1; n <= (f === "monthly" ? 12 : 53); n++) {
      const p = period(ty, f, n);
      if (di >= p.from && di <= p.to) return { ty, n };
    }
    return { ty, n: 1 };
  }
  const runs = () => (S.payRuns || []).slice().sort((a, b) => (a.from < b.from ? -1 : 1));
  const runsIn = (ty) => runs().filter((r) => r.taxYear === ty);
  /* the tax code read: { kind: "cum"|"flat"|"nt", allow (yearly £), rate (flat), k } */
  function code(c0) {
    const c = String(c0 || "")
      .toUpperCase()
      .replace(/\s+/g, "")
      .replace(/(W1|M1|X)$/, "")
      .replace(/^C(?=\d|BR|D|K|NT|0T)/, "");
    /* Welsh codes (C) are the same rates; Scottish ones (S) aren't, and aren't worked out here */
    if (c[0] === "S") return null;
    const r = R();
    if (c === "NT") return { kind: "nt" };
    if (c === "BR") return { kind: "flat", rate: r.basic };
    if (c === "D0") return { kind: "flat", rate: r.higherRate };
    if (c === "D1") return { kind: "flat", rate: r.addl };
    if (c === "0T") return { kind: "cum", allow: 0 };
    let m = c.match(/^K(\d+)$/);
    if (m) return { kind: "cum", allow: -(+m[1] * 10), k: true };
    m = c.match(/^(\d+)[LMNT]$/);
    if (m) return { kind: "cum", allow: +m[1] * 10 + 9 };
    return null;
  }
  const codeOk = (c) => !!code(c);
  const wk1Of = (c, flag) => !!flag || /(W1|M1|X)$/i.test(String(c || "").replace(/\s+/g, ""));
  /* the tax-free pay up to period n, HMRC's way (PAYE tax table routines v24, 4.3): the code in 500s and what's left over,
     each a period's worth rounded up to the penny, times the periods. James's accountant's payslips agree to the penny. */
  function freePay(allow, n, P) {
    const up = (x) => Math.ceil(Math.round(x * 1e4) / 100) / 100;
    const num = Math.floor(Math.abs(allow) / 10);
    if (!num) return 0;
    const q = Math.floor((num - 1) / 500);
    const one = q * up(5000 / P) + up((((num - 1) % 500) * 10 + 19) / P);
    return Math.sign(allow) * r2(r2(one) * n);
  }
  /* the tax due on pay so far, up to period n of P: pay less the free pay, down to the pound, then the bands */
  const taxDue = (pay, allow, n, P) =>
    Math.floor(Math.round(bandTax(Math.floor(r2(pay - freePay(allow, n, P))), n, P) * 1e6) / 1e4) /
    100;
  /* tax on taxable pay t over n of P periods, by the bands */
  function bandTax(t, n, P) {
    const r = R();
    if (t <= 0) return 0;
    const b1 = (r.band * n) / P,
      b2 = (r.higher * n) / P;
    return (
      Math.min(t, b1) * r.basic +
      Math.max(0, Math.min(t, b2) - b1) * r.higherRate +
      Math.max(0, t - b2) * r.addl
    );
  }
  /* one person's pay for a period: gross plus what came before this tax year (ytd) → every figure */
  /* x: { basic, ni } – basic and holiday pay on its own (for the pension), and what a director's been paid so far this tax
     year with the NI on it and the weeks it's over (sales/pay-rules.js) */
  function calc(id, gross, n, f, ytd, x = {}) {
    const p = pd(id),
      P = PER(f);
    gross = r2(gross);
    const c = code(p.taxCode) || code("1257L");
    const w1 = wk1Of(p.taxCode, p.wk1);
    /* the pension: before tax ("net"), after tax with the provider adding the 20% ("ras"), or after tax as it is */
    const how = cfg().penHow || "";
    const { ee: eePen, er: erPen } = PRU.pen(p, gross, x.basic, P, how);
    const txb = how === "net" ? r2(gross - eePen) : gross;
    let tax = 0;
    /* the pay so far this tax year, or just this pay on a week 1 / month 1 code */
    const payTo = w1 ? txb : r2((ytd.txb == null ? ytd.gross : ytd.txb) + txb);
    /* BR, D0, D1 and NT work on the year so far as well (HMRC's routines, parts 5 to 7) */
    if (c.kind === "flat") tax = r2(Math.floor(payTo) * c.rate) - (w1 ? 0 : ytd.tax);
    else if (c.kind === "nt") tax = w1 ? 0 : -ytd.tax;
    else if (c.kind === "cum") {
      const N = w1 ? 1 : n;
      const due = taxDue(payTo, c.allow, N, P);
      tax = w1 ? due : due - ytd.tax;
      if (w1 && tax < 0) tax = 0;
      /* a K code never takes more than half the pay */
      if (c.k && tax > txb * 0.5) tax = txb * 0.5;
    }
    tax = r2(tax);
    /* NI for the pay period */
    const L = p.letter || "A";
    let { eeNI, erNI } = PRU.ni(L, gross, P);
    if (p.director && x.ni) ({ eeNI, erNI } = PRU.dirNI(L, gross, x.ni, x.ni.weeks));
    const loans = PRU.loans(p, gross, P);
    const net = r2(gross - tax - eeNI - eePen);
    return {
      gross,
      txb,
      tax,
      eeNI,
      erNI,
      eePen,
      erPen,
      net,
      code: p.taxCode,
      letter: L,
      w1,
      ...(p.director ? { dir: true } : {}),
      autoSl: loans.sl,
      autoPgl: loans.pgl,
      slName: (PRU.SL[p.sl] || [""])[0],
    };
  }
  /* what's been paid so far this tax year, before a pay run. start: what they'd had since April before their first pay run
     here – from us through something else ("us", on the payslip and P60 too), or from their last job's P45 ("p45", only
     for working out the tax). Without it the tax comes out too low part way through a year. */
  function ytdOf(id, ty, before, forTax) {
    const o = { gross: 0, tax: 0, eeNI: 0, erNI: 0, eePen: 0, erPen: 0, net: 0, slo: 0, pgl: 0 };
    /* txb: what's taxed, less than the pay when the pension comes out before tax */
    let txb = 0;
    const s = pd(id).start;
    if (s && s.ty === ty && (s.from === "us" || (forTax && s.from === "p45")))
      Object.keys(o).forEach((k) => (o[k] = +s[k] || 0));
    txb = r2(o.gross - (cfg().penHow === "net" ? o.eePen : 0));
    runsIn(ty)
      .filter((r) => !before || r.from < before)
      .forEach((r) =>
        (r.lines || [])
          .filter((l) => l.id === id)
          .forEach((l) => {
            Object.keys(o).forEach((k) => (o[k] = r2(o[k] + (+l[k] || 0))));
            txb = r2(txb + (l.txb == null ? +l.gross || 0 : l.txb));
          }),
      );
    o.txb = txb;
    return o;
  }
  /* a director's pay and NI so far, for the year or since they were made one part way through it */
  function dirYtd(id, d) {
    const from = pd(id).dirFrom || "";
    const weeks = PRU.weeks(from, d.ty);
    if (weeks === 52) return Object.assign(ytdOf(id, d.ty, d.from, false), { weeks });
    const o = { gross: 0, eeNI: 0, erNI: 0, weeks };
    runsIn(d.ty)
      .filter((r) => r.from < d.from && r.payDate >= from)
      .forEach((r) =>
        (r.lines || [])
          .filter((l) => l.id === id)
          .forEach((l) =>
            ["gross", "eeNI", "erNI"].forEach((k) => (o[k] = r2(o[k] + (+l[k] || 0)))),
          ),
      );
    return o;
  }
  /* the days a pay run pays for: a week's run the weeks whose Friday falls in it; a month's run the calendar month it
     starts in (1st to last day, paid at the month end), so it matches 📅 Staff month. A run finished before Dec 2026's
     change paid to the 5th, so the next one starts the day after it. */
  function workDates(per, f) {
    if (f !== "monthly") {
      let d = parse(per.from);
      while (d.getDay() !== 5) d = addDays(d, 1);
      return { workFrom: iso(addDays(d, -4)), workTo: iso(addDays(d, 2)) };
    }
    const [y, m] = per.from.split("-").map(Number);
    let workFrom = iso(new Date(y, m - 1, 1));
    const last = runs()
      .filter((r) => r.freq === f && r.from < per.from)
      .pop();
    if (last && !last.workTo && last.to >= workFrom) workFrom = iso(addDays(parse(last.to), 1));
    return { workFrom, workTo: iso(new Date(y, m, 0)) };
  }
  /* hours straight from the timesheets with paid holiday (sales/staff-month.js); a week that was closed but has no
     timesheets here uses the closed week's figures */
  function fromSheets(id, w) {
    const s = SMO.sum(id, w.workFrom, w.workTo);
    let hours = s.hours,
      rate = 0;
    (S.weekCloses || []).forEach((c) => {
      const fri = iso(addDays(parse(c.week), 4));
      if (fri < w.workFrom || fri > w.workTo) return;
      const live = SMO.sum(id, c.week, iso(addDays(parse(c.week), 6))).hours;
      (c.rows || [])
        .filter((x) => x.id === id)
        .forEach((x) => {
          if (!live) hours += +x.hours || 0;
          rate = +x.rate || rate;
        });
    });
    return { hours: r2(hours), hol: s.holOnly, bank: s.bankHours, rate };
  }
  /* the next pay run: the period after the last one finished, or the one we're in */
  function nextPeriod() {
    const f = cfg().freq;
    const L = runs().filter((r) => r.freq === f);
    if (L.length) {
      const last = L[L.length - 1];
      const n = last.n + 1;
      if (n > (f === "monthly" ? 12 : 52)) return { ty: last.taxYear + 1, n: 1 };
      return { ty: last.taxYear, n };
    }
    return periodOf(iso(new Date()), f);
  }
  const keyOf = (ty, f, n) => `${ty}-${f === "monthly" ? "m" : "w"}${String(n).padStart(2, "0")}`;
  /* what the timesheets (or the salary) give someone for a period, for sales/pay-lines.js to add to */
  function autoFor(id, w, f) {
    const p = pd(id);
    /* someone who's left: nothing after their last day */
    if (p.left && p.left < w.workTo) w = Object.assign({}, w, { workTo: p.left });
    if (p.basis === "salary") return { salary: r2((+p.salary || 0) / PER(f)) };
    const t = fromSheets(id, w);
    return { hours: t.hours, hol: t.hol, bank: t.bank, rate: rateOf(id) || t.rate || 0 };
  }
  let draft = null;
  function newDraft(pick) {
    const f = cfg().freq;
    const { ty, n } = pick || S.f.pyrPick || nextPeriod();
    const per = period(ty, f, n);
    const w = workDates(per, f);
    const key = keyOf(ty, f, n);
    const d = {
      ty,
      n,
      key,
      freq: f,
      ...per,
      ...w,
      payDate: (PLN.rec(key) || {}).payDate || (f === "monthly" ? w.workTo : per.to),
    };
    d.lines = staff()
      .filter((id) => pd(id).on)
      .concat(leavers().filter((id) => pd(id).wasOn && pd(id).left >= w.workFrom))
      .map((id) => work(d, PLN.line(id, autoFor(id, w, f), PLN.of(id, key))));
    if (!pick) draft = d;
    return d;
  }
  /* a line with its tax, NI and pension */
  const work = (d, l) =>
    PLN.finish(
      l,
      calc(l.id, l.pre, d.n, d.freq, ytdOf(l.id, d.ty, d.from, true), {
        basic: l.core,
        ni: pd(l.id).director ? dirYtd(l.id, d) : null,
      }),
    );
  /* what they'd been paid earlier that tax year: put in, all of it (one saved half-filled has no tax and no ok) */
  const startOf = (id, ty) => {
    const s = pd(id).start || {};
    /* a director's NI is worked out over the year, so what the firm's paid counts too */
    if (s.from === "us" && s.erNI == null && pd(id).director) return null;
    return s.ty === ty && (s.ok || s.from === "none" || +s.tax > 0) ? s : null;
  };
  /* not on the first pay run of the tax year here, and nobody's said whether they'd been paid before – a pay run can't
     be finished until it's answered (James, 23 Dec 2026: "yes") */
  const noStart = (id, d) =>
    d.n > 1 &&
    (!wk1Of(pd(id).taxCode, pd(id).wk1) || pd(id).director) &&
    !startOf(id, d.ty) &&
    !runsIn(d.ty).some((r) => r.n === 1 && (r.lines || []).some((l) => l.id === id));
  const frozen = (l) => {
    const o = Object.assign(
      { name: nameOf(l.id), ni: det(l.id).ni || "", payId: pd(l.id).payId || "" },
      l,
    );
    ["pre", "core", "autoSl", "autoPgl", "slName"].forEach((k) => delete o[k]);
    return o;
  };
  const runOf = (d, lines) => ({
    kind: "payrun",
    taxYear: d.ty,
    freq: d.freq,
    n: d.n,
    from: d.from,
    to: d.to,
    workFrom: d.workFrom,
    workTo: d.workTo,
    payDate: d.payDate,
    lines,
    at: Date.now(),
  });
  /* the real payslip on screen, before anything is saved or anyone can see it */
  async function preview(d, l) {
    toast("Making the preview…");
    try {
      const r = Object.assign(runOf(d, []), { preview: true });
      await openBlob(await slipBlob(r, frozen(l)), `Preview – payslip ${nameOf(l.id)}.pdf`);
    } catch (e) {
      toast("Couldn't make the preview. Check your connection.");
    }
  }
  /* everything on one person's pay: from the pay run, or from their month (ym) when they're paid monthly */
  function edit(id, ym) {
    const f = cfg().freq;
    const d = ym ? newDraft(periodOf(ym + "-06", "monthly")) : draft;
    PLN.form({
      id,
      key: d.key,
      title:
        f === "monthly"
          ? parse(d.workFrom).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
          : "week to " + shortDay(d.workTo),
      auto: autoFor(id, d, f),
      yearly: +pd(id).salary || 0,
      sick: SMO.sum(id, d.workFrom, d.workTo).sick,
      work: (l) => work(d, l),
      preview: (l) => preview(d, l),
      after: render,
    });
  }
  const sum = (L, k) => r2(L.reduce((a, l) => a + (+l[k] || 0), 0));
  /* HMRC is paid by tax month (6th to 5th), by the 22nd of the next month */
  /* 🎁 the Employment Allowance for a tax year (sales/payroll-overview.js): £10,500 for 2026/27 (GOV.UK) */
  const EA_YEAR = 10500;
  const eaOf = (ty) => {
    const e = (cfg().ea || {})[ty] || {};
    return {
      on: !!e.on,
      amount: e.amount == null ? EA_YEAR : +e.amount,
      used: +e.used || 0,
      from: +e.from || 1,
    };
  };
  const saveEa = (ty, e) => saveCfg({ ea: Object.assign({}, cfg().ea, { [ty]: e }) });
  /* maternity and paternity pay claimed back: all of it plus 9% for a small firm, or 92% */
  const spBack = (L) => PRU.spBack(L, cfg().spSmall === "y");
  function taxMonths(ty) {
    const out = [];
    const e = eaOf(ty);
    let left = e.on ? Math.max(0, e.amount - e.used) : 0;
    for (let m = 1; m <= 12; m++) {
      const per = period(ty, "monthly", m);
      const L = runsIn(ty)
        .filter((r) => r.payDate >= per.from && r.payDate <= per.to)
        .flatMap((r) => r.lines || []);
      const due = iso(new Date(ty, 3 + m, 22));
      const ea = m >= e.from ? r2(Math.min(left, Math.max(0, sum(L, "erNI")))) : 0;
      left = r2(left - ea);
      out.push({
        m,
        ...per,
        due,
        tax: sum(L, "tax"),
        eeNI: sum(L, "eeNI"),
        erNI: sum(L, "erNI"),
        slo: r2(sum(L, "slo") + sum(L, "pgl")),
        ea,
        sp: spBack(L),
        pay: r2(
          sum(L, "tax") +
            sum(L, "eeNI") +
            sum(L, "erNI") +
            sum(L, "slo") +
            sum(L, "pgl") -
            ea -
            spBack(L),
        ),
        lines: L,
        n: L.length,
        paid: (cfg().paid || {})[`${ty}-${m}`] || "",
      });
    }
    return out;
  }
  const money = (v) => gbp(v || 0);
  const tabsHtml = () => {
    const v = S.f.pyrv || "over";
    return `<div class="seg pyr-tabs" id="pyr-tabs" role="group" aria-label="Payroll">${[
      ["over", "📊 Overview"],
      ["month", "📅 Staff month"],
      ["run", "💷 Pay employees"],
      ["emp", "👷 Employees"],
      ["hmrc", "🧾 HMRC and pension"],
      ["set", "⚙️ Settings"],
    ]
      .map(
        ([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${v === k}">${l}</button>`,
      )
      .join("")}</div>`;
  };
  /* the top of Pay employees: HMRC to pay, the RTI note */
  function owedHtml() {
    const ty = sdTaxYear(iso(new Date()));
    const today = iso(new Date());
    const tm = taxMonths(ty)
      .concat(taxMonths(ty - 1))
      .filter((m) => m.n && !m.paid && m.pay > 0 && m.to < today);
    return tm.length
      ? `<div class="notice warn pyr-owe"><b>To pay HMRC</b>${tm.map((m) => `<div>${esc(shortDay(m.from))} – ${esc(shortDay(m.to))}: <b>${money(m.pay)}</b> by ${esc(shortDay(m.due))}${m.due < today ? ' <span class="tag bad">Overdue</span>' : ""}</div>`).join("")}<div class="who">Tick it paid in 🧾 HMRC and pension.</div></div>`
      : "";
  }
  function pastHtml() {
    return runs().length
      ? `<div class="flabel">Pay runs done</div><div class="pyr-runs">${runs()
          .slice(-8)
          .reverse()
          .map(
            (r) =>
              `<button type="button" class="pyr-runb" data-r="${esc(r.id)}"><b>${r.freq === "monthly" ? "Month" : "Week"} ${r.n} · ${esc(tyLab(r.taxYear))}</b><span>${esc(shortDay(r.from))} – ${esc(shortDay(r.to))} · ${(r.lines || []).length} paid · ${money(sum(r.lines || [], "net"))} take-home</span></button>`,
          )
          .join("")}</div>`
      : "";
  }
  /* ---------- employees ---------- */
  function empHtml() {
    const ids = staff();
    const gone = leavers();
    if (!ids.length && !gone.length)
      return `<div class="nothing">No employees yet. Anyone set as Employed in People shows here.</div>`;
    return `<div class="who">Everyone employed. Tap one to set their pay, tax code, NI letter and pension, and switch them on to the payroll.</div><div class="pyr-emps">${ids
      .map((id) => {
        const p = pd(id);
        return `<button type="button" class="pyr-emp" data-id="${esc(id)}"><b>${esc(nameOf(id))}</b><span>${p.on ? `On the payroll · ${p.basis === "salary" ? money(p.salary) + " a year" : rateOf(id) ? money(rateOf(id)) + " an hour" : "no hourly rate yet"} · tax code ${esc(p.taxCode)}${wk1Of(p.taxCode, p.wk1) ? " (week 1/month 1)" : ""} · NI ${esc(p.letter)}` : "Not on the payroll"}</span>${p.on && !codeOk(p.taxCode) ? `<span class="tag bad">Tax code not understood</span>` : ""}${p.on && !det(id).ni ? `<span class="tag warn">No NI number</span>` : ""}${p.on && lowPay(id, iso(new Date())) ? `<span class="tag bad">${esc(lowPay(id, iso(new Date())))}</span>` : ""}</button>`;
      })
      .join(
        "",
      )}</div>${gone.length ? `<div class="flabel">Left</div><div class="pyr-emps">${gone.map((id) => `<div class="pyr-fps"><b>${esc(nameOf(id))}</b><span>Left ${esc(ukDate(pd(id).left))}</span><span class="pyr-fb"><button type="button" class="pillbtn pyr-emp1" data-id="${esc(id)}">✎ Change</button><button type="button" class="pillbtn pyr-p45" data-id="${esc(id)}">📄 Figures for their P45</button></span></div>`).join("")}</div>` : ""}`;
  }
  /* under the minimum wage: what to say, or "" (rate: an hour typed over for one pay run) */
  function lowPay(id, day, rate) {
    const p = pd(id);
    const wk = wdWeekHrs(id);
    const an = p.basis === "salary" ? (wk ? (+p.salary || 0) / 52 / wk : 0) : rate || rateOf(id);
    const m = PRU.minWage(det(id).dob, day, p.appr);
    return m && an > 0 && r2(an) < m.rate
      ? `${gbp(an)} an hour is under the minimum wage: ${gbp(m.rate)} ${m.who}`
      : "";
  }
  /* how many pay periods this tax year came before their first pay run here */
  function startN(id, ty) {
    const first = runsIn(ty).find((r) => (r.lines || []).some((l) => l.id === id));
    const next = nextPeriod();
    return {
      n: (first ? first.n : next.ty === ty ? next.n : 0) - 1,
      f: first ? first.freq : cfg().freq,
    };
  }
  /* the pay and tax put in from before SiteHQ don't go together for their tax code – a figure typed wrong, most likely:
     what to say, or "" (James, 23 Dec 2026: £54 out in the pay made the next payslip's tax £10.60 too low) */
  function startOdd(id, ty, s) {
    const c = code(pd(id).taxCode);
    if (
      !s ||
      s.from !== "us" ||
      !+s.gross ||
      !c ||
      c.kind !== "cum" ||
      wk1Of(pd(id).taxCode, pd(id).wk1)
    )
      return "";
    const { n, f } = startN(id, ty);
    if (n < 1) return "";
    const pay = +s.gross - (cfg().penHow === "net" ? +s.eePen || 0 : 0);
    const due = Math.max(0, taxDue(pay, c.allow, n, PER(f)));
    return Math.abs(due - (+s.tax || 0)) < 2
      ? ""
      : `Check the figures from earlier this year: on ${gbp(+s.gross)} the tax to ${f === "monthly" ? "month" : "week"} ${n} should be about ${gbp(due)}, not ${gbp(+s.tax || 0)}`;
  }
  /* what was put in, so it can be checked and changed */
  function startLine(id, ty) {
    const s = startOf(id, ty);
    if (!s) return "";
    return `<div class="who">${s.from === "none" ? "Not paid earlier this tax year" : `Paid earlier this tax year${s.from === "p45" ? " in their last job" : ""}: ${gbp(+s.gross || 0)} before tax, ${gbp(+s.tax || 0)} tax`}. Tap 💷 to change it.</div>`;
  }
  /* what they'd been paid since April before their first pay run here */
  function startForm(id, ty) {
    const s = (pd(id).start || {}).ty === ty ? pd(id).start : {};
    const F = [
      ["gross", "Pay before tax £"],
      ["tax", "Income tax £"],
      ["eeNI", "National Insurance £"],
      ["eePen", "Their pension £"],
      ["erPen", "Your pension for them £"],
      ...(pd(id).director ? [["erNI", "Employer's National Insurance on it £"]] : []),
    ];
    openSheet(
      `<h3 id="sheettitle">💷 ${esc(nameOf(id))} – pay earlier this tax year</h3>
      <div class="who">From 6 April ${ty} up to their first pay run in SiteHQ. The tax is worked out over the whole year, so it's wrong if this is missing.${runsIn(ty).some((r) => (r.lines || []).some((l) => l.id === id)) ? " <b>Don't count the pay runs you've finished in SiteHQ</b> – those are added by themselves." : ""}</div>
      <label for="pyr-sf">Were they paid before then?<select id="pyr-sf"><option value="">Pick one…</option><option value="none"${s.from === "none" ? " selected" : ""}>No, not by anyone</option><option value="us"${s.from === "us" ? " selected" : ""}>Yes, by us (other payroll software or our accountant)</option><option value="p45"${s.from === "p45" ? " selected" : ""}>Yes, in their last job (it's on the P45)</option></select></label>
      <div class="grid2 pyr-hl" id="pyr-sbox">${F.map(([k, l]) => `<label for="pyr-s-${k}" data-k="${k}" class="pyr-hl">${l}<input id="pyr-s-${k}" inputmode="decimal" value="${(s.ok ? s[k] != null : +s[k]) && s.from !== "none" ? esc((+s[k]).toFixed(2)) : ""}"></label>`).join("")}</div>
      <div class="who" id="pyr-snote"></div><div id="pyr-sodd"></div>${formFoot(false, "Save")}`,
      async () => {
        const from = $("pyr-sf").value;
        if (!from) return showErr("Pick one.");
        const out = { ty, from, ok: true };
        for (const [k, l] of F) {
          if (from === "none" || (from === "p45" && k !== "gross" && k !== "tax")) continue;
          const t = $("pyr-s-" + k).value.replace(/[£,\s]/g, "");
          if (t && !(+t >= 0)) return showErr(l.replace(" £", "") + " needs to be a number.");
          if (k === "tax" && !t)
            return showErr("Put in the income tax they'd paid – 0 if it was none.");
          if (k === "erNI" && !t)
            return showErr("Put in the employer's National Insurance – 0 if it was none.");
          out[k] = r2(t);
        }
        if (from !== "none" && !out.gross) return showErr("Put in the pay before tax.");
        if (out.tax > out.gross)
          return showErr("The tax is more than the pay. Check the two figures.");
        try {
          await saveCfg({
            people: Object.assign({}, cfg().people, {
              [id]: Object.assign({}, pd(id), { start: out }),
            }),
          });
        } catch (e) {
          return showErr("Couldn't save. Check your connection.");
        }
        closeForm();
        toast("Saved – the tax is worked out again");
        render();
      },
      null,
    );
    const sync = () => {
      const v = $("pyr-sf").value;
      $("pyr-sbox").hidden = v !== "us" && v !== "p45";
      document
        .querySelectorAll("#pyr-sbox label")
        .forEach((x) => (x.hidden = v === "p45" && /^e[er]/.test(x.dataset.k)));
      $("pyr-snote").textContent =
        v === "us"
          ? "Use the year-to-date figures on their last payslip."
          : v === "p45"
            ? "Total pay and total tax to date, from the P45."
            : "";
      const v2 = (k) => $("pyr-s-" + k).value.replace(/[£,\s]/g, "");
      const odd =
        v2("gross") && v2("tax")
          ? startOdd(id, ty, { from: v, gross: v2("gross"), tax: v2("tax"), eePen: v2("eePen") })
          : "";
      $("pyr-sodd").innerHTML = odd
        ? `<div class="notice">⚠️ ${esc(odd)}. It can be right if their tax code changed during the year.</div>`
        : "";
    };
    $("pyr-sbox").oninput = sync;
    $("pyr-sf").onchange = sync;
    sync();
    sheetEnterNext();
  }
  function openEmp(id) {
    const p = pd(id);
    const d = det(id);
    openSheet(
      `<h3>👷 ${esc(nameOf(id))}</h3>
      <label class="inl"><input type="checkbox" id="pyr-on"${p.on ? " checked" : ""}> On the payroll</label>
      <label for="pyr-basis">Paid by<select id="pyr-basis"><option value="hours"${p.basis !== "salary" ? " selected" : ""}>The hour (from the timesheets)</option><option value="salary"${p.basis === "salary" ? " selected" : ""}>A yearly salary</option></select></label>
      <div class="grid2"><label for="pyr-rate">Hourly rate £ (the same one as Close the week)<input id="pyr-rate" inputmode="decimal" value="${esc(rateOf(id) || "")}"></label><label for="pyr-sal">Salary a year £<input id="pyr-sal" inputmode="decimal" value="${esc(p.salary)}"></label></div>
      <div class="grid2"><label for="pyr-code">Tax code<input id="pyr-code" value="${esc(p.taxCode)}" autocapitalize="characters" placeholder="1257L"></label><label for="pyr-letter">NI letter<select id="pyr-letter">${LETTERS.map(([k, l]) => `<option value="${k}"${p.letter === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label></div>
      <label class="inl"><input type="checkbox" id="pyr-wk1"${p.wk1 ? " checked" : ""}> Week 1 / month 1 (HMRC's letter will say – "emergency" basis)</label>
      <div class="grid2"><label for="pyr-eep">Their pension (% of pay)<input id="pyr-eep" inputmode="decimal" value="${esc(p.eePen)}"></label><label for="pyr-erp">Your pension (% of pay)<input id="pyr-erp" inputmode="decimal" value="${esc(p.erPen)}"></label></div>
      <label for="pyr-penb">Their pension is a % of<select id="pyr-penb">${PRU.PEN.map(([k, l]) => `<option value="${k}"${(p.penBasis || "") === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
      <div class="flabel">Student loan</div>
      <label for="pyr-sl">Which plan (HMRC's letter, their P45 or starter checklist says)<select id="pyr-sl"><option value="">None</option>${Object.keys(
        PRU.SL,
      )
        .map(
          (k) =>
            `<option value="${k}"${String(p.sl || "") === k ? " selected" : ""}>${esc(PRU.SL[k][0])}</option>`,
        )
        .join("")}</select></label>
      <label class="inl"><input type="checkbox" id="pyr-pgl"${p.pgl ? " checked" : ""}> Postgraduate loan</label>
      <div class="flabel">Anything else</div>
      <label class="inl"><input type="checkbox" id="pyr-appr"${p.appr ? " checked" : ""}> Apprentice under 19, or in the first year of their apprenticeship (minimum wage)</label>
      <label class="inl"><input type="checkbox" id="pyr-dir"${p.director ? " checked" : ""}> Director of the company – their National Insurance is worked out over the whole year</label>
      <label for="pyr-dirf" id="pyr-dirl" class="pyr-hl">Made a director on (only if it was this tax year)<input id="pyr-dirf" type="date" value="${esc(p.dirFrom || "")}"></label>
      <label for="pyr-pid">Payroll ID (optional)<input id="pyr-pid" value="${esc(p.payId)}"></label>
      <div class="who">NI number: ${d.ni ? esc(d.ni) : "<b>not given yet</b> – it's in their personal details"}. The tax code is on their P45, or the starter checklist, or HMRC's letter (P6/P9).</div>
      <div class="actions"><button type="button" class="pillbtn" id="pyr-stb">💷 Pay earlier this tax year${startOf(id, sdTaxYear(iso(new Date()))) ? " ✓" : ""}</button></div>
      <label class="inl"><input type="checkbox" id="pyr-left"${p.left ? " checked" : ""}> They've left – their last pay still comes up in the pay run, then they're off it</label>
      <label for="pyr-leftd" id="pyr-leftl" class="pyr-hl">Their last day<input id="pyr-leftd" type="date" value="${esc(p.left || iso(new Date()))}"></label>${formFoot(false)}`,
      async () => {
        const c = $("pyr-code").value.trim().toUpperCase();
        if ($("pyr-on").checked && !codeOk(c))
          return showErr(
            "That tax code isn't one SiteHQ understands – e.g. 1257L, BR, D0, 0T, K475, NT.",
          );
        const left = $("pyr-left").checked;
        if (left && !$("pyr-leftd").value) return showErr("Put in their last day.");
        const people = Object.assign({}, cfg().people);
        people[id] = Object.assign({}, p, {
          on: $("pyr-on").checked && !left,
          wasOn: left && ($("pyr-on").checked || !!p.wasOn),
          penBasis: $("pyr-penb").value,
          sl: $("pyr-sl").value,
          pgl: $("pyr-pgl").checked,
          appr: $("pyr-appr").checked,
          director: $("pyr-dir").checked,
          dirFrom: $("pyr-dir").checked ? $("pyr-dirf").value : "",
          basis: $("pyr-basis").value,
          salary: $("pyr-sal").value.replace(/[£,\s]/g, ""),
          taxCode: c || "1257L",
          wk1: $("pyr-wk1").checked,
          letter: $("pyr-letter").value,
          eePen: $("pyr-eep").value.trim(),
          erPen: $("pyr-erp").value.trim(),
          payId: $("pyr-pid").value.trim(),
          left: left ? $("pyr-leftd").value : "",
        });
        const rate = +String($("pyr-rate").value).replace(/[£,\s]/g, "") || 0;
        if (rate !== rateOf(id)) {
          const per = Object.assign({}, (S.payRates || {}).per || {}, { [id]: rate });
          S.payRates = Object.assign({}, S.payRates || {}, {
            id: "payrates",
            kind: "payrates",
            per,
          });
          await S.db.doc("todos/payrates").set({ kind: "payrates", per, updated: Date.now() });
        }
        await saveCfg({ people });
        closeForm();
        render();
      },
      "pyr-code",
    );
    sheetEnterNext();
    const show = () => {
      $("pyr-dirl").hidden = !$("pyr-dir").checked;
      $("pyr-leftl").hidden = !$("pyr-left").checked;
    };
    $("pyr-dir").onchange = $("pyr-left").onchange = show;
    show();
    $("pyr-stb").onclick = () => startForm(id, sdTaxYear(iso(new Date())));
  }
  async function saveCfg(o) {
    const rec = Object.assign({ kind: "payroll" }, cfg(), o, { updated: Date.now() });
    S.payroll = rec;
    await S.db.doc("todos/payroll").set(rec);
  }
  /* ---------- pay employees ---------- */
  /* what to look at on someone's pay, on their card and again before the pay run can be finished (sales/pay-checks.js) */
  function notes(l, s, auto) {
    return [
      auto && !l.rate && "No hourly rate yet",
      s.sick &&
        auto &&
        !PLN.hasSick(PLN.of(l.id, draft.key)) &&
        `Off sick ${s.sick} day${s.sick === 1 ? "" : "s"} – no sick pay put in`,
      l.gross && noStart(l.id, draft) && "Check the tax: were they paid earlier this tax year?",
      l.gross && lowPay(l.id, draft.workFrom, +l.rate),
      pd(l.id).left &&
        pd(l.id).left <= draft.workTo &&
        `Left ${ukDate(pd(l.id).left)}${auto ? "" : " – this is their whole salary for the period: take off the days after with Unpaid time off"}`,
      l.dir &&
        PRU.weeks(pd(l.id).dirFrom, draft.ty) < 52 &&
        (startOf(l.id, draft.ty) || {}).from === "us" &&
        "Made a director this year and paid before SiteHQ: check their National Insurance with your accountant",
      !l.gross && "No pay in this period, so no payslip",
      ...PCK.look(l, draft, s),
    ].filter(Boolean);
  }
  function runHtml() {
    if (!anyOn())
      return `<div class="notice">No one is on the payroll yet. Go to 👷 Employees and switch each employee on, with their tax code.</div>`;
    /* always worked out afresh, so a change on the timesheets shows straight away */
    newDraft();
    const per = period(draft.ty, draft.freq, draft.n);
    const done = runs().find(
      (r) => r.taxYear === draft.ty && r.freq === draft.freq && r.n === draft.n,
    );
    const L = draft.lines;
    const row = (a, b, k) =>
      `<div class="drow"><span>${k ? `<b>${esc(a)}</b>` : esc(a)}</span><b>${PLN.signed(b)}</b></div>`;
    const card = (l) => {
      const auto = pd(l.id).basis === "salary" ? null : l;
      const s = SMO.sum(l.id, draft.workFrom, draft.workTo);
      const note = notes(l, s, auto);
      return cardHtml(l, note);
    };
    const cardHtml = (l, note) => {
      return `<div class="pyr-p" data-id="${esc(l.id)}"><div class="pyr-ph"><b>${esc(nameOf(l.id))}</b><span class="who">Tax code ${esc(l.code)}${l.w1 ? " W1" : ""} · NI ${esc(l.letter)}</span></div>${note.map((t) => `<span class="tag bad">${esc(t)}</span>`).join(" ")}
      <div class="pyr-pg"><div>${l.pays.map(([a, b]) => row(a, b)).join("")}${row("Pay before tax", l.gross, 1)}</div><div>${row("Tax", -l.tax)}${row(l.dir ? "National Insurance (director)" : "National Insurance", -l.eeNI)}${row("Pension", -l.eePen)}${l.exps.map(([a, b]) => row(a, b)).join("")}${l.offs.map(([a, b]) => row(a, -b)).join("")}${row("Take-home pay", l.net, 1)}</div></div>
      <div class="actions"><button type="button" class="btn primary pyr-ed">✎ Hours, sick pay, leave, extras</button><button type="button" class="btn pyr-look"${l.gross ? "" : " disabled"}>👁 Preview payslip</button><button type="button" class="btn pyr-st">💷 Pay earlier this year${startOf(l.id, draft.ty) ? " ✓" : ""}</button></div>${startLine(l.id, draft.ty)}</div>`;
    };
    const box = (a, k, b) =>
      `<div class="sd-box"><small>${a}</small><b>${money(sum(L, k))}</b><span>${b}</span></div>`;
    return `${owedHtml()}${draft.ty !== PRU.TY ? `<div class="notice warn"><b>Check the rates.</b> SiteHQ has the tax, NI, student loan and minimum wage figures for ${tyLab(PRU.TY)}. This pay run is in ${tyLab(draft.ty)}, so it can't be finished until SiteHQ is updated with the new year's figures.</div>` : ""}<div class="pyr-per"><button type="button" class="pillbtn" id="pyr-prev" aria-label="Pay period before">◀</button><b>${draft.freq === "monthly" ? esc(parse(draft.workFrom).toLocaleDateString("en-GB", { month: "long", year: "numeric" })) : `Week ${draft.n} · ${esc(tyLab(draft.ty))}`}</b><span class="who">${draft.freq === "monthly" ? `tax month ${draft.n} of ${esc(tyLab(draft.ty))}` : `${esc(shortDay(per.from))} – ${esc(shortDay(per.to))}`}</span><button type="button" class="pillbtn" id="pyr-next" aria-label="Pay period after">▶</button></div>
    ${
      done
        ? `<div class="notice ok">✓ This pay run is finished – the payslips are below.</div>${doneHtml(done)}`
        : `<label for="pyr-pdate" class="pyr-pdl">Pay day<input id="pyr-pdate" type="date" value="${esc(draft.payDate)}"></label>
    <div class="pyr-ps1">${L.map(card).join("")}</div>
    <div class="sd-boxes">${box("Pay before tax", "gross", "everyone")}${box("Take-home", "net", "to pay them")}${box("Your NI", "erNI", "on top")}${box("Your pension", "erPen", "on top")}</div>
    <div class="who">${draft.freq === "weekly" ? "Hours come from the timesheets for the week" : "Hours come from the timesheets for the calendar month"} (${esc(shortDay(draft.workFrom))} – ${esc(shortDay(draft.workTo))}), with paid holidays and bank holidays. Tap ✎ to add sick pay, leave, overtime, a bonus or money off, or to type over the hours. Tax is worked out through the tax year from each person's tax code.</div>
    <div class="actions"><button type="button" class="btn primary" id="pyr-fin">✅ Finish the pay run and make the payslips</button></div>`
    }${pastHtml()}`;
  }
  function doneHtml(r) {
    return `<div class="pyr-slips">${(r.lines || [])
      .map(
        (l) =>
          `<div class="pyr-slip">${PSS.tick(r, l)}<b>${esc(l.name)}</b><span>${money(l.gross)} gross · ${money(l.net)} take-home${PSL.has(r, l.id) ? " · ✓ in their documents" : ""}${PSS.sent(r, l)}</span><span class="pyr-fb"><button type="button" class="pillbtn pyr-psl" data-r="${esc(r.id)}" data-id="${esc(l.id)}">👁 Look</button><button type="button" class="pillbtn pyr-ps" data-r="${esc(r.id)}" data-id="${esc(l.id)}">📄 Payslip</button></span></div>`,
      )
      .join(
        "",
      )}</div>${PSS.bar(r)}<div class="actions">${(r.lines || []).some((l) => S.team[l.id] && !PSL.has(r, l.id)) ? `<button type="button" class="btn pyr-psput" data-r="${esc(r.id)}">📤 Put them in their documents</button>` : ""}<button type="button" class="linkdanger pyr-undo" data-r="${esc(r.id)}">Undo this pay run</button></div>`;
  }
  /* ---------- taxes and filings ---------- */
  function hmrcHtml() {
    const ty = S.f.pyrTy || sdTaxYear(iso(new Date()));
    const M = taxMonths(ty);
    const today = iso(new Date());
    const T = (k) => money(sum(M, k));
    const eaOn = eaOf(ty).on;
    const spOn = M.some((m) => m.sp);
    const R1 = runsIn(ty).slice().reverse();
    return `<div class="pyr-per"><button type="button" class="pillbtn" id="pyr-typ" aria-label="Tax year before">◀</button><b>Tax year ${esc(tyLab(ty))}</b><button type="button" class="pillbtn" id="pyr-tyn" aria-label="Tax year after">▶</button></div>
    <div class="flabel">What to pay HMRC each month</div><div class="who">Pay by the 22nd (online)${cfg().aoRef ? ", with your Accounts Office reference " + esc(cfg().aoRef) + " as the payment reference" : ". The payment reference is your Accounts Office reference: put it in ⚙️ Settings"}. ${eaOn ? "Your Employment Allowance is already taken off." : "If you claim the Employment Allowance, add it here and it comes off."}</div><div class="actions"><button type="button" class="btn" id="pyr-ea">🎁 ${eaOn ? "Change the" : "Add the"} Employment Allowance</button></div>
    ${spOn ? `<div class="notice${cfg().spSmall ? "" : " warn"}"><b>Maternity and paternity pay</b> is taken off as claimed back at ${cfg().spSmall === "y" ? "109%" : "92%"}.${cfg().spSmall ? "" : " Most small firms get 109%: say which you are in ⚙️ Settings."} HMRC has to be told about it too, on an EPS (Basic PAYE Tools does one). A minus figure to pay means HMRC owes you.</div>` : ""}
    <div class="tablewrap"><table class="pyr-tbl"><thead><tr><th>Tax month</th><th>Tax</th><th>Their NI</th><th>Your NI</th>${eaOn ? "<th>Allowance</th>" : ""}<th>Student loans</th>${spOn ? "<th>Claimed back</th>" : ""}<th>To pay</th><th>Due</th><th>Paid</th></tr></thead><tbody>${M.map(
      (m) =>
        `<tr${m.n ? "" : ' class="pyr-nil"'}><td>${m.m}. ${esc(shortDay(m.from))} – ${esc(shortDay(m.to))}</td><td>${money(m.tax)}</td><td>${money(m.eeNI)}</td><td>${money(m.erNI)}</td>${eaOn ? `<td>${PLN.signed(-m.ea)}</td>` : ""}<td>${money(m.slo)}</td>${spOn ? `<td>${PLN.signed(-m.sp)}</td>` : ""}<td><b>${PLN.signed(m.pay)}</b></td><td>${esc(shortDay(m.due))}${m.n && !m.paid && m.due < today ? ' <span class="tag bad">Overdue</span>' : ""}</td><td>${m.n ? `<button type="button" class="pillbtn pyr-paid" data-k="${ty}-${m.m}" aria-pressed="${!!m.paid}">${m.paid ? "✓ " + esc(shortDay(m.paid)) : "Paid?"}</button>` : ""}</td></tr>`,
    ).join(
      "",
    )}</tbody><tfoot><tr><td>Year</td><td>${T("tax")}</td><td>${T("eeNI")}</td><td>${T("erNI")}</td>${eaOn ? `<td>${PLN.signed(-sum(M, "ea"))}</td>` : ""}<td>${T("slo")}</td>${spOn ? `<td>${PLN.signed(-sum(M, "sp"))}</td>` : ""}<td><b>${PLN.signed(sum(M, "pay"))}</b></td><td></td><td></td></tr></tfoot></table></div>
    <div class="flabel">Each pay run</div><div class="who">Tell HMRC on or before each pay day (the FPS): until SiteHQ can send it itself, type the ⬇ FPS figures into HMRC's free Basic PAYE Tools, or give them to your accountant. ⬇ Pension is the spreadsheet for your pension provider (pay it by the 22nd of the next month).</div>
    ${R1.length ? `<div class="pyr-runs">${R1.map((r) => `<div class="pyr-fps"><b>${r.freq === "monthly" ? "Month" : "Week"} ${r.n} · paid ${esc(shortDay(r.payDate))}</b><span>${(r.lines || []).length} employee${(r.lines || []).length === 1 ? "" : "s"} · ${money(sum(r.lines, "gross"))} pay · ${money(sum(r.lines, "tax"))} tax · ${money(sum(r.lines, "eePen") + sum(r.lines, "erPen"))} pension</span><span class="pyr-fb"><button type="button" class="pillbtn pyr-fcsv" data-r="${esc(r.id)}">⬇ FPS figures</button><button type="button" class="pillbtn pyr-pcsv" data-r="${esc(r.id)}">⬇ Pension</button></span></div>`).join("")}</div>` : `<div class="nothing">No pay runs in this tax year.</div>`}
    <div class="flabel">Year end</div><div class="who">After the last pay day of the tax year, give each employee their P60 by 31 May.</div>
    <div class="actions">${[...new Set(runsIn(ty).flatMap((r) => (r.lines || []).map((l) => l.id)))]
      .map(
        (id) =>
          `<button type="button" class="pillbtn pyr-p60" data-id="${esc(id)}" data-ty="${ty}">📄 P60 ${esc(nameOf(id))}</button>`,
      )
      .join("")}</div>`;
  }
  /* ---------- settings ---------- */
  function setHtml() {
    const c = cfg();
    return `<div class="card"><div class="cardbody">
      <label for="pyr-freq">Pay employees<select id="pyr-freq"><option value="weekly"${c.freq !== "monthly" ? " selected" : ""}>Every week</option><option value="monthly"${c.freq === "monthly" ? " selected" : ""}>Every month</option></select></label>
      <div class="grid2"><label for="pyr-eref">Employer PAYE reference<input id="pyr-eref" value="${esc(c.empRef)}" placeholder="123/AB45678"></label><label for="pyr-aoref">Accounts Office reference<input id="pyr-aoref" value="${esc(c.aoRef)}" placeholder="123PA00012345"></label></div>
      <label for="pyr-penh">How your pension gets its tax relief (your provider will say)<select id="pyr-penh"><option value="">Not sure yet – take the full % after tax</option><option value="ras"${c.penHow === "ras" ? " selected" : ""}>The provider adds the 20% (“relief at source”) – take 80% of it from their pay</option><option value="net"${c.penHow === "net" ? " selected" : ""}>It comes out before tax (“net pay arrangement”)</option></select></label>
      <label for="pyr-spsm">For claiming back maternity and paternity pay: was all your National Insurance (theirs and yours) £45,000 or less last tax year?<select id="pyr-spsm"><option value="">Not answered – claim 92%</option><option value="y"${c.spSmall === "y" ? " selected" : ""}>Yes – claim 109%</option><option value="n"${c.spSmall === "n" ? " selected" : ""}>No – claim 92%</option></select></label>
      <label class="inl"><input type="checkbox" id="pyr-slips"${c.noSlips ? "" : " checked"}> Put each payslip in the employee's documents when a pay run is finished (they can see it in the app)</label>
      <div class="who">The tax and NI rates are the wage calculator's (2026/27).</div>
      <div class="actions"><button type="button" class="btn primary" id="pyr-sset">Save</button></div></div></div>`;
  }
  function view(tabs) {
    const v = S.f.pyrv || "over";
    const body =
      v === "over"
        ? PYO.html()
        : v === "month"
          ? SMO.html()
          : v === "emp"
            ? empHtml()
            : v === "hmrc"
              ? hmrcHtml()
              : v === "set"
                ? setHtml()
                : runHtml();
    $("main").innerHTML = `<div class="ac-page pyr">${tabs}${tabsHtml()}${body}</div>`;
    wire();
    if (v === "month") SMO.wire();
    if (v === "over") PYO.wire();
    if (v === "hmrc" && $("pyr-ea"))
      $("pyr-ea").onclick = () => PYO.eaForm(S.f.pyrTy || sdTaxYear(iso(new Date())));
  }
  const runById = (id) => (S.payRuns || []).find((r) => r.id === id);
  function wire() {
    const m = $("main");
    m.querySelectorAll("#pyr-tabs button").forEach(
      (b) =>
        (b.onclick = () => {
          S.f.pyrv = b.dataset.v;
          render();
        }),
    );
    m.querySelectorAll(".pyr-runb").forEach(
      (b) =>
        (b.onclick = () => {
          const r = runById(b.dataset.r);
          if (!r) return;
          S.f.pyrv = "run";
          S.f.pyrPick = { ty: r.taxYear, n: r.n };
          draft = null;
          render();
        }),
    );
    m.querySelectorAll(".pyr-emp,.pyr-emp1").forEach(
      (b) => (b.onclick = () => openEmp(b.dataset.id)),
    );
    m.querySelectorAll(".pyr-p45").forEach((b) => (b.onclick = () => leaverSave(b.dataset.id)));
    /* pay run */
    const step = (d) => {
      let { ty, n } = draft;
      n += d;
      const P = draft.freq === "monthly" ? 12 : 52;
      if (n < 1) {
        ty--;
        n = P;
      } else if (n > P) {
        ty++;
        n = 1;
      }
      S.f.pyrPick = { ty, n };
      draft = null;
      render();
    };
    if ($("pyr-prev")) $("pyr-prev").onclick = () => step(-1);
    if ($("pyr-next")) $("pyr-next").onclick = () => step(1);
    m.querySelectorAll(".pyr-p").forEach((el) => {
      const l = draft.lines.find((x) => x.id === el.dataset.id);
      el.querySelector(".pyr-ed").onclick = () => edit(l.id);
      el.querySelector(".pyr-look").onclick = () => preview(draft, l);
      if (el.querySelector(".pyr-st"))
        el.querySelector(".pyr-st").onclick = () => startForm(l.id, draft.ty);
    });
    if ($("pyr-pdate"))
      $("pyr-pdate").onchange = async (e) => {
        try {
          await PLN.save(draft.key, { payDate: e.target.value });
        } catch (x) {
          toast("Couldn't save the pay day. Check your connection.");
        }
        render();
      };
    if ($("pyr-fin"))
      $("pyr-fin").onclick = (e) => {
        const ask = draft.lines.find((l) => l.gross > 0 && noStart(l.id, draft));
        if (ask) {
          toast(
            `First: was ${nameOf(ask.id)} paid earlier this tax year? Then finish the pay run.`,
          );
          return startForm(ask.id, draft.ty);
        }
        PCK.ask(
          draft,
          (l) =>
            notes(
              l,
              SMO.sum(l.id, draft.workFrom, draft.workTo),
              pd(l.id).basis === "salary" ? null : l,
            ),
          (checks) => finishRun(e, checks),
        );
      };
    const finishRun = async (e, checks) => {
      e.target.disabled = true;
      const lines = draft.lines.filter((l) => l.gross > 0).map(frozen);
      if (!lines.length) {
        e.target.disabled = false;
        return toast("No one has any pay in this period.");
      }
      const id = "payrun-" + draft.key;
      const rec = Object.assign(runOf(draft, lines), checks.length ? { checks } : {});
      try {
        await S.db.doc("todos/" + id).set(rec);
        S.payRuns = (S.payRuns || [])
          .filter((r) => r.id !== id)
          .concat([Object.assign({ id }, rec)]);
        /* stay on it, so the payslips show */
        S.f.pyrPick = { ty: draft.ty, n: draft.n };
        toast("Pay run finished – the payslips are ready");
        render();
        if (!cfg().noSlips) PSL.fromRun(Object.assign({ id }, rec));
      } catch (err) {
        e.target.disabled = false;
        toast("Couldn't save. Check your connection.");
      }
    };
    m.querySelectorAll(".pyr-psl").forEach(
      (b) =>
        (b.onclick = async () => {
          const r = runById(b.dataset.r);
          const l = r.lines.find((x) => x.id === b.dataset.id);
          try {
            await openBlob(await slipBlob(r, l), `Payslip ${l.name}.pdf`);
          } catch (e) {
            toast("Couldn't open it. Check your connection.");
          }
        }),
    );
    m.querySelectorAll(".pyr-ps").forEach(
      (b) =>
        (b.onclick = () => {
          const r = runById(b.dataset.r);
          const l = r && r.lines.find((x) => x.id === b.dataset.id);
          if (l)
            pdfSave(
              [[r, l]],
              `Payslip ${l.name} ${r.freq === "monthly" ? "month" : "week"} ${r.n} ${tyLab(r.taxYear).replace("/", "-")}.pdf`,
            );
        }),
    );
    m.querySelectorAll(".pyr-psput").forEach(
      (b) =>
        (b.onclick = () => {
          b.disabled = true;
          PSL.fromRun(runById(b.dataset.r));
        }),
    );
    PSS.wire();
    m.querySelectorAll(".pyr-undo").forEach(
      (b) =>
        (b.onclick = async () => {
          if (b.dataset.sure !== "1") {
            b.dataset.sure = "1";
            b.textContent = "Tap again to undo it – the payslips come out of their documents too";
            return;
          }
          const r = runById(b.dataset.r);
          const later = runs().some((x) => x.freq === r.freq && x.from > r.from);
          if (later) return toast("Undo the later pay runs first – their tax depends on this one.");
          try {
            await PSL.undoRun(r);
            await S.db.doc("todos/" + r.id).delete();
          } catch (e) {
            return toast("Couldn't undo it. Check your connection.");
          }
          S.payRuns = (S.payRuns || []).filter((x) => x.id !== r.id);
          draft = null;
          render();
        }),
    );
    m.querySelectorAll(".pyr-pcsv").forEach(
      (b) =>
        (b.onclick = () => {
          const r = runById(b.dataset.r);
          csvSave(
            `Pension ${r.freq === "monthly" ? "month" : "week"} ${r.n} ${tyLab(r.taxYear).replace("/", "-")}.csv`,
            [
              [
                "Name",
                "NI number",
                "Payroll ID",
                "Pay period start",
                "Pay period end",
                "Pensionable pay",
                "Employee contribution",
                "Employer contribution",
              ],
              ...r.lines.map((l) => [
                l.name,
                l.ni,
                l.payId,
                r.from,
                r.to,
                l.gross.toFixed(2),
                l.eePen.toFixed(2),
                l.erPen.toFixed(2),
              ]),
            ],
          );
        }),
    );
    m.querySelectorAll(".pyr-fcsv").forEach(
      (b) =>
        (b.onclick = () => {
          const r = runById(b.dataset.r);
          csvSave(
            `FPS ${r.freq === "monthly" ? "month" : "week"} ${r.n} ${tyLab(r.taxYear).replace("/", "-")}.csv`,
            [
              [
                "Name",
                "NI number",
                "Payroll ID",
                "Tax code",
                "NI letter",
                "Pay day",
                "Hours",
                "Pay this period",
                "Tax this period",
                "Employee NI",
                "Employer NI",
                "Pay to date",
                "Tax to date",
                "Employee pension",
                "Student loan",
                "Postgraduate loan",
                "Pay for National Insurance",
                "Director",
                "Maternity pay",
                "Paternity pay",
              ],
              ...r.lines.map((l) => {
                const y = ytdOf(l.id, r.taxYear, iso(addDays(parse(r.from), 1)));
                return [
                  l.name,
                  l.ni,
                  l.payId,
                  l.code + (l.w1 ? " W1" : ""),
                  l.letter,
                  r.payDate,
                  r2((+l.hours || 0) + (+l.hol || 0) + (+l.bank || 0)),
                  (l.txb == null ? l.gross : l.txb).toFixed(2),
                  l.tax.toFixed(2),
                  l.eeNI.toFixed(2),
                  l.erNI.toFixed(2),
                  y.txb.toFixed(2),
                  y.tax.toFixed(2),
                  l.eePen.toFixed(2),
                  (l.slo || 0).toFixed(2),
                  (l.pgl || 0).toFixed(2),
                  l.gross.toFixed(2),
                  l.dir ? "Yes" : "",
                  (l.smp || 0).toFixed(2),
                  (l.spp || 0).toFixed(2),
                ];
              }),
            ],
          );
        }),
    );
    m.querySelectorAll(".pyr-paid").forEach(
      (b) =>
        (b.onclick = async () => {
          const paid = Object.assign({}, cfg().paid || {});
          if (paid[b.dataset.k]) delete paid[b.dataset.k];
          else paid[b.dataset.k] = iso(new Date());
          await saveCfg({ paid });
          render();
        }),
    );
    m.querySelectorAll(".pyr-p60").forEach(
      (b) =>
        (b.onclick = () => {
          const ty = +b.dataset.ty;
          p60Save(b.dataset.id, ty);
        }),
    );
    const ty0 = () => S.f.pyrTy || sdTaxYear(iso(new Date()));
    if ($("pyr-typ"))
      $("pyr-typ").onclick = () => {
        S.f.pyrTy = ty0() - 1;
        render();
      };
    if ($("pyr-tyn"))
      $("pyr-tyn").onclick = () => {
        S.f.pyrTy = ty0() + 1;
        render();
      };
    if ($("pyr-sset"))
      $("pyr-sset").onclick = async () => {
        await saveCfg({
          freq: $("pyr-freq").value,
          empRef: $("pyr-eref").value.trim(),
          aoRef: $("pyr-aoref").value.trim(),
          noSlips: !$("pyr-slips").checked,
          penHow: $("pyr-penh").value,
          spSmall: $("pyr-spsm").value,
        });
        draft = null;
        toast("Saved");
        render();
      };
  }
  /* ---------- PDFs ---------- */
  async function pdfStart() {
    await loadJsPdf();
    const { jsPDF } = window.jspdf;
    return new jsPDF({ unit: "mm", format: "a4" });
  }
  async function head(doc, title, sub) {
    const brand = BRGB(),
      co = coData();
    const pics = await lhPics();
    if (pics) lhPutTop(doc, pics, 44);
    else {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(...brand);
      doc.text(co.name || "", 18, 22);
      doc.setDrawColor(...brand);
      doc.setLineWidth(0.7);
      doc.line(3, 46, 207, 46);
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...brand);
    doc.text(title, 20, 57);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(sub, 20, 63);
  }
  /* gap: closer together on a payslip with a lot on it, so it stays on one page */
  function rows(doc, y, title, L, gap = 6.4) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(20, 20, 20);
    doc.text(title, 20, y);
    y += 6;
    L.forEach(([a, b, bold]) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(10);
      doc.text(String(a), 22, y);
      doc.text(String(b), 188, y, { align: "right" });
      doc.setDrawColor(225, 225, 225);
      doc.setLineWidth(0.2);
      doc.line(20, y + 2, 190, y + 2);
      y += gap;
    });
    return y + (gap < 6 ? 3 : 5);
  }
  async function payslip(doc, r, l) {
    const per = `${r.freq === "monthly" ? "Month" : "Week"} ${r.n} · tax year ${tyLab(r.taxYear)}`;
    await head(
      doc,
      "Payslip – " + l.name,
      `${per} · ${ukDate(r.workFrom || r.from)} to ${ukDate(r.workTo || r.to)} · paid ${ukDate(r.payDate)}`,
    );
    const y0 = ytdOf(l.id, r.taxYear, r.preview ? r.from : iso(addDays(parse(r.from), 1)));
    if (r.preview) {
      Object.keys(y0).forEach((k) => (y0[k] = r2(y0[k] + (+l[k] || 0))));
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(190, 60, 20);
      doc.text("PREVIEW – not finished", 190, 57, { align: "right" });
    }
    const offs = l.offs || [],
      exps = l.exps || [];
    const many = (l.pays || []).length + offs.length + exps.length;
    const gap = many > 14 ? 4.6 : many > 6 ? 5.3 : 6.4;
    let y = 72;
    y = rows(
      doc,
      y,
      "Their details",
      [
        ["Employee", l.name],
        ["NI number", l.ni || "—"],
        ["Tax code", l.code + (l.w1 ? " (week 1/month 1)" : "")],
        ["NI letter", l.letter],
        ...(l.payId ? [["Payroll ID", l.payId]] : []),
        ...(cfg().empRef ? [["Employer PAYE reference", cfg().empRef]] : []),
      ],
      gap,
    );
    y = rows(
      doc,
      y,
      "Pay",
      [
        ...(l.pays
          ? l.pays.map(([a, b]) => [a, PLN.signed(b)])
          : l.hours
            ? [[`Basic: ${l.hours} hours at ${gbp(l.rate)}`, gbp(l.basic)]]
            : [["Basic pay", gbp(l.basic)]]),
        ...(l.extra && !l.pays ? [["Overtime / bonus", gbp(l.extra)]] : []),
        ["Gross pay", gbp(l.gross), true],
      ],
      gap,
    );
    y = rows(
      doc,
      y,
      exps.length ? "Taken off and paid back" : "Taken off",
      [
        ["Income tax", PLN.signed(l.tax)],
        [
          l.dir ? "National Insurance (director – over the year)" : "National Insurance",
          PLN.signed(l.eeNI),
        ],
        ...(l.eePen ? [["Pension", gbp(l.eePen)]] : []),
        ...offs.map(([a, b]) => [a, gbp(b)]),
        ...exps.map(([a, b]) => ["Added: " + a, gbp(b)]),
        ["Take-home pay", gbp(l.net), true],
      ],
      gap,
    );
    y = rows(
      doc,
      y,
      "This tax year so far",
      [
        ["Gross pay", gbp(y0.gross)],
        ["Income tax", gbp(y0.tax)],
        ["National Insurance", gbp(y0.eeNI)],
        ["Pension (yours / ours)", `${gbp(y0.eePen)} / ${gbp(y0.erPen)}`],
      ],
      gap,
    );
    doc.setFontSize(8.5);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Your employer's pension this period: ${gbp(l.erPen)}. Employer's NI (paid by us, not taken from you): ${PLN.signed(l.erNI)}.`,
      105,
      284,
      { align: "center" },
    );
  }
  /* several payslips as one PDF, a page each */
  async function slipsBlob(pairs) {
    const doc = await pdfStart();
    for (let i = 0; i < pairs.length; i++) {
      if (i) doc.addPage();
      await payslip(doc, pairs[i][0], pairs[i][1]);
    }
    return doc.output("blob");
  }
  async function pdfSave(pairs, filename) {
    toast("Making the PDF…");
    try {
      await S.dl.save({ filename, data: await slipsBlob(pairs) });
    } catch (e) {
      toast("Couldn't make the PDF. Check your connection.");
    }
  }
  /* one payslip as a file, for the person's documents (people/payslips.js) */
  async function slipBlob(r, l) {
    const doc = await pdfStart();
    await payslip(doc, r, l);
    return doc.output("blob");
  }
  /* someone who's left: everything their P45 needs. HMRC only lets software print a P45 itself once the last report has gone
     to them from it, with their logo and layout, so this is the figures to type in, and says so. */
  async function leaverSave(id) {
    const p = pd(id);
    const ty = sdTaxYear(p.left);
    const L = runsIn(ty).flatMap((r) =>
      (r.lines || []).filter((l) => l.id === id).map((l) => ({ r, l })),
    );
    if (!L.length)
      return toast(
        "No pay run finished for them in the tax year they left. Finish their last pay first.",
      );
    if (draftDue(id))
      toast("Their last pay run isn't finished yet, so these aren't the final figures.");
    else toast("Making the figures…");
    try {
      const doc = await pdfStart();
      const { r, l } = L[L.length - 1];
      const d = det(id);
      const all = ytdOf(id, ty, "", true),
        us = ytdOf(id, ty);
      await head(
        doc,
        "Figures for " + nameOf(id) + "'s P45",
        "This is not a P45. Type these into HMRC's free Basic PAYE Tools, or give them to your accountant.",
      );
      let y = 72;
      y = rows(
        doc,
        y,
        "Them",
        [
          ["Name", d.fullName || nameOf(id)],
          ["National Insurance number", d.ni || "— not given"],
          ["Date of birth", d.dob ? ukDate(d.dob) : "— not given"],
          [
            "Address",
            [d.address, d.postcode]
              .filter(Boolean)
              .join(", ")
              .replace(/\s*\n\s*/g, ", ") || "— not given",
          ],
          ...(p.payId ? [["Payroll number", p.payId]] : []),
          ["Leaving date", ukDate(p.left)],
        ],
        5.6,
      );
      y = rows(
        doc,
        y,
        "Tax",
        [
          ["Tax code at leaving", l.code],
          ["Week 1 / month 1", l.w1 ? "Yes" : "No"],
          ["Student loan deductions to continue", p.sl || p.pgl ? "Yes" : "No"],
          ...(l.w1
            ? [["Total pay and tax to date", "Leave blank (week 1 / month 1)"]]
            : [
                [r.freq === "monthly" ? "Month number" : "Week number", String(r.n)],
                ["Total pay to date", gbp(all.txb)],
                ["Total tax to date", gbp(all.tax)],
              ]),
        ],
        5.6,
      );
      y = rows(
        doc,
        y,
        "This job",
        [
          ["Pay in this job", gbp(us.txb)],
          ["Tax in this job", gbp(us.tax)],
        ],
        5.6,
      );
      y = rows(
        doc,
        y,
        "Employer",
        [
          ["Name", coData().name || ""],
          ["Employer PAYE reference", cfg().empRef || "— put it in Payroll › Settings"],
        ],
        5.6,
      );
      if (draftDue(id)) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(190, 60, 20);
        doc.text("Their last pay run isn't finished, so these figures will change.", 20, y + 2);
      }
      await S.dl.save({
        filename: `P45 figures ${nameOf(id)}.pdf`,
        data: doc.output("blob"),
      });
    } catch (e) {
      toast("Couldn't make them. Check your connection.");
    }
  }
  /* their last pay is still to be run: no finished pay run reaches their last day */
  const draftDue = (id) =>
    !runs().some(
      (r) => (r.workTo || r.to) >= pd(id).left && (r.lines || []).some((l) => l.id === id),
    );
  async function p60Save(id, ty) {
    toast("Making the P60…");
    try {
      const doc = await pdfStart();
      const y0 = ytdOf(id, ty);
      const L = runsIn(ty).flatMap((r) => (r.lines || []).filter((l) => l.id === id));
      const last = L[L.length - 1] || {};
      await head(
        doc,
        "P60 End of year certificate",
        `Tax year to 5 April ${ty + 1} · keep this – you'll need it if you fill in a tax return`,
      );
      let y = 72;
      y = rows(doc, y, "Employee", [
        ["Name", nameOf(id)],
        ["NI number", det(id).ni || "—"],
        ["Final tax code", (last.code || "") + (last.w1 ? " (week 1/month 1)" : "")],
        ...(pd(id).payId ? [["Payroll ID", pd(id).payId]] : []),
      ]);
      y = rows(doc, y, "Pay and income tax", [
        ["Pay in this employment", gbp(y0.txb)],
        ["Tax deducted in this employment", gbp(y0.tax)],
        ["Total for the year (this employment)", gbp(y0.txb), true],
      ]);
      y = rows(doc, y, "National Insurance", [
        ["NI letter", last.letter || "A"],
        ["Employee's contributions", gbp(y0.eeNI)],
      ]);
      if (y0.slo || y0.pgl)
        y = rows(doc, y, "Student loans", [
          ...(y0.slo ? [["Student loan deductions", gbp(y0.slo)]] : []),
          ...(y0.pgl ? [["Postgraduate loan deductions", gbp(y0.pgl)]] : []),
        ]);
      y = rows(doc, y, "Employer", [
        ["Name", coData().name || ""],
        ...(cfg().empRef ? [["Employer PAYE reference", cfg().empRef]] : []),
      ]);
      doc.setFontSize(8.5);
      doc.setTextColor(120, 120, 120);
      doc.text(
        "Made from SiteHQ's payroll records. The figures are those reported to HMRC for the year.",
        105,
        284,
        { align: "center" },
      );
      await S.dl.save({
        filename: `P60 ${nameOf(id)} ${tyLab(ty).replace("/", "-")}.pdf`,
        data: doc.output("blob"),
      });
    } catch (e) {
      toast("Couldn't make the P60. Check your connection.");
    }
  }
  /* the pay run coming up, worked out but not saved */
  const next = () => (anyOn() ? newDraft(nextPeriod()) : null);
  return {
    view,
    next,
    runsIn,
    EA_YEAR,
    eaOf,
    saveEa,
    spBack,
    calc,
    slipBlob,
    slipsBlob,
    edit,
    periodOf,
    keyOf,
    pd,
    rateOf,
    openEmp,
    code,
    period,
    startOf,
    startN,
    startOdd,
    ytdOf,
    taxMonths,
  };
})();
