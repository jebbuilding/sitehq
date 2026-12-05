/* ================= FIXED ASSETS: vans, plant and kit the business owns – what they're worth each year, and the profit or loss when sold ================= */
import { $, esc, gbp, iso, parse } from "../core/helpers.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { csvSave } from "../files/files.js";
import { newId } from "../files/outbox.js";
import { ukDate } from "../safety/rams-maker.js";
import { sdTaxYear } from "./sales-calc.js";
export { FXA };
/* James, Dec 2026: "fixed assets to work out depreciation and disposals" – kept simple. Accounts › 🚜 Fixed assets:
   + Add one (what it is, the type, the date bought, what it cost, how many years to write it off over); each year it
   loses the same amount (straight line, by the day), so the list shows what it's worth now and the wear this tax
   year. 💷 Sold or scrapped puts the date and the price: the profit or loss against what it was worth that day. One
   spreadsheet for the accountant. Owner-private: todos/fa-{id} (kind "fixedasset"): { name, type, bought, cost,
   years, sold, price }. */
const FXA = (() => {
  const TYPES = [
    ["van", "🚐 Van or car", 4],
    ["plant", "🚜 Plant and machinery", 5],
    ["tools", "🛠 Tools and equipment", 3],
    ["office", "💻 Computers and office", 3],
    ["prem", "🏠 Buildings, yard or fit-out", 10],
  ];
  const typeOf = (k) => TYPES.find((t) => t[0] === k) || TYPES[2];
  const list = () => (S.fixedAssets || []).slice().sort((a, b) => (a.bought < b.bought ? 1 : -1));
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  /* what it's worth on a day: the cost less the same wear each day over its years (never below nothing) */
  function worth(a, di) {
    const cost = +a.cost || 0,
      yrs = +a.years || typeOf(a.type)[2];
    if (!a.bought || di < a.bought) return cost;
    const days = (parse(di) - parse(a.bought)) / 864e5;
    return r2(Math.max(0, cost - (cost * days) / (yrs * 365.25)));
  }
  /* the wear between two days, stopping when it's sold */
  function wear(a, from, to) {
    const end = a.sold && a.sold < to ? a.sold : to;
    if (end < from || (a.bought && a.bought > end)) return 0;
    const st = a.bought && a.bought > from ? a.bought : from;
    return r2(worth(a, st) - worth(a, end));
  }
  const gainOf = (a) => (a.sold ? r2((+a.price || 0) - worth(a, a.sold)) : 0);
  function totals(from, to) {
    const L = list();
    return {
      wear: r2(L.reduce((s, a) => s + wear(a, from, to), 0)),
      gain: r2(L.filter((a) => a.sold >= from && a.sold <= to).reduce((s, a) => s + gainOf(a), 0)),
      cost: r2(L.filter((a) => !a.sold || a.sold > to).reduce((s, a) => s + (+a.cost || 0), 0)),
      worth: r2(L.filter((a) => !a.sold || a.sold > to).reduce((s, a) => s + worth(a, to), 0)),
    };
  }
  function html() {
    const today = iso(new Date());
    const ty = sdTaxYear(today);
    const from = `${ty}-04-06`,
      to = `${ty + 1}-04-05`;
    const T = totals(from, to);
    const L = list();
    const own = L.filter((a) => !a.sold),
      gone = L.filter((a) => a.sold);
    const card = (a) => {
      const t = typeOf(a.type);
      return `<div class="fxa-card"><div><b>${esc(a.name)}</b><span class="who">${esc(t[1])} · bought ${esc(ukDate(a.bought))} for ${gbp(a.cost)} · over ${esc(a.years || t[2])} years</span></div>
      <div class="fxa-figs">${a.sold ? `<span>Sold ${esc(ukDate(a.sold))} for ${gbp(a.price || 0)}</span><b class="${gainOf(a) < 0 ? "fxa-loss" : "fxa-gain"}">${gainOf(a) < 0 ? "Loss " + gbp(-gainOf(a)) : "Profit " + gbp(gainOf(a))}</b>` : `<span>Worth now</span><b>${gbp(worth(a, today))}</b><span class="who">Wear this tax year ${gbp(wear(a, from, to))}</span>`}</div>
      <div class="actions"><button type="button" class="pillbtn fxa-ed" data-id="${esc(a.id)}">✏️ Change</button>${a.sold ? "" : `<button type="button" class="pillbtn fxa-sell" data-id="${esc(a.id)}">💷 Sold or scrapped</button>`}</div></div>`;
    };
    return `<div class="who">Vans, plant and kit the business owns. Each loses the same amount every year over its life, so you can see what it's worth – and the profit or loss when you sell it. (The tax relief – capital allowances – is your accountant's job; this is for your accounts.)</div>
    <div class="fxa-boxes"><div><span>Owned – cost</span><b>${gbp(T.cost)}</b></div><div><span>Worth now</span><b>${gbp(totals(from, today).worth)}</b></div><div><span>Wear this tax year</span><b>${gbp(T.wear)}</b></div>${T.gain ? `<div><span>Profit / loss on sales</span><b>${gbp(T.gain)}</b></div>` : ""}</div>
    <div class="actions"><button type="button" class="btn primary" id="fxa-add">+ Add a van, plant or kit</button>${L.length ? `<button type="button" class="btn" id="fxa-csv">⬇ Spreadsheet for the accountant</button>` : ""}</div>
    ${own.length ? own.map(card).join("") : `<div class="nothing">Nothing added yet.</div>`}
    ${gone.length ? `<div class="flabel">Sold or scrapped</div>${gone.map(card).join("")}` : ""}`;
  }
  function view(tabs) {
    $("main").innerHTML = `<div class="ac-page fxa">${tabs}${html()}</div>`;
    wire();
  }
  function open(a) {
    a = a || {};
    const t = typeOf(a.type || "van");
    openSheet(
      `<h3>${a.id ? "✏️ " + esc(a.name) : "+ A van, plant or kit"}</h3>
      <label for="fxa-n">What is it<input id="fxa-n" maxlength="80" value="${esc(a.name || "")}" placeholder="e.g. Ford Transit WX21 ABC"></label>
      <label for="fxa-t">Type<select id="fxa-t">${TYPES.map(([k, l, y]) => `<option value="${k}" data-y="${y}"${(a.type || "van") === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
      <div class="grid2"><label for="fxa-b">Bought<input id="fxa-b" type="date" value="${esc(a.bought || iso(new Date()))}"></label><label for="fxa-c">Cost £ (without VAT if you claimed it)<input id="fxa-c" inputmode="decimal" value="${esc(a.cost || "")}"></label></div>
      <label for="fxa-y">Write it off over (years)<input id="fxa-y" inputmode="numeric" value="${esc(a.years || t[2])}"></label>
      ${a.sold ? `<div class="grid2"><label for="fxa-sd">Sold or scrapped<input id="fxa-sd" type="date" value="${esc(a.sold)}"></label><label for="fxa-sp">For £<input id="fxa-sp" inputmode="decimal" value="${esc(a.price || 0)}"></label></div>` : ""}${formFoot(!!a.id)}`,
      async () => {
        const name = $("fxa-n").value.trim(),
          cost = +String($("fxa-c").value).replace(/[£,\s]/g, ""),
          years = +$("fxa-y").value;
        if (!name) return showErr("Say what it is.");
        if (!(cost > 0)) return showErr("Put what it cost.");
        if (!(years > 0 && years <= 50))
          return showErr("Put how many years to write it off over (1 to 50).");
        const rec = Object.assign({}, a, {
          kind: "fixedasset",
          name,
          type: $("fxa-t").value,
          bought: $("fxa-b").value,
          cost: r2(cost),
          years,
          updated: Date.now(),
        });
        if ($("fxa-sd")) {
          rec.sold = $("fxa-sd").value || "";
          rec.price = rec.sold ? r2(+String($("fxa-sp").value).replace(/[£,\s]/g, "")) : 0;
        }
        const id = a.id || "fa-" + newId();
        delete rec.id;
        await S.db.doc("todos/" + id).set(rec);
        closeForm();
        render();
      },
      "fxa-n",
    );
    if (a.id) armDelete(() => S.db.doc("todos/" + a.id).delete());
    const ty = $("fxa-t");
    if (ty && !a.id) ty.onchange = () => ($("fxa-y").value = ty.selectedOptions[0].dataset.y);
  }
  function sell(a) {
    openSheet(
      `<h3>💷 ${esc(a.name)} sold or scrapped</h3><div class="who">Worth ${gbp(worth(a, iso(new Date())))} today in the accounts.</div>
      <div class="grid2"><label for="fxa-sd">Date<input id="fxa-sd" type="date" value="${esc(iso(new Date()))}"></label><label for="fxa-sp">Sold for £ (0 if scrapped)<input id="fxa-sp" inputmode="decimal" value="0"></label></div>${formFoot(false)}`,
      async () => {
        const sold = $("fxa-sd").value;
        if (!sold) return showErr("Put the date.");
        const price = r2(+String($("fxa-sp").value).replace(/[£,\s]/g, ""));
        await S.db.doc("todos/" + a.id).update({ sold, price, updated: Date.now() });
        closeForm();
        render();
      },
      "fxa-sp",
    );
  }
  function wire() {
    const byId = (id) => (S.fixedAssets || []).find((a) => a.id === id);
    if ($("fxa-add")) $("fxa-add").onclick = () => open(null);
    document
      .querySelectorAll("#main .fxa-ed")
      .forEach((b) => (b.onclick = () => open(byId(b.dataset.id))));
    document
      .querySelectorAll("#main .fxa-sell")
      .forEach((b) => (b.onclick = () => sell(byId(b.dataset.id))));
    if ($("fxa-csv"))
      $("fxa-csv").onclick = () => {
        const today = iso(new Date());
        const ty = sdTaxYear(today);
        const from = `${ty}-04-06`,
          to = `${ty + 1}-04-05`;
        csvSave(`Fixed assets ${ty}-${String(ty + 1).slice(2)}.csv`, [
          [
            "Asset",
            "Type",
            "Bought",
            "Cost",
            "Years",
            "Worth at 6 Apr " + ty,
            "Wear this tax year",
            "Worth now",
            "Sold",
            "Sold for",
            "Profit / loss",
          ],
          ...list().map((a) => [
            a.name,
            typeOf(a.type)[1].replace(/^\S+\s/, ""),
            a.bought,
            (+a.cost).toFixed(2),
            a.years,
            worth(a, from).toFixed(2),
            wear(a, from, to).toFixed(2),
            a.sold ? "0.00" : worth(a, today).toFixed(2),
            a.sold || "",
            a.sold ? (+a.price || 0).toFixed(2) : "",
            a.sold ? gainOf(a).toFixed(2) : "",
          ]),
        ]);
      };
  }
  return { view, totals, worth };
})();
