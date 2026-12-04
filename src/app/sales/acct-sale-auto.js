/* ================= ACCOUNTS CLIENT PAYMENTS: money in on a bank statement matched to the client's invoice by itself ================= */
import { $, esc, gbp, shortDay } from "../core/helpers.js";
import { acAllTx, acUpdateTx } from "./acct-data.js";
import { acLockedRec } from "./acct-reconcile.js";
import { sdCalc, sdSales, sdSaveRec, sdStatus } from "./sales-calc.js";
import { sdReceipt } from "./sales-sign.js";
export { ASA };
/* James, Dec 2026 ("all" – the accounts joined up). When a statement comes in, each payment in that isn't linked to
   anything is matched to a client's invoice still owed when it is sure: the invoice number is in the bank's words
   (INV-7, "INV 7" or the number on its own) and the amount is no more than what's owed, or the amount is exactly
   what's owed and the client's surname is in the words – and only one invoice fits. The payment is recorded on the
   invoice (so it shows paid or part paid, and Getting paid stops chasing it) and the bank line is linked and sorted
   as Sales. Then a list of what was matched, each with its receipt a tap away. Anything less sure stays a one-tap
   suggestion on the bank line, as before. */
const ASA = (() => {
  const open = () =>
    sdSales().filter(
      (d) => d.type === "invoice" && ["awaiting", "part", "overdue"].includes(sdStatus(d)),
    );
  const numIn = (d, desc) => {
    const n = String(d.number || "");
    if (!n) return false;
    const u = String(desc).toUpperCase();
    return (
      u.includes("INV-" + n) ||
      new RegExp("\\bINV\\s*" + n + "\\b").test(u) ||
      new RegExp("(^|[^0-9])0*" + n + "([^0-9]|$)").test(u)
    );
  };
  const surname = (d) => {
    const w = String(d.client || "")
      .replace(/\b(mr|mrs|ms|miss|dr)\.?\b/gi, "")
      .trim()
      .split(/\s+/)
      .filter((x) => x.length >= 3);
    return w.length ? w[w.length - 1].toUpperCase() : "";
  };
  /* the one invoice this payment in is surely for, or null */
  function pick(t, inv, used) {
    const left = inv.filter((d) => !used.has(d.id));
    const bal = (d) => sdCalc(d).balance;
    const byNum = left.filter((d) => numIn(d, t.desc) && t.amt <= bal(d) + 0.015);
    if (byNum.length === 1) return byNum[0];
    if (byNum.length > 1) {
      const exact = byNum.filter((d) => Math.abs(bal(d) - t.amt) < 0.015);
      return exact.length === 1 ? exact[0] : null;
    }
    const u = String(t.desc).toUpperCase();
    const byName = left.filter(
      (d) => Math.abs(bal(d) - t.amt) < 0.015 && surname(d) && u.includes(surname(d)),
    );
    return byName.length === 1 ? byName[0] : null;
  }
  /* after a statement comes in. Returns what was matched: [{ d (saved invoice), i (payment index), t }] */
  async function run() {
    const inv = open();
    if (!inv.length) return [];
    const used = new Set();
    const out = [];
    const txs = acAllTx()
      .filter((t) => t.amt > 0 && !t.link && !t.rcpt && (!t.cat || t.cat === "sales"))
      .filter((t) => !acLockedRec(t.rec))
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    for (const t of txs) {
      const d = pick(t, inv, used);
      if (!d) continue;
      used.add(d.id);
      const saved = await sdSaveRec(
        Object.assign({}, d, {
          payments: (d.payments || []).concat([
            { amt: t.amt, date: t.date, note: "Bank: " + String(t.desc).slice(0, 60) },
          ]),
        }),
      );
      await acUpdateTx({
        [t.rec + "|" + t.id]: {
          cat: "sales",
          link: { t: "sale", id: d.id, label: `INV-${d.number} ${d.client}` },
        },
      });
      out.push({ d: saved, i: (saved.payments || []).length - 1, t });
    }
    return out;
  }
  /* what was matched, each with its receipt */
  function show(list) {
    if (!list.length) return;
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox asa-box" role="dialog" aria-label="Client payments matched"><b>💷 ${list.length} client payment${list.length === 1 ? "" : "s"} matched</b>
      <div class="who">Recorded on the invoice${list.length === 1 ? "" : "s"} from the bank statement. Send each client a receipt if you like.</div>
      ${list
        .map(
          (x, k) =>
            `<div class="asa-row"><span><b>INV-${esc(x.d.number)} · ${esc(x.d.client || "")}</b><small>${gbp(x.t.amt)} on ${esc(shortDay(x.t.date))} · ${sdCalc(x.d).balance > 0.005 ? "still owed " + gbp(sdCalc(x.d).balance) : "now paid"}</small></span><button type="button" class="pillbtn asa-rc" data-k="${k}">🧾 Receipt</button></div>`,
        )
        .join("")}
      <div class="dimbtns"><button type="button" class="btn primary" id="asa-x">Done</button></div></div>`;
    document.body.appendChild(d);
    $("asa-x").onclick = () => d.remove();
    d.querySelectorAll(".asa-rc").forEach(
      (b) =>
        (b.onclick = () => {
          const x = list[+b.dataset.k];
          d.remove();
          sdReceipt(x.d, x.i);
        }),
    );
  }
  return { run, show, pick };
})();
