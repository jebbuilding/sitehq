/* ================= MONEY ON TODAY: the money things waiting for James, on the Today page, each a tap ================= */
import { $, addDays, esc, gbp, iso, parse, shortDay } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { acAllTx } from "./acct-data.js";
import { acrSorted } from "./acct-reconcile.js";
import { cisLab, cisMonthOf, cisRange, cisRec, cisSubList } from "./cis-returns.js";
import { sdCalc, sdR2, sdSales, sdSet, sdStatus, sdTaxYear } from "./sales-calc.js";
import { txAsideNow } from "./tax-aside.js";
import { vtFiled, vtName, vtQuarters } from "./vat-return.js";
export { MNY };
/* James, Dec 2026 ("all" – the accounts joined up). A 💷 Money card on Today: what you're owed that's overdue, what
   to have put aside for tax, VAT and CIS, the CIS return due on the 19th, a VAT return due, bank payments not sorted
   and payments out with no receipt. Each line opens the right page in Accounts or CIS. Nothing to say, no card. */
const MNY = (() => {
  const go = (otab, f) => () => {
    S.otab = otab;
    Object.assign(S.f, f || {});
    render();
    window.scrollTo(0, 0);
  };
  function items() {
    const today = iso(new Date());
    const out = [];
    /* overdue customer invoices */
    const od = sdSales().filter((d) => d.type === "invoice" && sdStatus(d) === "overdue");
    if (od.length) {
      const tot = sdR2(od.reduce((a, d) => a + sdCalc(d).balance, 0));
      out.push({
        k: "od",
        l: `${od.length} invoice${od.length === 1 ? "" : "s"} overdue – ${gbp(tot)} owed to you`,
        bad: true,
        go: go("accounts", { act: "gp" }),
      });
    }
    /* CIS return: last month's, due on the 19th */
    if (cisSubList().length) {
      const curM = cisMonthOf(today);
      const prevM = cisMonthOf(iso(addDays(parse(cisRange(curM)[0]), -1)));
      /* the tax month that ended last (6th to 5th); its return is due on the 19th after */
      if (!cisRec(prevM).filedAt) {
        const d19 = iso(addDays(parse(cisRange(prevM)[1]), 14));
        out.push({
          k: "cis",
          l: `CIS return for ${cisLab(prevM)} – due ${shortDay(d19)}`,
          bad: today > d19,
          go: go("cis", { cisv: "month", cism: prevM }),
        });
      }
    }
    /* VAT: a quarter ended and not filed */
    if (sdSet().vatReg !== false) {
      const vq = vtQuarters(4)
        .filter((q) => q.to < today && !vtFiled(q))
        .reverse();
      if (vq.length)
        out.push({
          k: "vat",
          l:
            vq.length === 1
              ? `VAT return for ${vtName(vq[0])} – due ${shortDay(vq[0].due)}`
              : `${vq.length} VAT returns not marked as filed – the first was due ${shortDay(vq[0].due)}`,
          bad: today > vq[0].due,
          go: go("accounts", { act: "vat" }),
        });
    }
    /* the bank */
    const ty = sdTaxYear(today);
    const tx = acAllTx().filter((t) => t.date >= ty + "-04-06" && t.date <= today);
    const uns = tx.filter((t) => !acrSorted(t)).length;
    if (uns)
      out.push({
        k: "uns",
        l: `${uns} bank payment${uns === 1 ? "" : "s"} not sorted`,
        go: go("accounts", { act: "bank" }),
      });
    const from90 = iso(addDays(new Date(), -90));
    const nr = tx.filter(
      (t) =>
        t.amt < 0 &&
        t.date >= from90 &&
        !t.rcpt &&
        !t.link &&
        ["mat", "tools", "veh", "hire", "train", "oexp"].includes(t.cat),
    ).length;
    if (nr)
      out.push({
        k: "rc",
        l: `${nr} payment${nr === 1 ? "" : "s"} out with no receipt`,
        go: go("accounts", { act: "bank" }),
      });
    return out;
  }
  /* James, Dec 2026: "dont put money on the front page just a notification to look at something" – so Today has one
     line saying how many money things there are, with no figures; tapping it shows the list (and what to put aside). */
  function todayCard() {
    if (!S.owner || S.preview) return "";
    const n = items().length;
    if (!n) return "";
    return `<button type="button" class="mny-note" id="mny-note"><span aria-hidden="true">💷</span><span class="mny-rl">${n} money thing${n === 1 ? "" : "s"} to look at</span><span class="mny-chev" aria-hidden="true">›</span></button>`;
  }
  function listHtml() {
    const L = items();
    const a = txAsideNow();
    return `<section class="mny-card"><b>💷 Money</b>${
      a.aside > 0
        ? `<button type="button" class="mny-aside" id="mny-aside"><span>Put aside for tax, VAT${a.cis ? " and CIS" : ""} so far</span><b>${gbp(a.aside)}</b></button>`
        : ""
    }${L.map(
      (x, i) =>
        `<button type="button" class="mny-row${x.bad ? " mny-bad" : ""}" data-i="${i}" data-k="${x.k}"><span class="mny-rl">${esc(x.l)}</span><span class="mny-chev" aria-hidden="true">›</span></button>`,
    ).join("")}</section>`;
  }
  function openList() {
    const m = document.createElement("div");
    m.className = "dimask";
    m.innerHTML = `<div class="dimbox" role="dialog" aria-label="Money">${listHtml()}<div class="actions"><button type="button" class="btn" id="mny-close">Close</button></div></div>`;
    document.body.appendChild(m);
    const close = () => m.remove();
    m.onclick = (e) => {
      if (e.target === m) close();
    };
    $("mny-close").onclick = close;
    const L = items();
    m.querySelectorAll(".mny-row").forEach((b) => {
      const x = L[+b.dataset.i];
      if (x)
        b.onclick = () => {
          close();
          x.go();
        };
    });
    if ($("mny-aside"))
      $("mny-aside").onclick = () => {
        close();
        go("accounts", { act: "tx" })();
      };
  }
  function wireToday() {
    if ($("mny-note")) $("mny-note").onclick = openList;
  }
  return { todayCard, wireToday, items };
})();
