/* ================= CHART OF ACCOUNTS: the accounts' headings with the numbers an accountant uses, and what's in each ================= */
import { $, esc, gbp } from "../core/helpers.js";
import { csvSave } from "../files/files.js";
import { acPeriod } from "./accounts.js";
import { acCatName, acSums } from "./acct-data.js";
import { FXA } from "./fixed-assets.js";
import { sdR2 } from "./sales-calc.js";
export { coaView };
/* James, Dec 2026: "in accounts do we have ... chart of accounts" – kept simple. Accounts › 📒 Chart of accounts lists
   every heading the bank lines are sorted into, with the usual UK account number beside it, grouped as the
   accountant would (income, direct costs, overheads, balance sheet), and what's in each for the period picked –
   with the wear on the fixed assets (depreciation) and the profit or loss on any sold. ⬇ makes it a spreadsheet
   (a trial balance of sorts) for the accountant. Nothing new is stored: the numbers belong to the headings. */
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
  ["Income", ["sales", "oinc", "refund"]],
  ["Direct costs", ["mat", "subs", "hire"]],
  [
    "Overheads",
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
  ["Balance sheet (money moved, not profit)", ["xfer", "tax", "loan", "draw"]],
];
function coaRows(from, to) {
  const s = acSums(from, to);
  const fa = FXA.totals(from, to);
  const val = (k) =>
    k === "dep" ? -fa.wear : k === "oexp" ? sdR2((s.byCat.oexp || 0) + fa.gain) : s.byCat[k] || 0;
  const name = (k) => (k === "dep" ? "Depreciation (wear on vans, plant and kit)" : acCatName(k));
  return COA_GROUPS.map(([g, ks]) => ({
    g,
    rows: ks.map((k) => ({ k, num: COA_NUM[k], name: name(k), v: sdR2(val(k)) })),
  }));
}
function coaView(tabs) {
  const [from, to, lab] = acPeriod();
  const G = coaRows(from, to);
  $("main").innerHTML = `<div class="ac-page coa">${tabs}
    <div class="who">Every heading your bank lines go into, with the account number your accountant uses. ${esc(lab)}.</div>
    <div class="actions"><button type="button" class="btn" id="coa-csv">⬇ Spreadsheet for the accountant</button></div>
    ${G.map(
      (x) =>
        `<div class="flabel">${esc(x.g)}</div><div class="tablewrap"><table class="coa-tbl"><tbody>${x.rows
          .map(
            (r) =>
              `<tr><td class="coa-n">${esc(r.num)}</td><td>${esc(r.name)}</td><td class="coa-v${r.v < 0 ? " neg" : ""}">${r.v ? gbp(r.v) : "–"}</td></tr>`,
          )
          .join(
            "",
          )}</tbody><tfoot><tr><td></td><td>Total</td><td class="coa-v">${gbp(sdR2(x.rows.reduce((a, r) => a + r.v, 0)))}</td></tr></tfoot></table></div>`,
    ).join("")}</div>`;
  $("coa-csv").onclick = () =>
    csvSave(`Chart of accounts ${from} to ${to}.csv`, [
      ["Account", "Name", "Group", "Amount (in + / out −)"],
      ...G.flatMap((x) => x.rows.map((r) => [r.num, r.name, x.g, r.v.toFixed(2)])),
    ]);
}
