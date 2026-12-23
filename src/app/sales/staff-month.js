/* ================= STAFF MONTH: each employee's month added up – days, hours, holiday, sick and pay – to check, add days to and send to the pay run ================= */
import { bossName } from "../core/company-names.js";
import { lastOf } from "../core/fields.js";
import { $, addDays, calcHours, esc, gbp, hrs, iso, parse, store, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { csvSave } from "../files/files.js";
import { newId } from "../files/outbox.js";
import { nameOf, sheetOf } from "../owner/owner.js";
import { hpEdit } from "../planner/holiday-person.js";
import { holBankIs, holPlanOnly } from "../planner/holidays.js";
import { leaveOf } from "../planner/time-off.js";
import { PLN } from "./pay-lines.js";
import { PYR } from "./payroll.js";
import { empTypeOf, siteFull } from "../sites/job-details.js";
import { personEntries, tsPaper, wireTsPaper } from "../timesheets/monthly-sheet.js";
import { sumH } from "../timesheets/time.js";
import { dayFor, wdWeekHrs, wdWorks } from "../timesheets/working-day.js";
export { SMO };
/* James, Dec 2026: "for employed staff i need to see the totals for the month that they have worked and it auto goes over
   to the accounts so I can see an overview and add in days or change things as needed". Accounts › 👛 Payroll ›
   📅 Staff month: every employee's calendar month straight from the timesheets and the planner's time off, nothing to
   press – days and hours worked, holiday and bank holidays (not one they worked), sick and other days
   off, pay before tax, and days with nothing logged. Tap someone for their month: the squares to tap and change, + Add
   days (several at once), holiday or sick, approve the lot, and sick pay, leave, overtime or money off (sales/pay-lines.js).
   The same figures fill in the pay run (sales/payroll.js) and the Staff card on the Accounts overview. They are not
   added to the profit there: wages count when they leave the bank, so they'd be in twice.
   Nothing of its own is kept. */
const SMO = (() => {
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  const nice = (n) => String(r2(n));
  const today = () => iso(new Date());
  const month = () => (S.f.tsmo = S.f.tsmo || today().slice(0, 7));
  const range = (ym) => {
    const [y, m] = ym.split("-").map(Number);
    return [ym + "-01", iso(new Date(y, m, 0))];
  };
  const step = (ym, n) => {
    const [y, m] = ym.split("-").map(Number);
    return iso(new Date(y, m - 1 + n, 1)).slice(0, 7);
  };
  const monName = (ym) =>
    parse(ym + "-01").toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const plural = (n, w) => `${nice(n)} ${w}${n === 1 ? "" : "s"}`;
  /* one person's days from one date to another */
  function sum(id, from, to) {
    const every = personEntries(id).filter((e) => e.type === "hours");
    const first = every.reduce((a, e) => (!a || e.date < a ? e.date : a), "");
    const leave = leaveOf(sheetOf("signoffs", id))
      .concat(holPlanOnly(id))
      .filter((l) => l.status === "approved" && l.from <= to && (l.to || l.from) >= from);
    const D = dayFor(id);
    const usual = D.days.length ? wdWeekHrs(id) / D.days.length : 0;
    const o = { days: 0, hours: 0, hol: 0, bank: 0, sick: 0, other: 0, open: 0, unapp: 0 };
    o.missing = [];
    for (let d = parse(from); iso(d) <= to; d = addDays(d, 1)) {
      const di = iso(d);
      const L = every.filter((e) => e.date === di);
      const h = sumH(L, () => true);
      o.hours += h;
      o.open += L.filter((e) => e.open && di < today()).length;
      o.unapp += L.filter((e) => !e.approved && !e.open).length;
      if (h > 0) o.days++;
      if (!wdWorks(id, di)) continue;
      const off = leave.find((l) => l.from <= di && (l.to || l.from) >= di);
      if (holBankIs(id, di) === "off") {
        if (first && first <= di) o.bank++;
      } else if (off && (off.half || !L.length)) {
        const n = off.half ? 0.5 : 1;
        const t = off.leaveType || "holiday";
        if (t === "holiday") o.hol += n;
        else if (t === "sick") o.sick += n;
        else o.other += n;
      } else if (!L.length && first && first <= di && di < today()) o.missing.push(di);
    }
    o.hours = r2(o.hours);
    o.holHours = r2((o.hol + o.bank) * usual);
    o.bankHours = r2(o.bank * usual);
    o.holOnly = r2(o.holHours - o.bankHours);
    return o;
  }
  /* the pay runs a month's extras are on: its own when paid monthly, or each week whose Friday is in it */
  function keys(ym) {
    const [a, b] = range(ym);
    if ((S.payroll || {}).freq === "monthly") {
      const p = PYR.periodOf(ym + "-06", "monthly");
      return [PYR.keyOf(p.ty, "monthly", p.n)];
    }
    const out = [];
    for (let d = parse(a); iso(d) <= b; d = addDays(d, 1))
      if (d.getDay() === 5) {
        const p = PYR.periodOf(iso(d), "weekly");
        out.push(PYR.keyOf(p.ty, "weekly", p.n));
      }
    return out;
  }
  /* what someone's month comes to, before tax */
  function person(id, ym) {
    const [a, b] = range(ym);
    const s = sum(id, a, b);
    const p = PYR.pd(id);
    const rate = PYR.rateOf(id);
    const salary = p.basis === "salary";
    const monthly = (S.payroll || {}).freq === "monthly";
    const O = keys(ym).map((k) => PLN.of(id, k));
    const auto = salary
      ? { salary: r2((+p.salary || 0) / 12) }
      : { hours: s.hours, hol: s.holOnly, bank: s.bankHours, rate };
    /* paid monthly it's the pay run's own line; paid weekly it's the month's hours with each week's extras */
    const l = PLN.line(id, auto, monthly ? O[0] : { items: O.flatMap((o) => o.items || []) });
    const over = O.some(
      (o) => o.hours != null || o.hol != null || o.bank != null || o.rate != null,
    );
    const sickIn = O.some(PLN.hasSick);
    const adj = r2(l.extra - r2(l.hol * (+l.rate || 0)) - r2(l.bank * (+l.rate || 0)));
    const gross = l.pre;
    const c = p.on
      ? PYR.calc(id, Math.max(0, gross), 1, "monthly", { gross: 0, tax: 0 })
      : { erNI: 0, erPen: 0 };
    const run = (S.payRuns || []).find(
      (r) => r.freq === "monthly" && (r.workFrom || r.from).slice(0, 7) === ym,
    );
    const line = run && (run.lines || []).find((l) => l.id === id);
    return {
      id,
      s,
      p,
      l,
      rate,
      salary,
      adj,
      gross,
      over,
      sickIn,
      monthly,
      on: r2(c.erNI + c.erPen),
      line,
    };
  }
  function people(ym) {
    const [a, b] = range(ym);
    const P = (S.payroll || {}).people || {};
    return Object.keys(S.team || {})
      .filter((id) => empTypeOf(id) === "employed" || (P[id] && P[id].on))
      .filter(
        (id) =>
          !((S.team[id] || {}).left || (P[id] && P[id].left)) ||
          personEntries(id).some((e) => e.type === "hours" && e.date >= a && e.date <= b),
      )
      .sort((x, y) => nameOf(x).localeCompare(nameOf(y)))
      .map((id) => person(id, ym));
  }
  const tot = (L) => ({
    days: L.reduce((n, r) => n + r.s.days, 0),
    hours: r2(L.reduce((n, r) => n + r.s.hours, 0)),
    hol: r2(L.reduce((n, r) => n + r.s.hol + r.s.bank, 0)),
    gross: r2(L.reduce((n, r) => n + r.gross, 0)),
    on: r2(L.reduce((n, r) => n + r.on, 0)),
  });
  const offText = (s) =>
    [
      s.hol && "🌴 " + plural(s.hol, "day") + " holiday",
      s.bank && plural(s.bank, "bank holiday"),
      s.sick && "🤒 " + plural(s.sick, "day") + " sick",
      s.other && plural(s.other, "other day") + " off",
    ]
      .filter(Boolean)
      .join(" · ");
  const flags = (r) =>
    [
      !r.salary && !r.rate && "No hourly rate yet",
      r.salary && !+r.p.salary && "No salary put in yet",
      r.s.missing.length && plural(r.s.missing.length, "working day") + " with nothing logged",
      r.s.open && plural(r.s.open, "day") + " never checked out (counts 0 hours)",
      r.s.sick && !r.sickIn && !r.salary && "Sick pay not put in",
      r.over &&
        (r.monthly
          ? "Hours or rate typed over on the pay run"
          : "Hours or rate typed over on a week's pay run, not counted here"),
      r.line &&
        Math.abs(r.line.gross - r.gross) > 0.01 &&
        `Changed since the pay run (that paid ${gbp(r.line.gross)})`,
    ].filter(Boolean);
  const flagHtml = (r) =>
    flags(r)
      .map((t) => `<span class="tag bad">${esc(t)}</span>`)
      .join("") + (r.line ? '<span class="tag ok">✓ On a finished pay run</span>' : "");
  const headHtml = (ym) =>
    `<div class="pyr-per"><button type="button" class="pillbtn" id="smo-prev" aria-label="Month before">◀</button><b>${esc(monName(ym))}</b><button type="button" class="pillbtn" id="smo-next" aria-label="Month after">▶</button>${ym === today().slice(0, 7) ? '<span class="who">so far</span>' : ""}</div>`;
  function html() {
    const ym = month();
    if (S.f.smoWho && S.team[S.f.smoWho]) return oneHtml(S.f.smoWho, ym);
    const L = people(ym);
    const T = tot(L);
    if (!L.length)
      return `${headHtml(ym)}<div class="nothing">No employees yet. Anyone set as Employed in People shows here.</div>`;
    return `${headHtml(ym)}
    <div class="sd-boxes">
      <div class="sd-box"><small>Days worked</small><b>${nice(T.days)}</b><span>${plural(L.length, "employee")}</span></div>
      <div class="sd-box"><small>Hours worked</small><b>${hrs(T.hours)}</b><span>from the timesheets</span></div>
      <div class="sd-box"><small>Pay before tax</small><b>${gbp(T.gross)}</b><span>holiday and extras included</span></div>
      <div class="sd-box"><small>Cost to you, about</small><b>${gbp(T.gross + T.on)}</b><span>with ${gbp(T.on)} your NI and pension</span></div>
    </div>
    <div class="smo-list">${L.map(
      (r) =>
        `<button type="button" class="smo-row" data-id="${esc(r.id)}"><span class="smo-top"><b>${esc(nameOf(r.id))}</b><b>${gbp(r.gross)} ›</b></span><span class="smo-sub">${plural(r.s.days, "day")} · ${hrs(r.s.hours)} h worked${offText(r.s) ? " · " + offText(r.s) : ""}${r.adj ? ` · ${r.adj > 0 ? "+" : "−"}${gbp(Math.abs(r.adj))} extras` : ""}</span><span class="smo-tags">${flagHtml(r)}</span></button>`,
    ).join("")}</div>
    <div class="who">This keeps itself up to date from the timesheets and time off. Tap someone to add days or change anything; the pay run picks up the same figures.</div>
    <div class="actions"><button type="button" class="btn primary" id="smo-run">💷 Go to the pay run</button><button type="button" class="btn" id="smo-csv">⬇ Spreadsheet of the month</button></div>`;
  }
  function oneHtml(id, ym) {
    const r = person(id, ym);
    const s = r.s;
    const row = (l, v, b) =>
      `<div class="drow"><span>${b ? `<b>${l}</b>` : l}</span><span>${b ? `<b>${v}</b>` : v}</span></div>`;
    const ents = personEntries(id).filter((e) => (e.date || "").slice(0, 7) === ym);
    return `<div class="actions"><button type="button" class="btn" id="smo-back">‹ Everyone</button></div>
    <h3 class="smo-h">${esc(nameOf(id))} – ${esc(monName(ym))}</h3>
    <div class="smo-tags">${flagHtml(r)}</div>
    <div class="actions"><button type="button" class="btn primary" id="smo-add">+ Add days worked</button><button type="button" class="btn" id="smo-off">🌴 Add holiday or sick</button>${s.unapp ? `<button type="button" class="btn" id="smo-appr">✅ Approve all (${s.unapp})</button>` : ""}</div>
    <div class="smo-cols"><div>${tsPaper(ym, ents, id)}</div>
    <section class="card"><div class="cardbody"><b>The month's pay</b>
      ${row("Days worked", nice(s.days))}${row("Hours worked", hrs(s.hours))}
      ${s.hol ? row("Holiday", plural(s.hol, "day")) : ""}${s.bank ? row("Bank holidays", nice(s.bank)) : ""}${s.sick ? row("Sick", plural(s.sick, "day")) : ""}${s.other ? row("Other time off", plural(s.other, "day")) : ""}
      ${r.l.pays.map(([a, b]) => row(esc(a), PLN.signed(b))).join("")}
      ${row("Pay before tax", gbp(r.gross), true)}
      <div class="actions"><button type="button" class="btn primary" id="smo-adj">✎ Sick pay, leave, overtime, extras</button><button type="button" class="btn" id="smo-rate">✎ Rate or salary</button></div>
      <div class="who">${r.salary ? "On a salary, so days don't change the pay." : "Holidays are paid at their usual day's hours."} ${r.monthly ? "It all goes on this month's pay run." : "You pay weekly, so sick pay and extras go on each week's pay run."}</div>
    </div></section></div>`;
  }
  /* several days worked, put in at once */
  function addDaysForm(id) {
    const ym = month();
    const [a, b] = range(ym);
    const s = sum(id, a, b);
    const D = dayFor(id);
    const has = new Set(
      personEntries(id)
        .filter((e) => e.type === "hours")
        .map((e) => e.date),
    );
    const last = lastOf(S.data.entries[id] || [], (e) => e.type === "hours", "job");
    const sites = [...new Set(siteNames().concat(last || []))].filter(Boolean);
    const days = [];
    for (let d = parse(a); iso(d) <= b; d = addDays(d, 1)) days.push(iso(d));
    const lunches = [...new Set([0, 15, 20, 30, 45, 60, 90, D.lm])].sort((x, y) => x - y);
    openSheet(
      `<h3 id="sheettitle">+ Add days for ${esc(nameOf(id))}</h3>
      <div class="who">Tap the days they worked in ${esc(monName(ym))}.${s.missing.length ? " Working days with nothing logged are ringed." : ""} Days already on the timesheet can't be picked; tap them in the month to change them.</div>
      <div class="smo-days" id="smo-days">${'<span aria-hidden="true"></span>'.repeat((parse(a).getDay() + 6) % 7)}${days.map((di) => `<button type="button" data-d="${di}" aria-pressed="false"${has.has(di) ? " disabled" : ""}${s.missing.includes(di) ? ' class="smo-miss"' : ""}><small>${parse(di).toLocaleDateString("en-GB", { weekday: "short" })}</small>${+di.slice(8)}</button>`).join("")}</div>
      ${s.missing.length ? '<button type="button" class="pillbtn" id="smo-allm">Pick all the ringed days</button>' : ""}
      <label for="smo-site">Site or job<select id="smo-site"><option value="">Pick one…</option>${sites.map((n) => `<option value="${esc(n)}"${n === last ? " selected" : ""}>${esc(siteFull(n))}</option>`).join("")}</select></label>
      <div class="grid3"><label for="smo-s">Start<input id="smo-s" type="time" value="${esc(D.s)}"></label><label for="smo-f">Finish<input id="smo-f" type="time" value="${esc(D.e)}"></label><label for="smo-b">Unpaid break<select id="smo-b">${lunches.map((m) => `<option value="${m}"${m === D.lm ? " selected" : ""}>${m ? m + " min" : "None"}</option>`).join("")}</select></label></div>
      <div class="calc" id="smo-calc"></div>${formFoot(false, "Add the days")}`,
      async () => {
        const pick = picked();
        const h = r2(calcHours($("smo-s").value, $("smo-f").value, $("smo-b").value));
        if (!pick.length) return showErr("Tap the days they worked.");
        if (!$("smo-site").value) return showErr("Pick the site or job.");
        if (!(h > 0)) return showErr("The finish must be after the start.");
        $("f-save").disabled = true;
        const now = Date.now();
        try {
          for (const date of pick) {
            await S.db.doc("sheets/" + id + "/entries/" + newId()).set({
              type: "hours",
              date,
              job: $("smo-site").value,
              start: $("smo-s").value,
              finish: $("smo-f").value,
              breakMin: +$("smo-b").value,
              hours: h,
              notes: "",
              open: false,
              approved: true,
              created: now,
              updated: now,
              editedBy: bossName(),
              editedAt: now,
            });
            /* so trying again after a lost connection doesn't put the same day in twice */
            const b = $("smo-days").querySelector(`[data-d="${date}"]`);
            b.setAttribute("aria-pressed", "false");
            b.disabled = true;
          }
          closeForm();
          toast(`Added ${plural(pick.length, "day")} for ${nameOf(id)}`);
          render();
        } catch (e) {
          showErr("Couldn't save them all. The days still picked are the ones left to add.");
          $("f-save").disabled = false;
        }
      },
      null,
    );
    const picked = () =>
      [...$("smo-days").querySelectorAll('[aria-pressed="true"]')].map((x) => x.dataset.d);
    const upd = () => {
      const h = r2(calcHours($("smo-s").value, $("smo-f").value, $("smo-b").value));
      const n = picked().length;
      $("smo-calc").textContent = `${plural(n, "day")} × ${hrs(h)} h = ${hrs(n * h)} hours`;
    };
    $("smo-days")
      .querySelectorAll("button")
      .forEach(
        (x) =>
          (x.onclick = () => {
            x.setAttribute("aria-pressed", String(x.getAttribute("aria-pressed") !== "true"));
            upd();
          }),
      );
    if ($("smo-allm"))
      $("smo-allm").onclick = () => {
        $("smo-days")
          .querySelectorAll(".smo-miss:not(:disabled)")
          .forEach((x) => x.setAttribute("aria-pressed", "true"));
        upd();
      };
    ["smo-s", "smo-f", "smo-b"].forEach((k) => ($(k).oninput = $(k).onchange = upd));
    upd();
  }
  /* everything else on their pay (sales/pay-lines.js) */
  function adjust(id) {
    if (!PYR.pd(id).on) {
      toast("Switch them on to the payroll first");
      return PYR.openEmp(id);
    }
    const ym = month();
    if ((S.payroll || {}).freq === "monthly") return PYR.edit(id, ym);
    const [, b] = range(ym);
    S.f.pyrPick = PYR.periodOf(b < today() ? b : today(), "weekly");
    S.f.pyrv = "run";
    render();
  }
  function wire() {
    const m = $("main");
    const ym = month();
    const on = (id, f) => $(id) && ($(id).onclick = f);
    const go = (n) => {
      S.f.tsmo = step(ym, n);
      render();
    };
    on("smo-prev", () => go(-1));
    on("smo-next", () => go(1));
    m.querySelectorAll(".smo-row").forEach(
      (b) =>
        (b.onclick = () => {
          S.f.smoWho = b.dataset.id;
          render();
          window.scrollTo(0, 0);
        }),
    );
    on("smo-run", () => {
      S.f.pyrv = "run";
      render();
    });
    on("smo-csv", () =>
      csvSave(`Staff ${monName(ym)}.csv`, [
        [
          "Name",
          "Days worked",
          "Hours worked",
          "Holiday days",
          "Bank holidays",
          "Sick days",
          "Other days off",
          "Paid holiday hours",
          "Hourly rate",
          "Basic pay",
          "Extras",
          "Pay before tax",
          "What it's made up of",
        ],
        ...people(ym).map((r) => [
          nameOf(r.id),
          r.s.days,
          r.s.hours,
          r.s.hol,
          r.s.bank,
          r.s.sick,
          r.s.other,
          r.s.holHours,
          r.salary ? "Salary" : r.rate,
          (r.gross - r.adj).toFixed(2),
          r.adj.toFixed(2),
          r.gross.toFixed(2),
          r.l.pays.map(([a, b]) => `${a} ${PLN.signed(b)}`).join("; "),
        ]),
      ]),
    );
    const id = S.f.smoWho;
    if (!id || !$("smo-back")) return;
    on("smo-back", () => {
      S.f.smoWho = "";
      render();
    });
    on("smo-add", () => addDaysForm(id));
    on("smo-off", () => {
      const t = today();
      hpEdit(id, null, null, { day: t.startsWith(ym) ? t : ym + "-01", after: render });
    });
    on("smo-adj", () => adjust(id));
    on("smo-rate", () => PYR.openEmp(id));
    on("smo-appr", async () => {
      $("smo-appr").disabled = true;
      const L = personEntries(id).filter(
        (e) => e.type === "hours" && e.date.startsWith(ym) && !e.approved && !e.open,
      );
      try {
        for (const e of L)
          await S.db.doc(`sheets/${e._src || id}/entries/${e.id}`).update({ approved: true });
        toast("Approved " + plural(L.length, "day"));
      } catch (e) {
        toast("Couldn't approve them all. Check your connection.");
      }
      render();
    });
    wireTsPaper(m, id);
  }
  const open = () => {
    S.otab = "accounts";
    store.set("jeb.otab", "accounts");
    S.f.act = "pay";
    S.f.pyrv = "month";
    S.f.smoWho = "";
    S.f.tsmo = today().slice(0, 7);
    render();
    window.scrollTo(0, 0);
  };
  /* on the Accounts overview */
  function cardHtml() {
    const ym = today().slice(0, 7);
    const now = people(ym);
    if (!now.length) return "";
    const line = (l, T) =>
      `<div class="drow"><span><b>${esc(l)}</b><small class="who smo-cs">${plural(T.days, "day")} · ${hrs(T.hours)} h worked${T.hol ? ` · ${plural(T.hol, "paid holiday")}` : ""}</small></span><b>${gbp(T.gross)}</b></div>`;
    const prev = step(ym, -1);
    return `<section class="card smo-card"><div class="cardbody"><b>👷 Employed staff</b>${line(monName(ym) + " so far", tot(now))}${line(monName(prev), tot(people(prev)))}<div class="who">Pay before tax, from the timesheets, with the month's booked and bank holidays. It isn't in the profit above until the wages leave your bank, so nothing is counted twice.</div><div class="actions"><button type="button" class="btn" id="smo-open">📅 See the month and change it</button></div></div></section>`;
  }
  const cardWire = () => $("smo-open") && ($("smo-open").onclick = open);
  return { html, wire, open, sum, cardHtml, cardWire };
})();
