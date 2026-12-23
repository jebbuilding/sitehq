/* ================= PAY LINES: everything on someone's pay for a pay run – hours, overtime, holiday, sick pay, leave, bonuses, money off ================= */
import { $, esc, gbp, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, sheetEnterNext, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { nameOf } from "../owner/owner.js";
import { dayFor, wdWeekHrs } from "../timesheets/working-day.js";
export { PLN };
/* James, Dec 2026: "payroll needs hours as I can't input more than hours. I need to do sick pay, leave, things like that
   and anything else, and then makes their payslip and preview of it". ✎ on a person in Accounts › 👛 Payroll › Pay
   employees (or their 📅 Staff month) opens their pay: hours and holiday hours come from the timesheets unless typed over,
   and + Add puts in any of PLN.TYPES. The bottom line works itself out as he types; 👁 shows the real payslip before
   anything is finished. Kept as todos/payitems-{taxYear}-{w|m}{nn} (kind "payitems", key, payDate, people { uid:
   { hours, hol, bank (bank holiday hours), rate – only when typed over – and items [{ t, q, r, a, n }] } }), owner only; finishing the pay run
   freezes the figures in the run. */
const PLN = (() => {
  /* key: [what it's called, how it goes in (h hours × £, d days × £, a an amount), what it does (tax added before tax,
     less taken off before tax, exp added with no tax, off taken off after tax)] */
  const TYPES = {
    ot: ["Overtime", "h", "tax"],
    ssp: ["Statutory sick pay", "d", "tax"],
    sickco: ["Company sick pay", "h", "tax"],
    holx: ["Holiday not taken, paid out", "h", "tax"],
    ber: ["Bereavement leave pay", "h", "tax"],
    mat: ["Maternity pay", "a", "tax"],
    pat: ["Paternity pay", "a", "tax"],
    bonus: ["Bonus", "a", "tax"],
    pay: ["Other pay", "a", "tax"],
    unpaid: ["Unpaid time off", "h", "less"],
    exp: ["Expenses paid back (no tax)", "a", "exp"],
    slo: ["Student loan", "a", "off"],
    loan: ["Advance or loan paid back", "a", "off"],
    off: ["Other money off", "a", "off"],
  };
  const GROUPS = [
    ["Sick and leave", ["ssp", "sickco", "holx", "ber", "mat", "pat", "unpaid"]],
    ["Extra pay", ["ot", "bonus", "pay", "exp"]],
    ["Take off", ["slo", "loan", "off"]],
  ];
  /* GOV.UK, 6 April 2026 to 5 April 2027: the lower of this and 80% of their average weekly pay, from the first day off */
  const SSP_WEEK = 123.25;
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  const num = (t) => +String(t == null ? "" : t).replace(/[£,\s]/g, "");
  const rec = (key) => (S.payItems || []).find((x) => x.key === key) || null;
  const of = (id, key) => ((rec(key) || {}).people || {})[id] || {};
  const amt = (i) => (TYPES[i.t][1] === "a" ? r2(i.a) : r2((+i.q || 0) * (+i.r || 0)));
  const signed = (n) => (r2(n) < 0 ? "-" : "") + gbp(Math.abs(r2(n)));
  const known = (o) => (o.items || []).filter((i) => TYPES[i.t]);
  const name = (i) => {
    const m = TYPES[i.t][1];
    const n = i.t === "pay" || i.t === "off" ? i.n || TYPES[i.t][0] : TYPES[i.t][0];
    return m === "a"
      ? n
      : `${n}: ${+i.q} ${m === "h" ? "hour" : "day"}${+i.q === 1 ? "" : "s"} at ${gbp(+i.r)}`;
  };
  const total = (o, what) =>
    r2(
      known(o)
        .filter((i) => TYPES[i.t][2] === what)
        .reduce((a, i) => a + amt(i), 0),
    );
  /* extras before tax: what they add to the pay, less unpaid time */
  const extras = (o) => r2(total(o, "tax") - total(o, "less"));
  /* auto: { hours, hol, rate } from the timesheets, or { salary } for the period → the whole line, o over the top */
  function line(id, auto, o) {
    /* before 23 Dec 2026 bank holidays were in the holiday hours, so holiday typed over then had them in it */
    const old = o.hol != null && !o.bh;
    const pick = (k) =>
      o[k] != null && o[k] !== "" ? +o[k] : k === "bank" && old ? 0 : +auto[k] || 0;
    const sal = auto.salary != null;
    const rate = pick("rate");
    const hours = pick("hours"),
      hol = sal ? 0 : pick("hol"),
      bank = sal ? 0 : pick("bank");
    const basic = sal ? r2(auto.salary) : r2(hours * rate);
    const holPay = r2(hol * rate),
      bankPay = r2(bank * rate);
    const L = known(o).filter((i) => amt(i));
    const by = (w) => L.filter((i) => TYPES[i.t][2] === w).map((i) => [name(i), amt(i)]);
    const pays = [
      ...(sal
        ? [["Salary", basic]]
        : basic
          ? [[`Basic: ${r2(hours)} hours at ${gbp(rate)}`, basic]]
          : []),
      ...(holPay ? [[`Holiday pay: ${r2(hol)} hours at ${gbp(rate)}`, holPay]] : []),
      ...(bankPay ? [[`Bank holiday pay: ${r2(bank)} hours at ${gbp(rate)}`, bankPay]] : []),
      ...by("tax"),
      ...by("less").map(([a, b]) => [a, -b]),
    ];
    const sum = (k) => r2(L.filter((i) => i.t === k).reduce((a, i) => a + amt(i), 0));
    return {
      id,
      hours: sal ? "" : r2(hours),
      hol: r2(hol),
      bank: r2(bank),
      rate: sal ? "" : rate,
      basic,
      extra: r2(holPay + bankPay + extras(o)),
      core: r2(basic + holPay + bankPay),
      pays,
      exps: by("exp"),
      offs: by("off"),
      smp: sum("mat"),
      spp: sum("pat"),
      slo: sum("slo"),
      pre: Math.max(0, r2(basic + holPay + bankPay + extras(o))),
    };
  }
  /* put the tax on: c is PYR.calc's answer for the pay before tax */
  function finish(l, c) {
    const t = (L) => L.reduce((a, x) => a + x[1], 0);
    /* the student loan works itself out unless one's typed in */
    const auto = l.slo || !c.autoSl ? 0 : c.autoSl,
      pgl = l.slo ? 0 : c.autoPgl || 0;
    const offs = [
      ...(auto ? [[`Student loan (${c.slName})`, auto]] : []),
      ...(pgl ? [["Postgraduate loan", pgl]] : []),
      ...l.offs,
    ];
    return Object.assign({}, l, c, {
      offs,
      slo: l.slo || auto,
      pgl,
      net: r2(c.net + t(l.exps) - t(offs)),
    });
  }
  async function save(key, change) {
    const cur = rec(key) || { people: {} };
    const d = Object.assign({ kind: "payitems", key, payDate: "" }, cur, change, {
      updated: Date.now(),
    });
    delete d.id;
    await S.db.doc("todos/payitems-" + key).set(d);
    S.payItems = (S.payItems || [])
      .filter((x) => x.key !== key)
      .concat([Object.assign({ id: "payitems-" + key }, d)]);
  }
  /* c: { id, key, title, auto, sick (days off sick in it), work(line) → the finished line, preview(line), after() } */
  function form(c) {
    const o = of(c.id, c.key);
    const sal = c.auto.salary != null;
    const items = known(o).map((i) => Object.assign({}, i));
    const D = dayFor(c.id);
    const rate = () =>
      $("pln-rate") && $("pln-rate").value ? num($("pln-rate").value) : +c.auto.rate || 0;
    /* a day's statutory sick pay: a week's over the days they work */
    const sspDay = () => {
      const week = sal ? (c.yearly || 0) / 52 : wdWeekHrs(c.id) * rate();
      return Math.round((Math.min(SSP_WEEK, week * 0.8) / (D.days.length || 5)) * 10000) / 10000;
    };
    const fresh = (t) =>
      t === "ssp"
        ? { t, q: c.sick || "", r: sspDay() || "" }
        : TYPES[t][1] === "h"
          ? { t, q: "", r: r2(rate() * (t === "ot" ? 1.5 : 1)) || "" }
          : { t, a: "" };
    const v = (x) => esc(x == null ? "" : x);
    openSheet(
      `<h3 id="sheettitle">💷 ${esc(nameOf(c.id))} – ${esc(c.title)}</h3>
      ${
        sal
          ? `<div class="who">On a salary: ${gbp(c.auto.salary)} for this pay run.</div>`
          : `<div class="grid2"><label for="pln-hours">Hours worked<input id="pln-hours" inputmode="decimal" placeholder="${v(r2(c.auto.hours))}" value="${v(o.hours)}"></label><label for="pln-hol">Holiday hours<input id="pln-hol" inputmode="decimal" placeholder="${v(r2(c.auto.hol))}" value="${v(o.hol)}"></label><label for="pln-bank">Bank holiday hours<input id="pln-bank" inputmode="decimal" placeholder="${v(r2(o.hol != null && !o.bh ? 0 : c.auto.bank))}" value="${v(o.bank)}"></label><label for="pln-rate">£ an hour<input id="pln-rate" inputmode="decimal" placeholder="${v(c.auto.rate || 0)}" value="${v(o.rate)}"></label></div>
      <div class="who">The grey figures come from the timesheets, holidays and bank holidays. Type over one to change it just for this pay; clear it to go back.</div>`
      }
      <div id="pln-list"></div>
      ${GROUPS.map(([g, L]) => `<div class="flabel">+ ${g}</div><div class="pln-adds">${L.map((t) => `<button type="button" class="pillbtn pln-add" data-t="${t}">${esc(TYPES[t][0])}</button>`).join("")}</div>`).join("")}
      <div class="card pln-sum"><div class="cardbody" id="pln-sum" aria-live="polite"></div></div>
      <div class="actions"><button type="button" class="btn" id="pln-look">👁 Save and preview the payslip</button></div>
      ${formFoot(false, "Save")}`,
      () => done(false),
      null,
    );
    const read = () => {
      const x = { items: items.map((i) => Object.assign({}, i)) };
      if (!(o.hol != null && !o.bh && $("pln-hol") && num($("pln-hol").value) === +o.hol)) x.bh = 1;
      if (!sal)
        ["hours", "hol", "bank", "rate"].forEach((k) => {
          const t = $("pln-" + k).value.trim();
          if (t) x[k] = num(t);
        });
      return x;
    };
    const wrong = (x) => {
      if (["hours", "hol", "bank", "rate"].some((k) => x[k] != null && !(x[k] >= 0)))
        return "Hours and the rate need to be numbers.";
      for (const i of x.items) {
        const n = TYPES[i.t][0];
        if (TYPES[i.t][1] === "a" ? !(+i.a > 0) : !(+i.q > 0 && +i.r > 0))
          return `Fill in ${n}, or take it off with ✕.`;
      }
      const l = line(c.id, c.auto, x);
      if (l.basic + l.extra < 0) return "More is taken off than they've earned.";
      if (c.work(l).net < 0) return "More is taken off than their take-home pay.";
      return "";
    };
    const done = async (look) => {
      const x = read();
      const bad = wrong(x);
      if (bad) return showErr(bad);
      try {
        await save(c.key, {
          people: Object.assign({}, (rec(c.key) || {}).people, { [c.id]: x }),
        });
      } catch (e) {
        return showErr("Couldn't save. Check your connection.");
      }
      closeForm();
      c.after();
      if (look) c.preview(c.work(line(c.id, c.auto, x)));
      else toast("Saved");
    };
    const sum = () => {
      const x = read();
      const l = c.work(line(c.id, c.auto, x));
      const row = (a, b, k) =>
        `<div class="drow"><span>${k ? `<b>${esc(a)}</b>` : esc(a)}</span><b>${signed(b)}</b></div>`;
      $("pln-sum").innerHTML =
        l.pays.map(([a, b]) => row(a, b)).join("") +
        row("Pay before tax", l.gross, 1) +
        row("Tax", -l.tax) +
        row("National Insurance", -l.eeNI) +
        (l.eePen ? row("Pension", -l.eePen) : "") +
        l.exps.map(([a, b]) => row(a, b)).join("") +
        l.offs.map(([a, b]) => row(a, -b)).join("") +
        row("Take-home pay", l.net, 1);
    };
    const list = () => {
      $("pln-list").innerHTML = items
        .map((i, n) => {
          const [lab, m] = TYPES[i.t];
          const f = (k, l) =>
            `<label>${l}<input class="pln-i" data-n="${n}" data-k="${k}" inputmode="decimal" value="${v(i[k])}"></label>`;
          return `<div class="pln-row"><div class="pln-rh"><b>${esc(lab)}</b><button type="button" class="iconbtn pln-x" data-n="${n}" aria-label="Take off ${esc(lab)}">✕</button></div>
          <div class="grid2">${m === "a" ? f("a", "Amount £") : f("q", m === "h" ? "Hours" : "Days") + f("r", m === "h" ? "£ an hour" : "£ a day")}${i.t === "pay" || i.t === "off" ? `<label>What to call it on the payslip<input class="pln-i" data-n="${n}" data-k="n" maxlength="50" value="${v(i.n)}"></label>` : ""}</div>
          ${i.t === "ssp" ? `<div class="who">Worked out from a week's £${SSP_WEEK.toFixed(2)} (2026/27), or 80% of their usual week if that's less, over the ${D.days.length} days they work. Due from the first day off. Check it if their pay goes up and down.</div>` : ""}${i.t === "mat" || i.t === "pat" ? "<div class=\"who\">Put in the statutory amount from GOV.UK's calculator. It's claimed back from HMRC for you in 🧾 HMRC and pension, so put anything extra you pay on top in Other pay.</div>" : ""}${i.t === "slo" ? '<div class="who">This replaces the one worked out from their plan (👷 Employees). It\'s paid to HMRC with the tax.</div>' : ""}</div>`;
        })
        .join("");
      $("pln-list")
        .querySelectorAll(".pln-i")
        .forEach(
          (x) =>
            (x.oninput = () => {
              const k = x.dataset.k;
              items[+x.dataset.n][k] = k === "n" ? x.value.trim() : x.value ? num(x.value) : "";
              sum();
            }),
        );
      $("pln-list")
        .querySelectorAll(".pln-x")
        .forEach(
          (x) =>
            (x.onclick = () => {
              items.splice(+x.dataset.n, 1);
              list();
            }),
        );
      sum();
    };
    document.querySelectorAll("#form .pln-add").forEach(
      (b) =>
        (b.onclick = () => {
          items.push(fresh(b.dataset.t));
          list();
          const L = $("pln-list").querySelectorAll(".pln-row");
          const el = L[L.length - 1];
          el.scrollIntoView({ block: "center" });
          const inp = [...el.querySelectorAll("input")].find((x) => !x.value);
          if (inp) inp.focus();
        }),
    );
    ["hours", "hol", "bank", "rate"].forEach((k) => $("pln-" + k) && ($("pln-" + k).oninput = sum));
    $("pln-look").onclick = () => done(true);
    list();
    sheetEnterNext();
  }
  const hasSick = (o) => known(o).some((i) => i.t === "ssp" || i.t === "sickco");
  return { of, rec, signed, line, finish, extras, save, form, hasSick };
})();
