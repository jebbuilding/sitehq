/* ================= PAYROLL OVERVIEW: what the wages cost and who the money goes to, with the Employment Allowance ================= */
import { $, esc, gbp, iso, parse, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, sheetEnterNext, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { nameOf } from "../owner/owner.js";
import { PLN } from "./pay-lines.js";
import { PYR } from "./payroll.js";
import { sdTaxYear } from "./sales-calc.js";
export { PYO };
/* James, 23 Dec 2026: "I need to see it as a better overview and have where I can include my employer NI allowance".
   The first page of Accounts › 👛 Payroll. For the pay run coming up, or the tax year so far: what it all costs, split
   into what goes to the employees, to HMRC and to the pension; the same for each employee; what's still to pay and by
   when; and the year month by month. 🎁 The Employment Allowance (payroll cfg ea[taxYear] { on, amount, used, from }) comes
   off the employer's NI from the tax month he picks until it's used up, everywhere HMRC's figure shows
   (sales/payroll.js › taxMonths). */
const PYO = (() => {
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  const sum = (L, k) => r2(L.reduce((a, l) => a + (+l[k] || 0), 0));
  /* where the money goes: ea is the allowance used against it */
  function flow(L, ea) {
    const sp = PYR.spBack(L);
    const f = {
      net: sum(L, "net"),
      gross: sum(L, "gross"),
      tax: sum(L, "tax"),
      eeNI: sum(L, "eeNI"),
      erNI: sum(L, "erNI"),
      slo: r2(sum(L, "slo") + sum(L, "pgl")),
      eePen: sum(L, "eePen"),
      erPen: sum(L, "erPen"),
      ea: r2(ea),
      sp,
    };
    f.hmrc = r2(f.tax + f.eeNI + f.slo + f.erNI - f.ea - f.sp);
    f.pen = r2(f.eePen + f.erPen);
    f.total = r2(f.net + f.hmrc + f.pen);
    return f;
  }
  const year = () => S.f.pyrTy || sdTaxYear(iso(new Date()));
  const row = (a, b, k) =>
    `<div class="drow"><span>${k ? `<b>${a}</b>` : a}</span><b>${PLN.signed(b)}</b></div>`;
  const runName = (d) =>
    d.freq === "monthly"
      ? parse(d.workFrom).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
      : "week to " + shortDay(d.workTo);
  function eaCard(ty, M) {
    const e = PYR.eaOf(ty);
    if (!e.on)
      return `<div class="card pyo-ea"><div class="cardbody"><div class="pyo-h"><b>🎁 Employment Allowance</b><button type="button" class="btn" id="pyo-ea">+ Add it</button></div><div class="who">If you claim it, up to ${gbp(PYR.EA_YEAR)} comes off your own National Insurance this tax year. Add it here and it comes off what you pay HMRC.</div></div></div>`;
    const here = r2(M.reduce((a, m) => a + m.ea, 0));
    const used = Math.min(e.amount, r2(e.used + here));
    return `<div class="card pyo-ea"><div class="cardbody"><div class="pyo-h"><b>🎁 Employment Allowance</b><button type="button" class="btn" id="pyo-ea">✎ Change</button></div>
      <div class="pyo-bar" role="img" aria-label="${gbp(used)} used of ${gbp(e.amount)}"><i style="width:${e.amount ? Math.min(100, (used / e.amount) * 100) : 0}%"></i></div>
      <div class="pyo-h"><span>${gbp(used)} used${e.used ? ` <span class="who">(${gbp(e.used)} before SiteHQ)</span>` : ""}</span><b>${gbp(r2(e.amount - used))} left</b></div></div></div>`;
  }
  function html() {
    const ty = year();
    const now = sdTaxYear(iso(new Date()));
    const today = iso(new Date());
    const M = PYR.taxMonths(ty);
    const runs = PYR.runsIn(ty);
    const lines = runs.flatMap((r) => r.lines || []);
    const next = ty === now ? PYR.next() : null;
    const d = next && next.lines.some((l) => l.gross > 0) ? next : null;
    const v = d && S.f.pyoW !== "year" ? "next" : "year";
    const L = v === "next" ? d.lines.filter((l) => l.gross > 0) : lines;
    const e = PYR.eaOf(ty);
    const eaUsed = r2(M.reduce((a, m) => a + m.ea, 0));
    const nextM = d ? M.find((m) => d.payDate >= m.from && d.payDate <= m.to) : null;
    const ea =
      v === "year"
        ? eaUsed
        : e.on && nextM && nextM.m >= e.from
          ? Math.max(0, Math.min(Math.max(0, sum(L, "erNI")), r2(e.amount - e.used - eaUsed)))
          : 0;
    const f = flow(L, ea);
    const who = new Map();
    L.forEach((l) => {
      const p = who.get(l.id) || { id: l.id, name: l.name || nameOf(l.id), L: [] };
      p.L.push(l);
      who.set(l.id, p);
    });
    const E = [...who.values()].map((p) => Object.assign(p, flow(p.L, 0)));
    const owed = PYR.taxMonths(ty - 1)
      .concat(M)
      .filter((m) => m.n && !m.paid && m.pay > 0);
    const part = (cls, t, amount, rows, note) =>
      `<div class="card pyo-p ${cls}"><div class="cardbody"><div class="pyo-h"><span>${t}</span><b class="pyo-big">${PLN.signed(amount)}</b></div>${rows}${note ? `<div class="who">${note}</div>` : ""}</div></div>`;
    const money = (n) => PLN.signed(n || 0);
    return `<div class="pyo"><div class="pyr-per"><button type="button" class="pillbtn" id="pyr-typ" aria-label="Tax year before">◀</button><b>Tax year ${ty}/${String(ty + 1).slice(2)}</b><button type="button" class="pillbtn" id="pyr-tyn" aria-label="Tax year after">▶</button></div>
    ${d ? `<div class="seg" id="pyo-w" role="group" aria-label="What to show"><button type="button" data-v="next" aria-pressed="${v === "next"}">Next pay run</button><button type="button" data-v="year" aria-pressed="${v === "year"}">Tax year so far</button></div>` : ""}
    ${
      L.length
        ? `<div class="pyo-top"><span>${v === "next" ? `💷 ${esc(runName(d))} – not finished yet` : `📊 ${runs.length} pay run${runs.length === 1 ? "" : "s"} finished in SiteHQ`}</span><b>${gbp(f.total)}</b><span class="who">what it costs you in all</span></div>
    <div class="pyo-ps">${part("pyo-a", "👷 To your employees", f.net, `${row("Pay before tax", f.gross)}${row("Take-home pay", f.net, 1)}`, `${E.length} employee${E.length === 1 ? "" : "s"}`)}
    ${part("pyo-b", "🧾 To HMRC", f.hmrc, `${row("Their tax", f.tax)}${row("Their National Insurance", f.eeNI)}${f.slo ? row("Student loans", f.slo) : ""}${row("Your National Insurance", f.erNI)}${f.ea ? row("🎁 Employment Allowance", -f.ea) : ""}${f.sp ? row("Maternity and paternity pay claimed back", -f.sp) : ""}`, "")}
    ${part("pyo-c", "🏦 To the pension", f.pen, `${row("Theirs", f.eePen)}${row("Yours", f.erPen)}`, "")}</div>
    ${v === "next" ? `<div class="actions"><button type="button" class="btn primary" id="pyo-run">💷 Open this pay run</button></div>` : ""}`
        : `<div class="empty"><strong>No pay runs in this tax year yet</strong>Finish one in 💷 Pay employees and it shows here.</div>`
    }
    ${eaCard(ty, M)}
    ${
      owed.length
        ? `<div class="flabel">Still to pay HMRC</div>${owed
            .map(
              (m) =>
                `<div class="pyo-owe"><span><b>${gbp(m.pay)}</b> <span class="who">${esc(shortDay(m.from))} – ${esc(shortDay(m.to))}${m.ea ? ` · ${gbp(m.ea)} allowance taken off` : ""}</span></span><span>by ${esc(shortDay(m.due))}${m.due < today ? ' <span class="tag bad">Overdue</span>' : ""}</span></div>`,
            )
            .join("")}<div class="who">Tick them paid in 🧾 HMRC and pension.</div>`
        : ""
    }
    ${
      E.length
        ? `<div class="flabel">Each employee – ${v === "next" ? esc(runName(d)) : "tax year so far"}</div><div class="tablewrap"><table class="pyr-tbl pyo-e"><thead><tr><th>Employee</th><th>Costs you</th><th>Pay before tax</th><th>Tax</th><th>Their NI</th><th>Their pension</th><th>Take-home</th><th>Your NI</th><th>Your pension</th></tr></thead><tbody>${E.map(
            (p) =>
              `<tr><td><b>${esc(p.name)}</b></td><td><b>${money(p.total)}</b></td><td>${money(p.gross)}</td><td>${money(p.tax)}</td><td>${money(p.eeNI)}</td><td>${money(p.eePen)}</td><td>${money(p.net)}</td><td>${money(p.erNI)}</td><td>${money(p.erPen)}</td></tr>`,
          ).join(
            "",
          )}</tbody><tfoot>${f.ea ? `<tr><td>🎁 Employment Allowance</td><td>${PLN.signed(-f.ea)}</td><td></td><td></td><td></td><td></td><td></td><td>${PLN.signed(-f.ea)}</td><td></td></tr>` : ""}<tr><td>Total</td><td>${money(f.total)}</td><td>${money(f.gross)}</td><td>${money(f.tax)}</td><td>${money(f.eeNI)}</td><td>${money(f.eePen)}</td><td>${money(f.net)}</td><td>${money(r2(f.erNI - f.ea))}</td><td>${money(f.erPen)}</td></tr></tfoot></table></div>`
        : ""
    }
    ${
      lines.length
        ? `<div class="flabel">Month by month – pay runs finished</div><div class="tablewrap"><table class="pyr-tbl pyo-m"><thead><tr><th>Tax month</th><th>Costs you</th><th>Pay before tax</th><th>To employees</th><th>To HMRC</th><th>To the pension</th></tr></thead><tbody>${M.filter(
            (m) => m.n,
          )
            .map((m) => {
              const x = flow(m.lines, m.ea);
              return `<tr><td>${esc(shortDay(m.from))} – ${esc(shortDay(m.to))}</td><td><b>${money(x.total)}</b></td><td>${money(x.gross)}</td><td>${money(x.net)}</td><td>${money(x.hmrc)}</td><td>${money(x.pen)}</td></tr>`;
            })
            .join("")}</tbody></table></div>`
        : ""
    }</div>`;
  }
  function eaForm(ty) {
    const e = PYR.eaOf(ty);
    const M = PYR.taxMonths(ty);
    /* a month already paid to HMRC stays as it was paid */
    const lastPaid = M.filter((m) => m.paid).pop();
    const from = e.on ? e.from : Math.min(12, lastPaid ? lastPaid.m + 1 : 1);
    openSheet(
      `<h3 id="sheettitle">🎁 Employment Allowance ${ty}/${String(ty + 1).slice(2)}</h3>
      <label class="inl"><input type="checkbox" id="pyo-on" checked> We claim the Employment Allowance</label>
      <div class="grid2"><label for="pyo-am">Allowance for the year £<input id="pyo-am" inputmode="decimal" value="${e.amount.toFixed(2)}"></label><label for="pyo-us">Already used, before SiteHQ £<input id="pyo-us" inputmode="decimal" value="${e.used ? e.used.toFixed(2) : ""}" placeholder="0.00"></label></div>
      <label for="pyo-fr">Take it off from<select id="pyo-fr">${M.map((m) => `<option value="${m.m}"${m.m === from ? " selected" : ""}>${esc(shortDay(m.from))} – ${esc(shortDay(m.to))}</option>`).join("")}</select></label>
      <div class="who">It only comes off your own National Insurance, not the tax or your employees' part, and stops when it's used up. "Already used" is what came off your NI earlier this tax year through other software or your accountant.</div>
      <div class="who"><b>You have to claim it from HMRC too</b> – in your payroll software, HMRC's Basic PAYE Tools or through your accountant. SiteHQ doesn't send the claim. A company can't claim if the only person paid above £5,000 a year is a director, and linked companies share one allowance.</div>${formFoot(false, "Save")}`,
      async () => {
        const n = (k) => +$(k).value.replace(/[£,\s]/g, "");
        const amount = n("pyo-am"),
          used = n("pyo-us");
        const on = $("pyo-on").checked;
        if (on && !(amount > 0)) return showErr("Put in the allowance for the year.");
        if (on && !(used >= 0)) return showErr("Already used needs to be a number, or left blank.");
        if (on && used > amount)
          return showErr("More is used than the allowance. Check the two figures.");
        try {
          await PYR.saveEa(ty, {
            on,
            amount: r2(amount),
            used: r2(used),
            from: +$("pyo-fr").value,
          });
        } catch (x) {
          return showErr("Couldn't save. Check your connection.");
        }
        closeForm();
        toast(on ? "Saved – it comes off what you pay HMRC" : "Allowance taken off");
        render();
      },
      null,
    );
    sheetEnterNext();
  }
  function wire() {
    if ($("pyo-ea")) $("pyo-ea").onclick = () => eaForm(year());
    if ($("pyo-run"))
      $("pyo-run").onclick = () => {
        S.f.pyrPick = null;
        S.f.pyrv = "run";
        render();
      };
    document.querySelectorAll("#pyo-w button").forEach(
      (b) =>
        (b.onclick = () => {
          S.f.pyoW = b.dataset.v;
          render();
        }),
    );
  }
  return { html, wire, eaForm };
})();
