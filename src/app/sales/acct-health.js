/* ================= ACCOUNTS HEALTH CHECK: everything the accounts are missing, in one list, each a tap from being put right ================= */
import { addDays, esc, iso, parse, shortDay, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { allTeam } from "../owner/owner.js";
import { isInv } from "../purchasing/materials-receipts.js";
import { acAllTx } from "./acct-data.js";
import { acReceipts, acTradeRcpts } from "./acct-receipts.js";
import { acrSorted } from "./acct-reconcile.js";
import { cisLab, cisMonthOf, cisRange, cisRec, cisSubList } from "./cis-returns.js";
import { sdSales, sdSet, sdStatus, sdTaxYear } from "./sales-calc.js";
import { vtFiled, vtQuarters } from "./vat-return.js";
export { ahcCardHtml, ahcHidden, ahcWire };
/* James (Nov 2026): "the accounts area really needs to … make sure all details needed is taken from other parts of the
   app and that it talks to all the area it needs". At the top of Accounts › Overview: receipts and bills to check,
   bank payments not sorted or with no receipt, CIS subbies not verified, last month's CIS return and any ended VAT
   quarter not filed, trades' invoices waiting, customers' invoices overdue and bills due. All clear says so. */
/* James, Dec 2026: "in accounts its says i have 2 things to do but i dont know what plus i need to be able to cancel
   it". The Accounts badge (trades' receipts waiting to be filed) is on this list too, and every line has ✕ Not needed:
   it's hidden until the number changes (todos/ahcoff { off: { key: n } }); the badge goes with it. */
const ahcOff = () => (S.ahcOff && S.ahcOff.off) || {};
const ahcHidden = (key, n) => ahcOff()[key] === n;
function ahcItems(all) {
  const today = iso(new Date());
  const out = [];
  const add = (n, one, many, go, bad, noN) => {
    if (n > 0 && (all || !ahcHidden(one, n)))
      out.push({ n: noN ? "" : n, l: n === 1 ? one : many, go, bad: !!bad, key: one, cnt: n });
  };
  const accts = (k, extra) => () => {
    S.otab = "accounts";
    S.f.act = k;
    Object.assign(S.f, extra || {});
    render();
    window.scrollTo(0, 0);
  };
  /* receipts and bills */
  /* receipts the trades sent from their app, not filed into the accounts yet (the number on the Accounts button) */
  add(
    acTradeRcpts().length,
    "receipt from your trades to file (or delete)",
    "receipts from your trades to file (or delete)",
    accts("rcpt"),
  );
  const rc = acReceipts();
  add(
    rc.filter((r) => r.status !== "done").length,
    "receipt or bill to check",
    "receipts and bills to check",
    accts("rcpt"),
  );
  add(
    rc.filter((r) => r.status === "done" && r.paid === "acct" && !r.tx && r.due && r.due < today)
      .length,
    "bill overdue to pay",
    "bills overdue to pay",
    accts("due"),
    true,
  );
  /* the bank, this tax year */
  const ty = sdTaxYear(today);
  const from = ty + "-04-06";
  const tx = acAllTx().filter((t) => t.date >= from && t.date <= today);
  add(
    tx.filter((t) => !acrSorted(t)).length,
    "bank payment not sorted",
    "bank payments not sorted",
    accts("bank"),
  );
  const from90 = iso(addDays(new Date(), -90));
  add(
    tx.filter(
      (t) =>
        t.amt < 0 &&
        t.date >= from90 &&
        !t.rcpt &&
        !t.link &&
        ["mat", "tools", "veh", "hire", "train", "oexp"].includes(t.cat),
    ).length,
    "payment out in the last 90 days with no receipt",
    "payments out in the last 90 days with no receipt",
    accts("bank"),
  );
  /* CIS */
  const cisGo = (v, m) => () => {
    S.otab = "cis";
    S.f.cisv = v;
    if (m) S.f.cism = m;
    render();
    window.scrollTo(0, 0);
  };
  add(
    cisSubList().filter((s) => !s.verifiedOn && s.working !== false).length,
    "CIS subcontractor not verified with HMRC",
    "CIS subcontractors not verified with HMRC",
    cisGo("subs"),
    true,
  );
  const curM = cisMonthOf(today);
  const prevM = cisMonthOf(iso(addDays(parse(cisRange(curM)[0]), -1)));
  /* the tax month that ended last (6th to 5th): its return is due on the 19th after, and stays on the list till filed */
  const d19 = iso(addDays(parse(cisRange(prevM)[1]), 14));
  if (cisSubList().length && !cisRec(prevM).filedAt)
    add(
      1,
      `CIS return for ${cisLab(prevM)} not marked as filed – due by ${shortDay(d19)}`,
      "",
      cisGo("month", prevM),
      today > d19,
      true,
    );
  /* VAT */
  if (sdSet().vatReg !== false)
    add(
      vtQuarters(4).filter((q) => q.to < today && !vtFiled(q)).length,
      "VAT quarter ended and not filed",
      "VAT quarters ended and not filed",
      accts("vat"),
      true,
    );
  /* invoices */
  add(
    allTeam("invoices")
      .filter(isInv)
      .filter((v) => ["sent", "received", "approved"].includes(v.status || "sent")).length,
    "trade's invoice waiting to be approved or paid",
    "trades' invoices waiting to be approved or paid",
    accts("due"),
  );
  add(
    sdSales().filter((d) => d.type === "invoice" && sdStatus(d) === "overdue").length,
    "customer invoice overdue",
    "customer invoices overdue",
    accts("gp"),
    true,
  );
  return out;
}
function ahcCardHtml() {
  const L = ahcItems();
  const hid = ahcItems(true).length - L.length;
  return `<section class="card ahc-card"><div class="cardbody"><b>✅ Accounts health check</b>${
    L.length
      ? `<div class="who">What the accounts are missing. Tap one to put it right.</div>${L.map(
          (x, i) =>
            `<div class="ahc-line"><button type="button" class="ahc-row${x.bad ? " ahc-bad" : ""}" data-i="${i}"><span class="ahc-rl">${x.n !== "" ? `<b>${x.n}</b> ` : ""}${esc(x.l)}</span><span class="ahc-chev" aria-hidden="true">›</span></button><button type="button" class="ahc-x" data-i="${i}" aria-label="Not needed – hide ${esc(x.l)}">✕ Not needed</button></div>`,
        ).join("")}`
      : '<div class="who ahc-ok">✓ All up to date – nothing missing.</div>'
  }${hid ? `<button type="button" class="linkbtn ahc-back">Show the ${hid} you said weren't needed</button>` : ""}</div></section>`;
}
function ahcWire() {
  const L = ahcItems();
  document.querySelectorAll("#main .ahc-row").forEach((b) => {
    const x = L[+b.dataset.i];
    if (x) b.onclick = x.go;
  });
  const save = async (off) => {
    const rec = { kind: "ahcoff", off, updated: Date.now() };
    S.ahcOff = Object.assign({ id: "ahcoff" }, rec);
    render();
    try {
      await S.db.doc("todos/ahcoff").set(rec);
    } catch (e) {
      toast("Couldn't save. Check your connection.");
    }
  };
  document.querySelectorAll("#main .ahc-x").forEach((b) => {
    const x = L[+b.dataset.i];
    if (x) b.onclick = () => save(Object.assign({}, ahcOff(), { [x.key]: x.cnt }));
  });
  document.querySelectorAll("#main .ahc-back").forEach((b) => (b.onclick = () => save({})));
}
