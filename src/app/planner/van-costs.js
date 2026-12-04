/* ================= VAN COSTS: what each van costs to run – fuel and everything else from the bank, services, and the cost a mile ================= */
import { $, addDays, esc, gbp, iso, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { acAllTx, acUpdateTx } from "../sales/acct-data.js";
import { sdR2 } from "../sales/sales-calc.js";
export { VCO };
/* James, Dec 2026 ("all" – the accounts joined up). 🚐 Vehicles & plant › 💷 What each van costs. Every bank payment
   sorted as "Vans, fuel and travel" is put on a van: the one you picked, else the one whose number plate is in the
   bank's words, else the only van there is. Add the service and MOT costs from its history and you get what it cost
   over the last 12 months, a month, and – from its mileage readings (logged with a service, or 🛣 Add mileage) – a
   mile. Payments not on a van are listed underneath with a picker. The van is saved on the bank line (van: id);
   mileage readings on the equipment record (miles: [{ date, miles }]). */
const VCO = (() => {
  const vans = () => (S.equipment || []).filter((e) => e.kind === "vehicle" && !e.archived);
  const plate = (s) =>
    String(s || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
  /* which van a payment is for, or null */
  function vanOf(t, L) {
    const V = L || vans();
    if (t.van) return V.find((v) => v.id === t.van) || null;
    const d = plate(t.desc);
    const byReg = V.filter(
      (v) => plate((v.info || {}).reg).length >= 5 && d.includes(plate(v.info.reg)),
    );
    if (byReg.length === 1) return byReg[0];
    return V.length === 1 ? V[0] : null;
  }
  const from12 = () => iso(addDays(new Date(), -365));
  const vehTx = () => {
    const f = from12();
    return acAllTx().filter((t) => t.amt < 0 && t.cat === "veh" && t.date >= f);
  };
  /* every mileage reading: logged with a service, or added by hand */
  const readings = (v) =>
    (v.log || [])
      .filter((x) => +x.miles > 0)
      .map((x) => ({ date: x.date, miles: +x.miles }))
      .concat(
        (v.miles || []).filter((x) => +x.miles > 0).map((x) => ({ date: x.date, miles: +x.miles })),
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  function costs(v, txL, V) {
    const f = from12();
    const tx = (txL || vehTx()).filter((t) => {
      const w = vanOf(t, V);
      return w && w.id === v.id;
    });
    const bank = sdR2(tx.reduce((a, t) => a - t.amt, 0));
    const svc = sdR2(
      (v.log || []).filter((x) => x.date >= f && +x.cost > 0).reduce((a, x) => a + +x.cost, 0),
    );
    const total = sdR2(bank + svc);
    const r = readings(v).filter((x) => x.date >= f);
    const miles = r.length >= 2 ? r[r.length - 1].miles - r[0].miles : 0;
    return {
      tx,
      bank,
      svc,
      total,
      month: sdR2(total / 12),
      miles: miles > 0 ? miles : 0,
      perMile: miles > 0 ? Math.round((total / miles) * 100) / 100 : 0,
      last: readings(v).slice(-1)[0] || null,
    };
  }
  function open() {
    const V = vans();
    const txL = vehTx();
    const loose = txL.filter((t) => !t.van && !vanOf(t, V));
    openViewer(`<div class="vco"><div class="vhead"><b>💷 What each van costs</b></div>
      <div class="who">The last 12 months: fuel and everything else sorted as <b>Vans, fuel and travel</b> in the bank, plus services and MOTs from each van's history. Add mileage readings and it works out the cost a mile.</div>
      ${
        V.length
          ? V.map((v) => {
              const c = costs(v, txL, V);
              return `<section class="card vco-van" data-e="${esc(v.id)}"><div class="cardbody"><b>🚐 ${esc(v.name)}</b>${(v.info || {}).reg ? ` <span class="who">${esc(v.info.reg)}</span>` : ""}
              <div class="vco-tiles"><div class="vco-t"><small>Last 12 months</small><b>${gbp(c.total)}</b></div><div class="vco-t"><small>A month</small><b>${gbp(c.month)}</b></div><div class="vco-t"><small>A mile</small><b>${c.perMile ? gbp(c.perMile) : "–"}</b></div></div>
              <div class="who">${c.tx.length} bank payment${c.tx.length === 1 ? "" : "s"} ${gbp(c.bank)}${c.svc ? ` · services and MOTs ${gbp(c.svc)}` : ""}${c.miles ? ` · ${c.miles.toLocaleString("en-GB")} miles` : ""}${c.last ? ` · last reading ${c.last.miles.toLocaleString("en-GB")} on ${esc(shortDay(c.last.date))}` : " · no mileage yet"}</div>
              <div class="actions"><button type="button" class="btn vco-mi" data-e="${esc(v.id)}">🛣 Add mileage</button>${c.tx.length ? `<button type="button" class="btn vco-see" data-e="${esc(v.id)}">See the payments</button>` : ""}</div>
              <div class="vco-list" id="vco-l-${esc(v.id)}" hidden>${c.tx
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map(
                  (t) =>
                    `<div class="drow"><span>${esc(shortDay(t.date))} · ${esc(t.desc)}</span><span>${gbp(-t.amt)}</span></div>`,
                )
                .join("")}</div></div></section>`;
            }).join("")
          : '<div class="empty"><strong>No vans yet</strong>Add your vans in Setup (or 🚐 Vehicles &amp; plant), with their number plates.</div>'
      }
      ${
        loose.length && V.length
          ? `<div class="flabel" style="margin-top:14px">Not on a van yet (${loose.length})</div><div class="who">Pick the van for each – next time a payment with the same number plate goes on by itself.</div>${loose
              .map(
                (t) =>
                  `<div class="vco-loose"><span>${esc(shortDay(t.date))} · ${esc(t.desc)} <b>${gbp(-t.amt)}</b></span><select class="vco-pick" data-k="${esc(t.rec + "|" + t.id)}" aria-label="Which van"><option value="">Which van?</option>${V.map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("")}<option value="-">Not a van (travel)</option></select></div>`,
              )
              .join("")}`
          : ""
      }</div>`);
    document.querySelectorAll(".vco-see").forEach(
      (b) =>
        (b.onclick = () => {
          const l = $("vco-l-" + b.dataset.e);
          if (l) l.hidden = !l.hidden;
        }),
    );
    document
      .querySelectorAll(".vco-mi")
      .forEach((b) => (b.onclick = () => addMiles(V.find((v) => v.id === b.dataset.e))));
    document.querySelectorAll(".vco-pick").forEach(
      (s) =>
        (s.onchange = async () => {
          if (!s.value) return;
          await acUpdateTx({ [s.dataset.k]: { van: s.value } });
          toast(s.value === "-" ? "Left off the vans" : "Put on the van");
          open();
        }),
    );
  }
  function addMiles(v) {
    if (!v) return;
    const last = readings(v).slice(-1)[0];
    openSheet(
      `<h3 id="sheettitle">🛣 Mileage: ${esc(v.name)}</h3>
      <div class="grid2"><label for="vco-d">Date<input id="vco-d" type="date" value="${esc(iso(new Date()))}"></label><label for="vco-m">Miles on the clock<input id="vco-m" inputmode="numeric" maxlength="7"${last ? ` placeholder="last ${last.miles}"` : ""}></label></div>
      ${formFoot(false, "Save")}`,
      async () => {
        const m = Math.round(+String($("vco-m").value).replace(/[^0-9.]/g, ""));
        if (!(m > 0)) return showErr("Put the miles on the clock");
        if (last && m < last.miles)
          return showErr(`That's less than the last reading (${last.miles})`);
        try {
          await S.db.doc("equipment/" + v.id).update({
            miles: (v.miles || []).concat([
              { date: $("vco-d").value || iso(new Date()), miles: m },
            ]),
          });
          closeForm();
          toast("Mileage saved");
          setTimeout(open, 300);
        } catch (e) {
          showErr("Couldn't save – check your connection");
        }
      },
      "vco-m",
    );
  }
  return { open, vanOf, costs };
})();
