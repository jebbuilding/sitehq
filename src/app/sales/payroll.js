/* ================= PAYROLL: pay employees each week or month – tax, NI and pension worked out, payslips, P60s, what's owed to HMRC ================= */
import { $, addDays, esc, gbp, iso, parse, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { csvSave } from "../files/files.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { WC_RATES } from "../people/wage-calc.js";
import { BRGB } from "../photos/photos.js";
import { ukDate } from "../safety/rams-maker.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { lhPics, lhPutTop } from "./letterhead-setup.js";
import { sdTaxYear } from "./sales-calc.js";
import { SMO } from "./staff-month.js";
import { empTypeOf } from "../sites/job-details.js";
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
      .replace(/^[SC](?=\d|BR|D|K|NT|0T)/, "");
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
  /* tax on taxable pay t over n of P periods, by the bands */
  function bandTax(t, n, P) {
    const r = R();
    if (t <= 0) return 0;
    const b1 = (r.band * n) / P,
      b2 = ((r.higher - r.pa) * n) / P;
    return (
      Math.min(t, b1) * r.basic +
      Math.max(0, Math.min(t, b2) - b1) * r.higherRate +
      Math.max(0, t - b2) * r.addl
    );
  }
  /* one person's pay for a period: gross plus what came before this tax year (ytd) → every figure */
  function calc(id, gross, n, f, ytd) {
    const p = pd(id),
      r = R(),
      P = PER(f);
    gross = r2(gross);
    const c = code(p.taxCode) || code("1257L");
    const w1 = wk1Of(p.taxCode, p.wk1);
    let tax = 0;
    if (c.kind === "flat") tax = Math.floor(gross) * c.rate;
    else if (c.kind === "cum") {
      const N = w1 ? 1 : n;
      const payTo = w1 ? gross : r2(ytd.gross + gross);
      const free = (c.allow * N) / P;
      const taxable = Math.floor(payTo - free);
      const due = Math.floor(bandTax(taxable, N, P) * 100) / 100;
      tax = w1 ? due : due - ytd.tax;
      if (w1 && tax < 0) tax = 0;
      /* a K code never takes more than half the pay */
      if (c.k && tax > gross * 0.5) tax = gross * 0.5;
    }
    tax = r2(tax);
    /* NI for the pay period */
    const PT = Math.round(r.eePT / P),
      UEL = Math.round(r.eeUEL / P),
      ST = Math.round(r.erST / P);
    const L = p.letter || "A";
    let eeNI = 0,
      erNI = 0;
    if (L !== "X" && L !== "C")
      eeNI = Math.max(0, Math.min(gross, UEL) - PT) * r.eeNI + Math.max(0, gross - UEL) * r.eeNI2;
    if (L !== "X") {
      if (L === "M" || L === "H") erNI = Math.max(0, gross - UEL) * r.erNI;
      else erNI = Math.max(0, gross - ST) * r.erNI;
    }
    eeNI = r2(eeNI);
    erNI = r2(erNI);
    const eePen = r2((gross * (+p.eePen || 0)) / 100),
      erPen = r2((gross * (+p.erPen || 0)) / 100);
    const net = r2(gross - tax - eeNI - eePen);
    return { gross, tax, eeNI, erNI, eePen, erPen, net, code: p.taxCode, letter: L, w1 };
  }
  /* what's been paid so far this tax year, before a pay run */
  function ytdOf(id, ty, before) {
    const o = { gross: 0, tax: 0, eeNI: 0, erNI: 0, eePen: 0, erPen: 0, net: 0 };
    runsIn(ty)
      .filter((r) => !before || r.from < before)
      .forEach((r) =>
        (r.lines || [])
          .filter((l) => l.id === id)
          .forEach((l) => Object.keys(o).forEach((k) => (o[k] = r2(o[k] + (+l[k] || 0))))),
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
    return { hours: r2(hours + s.holHours), hol: s.holHours, rate };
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
  let draft = null;
  function newDraft() {
    const f = cfg().freq;
    const { ty, n } = S.f.pyrPick || nextPeriod();
    /* a pay day he picked stays when the hours are fetched again */
    const keep =
      draft && draft.payPicked && draft.freq === f && draft.ty === ty && draft.n === n
        ? draft.payDate
        : "";
    const per = period(ty, f, n);
    const w = workDates(per, f);
    const lines = staff()
      .filter((id) => pd(id).on)
      .map((id) => {
        const p = pd(id);
        const extra = SMO.adjFor(id, w.workFrom, w.workTo, f);
        if (p.basis === "salary")
          return { id, hours: "", rate: "", basic: r2((+p.salary || 0) / PER(f)), extra };
        const t = fromSheets(id, w);
        const rate = rateOf(id) || t.rate || 0;
        return { id, hours: t.hours, hol: t.hol, rate, basic: r2(t.hours * rate), extra };
      });
    draft = {
      ty,
      n,
      freq: f,
      ...per,
      ...w,
      payDate: keep || (f === "monthly" ? w.workTo : per.to),
      payPicked: !!keep,
      touched: false,
      lines,
    };
  }
  const draftCalc = (l) =>
    calc(
      l.id,
      (+l.basic || 0) + (+l.extra || 0),
      draft.n,
      draft.freq,
      ytdOf(l.id, draft.ty, draft.from),
    );
  const sum = (L, k) => r2(L.reduce((a, l) => a + (+l[k] || 0), 0));
  /* HMRC is paid by tax month (6th to 5th), by the 22nd of the next month */
  function taxMonths(ty) {
    const out = [];
    for (let m = 1; m <= 12; m++) {
      const per = period(ty, "monthly", m);
      const L = runsIn(ty)
        .filter((r) => r.payDate >= per.from && r.payDate <= per.to)
        .flatMap((r) => r.lines || []);
      const due = iso(new Date(ty, 3 + m, 22));
      out.push({
        m,
        ...per,
        due,
        tax: sum(L, "tax"),
        eeNI: sum(L, "eeNI"),
        erNI: sum(L, "erNI"),
        n: L.length,
        paid: (cfg().paid || {})[`${ty}-${m}`] || "",
      });
    }
    return out;
  }
  const money = (v) => gbp(v || 0);
  const tabsHtml = () => {
    const v = S.f.pyrv || "month";
    return `<div class="seg pyr-tabs" id="pyr-tabs" role="group" aria-label="Payroll">${[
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
      .filter((m) => m.n && !m.paid && m.to < today);
    return tm.length
      ? `<div class="notice warn pyr-owe"><b>To pay HMRC</b>${tm.map((m) => `<div>${esc(shortDay(m.from))} – ${esc(shortDay(m.to))}: <b>${money(m.tax + m.eeNI + m.erNI)}</b> by ${esc(shortDay(m.due))}${m.due < today ? ' <span class="tag bad">Overdue</span>' : ""}</div>`).join("")}<div class="who">Tick it paid in 🧾 HMRC and pension.</div></div>`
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
    if (!ids.length)
      return `<div class="nothing">No employees yet. Anyone set as Employed in People shows here.</div>`;
    return `<div class="who">Everyone employed. Tap one to set their pay, tax code, NI letter and pension, and switch them on to the payroll.</div><div class="pyr-emps">${ids
      .map((id) => {
        const p = pd(id);
        return `<button type="button" class="pyr-emp" data-id="${esc(id)}"><b>${esc(nameOf(id))}</b><span>${p.on ? `On the payroll · ${p.basis === "salary" ? money(p.salary) + " a year" : rateOf(id) ? money(rateOf(id)) + " an hour" : "no hourly rate yet"} · tax code ${esc(p.taxCode)}${wk1Of(p.taxCode, p.wk1) ? " (week 1/month 1)" : ""} · NI ${esc(p.letter)}` : "Not on the payroll"}</span>${p.on && !codeOk(p.taxCode) ? `<span class="tag bad">Tax code not understood</span>` : ""}${p.on && !det(id).ni ? `<span class="tag warn">No NI number</span>` : ""}</button>`;
      })
      .join("")}</div>`;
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
      <label for="pyr-pid">Payroll ID (optional)<input id="pyr-pid" value="${esc(p.payId)}"></label>
      <div class="who">NI number: ${d.ni ? esc(d.ni) : "<b>not given yet</b> – it's in their personal details"}. The tax code is on their P45, or the starter checklist, or HMRC's letter (P6/P9).</div>
      <label class="inl"><input type="checkbox" id="pyr-left"> They've left – take them off the payroll (their pay so far stays)</label>${formFoot(false)}`,
      async () => {
        const c = $("pyr-code").value.trim().toUpperCase();
        if ($("pyr-on").checked && !codeOk(c))
          return showErr(
            "That tax code isn't one SiteHQ understands – e.g. 1257L, BR, D0, 0T, K475, NT.",
          );
        const people = Object.assign({}, cfg().people);
        people[id] = Object.assign({}, p, {
          on: $("pyr-on").checked && !$("pyr-left").checked,
          basis: $("pyr-basis").value,
          salary: $("pyr-sal").value.replace(/[£,\s]/g, ""),
          taxCode: c || "1257L",
          wk1: $("pyr-wk1").checked,
          letter: $("pyr-letter").value,
          eePen: $("pyr-eep").value.trim(),
          erPen: $("pyr-erp").value.trim(),
          payId: $("pyr-pid").value.trim(),
          left: $("pyr-left").checked ? iso(new Date()) : p.left || "",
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
  }
  async function saveCfg(o) {
    const rec = Object.assign({ kind: "payroll" }, cfg(), o, { updated: Date.now() });
    S.payroll = rec;
    await S.db.doc("todos/payroll").set(rec);
  }
  /* ---------- pay employees ---------- */
  function runHtml() {
    if (!staff().some((id) => pd(id).on))
      return `<div class="notice">No one is on the payroll yet. Go to 👷 Employees and switch each employee on, with their tax code.</div>`;
    /* kept up to date with the timesheets until he changes a figure here himself */
    if (!draft || draft.freq !== cfg().freq || !draft.touched) newDraft();
    const per = period(draft.ty, draft.freq, draft.n);
    const done = runs().find(
      (r) => r.taxYear === draft.ty && r.freq === draft.freq && r.n === draft.n,
    );
    const C = draft.lines.map((l) => ({ l, c: draftCalc(l) }));
    return `${owedHtml()}<div class="pyr-per"><button type="button" class="pillbtn" id="pyr-prev" aria-label="Pay period before">◀</button><b>${draft.freq === "monthly" ? "Month" : "Week"} ${draft.n} · ${esc(tyLab(draft.ty))}</b><span class="who">${esc(shortDay(per.from))} – ${esc(shortDay(per.to))}</span><button type="button" class="pillbtn" id="pyr-next" aria-label="Pay period after">▶</button></div>
    ${
      done
        ? `<div class="notice ok">✓ This pay run is finished – the payslips are below.</div>${doneHtml(done)}`
        : `<label for="pyr-pdate" class="pyr-pdl">Pay day<input id="pyr-pdate" type="date" value="${esc(draft.payDate)}"></label>
    <div class="tablewrap"><table class="pyr-tbl"><thead><tr><th>Employee</th><th>Hours</th><th>Rate</th><th>Basic</th><th>Overtime / bonus</th><th>Gross</th><th>Tax</th><th>NI</th><th>Pension</th><th>Take-home</th><th>Your NI</th></tr></thead><tbody>${C.map(
      ({ l, c }, i) =>
        `<tr data-i="${i}"><td><b>${esc(nameOf(l.id))}</b><small>${esc(c.code)}${c.w1 ? " W1" : ""} · ${esc(c.letter)}${l.hol ? ` · ${l.hol} h holiday` : ""}</small></td><td><input class="pyr-h" inputmode="decimal" value="${esc(l.hours)}" aria-label="Hours for ${esc(nameOf(l.id))}"${pd(l.id).basis === "salary" ? " disabled" : ""}></td><td><input class="pyr-r" inputmode="decimal" value="${esc(l.rate)}" aria-label="Rate for ${esc(nameOf(l.id))}"${pd(l.id).basis === "salary" ? " disabled" : ""}></td><td><input class="pyr-b" inputmode="decimal" value="${esc(l.basic)}" aria-label="Basic pay for ${esc(nameOf(l.id))}"></td><td><input class="pyr-x" inputmode="decimal" value="${esc(l.extra || "")}" aria-label="Overtime or bonus for ${esc(nameOf(l.id))}"></td><td>${money(c.gross)}</td><td>${money(c.tax)}</td><td>${money(c.eeNI)}</td><td>${money(c.eePen)}</td><td><b>${money(c.net)}</b></td><td>${money(c.erNI)}</td></tr>`,
    ).join("")}</tbody><tfoot><tr><td>Total</td><td></td><td></td><td></td><td></td><td>${money(
      sum(
        C.map((x) => x.c),
        "gross",
      ),
    )}</td><td>${money(
      sum(
        C.map((x) => x.c),
        "tax",
      ),
    )}</td><td>${money(
      sum(
        C.map((x) => x.c),
        "eeNI",
      ),
    )}</td><td>${money(
      sum(
        C.map((x) => x.c),
        "eePen",
      ),
    )}</td><td><b>${money(
      sum(
        C.map((x) => x.c),
        "net",
      ),
    )}</b></td><td>${money(
      sum(
        C.map((x) => x.c),
        "erNI",
      ),
    )}</td></tr></tfoot></table></div>
    <div class="who">${draft.freq === "weekly" ? "Hours come from the timesheets for the week" : "Hours come from the timesheets for the calendar month"} (${esc(shortDay(draft.workFrom))} – ${esc(shortDay(draft.workTo))}), with paid holidays and the extras from 📅 Staff month. They keep themselves up to date${draft.touched ? " – but <b>you've changed a figure here</b>, so press Fetch the hours again to go back to the timesheets" : "; change any figure"}. Tax is worked out through the tax year from each person's tax code.</div>
    <div class="actions"><button type="button" class="btn primary" id="pyr-fin">✅ Finish the pay run and make the payslips</button><button type="button" class="btn" id="pyr-reload">↻ Fetch the hours again</button></div>`
    }${pastHtml()}`;
  }
  function doneHtml(r) {
    return `<div class="pyr-slips">${(r.lines || [])
      .map(
        (l) =>
          `<div class="pyr-slip"><b>${esc(l.name)}</b><span>${money(l.gross)} gross · ${money(l.net)} take-home</span><button type="button" class="pillbtn pyr-ps" data-r="${esc(r.id)}" data-id="${esc(l.id)}">📄 Payslip</button></div>`,
      )
      .join(
        "",
      )}</div><div class="actions"><button type="button" class="btn pyr-psall" data-r="${esc(r.id)}">📄 All the payslips</button><button type="button" class="linkdanger pyr-undo" data-r="${esc(r.id)}">Undo this pay run</button></div>`;
  }
  /* ---------- taxes and filings ---------- */
  function hmrcHtml() {
    const ty = S.f.pyrTy || sdTaxYear(iso(new Date()));
    const M = taxMonths(ty);
    const today = iso(new Date());
    const T = (k) => money(sum(M, k));
    const R1 = runsIn(ty).slice().reverse();
    return `<div class="pyr-per"><button type="button" class="pillbtn" id="pyr-typ" aria-label="Tax year before">◀</button><b>Tax year ${esc(tyLab(ty))}</b><button type="button" class="pillbtn" id="pyr-tyn" aria-label="Tax year after">▶</button></div>
    <div class="flabel">What to pay HMRC each month</div><div class="who">Pay by the 22nd (online). Your employer PAYE reference${cfg().aoRef ? " – use your Accounts Office reference " + esc(cfg().aoRef) + " as the payment reference" : ""}. If you claim the Employment Allowance, take it off your NI here until it's used up.</div>
    <div class="tablewrap"><table class="pyr-tbl"><thead><tr><th>Tax month</th><th>Tax</th><th>Their NI</th><th>Your NI</th><th>To pay</th><th>Due</th><th>Paid</th></tr></thead><tbody>${M.map(
      (m) =>
        `<tr${m.n ? "" : ' class="pyr-nil"'}><td>${m.m}. ${esc(shortDay(m.from))} – ${esc(shortDay(m.to))}</td><td>${money(m.tax)}</td><td>${money(m.eeNI)}</td><td>${money(m.erNI)}</td><td><b>${money(m.tax + m.eeNI + m.erNI)}</b></td><td>${esc(shortDay(m.due))}${m.n && !m.paid && m.due < today ? ' <span class="tag bad">Overdue</span>' : ""}</td><td>${m.n ? `<button type="button" class="pillbtn pyr-paid" data-k="${ty}-${m.m}" aria-pressed="${!!m.paid}">${m.paid ? "✓ " + esc(shortDay(m.paid)) : "Paid?"}</button>` : ""}</td></tr>`,
    ).join(
      "",
    )}</tbody><tfoot><tr><td>Year</td><td>${T("tax")}</td><td>${T("eeNI")}</td><td>${T("erNI")}</td><td><b>${money(sum(M, "tax") + sum(M, "eeNI") + sum(M, "erNI"))}</b></td><td></td><td></td></tr></tfoot></table></div>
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
      <div class="who">The tax and NI rates are the wage calculator's (2026/27).</div>
      <div class="actions"><button type="button" class="btn primary" id="pyr-sset">Save</button></div></div></div>`;
  }
  function view(tabs) {
    const v = S.f.pyrv || "month";
    const body =
      v === "month"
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
    m.querySelectorAll(".pyr-emp").forEach((b) => (b.onclick = () => openEmp(b.dataset.id)));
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
    if ($("pyr-reload"))
      $("pyr-reload").onclick = () => {
        draft = null;
        render();
      };
    if ($("pyr-pdate"))
      $("pyr-pdate").onchange = (e) => {
        draft.payPicked = !!e.target.value;
        if (e.target.value) draft.payDate = e.target.value;
        else render();
      };
    m.querySelectorAll(".pyr-tbl tbody tr[data-i]").forEach((tr) => {
      const l = draft && draft.lines[+tr.dataset.i];
      if (!l) return;
      const num = (sel) => +String(tr.querySelector(sel).value).replace(/[£,\s]/g, "") || 0;
      tr.querySelectorAll("input").forEach(
        (inp) =>
          (inp.onchange = () => {
            draft.touched = true;
            if (inp.classList.contains("pyr-h") || inp.classList.contains("pyr-r")) {
              l.hours = num(".pyr-h");
              l.rate = num(".pyr-r");
              l.basic = r2(l.hours * l.rate);
            } else {
              l.basic = num(".pyr-b");
              l.extra = num(".pyr-x");
            }
            render();
          }),
      );
    });
    if ($("pyr-fin"))
      $("pyr-fin").onclick = async (e) => {
        e.target.disabled = true;
        const lines = draft.lines
          .map((l) =>
            Object.assign(
              {
                id: l.id,
                name: nameOf(l.id),
                hours: l.hours,
                rate: l.rate,
                basic: +l.basic || 0,
                extra: +l.extra || 0,
                ni: det(l.id).ni || "",
                payId: pd(l.id).payId || "",
              },
              draftCalc(l),
            ),
          )
          .filter((l) => l.gross > 0);
        if (!lines.length) {
          e.target.disabled = false;
          return toast("No one has any pay in this period.");
        }
        const id = `payrun-${draft.ty}-${draft.freq === "monthly" ? "m" : "w"}${String(draft.n).padStart(2, "0")}`;
        const rec = {
          kind: "payrun",
          taxYear: draft.ty,
          freq: draft.freq,
          n: draft.n,
          from: draft.from,
          to: draft.to,
          workFrom: draft.workFrom,
          workTo: draft.workTo,
          payDate: draft.payDate,
          lines,
          at: Date.now(),
        };
        try {
          await S.db.doc("todos/" + id).set(rec);
          S.payRuns = (S.payRuns || [])
            .filter((r) => r.id !== id)
            .concat([Object.assign({ id }, rec)]);
          /* stay on it, so the payslips show */
          S.f.pyrPick = { ty: draft.ty, n: draft.n };
          toast("Pay run finished – the payslips are ready");
          render();
        } catch (err) {
          e.target.disabled = false;
          toast("Couldn't save. Check your connection.");
        }
      };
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
    m.querySelectorAll(".pyr-psall").forEach(
      (b) =>
        (b.onclick = () => {
          const r = runById(b.dataset.r);
          if (r)
            pdfSave(
              r.lines.map((l) => [r, l]),
              `Payslips ${r.freq === "monthly" ? "month" : "week"} ${r.n} ${tyLab(r.taxYear).replace("/", "-")}.pdf`,
            );
        }),
    );
    m.querySelectorAll(".pyr-undo").forEach(
      (b) =>
        (b.onclick = async () => {
          if (b.dataset.sure !== "1") {
            b.dataset.sure = "1";
            b.textContent = "Tap again to undo it (it goes to Deleted items)";
            return;
          }
          const r = runById(b.dataset.r);
          const later = runs().some((x) => x.freq === r.freq && x.from > r.from);
          if (later) return toast("Undo the later pay runs first – their tax depends on this one.");
          await S.db.doc("todos/" + r.id).delete();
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
                  l.hours,
                  l.gross.toFixed(2),
                  l.tax.toFixed(2),
                  l.eeNI.toFixed(2),
                  l.erNI.toFixed(2),
                  y.gross.toFixed(2),
                  y.tax.toFixed(2),
                  l.eePen.toFixed(2),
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
  function rows(doc, y, title, L) {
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
      y += 6.4;
    });
    return y + 5;
  }
  async function payslip(doc, r, l) {
    const per = `${r.freq === "monthly" ? "Month" : "Week"} ${r.n} · tax year ${tyLab(r.taxYear)}`;
    await head(
      doc,
      "Payslip – " + l.name,
      `${per} · ${ukDate(r.from)} to ${ukDate(r.to)} · paid ${ukDate(r.payDate)}`,
    );
    const y0 = ytdOf(l.id, r.taxYear, iso(addDays(parse(r.from), 1)));
    let y = 72;
    y = rows(doc, y, "Their details", [
      ["Employee", l.name],
      ["NI number", l.ni || "—"],
      ["Tax code", l.code + (l.w1 ? " (week 1/month 1)" : "")],
      ["NI letter", l.letter],
      ...(l.payId ? [["Payroll ID", l.payId]] : []),
      ...(cfg().empRef ? [["Employer PAYE reference", cfg().empRef]] : []),
    ]);
    y = rows(doc, y, "Pay", [
      ...(l.hours
        ? [[`Basic: ${l.hours} hours at ${gbp(l.rate)}`, gbp(l.basic)]]
        : [["Basic pay", gbp(l.basic)]]),
      ...(l.extra ? [["Overtime / bonus", gbp(l.extra)]] : []),
      ["Gross pay", gbp(l.gross), true],
    ]);
    y = rows(doc, y, "Taken off", [
      ["Income tax", gbp(l.tax)],
      ["National Insurance", gbp(l.eeNI)],
      ...(l.eePen ? [["Pension", gbp(l.eePen)]] : []),
      ["Take-home pay", gbp(l.net), true],
    ]);
    y = rows(doc, y, "This tax year so far", [
      ["Gross pay", gbp(y0.gross)],
      ["Income tax", gbp(y0.tax)],
      ["National Insurance", gbp(y0.eeNI)],
      ["Pension (yours / ours)", `${gbp(y0.eePen)} / ${gbp(y0.erPen)}`],
    ]);
    doc.setFontSize(8.5);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Your employer's pension this period: ${gbp(l.erPen)}. Employer's NI (paid by us, not taken from you): ${gbp(l.erNI)}.`,
      105,
      284,
      { align: "center" },
    );
  }
  async function pdfSave(pairs, filename) {
    toast("Making the PDF…");
    try {
      const doc = await pdfStart();
      for (let i = 0; i < pairs.length; i++) {
        if (i) doc.addPage();
        await payslip(doc, pairs[i][0], pairs[i][1]);
      }
      await S.dl.save({ filename, data: doc.output("blob") });
    } catch (e) {
      toast("Couldn't make the PDF. Check your connection.");
    }
  }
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
        ["Pay in this employment", gbp(y0.gross)],
        ["Tax deducted in this employment", gbp(y0.tax)],
        ["Total for the year (this employment)", gbp(y0.gross), true],
      ]);
      y = rows(doc, y, "National Insurance", [
        ["NI letter", last.letter || "A"],
        ["Employee's contributions", gbp(y0.eeNI)],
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
  return { view, calc, pd, rateOf, openEmp, code, period, ytdOf, taxMonths };
})();
