/* ================= CHART OF ACCOUNTS: the accounts' headings with the numbers an accountant uses, and what's in each ================= */
import { $, esc, gbp, toast } from "../core/helpers.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { csvSave } from "../files/files.js";
import { newId } from "../files/outbox.js";
import { acLongDay, acPerKey, acPeriod, acPeriods, acYear } from "./accounts.js";
import { acCatsAll, acCatsRefresh, acCfg, acSaveCfg, acSums } from "./acct-data.js";
import { FXA } from "./fixed-assets.js";
import { sdR2 } from "./sales-calc.js";
export { coaView };
/* James, Dec 2026: "in accounts do we have ... chart of accounts" and "i need to be able to add change or delete items
   in chart of accounts". Accounts › 📒 Chart of accounts lists every heading the bank lines are sorted into, with the
   usual UK account number beside it, grouped as the accountant would (income, direct costs, overheads, balance sheet),
   and what's in each for the period picked – with the wear on the fixed assets (depreciation) and the profit or loss
   on any sold. ✏️ renames or renumbers a heading (and moves one of his own to another group); 🗑 deletes it – it goes
   from the pick lists, but lines already in it stay there and still count, and ↩ brings it back; + Add a heading
   makes a new one, which every pick list then offers. ⬇ makes it a spreadsheet for the accountant. Kept in todos/coa
   (kind "coa"): { heads: { key: { name, num, gone } }, added: [{ k, name, kind, grp, num, gone }] }; acct-data.js
   reads it (acCatsAll, acCatsRefresh). */
const COA_NUM = {
  sales: "4000",
  oinc: "4900",
  refund: "4910",
  mat: "5000",
  subs: "5100",
  hire: "5200",
  wages: "7000",
  ins: "7100",
  prem: "7200",
  veh: "7300",
  tools: "7400",
  phone: "7500",
  prof: "7600",
  train: "7700",
  adv: "6100",
  bank: "7900",
  oexp: "8200",
  dep: "8000",
  xfer: "1210",
  tax: "2200",
  loan: "2300",
  draw: "3050",
};
const COA_GROUPS = [
  ["inc", "Income", "in", ["sales", "oinc", "refund"]],
  ["dir", "Direct costs", "out", ["mat", "subs", "hire"]],
  [
    "ovh",
    "Overheads",
    "out",
    [
      "wages",
      "ins",
      "prem",
      "veh",
      "tools",
      "phone",
      "prof",
      "train",
      "adv",
      "bank",
      "oexp",
      "dep",
    ],
  ],
  ["bal", "Balance sheet (money moved, not profit)", "move", ["xfer", "tax", "loan", "draw"]],
];
const coaRec = () => Object.assign({ heads: {}, added: [] }, S.coa || {});
/* every heading in its group: { k, num, name, gone, own } */
function coaHeads() {
  const c = coaRec();
  const all = acCatsAll();
  return COA_GROUPS.map(([g, label, , keys]) => ({
    g,
    label,
    rows: keys
      .map((k) => {
        if (k === "dep")
          return {
            k,
            num: (c.heads.dep || {}).num || COA_NUM.dep,
            name: "Depreciation (wear on vans, plant and kit)",
            fixed: true,
          };
        const a = all.find((x) => x[0] === k);
        return a ? { k, num: (c.heads[k] || {}).num || COA_NUM[k], name: a[1], gone: a[3] } : null;
      })
      .filter(Boolean)
      .concat(
        c.added
          .filter((a) => a.grp === g)
          .map((a) => ({ k: a.k, num: a.num || "", name: a.name, gone: !!a.gone, own: true })),
      )
      .sort((a, b) => String(a.num).localeCompare(String(b.num), undefined, { numeric: true })),
  }));
}
function coaRows(from, to) {
  const s = acSums(from, to);
  const fa = FXA.totals(from, to);
  const val = (k) =>
    k === "dep" ? -fa.wear : k === "oexp" ? sdR2((s.byCat.oexp || 0) + fa.gain) : s.byCat[k] || 0;
  return coaHeads().map((x) => ({
    g: x.label,
    rows: x.rows.map((r) => Object.assign({}, r, { v: sdR2(val(r.k)) })),
  }));
}
async function coaSave(c) {
  const rec = Object.assign({}, c, { kind: "coa", updated: Date.now() });
  delete rec.id;
  S.coa = Object.assign({ id: "coa" }, rec);
  acCatsRefresh();
  render();
  await S.db.doc("todos/coa").set(rec);
}
function coaOpen(k) {
  const c = coaRec();
  const own = c.added.find((a) => a.k === k);
  const row = k
    ? coaHeads()
        .flatMap((x) => x.rows)
        .find((r) => r.k === k)
    : null;
  const grp = own ? own.grp : k ? "" : "ovh";
  openSheet(
    `<h3>${row ? "✏️ " + esc(row.name) : "+ A new heading"}</h3>
    <label for="coa-n">Name<input id="coa-n" maxlength="60" value="${esc(row ? row.name : "")}"${row && row.fixed ? " disabled" : ""} placeholder="e.g. Scaffolding hire"></label>
    <label for="coa-no">Account number<input id="coa-no" inputmode="numeric" maxlength="8" value="${esc(row ? row.num : "")}" placeholder="e.g. 5300"></label>
    ${!k || own ? `<label for="coa-g">Group<select id="coa-g">${COA_GROUPS.map(([g, l]) => `<option value="${g}"${grp === g ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>` : ""}
    ${formFoot(!!k && !(row && row.fixed), "Save")}`,
    async () => {
      const name = $("coa-n").value.trim(),
        num = $("coa-no").value.trim();
      if (!name) return showErr("Give the heading a name.");
      if (
        num &&
        coaHeads()
          .flatMap((x) => x.rows)
          .some((r) => r.num === num && r.k !== k)
      )
        return showErr("Another heading already has number " + num + ".");
      const c2 = coaRec();
      c2.heads = Object.assign({}, c2.heads);
      c2.added = c2.added.slice();
      if (!k) {
        const g = $("coa-g").value;
        c2.added.push({
          k: "c-" + newId(),
          name,
          num,
          grp: g,
          kind: COA_GROUPS.find((x) => x[0] === g)[2],
        });
      } else if (own) {
        const g = $("coa-g").value;
        c2.added = c2.added.map((a) =>
          a.k === k
            ? Object.assign({}, a, {
                name,
                num,
                grp: g,
                kind: COA_GROUPS.find((x) => x[0] === g)[2],
              })
            : a,
        );
      } else
        c2.heads[k] = Object.assign(
          {},
          c2.heads[k] || {},
          row && row.fixed ? { num } : { name, num },
        );
      await coaSave(c2);
      closeForm();
    },
    "coa-n",
  );
  if (k) armDelete(() => coaGone(k, true));
}
async function coaGone(k, gone) {
  const c = coaRec();
  c.heads = Object.assign({}, c.heads);
  if (c.added.some((a) => a.k === k))
    c.added = c.added.map((a) => (a.k === k ? Object.assign({}, a, { gone }) : a));
  else c.heads[k] = Object.assign({}, c.heads[k] || {}, { gone });
  await coaSave(c);
}
/* 📅 the year it works from (James, Dec 2026: "with chart of accounts insert my year to year end dates to work from"):
   his year end, then any of his years, the tax year or his own dates, with the year before beside it */
function coaYearHtml() {
  const ye = acCfg().yearEnd;
  const key = acPerKey();
  const yrs = Array.from({ length: 7 }, (_, i) => {
    const [a, b] = acYear(i);
    return [
      "ay" + i,
      `${acLongDay(a)} – ${acLongDay(b)}${i === 0 ? " (this year)" : i === 1 ? " (last year)" : ""}`,
    ];
  });
  const opts = (ye ? yrs : [])
    .concat(acPeriods().filter(([k]) => !/^ay/.test(k)))
    .concat([["own", "Pick my own dates…"]]);
  const [a, b] = acPeriod();
  return `<section class="card coa-year"><div class="cardbody"><b>📅 Your accounting year</b>
    <div class="grid2"><label for="coa-ye">Your year ends on (the last day)<input id="coa-ye" type="date" value="${ye ? esc(acYear(0)[1]) : ""}"></label>
    <label for="coa-per">Show<select id="coa-per">${opts.map(([k, l]) => `<option value="${k}"${k === key ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label></div>
    <div class="grid2 coa-own" id="coa-own"${key === "own" ? "" : " hidden"}><label for="coa-from">From<input id="coa-from" type="date" value="${esc(a)}"></label><label for="coa-to">To<input id="coa-to" type="date" value="${esc(b)}"></label></div>
    <div class="who">${ye ? "Put it in once: every year runs from the day after to that date, here and on the Accounts overview, Suppliers and the year-end pack." : "Not sure? A limited company's is on its last accounts and on Companies House. A sole trader's is usually 5 April."}</div></div></section>`;
}
function coaYearWire() {
  $("coa-ye").onchange = async (e) => {
    const d = e.target.value;
    if (!d || +d.slice(0, 4) < 2000) return;
    try {
      await acSaveCfg({ yearEnd: d.slice(5) });
      S.f.acp = "ay0";
      e.target.blur();
      toast("Year end saved");
      render();
    } catch (er) {
      toast("Couldn't save. Check your connection.");
    }
  };
  $("coa-per").onchange = (e) => {
    const [a, b] = acPeriod();
    S.f.acp = e.target.value;
    if (S.f.acp === "own") {
      S.f.acpFrom = a;
      S.f.acpTo = b;
    }
    e.target.blur();
    render();
  };
  ["coa-from", "coa-to"].forEach((id) => {
    $(id).onchange = () => {
      const a = $("coa-from").value,
        b = $("coa-to").value;
      if (!a || !b || +a.slice(0, 4) < 2000 || +b.slice(0, 4) < 2000) return;
      if (a > b) return toast("The first date is after the last one");
      S.f.acpFrom = a;
      S.f.acpTo = b;
      $(id).blur();
      render();
    };
  });
}
function coaView(tabs) {
  const [from, to, lab] = acPeriod();
  const G = coaRows(from, to);
  /* the year before, beside one of his years */
  const pk = /^ay(\d+)$/.exec(acPerKey());
  const pr = pk ? acYear(+pk[1] + 1) : null;
  const was = {};
  if (pr) coaRows(pr[0], pr[1]).forEach((x) => x.rows.forEach((r) => (was[r.k] = r.v)));
  const money = (v, cls) =>
    `<td class="coa-v ${cls || ""}${v < 0 ? " neg" : ""}">${v ? gbp(v) : "–"}</td>`;
  $("main").innerHTML = `<div class="ac-page coa">${tabs}
    <div class="who">Every heading your bank lines and receipts go into, with the account number your accountant uses. ${esc(lab)}. Tap ✏️ to rename or renumber one, or delete it – lines already in a deleted heading stay there and still count.</div>
    ${coaYearHtml()}
    <div class="actions"><button type="button" class="btn primary" id="coa-add">+ Add a heading</button><button type="button" class="btn" id="coa-csv">⬇ Spreadsheet for the accountant</button></div>
    ${G.map(
      (x) =>
        `<div class="flabel">${esc(x.g)}</div><div class="tablewrap"><table class="coa-tbl">${pr ? `<thead><tr><th></th><th></th><th class="coa-v">Year to ${esc(acLongDay(to))}</th><th class="coa-v">Year to ${esc(acLongDay(pr[1]))}</th><th></th></tr></thead>` : ""}<tbody>${x.rows
          .map(
            (r) =>
              `<tr${r.gone ? ' class="coa-gone"' : ""}><td class="coa-n">${esc(r.num)}</td><td>${esc(r.name)}${r.gone ? ' <span class="tag">Deleted</span>' : ""}</td>${money(r.v)}${pr ? money(was[r.k] || 0, "coa-was") : ""}<td class="coa-b">${r.gone ? `<button type="button" class="pillbtn coa-back" data-k="${esc(r.k)}">↩ Bring back</button>` : `<button type="button" class="pillbtn coa-ed" data-k="${esc(r.k)}" aria-label="Change ${esc(r.name)}">✏️</button>`}</td></tr>`,
          )
          .join(
            "",
          )}</tbody><tfoot><tr><td></td><td>Total</td><td class="coa-v">${gbp(sdR2(x.rows.reduce((a, r) => a + r.v, 0)))}</td>${pr ? `<td class="coa-v coa-was">${gbp(sdR2(x.rows.reduce((a, r) => a + (was[r.k] || 0), 0)))}</td>` : ""}<td></td></tr></tfoot></table></div>`,
    ).join("")}</div>`;
  coaYearWire();
  $("coa-add").onclick = () => coaOpen("");
  document
    .querySelectorAll("#main .coa-ed")
    .forEach((b) => (b.onclick = () => coaOpen(b.dataset.k)));
  document
    .querySelectorAll("#main .coa-back")
    .forEach((b) => (b.onclick = () => coaGone(b.dataset.k, false)));
  $("coa-csv").onclick = () =>
    csvSave(`Chart of accounts ${from} to ${to}.csv`, [
      ["Account", "Name", "Group", `${from} to ${to} (in + / out −)`].concat(
        pr ? [`${pr[0]} to ${pr[1]}`] : [],
      ),
      ...G.flatMap((x) =>
        x.rows.map((r) =>
          [r.num, r.name + (r.gone ? " (deleted)" : ""), x.g, r.v.toFixed(2)].concat(
            pr ? [(was[r.k] || 0).toFixed(2)] : [],
          ),
        ),
      ),
    ]);
}
