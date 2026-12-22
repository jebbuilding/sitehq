/* ================= PAY RUN: the trades' approved invoices paid together – after CIS, a file for the bank, paid when the bank shows it ================= */
import { coName } from "../core/company-names.js";
import { $, esc, gbp, iso, shortDay, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { csvSave } from "../files/files.js";
import { allTeam, nameOf } from "../owner/owner.js";
import { invCisBreak } from "./invoices.js";
import { isInv } from "./materials-receipts.js";
import { tiuPath } from "./trade-invoice-upload.js";
import { sdR2 } from "../sales/sales-calc.js";
export { PAYRUN };
/* James, Dec 2026 ("all" – the accounts joined up with the rest of the app). Every approved trade's invoice in one
   list, ticked to pay: what each trade gets after CIS, and the total. ⬇ Payment file: one line per trade (name, sort
   code, account, amount, reference) to upload to the bank's bulk payments, and the invoices go "In the pay run" for
   that day. When the bank statement comes in, a payment of that amount marks the invoice paid and links it
   (atpMatchBank). Or ✓ I've paid them marks them paid straight away. Trades' bank details are kept owner-only in
   todos/paybank, filled in once from their invoice. */
const PAYRUN = (() => {
  const nextFri = () => {
    const d = new Date();
    d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
    return iso(d);
  };
  const bankOf = (who) => ((S.payBank || {}).bank || {})[who] || {};
  const hasBank = (who) => {
    const b = bankOf(who);
    return !!(b.sort && b.acc);
  };
  const payOf = (v) => {
    const br = invCisBreak(v, v.who);
    return br ? br.pay : +v.amount || 0;
  };
  /* approved, not paid: the invoices waiting to be paid */
  const due = () =>
    allTeam("invoices")
      .filter(isInv)
      .filter((v) => (v.status || "sent") === "approved" && +v.amount > 0)
      .sort(
        (a, b) => nameOf(a.who).localeCompare(nameOf(b.who)) || (a.sentAt || 0) - (b.sentAt || 0),
      );
  const count = () => due().length;
  const total = () => sdR2(due().reduce((a, v) => a + payOf(v), 0));
  let off = new Set();
  let payDay = "";
  const key = (v) => v.who + "|" + v.id;
  /* BACS: name and reference up to 18 letters, sort code 6 digits, account 8 */
  const clip = (s, n) =>
    String(s || "")
      .replace(/[^A-Za-z0-9 .&/-]/g, "")
      .trim()
      .slice(0, n);
  const digits = (s) => String(s || "").replace(/\D/g, "");
  function open() {
    if (!payDay) payDay = nextFri();
    const list = due();
    const byWho = {};
    list.forEach((v) => (byWho[v.who] = byWho[v.who] || []).push(v));
    const picked = list.filter((v) => !off.has(key(v)));
    const sum = (f) => sdR2(picked.reduce((a, v) => a + f(v), 0));
    const gross = sum((v) => +v.amount || 0),
      pay = sum(payOf);
    const groups = Object.entries(byWho)
      .map(([who, vs]) => {
        const b = bankOf(who);
        const tp = sdR2(vs.filter((v) => !off.has(key(v))).reduce((a, v) => a + payOf(v), 0));
        return `<section class="card prn-who" data-w="${esc(who)}"><div class="cardbody">
        <div class="prn-head"><b>${esc(nameOf(who))}</b><b class="prn-tp">${gbp(tp)}</b></div>
        <div class="prn-bank">${hasBank(who) ? `🏦 ${esc(b.name || nameOf(who))} · ${esc(b.sort)} · ${esc(b.acc)}` : "🏦 No bank details yet"} <button type="button" class="pillbtn prn-bed">${hasBank(who) ? "Change" : "+ Add bank details"}</button></div>
        ${vs
          .map((v) => {
            const br = invCisBreak(v, who);
            return `<label class="prn-inv"><input type="checkbox" class="prn-tick" data-k="${esc(key(v))}"${off.has(key(v)) ? "" : " checked"}><span><b>Invoice ${esc(v.number || "")}</b>${v.invDate ? ` · ${esc(shortDay(v.invDate))}` : ""}${v.payRun ? ` · <span class="tag">In the pay run for ${esc(shortDay(v.payRun))}</span>` : ""}<br><small>${gbp(v.amount)}${br ? ` − CIS ${gbp(br.ded)} (${br.rate}% of labour ${gbp(br.lab)})` : ""}</small></span><b>${gbp(payOf(v))}</b></label>`;
          })
          .join("")}</div></section>`;
      })
      .join("");
    openViewer(`<div class="prn-page"><h2>💷 Pay run</h2>
      <div class="who">Every trade's invoice you've approved and not paid yet. Untick any to leave for another week.</div>
      ${
        list.length
          ? `<label for="prn-day" class="prn-day">Paying on<input id="prn-day" type="date" value="${esc(payDay)}"></label>
      <div class="totals"><div class="tot"><div class="n">${gbp(gross)}</div><div class="l">Invoices (${picked.length} ticked)</div></div>${Math.abs(gross - pay) > 0.005 ? `<div class="tot"><div class="n">${gbp(sdR2(gross - pay))}</div><div class="l">CIS kept for HMRC</div></div>` : ""}<div class="tot hi"><div class="n">${gbp(pay)}</div><div class="l">To pay ${esc(shortDay(payDay))}</div></div></div>
      ${groups}
      <div class="actions"><button type="button" class="btn primary" id="prn-file">⬇ Payment file for the bank</button><button type="button" class="btn" id="prn-copy">📋 Copy the list</button><button type="button" class="btn" id="prn-paid">✓ I've paid them</button></div>
      <div class="who">The payment file is a spreadsheet (CSV) with each trade's name, sort code, account number, amount and reference – upload it in your bank's bulk or batch payments. When the payments are on a bank statement you bring into Accounts, these invoices are marked paid by themselves. Or tap ✓ I've paid them once the money has gone.</div>`
          : `<div class="empty"><strong>Nothing to pay</strong>Approve a trade's invoice (Trades' invoices › View details) and it comes here.</div>`
      }</div>`);
    if (!list.length) return;
    $("prn-day").onchange = () => {
      payDay = $("prn-day").value || nextFri();
      open();
    };
    document.querySelectorAll("#viewer-body .prn-tick").forEach(
      (c) =>
        (c.onchange = () => {
          if (c.checked) off.delete(c.dataset.k);
          else off.add(c.dataset.k);
          open();
        }),
    );
    document
      .querySelectorAll("#viewer-body .prn-who")
      .forEach((s) => (s.querySelector(".prn-bed").onclick = () => editBank(s.dataset.w)));
    $("prn-file").onclick = () => file(picked);
    $("prn-copy").onclick = async () => {
      const txt =
        `Pay run ${shortDay(payDay)}\n` +
        Object.entries(byWho)
          .map(([who, vs]) => {
            const p = vs.filter((v) => !off.has(key(v)));
            return p.length
              ? `${nameOf(who)}: ${gbp(sdR2(p.reduce((a, v) => a + payOf(v), 0)))} (invoice ${p.map((v) => v.number || "").join(", ")})`
              : "";
          })
          .filter(Boolean)
          .join("\n") +
        `\nTotal ${gbp(pay)}`;
      try {
        await navigator.clipboard.writeText(txt);
        toast("Copied");
      } catch (e) {
        toast("Couldn't copy on this device");
      }
    };
    $("prn-paid").onclick = () => paidAll(picked);
  }
  async function file(picked) {
    if (!picked.length) return toast("Tick at least one invoice");
    const by = {};
    picked.forEach((v) => (by[v.who] = by[v.who] || []).push(v));
    const missing = Object.keys(by).filter((w) => !hasBank(w));
    if (missing.length)
      return toast("Add bank details for " + missing.map((w) => nameOf(w)).join(", ") + " first");
    const ref = (vs) =>
      clip(
        coName().split(" ")[0].toUpperCase() + " " + vs.map((v) => v.number || "").join(" "),
        18,
      );
    const rows = [["Name", "Sort code", "Account number", "Amount", "Reference"]].concat(
      Object.entries(by).map(([w, vs]) => {
        const b = bankOf(w);
        return [
          clip(b.name || nameOf(w), 18),
          digits(b.sort),
          digits(b.acc),
          sdR2(vs.reduce((a, v) => a + payOf(v), 0)).toFixed(2),
          ref(vs),
        ];
      }),
    );
    csvSave(`Pay run ${payDay}.csv`, rows);
    /* in the pay run for that day: the bank statement marks them paid */
    try {
      for (const v of picked)
        if (v.payRun !== payDay) await S.db.doc(tiuPath(v.who, v.id)).update({ payRun: payDay });
      picked.forEach((v) => (v.payRun = payDay));
    } catch (e) {
      toast("The file's made, but couldn't note the pay run. Check your connection.");
    }
    open();
  }
  function paidAll(picked) {
    if (!picked.length) return toast("Tick at least one invoice");
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Mark as paid"><b>Mark ${picked.length} invoice${picked.length === 1 ? "" : "s"} as paid on ${esc(shortDay(payDay))}?</b><div class="who">Only once the money has gone. They count in the accounts and the CIS return straight away, and each trade sees theirs as paid.</div>
      <div class="dimbtns"><button type="button" class="btn primary" id="prn-yes">✓ Yes, they're paid</button><button type="button" class="btn" id="prn-no">Cancel</button></div></div>`;
    document.body.appendChild(d);
    $("prn-no").onclick = () => d.remove();
    $("prn-yes").onclick = async () => {
      d.remove();
      const now = Date.now();
      let n = 0;
      try {
        for (const v of picked) {
          await S.db.doc(tiuPath(v.who, v.id)).update({
            status: "paid",
            paidAt: now,
            paidOn: payDay,
            paidRef: "Pay run " + payDay,
            paidHow: "bank",
            receivedAt: v.receivedAt || now,
            approvedAt: v.approvedAt || now,
          });
          n++;
        }
        toast(`${n} invoice${n === 1 ? "" : "s"} marked paid`);
      } catch (e) {
        toast(`Marked ${n} paid, then couldn't save. Check your connection.`);
      }
      setTimeout(open, 600);
    };
  }
  function editBank(who) {
    const b = bankOf(who);
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Bank details"><b>🏦 ${esc(nameOf(who))}'s bank details</b><div class="who">From their invoice. Only you see these.</div>
      <label for="prb-n">Name on the account<input id="prb-n" maxlength="40" value="${esc(b.name || nameOf(who))}"></label>
      <div class="grid2"><label for="prb-s">Sort code<input id="prb-s" inputmode="numeric" maxlength="8" placeholder="12-34-56" value="${esc(b.sort || "")}"></label><label for="prb-a">Account number<input id="prb-a" inputmode="numeric" maxlength="8" placeholder="12345678" value="${esc(b.acc || "")}"></label></div>
      <div class="err" id="prb-err" hidden></div>
      <div class="dimbtns"><button type="button" class="btn primary" id="prb-ok">Save</button><button type="button" class="btn" id="prb-x">Cancel</button></div></div>`;
    document.body.appendChild(d);
    $("prb-x").onclick = () => d.remove();
    $("prb-ok").onclick = async () => {
      const s = digits($("prb-s").value),
        a = digits($("prb-a").value);
      if (s.length !== 6 || a.length !== 8) {
        $("prb-err").textContent = "A sort code is 6 numbers and an account number 8.";
        $("prb-err").hidden = false;
        return;
      }
      const rec = Object.assign({ bank: {} }, S.payBank || {}, { kind: "paybank" });
      delete rec.id;
      rec.bank = Object.assign({}, rec.bank, {
        [who]: {
          name: $("prb-n").value.trim(),
          sort: s.replace(/(\d\d)(\d\d)(\d\d)/, "$1-$2-$3"),
          acc: a,
        },
      });
      try {
        await S.db.doc("todos/paybank").set(rec);
        S.payBank = Object.assign({ id: "paybank" }, rec);
        d.remove();
        toast("Bank details saved");
        open();
      } catch (e) {
        toast("Couldn't save. Check your connection.");
      }
    };
  }
  return { open, count, total };
})();
