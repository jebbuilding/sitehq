/* ================= YOUR OWN PAY: what you've taken out – dividends and director's loan, or drawings – and whether what's in the bank covers the tax ================= */
import { $, esc, gbp, iso, shortDay, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { acAllTx, acBalance, acCfg, acSaveCfg, acUpdateTx } from "./acct-data.js";
import { acRcptParts } from "./acct-receipts.js";
import { DVP } from "./dividend-papers.js";
import { MLG } from "./own-mileage.js";
import { sdR2, sdTaxYear } from "./sales-calc.js";
export { YPY };
/* James, Dec 2026 ("all" – the accounts joined up). On Accounts › 💰 Tax, a 🙋 Your own pay card. Every bank payment
   sorted as "Your drawings / dividends" this tax year is added up. A limited company says, for each, whether it was a
   dividend or a director's loan (money paid back in, and receipts paid with your own money, bring the loan down):
   dividends more than the profit left after corporation tax are flagged (they'd count as a loan), a loan over £10,000
   is flagged (a benefit in kind), and the tax on your dividends (2026/27: £500 allowance, 10.75% / 35.75% / 39.35%,
   your salary assumed to use the personal allowance) is shown to put aside yourself. A sole trader sees drawings
   against the profit after tax. Both: what's in the bank against what to keep aside – enough, or short by how much.
   A payment's type is saved on the bank line (drw: "div" | "loan"). A guide, not tax advice. */
const YPY = (() => {
  let lastAfterTax = null;
  function divTax(d, salary) {
    const sal = Math.max(0, +salary || 0);
    const pa = Math.max(0, 12570 - sal);
    let left = Math.max(0, d - pa - 500);
    /* what's left of the basic rate band after the salary */
    const basicLeft = Math.max(0, 37700 - Math.max(0, sal - 12570));
    const b = Math.min(left, basicLeft);
    left -= b;
    const h = Math.min(left, Math.max(0, 125140 - 50270));
    left -= h;
    return sdR2(b * 0.1075 + h * 0.3575 + left * 0.3935);
  }
  function figures(type, profit, tax) {
    const today = iso(new Date());
    const ty = sdTaxYear(today);
    const from = ty + "-04-06";
    const tx = acAllTx().filter((t) => t.cat === "draw" && t.date >= from && t.date <= today);
    const out = tx.filter((t) => t.amt < 0);
    const back = tx.filter((t) => t.amt > 0);
    const taken = sdR2(out.reduce((a, t) => a - t.amt, 0));
    const div = sdR2(out.filter((t) => t.drw === "div").reduce((a, t) => a - t.amt, 0));
    const own = sdR2(
      (S.acRcpts || [])
        .filter(
          (r) =>
            r.status === "done" &&
            r.paid === "own" &&
            r.type !== "credit" &&
            r.date >= from &&
            r.date <= today,
        )
        .reduce((a, r) => a + acRcptParts(r).reduce((b, p) => b + p.net + p.vat, 0), 0),
    );
    const loanOut = sdR2(out.filter((t) => t.drw === "loan").reduce((a, t) => a - t.amt, 0));
    /* mileage in your own vehicle: the company owes you it */
    const mil = MLG.claim(from, today).amt;
    const loan = sdR2(loanOut - back.reduce((a, t) => a + t.amt, 0) - own - mil);
    const notSaid = out.filter((t) => t.drw !== "div" && t.drw !== "loan");
    const bank = sdR2(acCfg().accounts.reduce((a, x) => a + (+acBalance(x) || 0), 0));
    return {
      out,
      taken,
      div,
      loan,
      own,
      mil,
      notSaid,
      afterTax: sdR2(profit - tax),
      divTax:
        type === "ltd" ? divTax(div, acCfg().dirSalary != null ? acCfg().dirSalary : 12570) : 0,
      bank,
    };
  }
  function cardHtml(type, profit, tax, aside) {
    if (!type) return "";
    const f = figures(type, profit, tax);
    lastAfterTax = f.afterTax;
    const ltd = type === "ltd";
    const short = sdR2(aside - f.bank);
    return `<section class="card ypy-card"><div class="cardbody"><b>🙋 Your own pay</b>
      <div class="who">Bank payments sorted as <b>Your drawings / dividends</b> since 6 April.</div>
      <div class="drow"><span>Taken out this tax year</span><b>${gbp(f.taken)}</b></div>
      ${
        ltd
          ? `<div class="drow"><span>As dividends</span><span>${gbp(f.div)}</span></div>
        <div class="drow"><span>Director's loan you owe the company${f.own || f.mil ? ` (after ${[f.own ? `${gbp(f.own)} you paid with your own money` : "", f.mil ? `${gbp(f.mil)} mileage` : ""].filter(Boolean).join(" and ")})` : ""}</span><span>${gbp(Math.max(0, f.loan))}</span></div>
        ${f.loan < 0 ? `<div class="drow"><span>The company owes you</span><span>${gbp(-f.loan)}</span></div>` : ""}
        <div class="drow"><span>Profit left after corporation tax</span><span>${gbp(f.afterTax)}</span></div>
        ${f.div > f.afterTax + 0.005 ? `<div class="notice ypy-warn">⚠️ Your dividends are more than the profit left after tax (${gbp(f.afterTax)}). The extra can't legally be a dividend – it'd be a director's loan. Talk to your accountant.</div>` : ""}
        ${f.loan > 10000 ? `<div class="notice ypy-warn">⚠️ Your director's loan is over £10,000 – that's a taxable benefit, and if it isn't paid back within 9 months of the year end the company pays 33.75% extra tax on it (paid back when you repay).</div>` : ""}
        ${f.div ? `<div class="drow ypy-dtax"><span>Tax on your dividends, for you to put aside yourself (paid by 31 January)</span><b>${gbp(f.divTax)}</b></div>` : ""}
        <label class="ypy-sal" for="ypy-sal">Your salary from the company this year £<input id="ypy-sal" inputmode="decimal" maxlength="9" value="${esc(String(acCfg().dirSalary != null ? acCfg().dirSalary : 12570))}"></label>
        ${
          f.notSaid.length
            ? `<div class="flabel">Say what each one was (${f.notSaid.length})</div>${f.notSaid
                .map(
                  (t) =>
                    `<div class="ypy-row"><span>${esc(shortDay(t.date))} · ${esc(t.desc)} <b>${gbp(-t.amt)}</b></span><span class="seg ypy-seg" data-k="${esc(t.rec + "|" + t.id)}"><button type="button" data-v="div">Dividend</button><button type="button" data-v="loan">Loan</button></span></div>`,
                )
                .join("")}`
            : ""
        }${DVP.listHtml(f.out.filter((t) => t.drw === "div"))}`
          : `<div class="drow"><span>Profit after tax</span><span>${gbp(f.afterTax)}</span></div>
        <div class="drow"><span>Left in the business</span><span>${gbp(sdR2(f.afterTax - f.taken))}</span></div>
        ${f.taken > f.afterTax + 0.005 ? `<div class="notice ypy-warn">⚠️ You've taken out more than the profit after tax – the tax bill will have to come from money you've already spent.</div>` : ""}`
      }
      ${
        acCfg().accounts.length
          ? `<div class="drow ${short > 0.005 ? "ypy-short" : "ypy-ok"}"><span>In the bank ${gbp(f.bank)} – to keep aside ${gbp(aside)}</span><b>${short > 0.005 ? `Short by ${gbp(short)}` : "✓ Enough"}</b></div>`
          : ""
      }
      <div class="who">A guide, not tax advice: your accountant has the final word.</div></div></section>`;
  }
  function wire(redraw) {
    DVP.wire(redraw, lastAfterTax);
    document.querySelectorAll(".ypy-seg button").forEach(
      (b) =>
        (b.onclick = async () => {
          await acUpdateTx({ [b.parentNode.dataset.k]: { drw: b.dataset.v } });
          toast(b.dataset.v === "div" ? "Marked as a dividend" : "Marked as a director's loan");
          redraw();
        }),
    );
    if ($("ypy-sal"))
      $("ypy-sal").onchange = async () => {
        const v = +String($("ypy-sal").value).replace(/[^0-9.]/g, "") || 0;
        await acSaveCfg({ dirSalary: v });
        $("ypy-sal").blur();
        redraw();
      };
  }
  return { cardHtml, wire, figures, divTax };
})();
