/* ================= PEOPLE'S RATES: what each person is paid, what they're charged out at, what they really cost, in one place ================= */
import { $, esc, gbp, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { nameOf, teamIds } from "../owner/owner.js";
import { nlGo } from "../owner/today.js";
import { EMP_TYPES } from "../people/employment-types.js";
import { wcCalc, wcOpen } from "../people/wage-calc.js";
import { empTypeOf } from "../sites/job-details.js";
export { RTS };
/* James, Dec 2026: "in accounts ... the place that links to wage calculator and other places ... that has the amount i
   charge them out at and what they cost me". Accounts › 👥 Rates: one line per person – the hourly rate they're paid
   (the same one as Timesheets › Close the week and payroll: todos/payrates), the rate they're charged out at (the
   same one as day work: todos/dwrates, blank = the standard rate), what they really cost an hour (an employee: the
   wage calculator's figure – their saved calculation if there's one under their name, else worked out from their
   rate with the usual pension and holiday; a subcontractor: their rate) and what's made on each hour. Change a rate
   here and it changes everywhere. Its own screen too (James, Dec 2026: "its own screen for what each person cost per
   hour and i can open the wage calculator and get it to work out the details and save what it created"): People and
   Accounts › 💷 Cost per hour; 💷 Work it out opens the wage calculator for that person, saved with their uid. */
const RTS = (() => {
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  const payOf = (id) => +((S.payRates || {}).per || {})[id] || 0;
  const ownCharge = (id) => ((S.dwRates || {}).per || {})[id];
  /* their own wage calculation: saved from here (it keeps who it's for), or one saved under their name */
  function savedOf(id) {
    const nm = String(nameOf(id) || "")
      .trim()
      .toLowerCase();
    const L = S.wageCalcs || [];
    return (
      L.find((w) => w.uid === id) ||
      L.find(
        (w) =>
          !w.uid &&
          String(w.name || "")
            .trim()
            .toLowerCase() === nm,
      ) ||
      null
    );
  }
  function costOf(id) {
    const pay = payOf(id);
    if (empTypeOf(id) !== "employed") return { v: pay, how: pay ? "their rate" : "" };
    const nm = String(nameOf(id) || "")
      .trim()
      .toLowerCase();
    const saved = savedOf(id);
    if (saved) return { v: r2(wcCalc(saved).perHour), how: "their wage calculation" };
    if (!pay) return { v: 0, how: "" };
    return { v: r2(wcCalc({ name: nm, rate: pay }).perHour), how: "worked out from their rate" };
  }
  function view(tabs) {
    const ids = teamIds()
      .filter((id) => empTypeOf(id) !== "company" || payOf(id) || ownCharge(id) != null)
      .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
    const def = (S.dwRates || {}).def || "";
    $("main").innerHTML = `<div class="ac-page rts">${tabs}
      <div class="who">What each person really costs you an hour, against what you pay them and charge them out at. 💷 Work it out opens the wage calculator with their name and pay rate filled in – change anything (holiday, pension, van), Save, and their cost per hour shows here. Change one here and it changes everywhere: the pay rate is the one in Timesheets › Close the week and payroll, the charge-out rate is the one on day work sheets. "Costs you" is from the 💷 wage calculator.</div>
      <label for="rts-def" class="rts-defl">Standard charge-out rate £ an hour<input id="rts-def" inputmode="decimal" value="${esc(def)}" placeholder="e.g. 35"></label>
      ${
        ids.length
          ? `<div class="tablewrap"><table class="rts-tbl"><thead><tr><th>Person</th><th>Paid £/hr</th><th>Charged out £/hr</th><th>Costs you £/hr</th><th>You make £/hr</th></tr></thead><tbody>${ids
              .map((id) => {
                const c = costOf(id);
                const ch =
                  ownCharge(id) != null && ownCharge(id) !== "" ? +ownCharge(id) : +def || 0;
                const m = ch && c.v ? r2(ch - c.v) : null;
                return `<tr><td><b>${esc(nameOf(id))}</b><small>${esc(EMP_TYPES[empTypeOf(id)] || "")}</small></td>
                <td><input class="rts-pay" data-w="${esc(id)}" inputmode="decimal" value="${esc(payOf(id) || "")}" aria-label="Pay rate for ${esc(nameOf(id))}"></td>
                <td><input class="rts-ch" data-w="${esc(id)}" inputmode="decimal" value="${esc(ownCharge(id) != null ? ownCharge(id) : "")}" placeholder="${esc(def || "")}" aria-label="Charge-out rate for ${esc(nameOf(id))}"></td>
                <td>${c.v ? gbp(c.v) : "–"}<small>${esc(c.how)}</small>${empTypeOf(id) === "employed" ? `<button type="button" class="pillbtn rts-calc" data-w="${esc(id)}">${savedOf(id) ? "💷 Their calculation" : "💷 Work it out"}</button>` : ""}</td>
                <td class="${m != null && m < 0 ? "rts-neg" : ""}">${m != null ? gbp(m) : "–"}</td></tr>`;
              })
              .join("")}</tbody></table></div>`
          : `<div class="nothing">No one added yet.</div>`
      }
      <div class="actions"><button type="button" class="btn" id="rts-wc">💷 Open the wage calculator</button></div></div>`;
    wire();
  }
  const num = (v) => {
    const s = String(v).replace(/[£,\s]/g, "");
    return s === "" ? "" : Math.max(0, +s || 0);
  };
  function wire() {
    $("rts-wc").onclick = () => nlGo("wages");
    /* the wage calculator for one person: their saved calculation, or a new one with their name and pay rate in it,
       saved against them so their cost per hour shows here */
    document.querySelectorAll("#main .rts-calc").forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.w;
          const sv = savedOf(id);
          wcOpen(
            sv
              ? Object.assign({ uid: id }, sv)
              : { uid: id, name: nameOf(id), rate: payOf(id) || 0 },
          );
        }),
    );
    $("rts-def").onchange = (e) => saveDw({ def: +num(e.target.value) || 0 });
    document.querySelectorAll("#main .rts-ch").forEach(
      (i) =>
        (i.onchange = () => {
          const per = Object.assign({}, (S.dwRates || {}).per || {});
          const v = num(i.value);
          if (v === "") delete per[i.dataset.w];
          else per[i.dataset.w] = v;
          saveDw({ per });
        }),
    );
    document.querySelectorAll("#main .rts-pay").forEach(
      (i) =>
        (i.onchange = async () => {
          const per = Object.assign({}, (S.payRates || {}).per || {}, {
            [i.dataset.w]: +num(i.value) || 0,
          });
          S.payRates = Object.assign({}, S.payRates || {}, {
            id: "payrates",
            kind: "payrates",
            per,
          });
          render();
          try {
            await S.db.doc("todos/payrates").set({ kind: "payrates", per, updated: Date.now() });
          } catch (e) {
            toast("Couldn't save the rate");
          }
        }),
    );
  }
  async function saveDw(o) {
    const d = Object.assign({ kind: "dwrates", def: 0, per: {} }, S.dwRates || {}, o, {
      updated: Date.now(),
    });
    delete d.id;
    S.dwRates = Object.assign({ id: "dwrates" }, d);
    render();
    try {
      await S.db.doc("todos/dwrates").set(d);
    } catch (e) {
      toast("Couldn't save the rate");
    }
  }
  return { view };
})();
