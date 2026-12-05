/* ================= YOUR OWN MILEAGE: business trips in your own car or van, claimed at HMRC's rates ================= */
import { $, esc, gbp, iso, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, siteNames } from "../core/state.js";
import { newId } from "../files/outbox.js";
import { sdR2, sdTaxYear } from "./sales-calc.js";
import { siteLabel } from "../sites/job-details.js";
export { MLG };
/* James, Dec 2026 ("build them" – the accounts the best they can be). On Accounts › 💰 Tax, 🚗 Mileage in your own
   vehicle: + Add a trip (the day, the job or what for, the miles – a job's last miles are filled in for you). Each
   tax year the first 10,000 miles are 45p a mile and the rest 25p (HMRC's approved rates for cars and vans). The
   claim is a business cost, so it comes off the profit the tax is worked out on; for a limited company it is money
   the company owes you, so it also comes off your director's loan. For a vehicle the business owns, use 💷 What each
   van costs instead. Owner-only: todos/mileage (kind "mileage"): { trips: [{ id, date, site, why, miles }] }. */
const MLG = (() => {
  const trips = () => ((S.mileage || {}).trips || []).slice();
  /* the claim for trips dated from–to, each tax year's first 10,000 miles at 45p */
  function claim(from, to) {
    const all = trips().sort((a, b) => a.date.localeCompare(b.date));
    const run = {};
    let c = 0,
      miles = 0;
    all.forEach((t) => {
      const ty = sdTaxYear(t.date);
      const before = run[ty] || 0;
      const m = +t.miles || 0;
      run[ty] = before + m;
      if (t.date < from || t.date > to) return;
      const at45 = Math.max(0, Math.min(m, 10000 - before));
      c += at45 * 0.45 + (m - at45) * 0.25;
      miles += m;
    });
    return { amt: sdR2(c), miles };
  }
  const tyNow = () => {
    const today = iso(new Date());
    return [`${sdTaxYear(today)}-04-06`, today];
  };
  async function save(list) {
    await S.db.doc("todos/mileage").set({ kind: "mileage", trips: list, updated: Date.now() });
    S.mileage = Object.assign({}, S.mileage || {}, { trips: list });
  }
  function cardHtml(type) {
    const [from, to] = tyNow();
    const c = claim(from, to);
    const L = trips()
      .filter((t) => t.date >= from)
      .sort((a, b) => b.date.localeCompare(a.date));
    return `<section class="card mlg-card"><div class="cardbody"><b>🚗 Mileage in your own vehicle</b>
      <div class="who">Business trips in a car or van you own yourself: 45p a mile for the first 10,000 miles each tax year, then 25p. ${type === "ltd" ? "The company owes you this, tax-free – it comes off your director's loan and off the profit." : "It's a business cost – it comes off the profit the tax is worked out on."}</div>
      <div class="drow"><span>This tax year: ${c.miles.toLocaleString("en-GB")} miles</span><b>${gbp(c.amt)}</b></div>
      <div class="actions"><button type="button" class="btn primary" id="mlg-add">+ Add a trip</button></div>
      ${L.slice(0, 12)
        .map(
          (t) =>
            `<div class="mlg-row"><span>${esc(shortDay(t.date))} · ${esc(t.site || t.why || "Trip")}${t.site && t.why ? ` <span class="who">${esc(t.why)}</span>` : ""}</span><span><b>${(+t.miles).toLocaleString("en-GB")} mi</b> <button type="button" class="linkbtn mlg-del" data-id="${esc(t.id)}" aria-label="Take off this trip">✕</button></span></div>`,
        )
        .join(
          "",
        )}${L.length > 12 ? `<div class="who">and ${L.length - 12} more</div>` : ""}</div></section>`;
  }
  function wire(redraw) {
    if ($("mlg-add")) $("mlg-add").onclick = () => add(redraw);
    document.querySelectorAll(".mlg-del").forEach(
      (b) =>
        (b.onclick = async () => {
          /* a second tap to be sure */
          if (b.dataset.arm !== "1") {
            b.dataset.arm = "1";
            b.textContent = "Take off?";
            return;
          }
          await save(trips().filter((t) => t.id !== b.dataset.id));
          toast("Trip taken off");
          redraw();
        }),
    );
  }
  function add(redraw) {
    const sites = siteNames();
    openSheet(
      `<h3 id="sheettitle">🚗 Add a trip</h3>
      <div class="grid2"><label for="mlg-d">Day<input id="mlg-d" type="date" value="${esc(iso(new Date()))}"></label><label for="mlg-m">Miles there and back<input id="mlg-m" inputmode="decimal" maxlength="6"></label></div>
      <label for="mlg-s">Job<select id="mlg-s"><option value="">Not a job</option>${sites.map((s) => `<option value="${esc(s)}">${esc(siteLabel(s))}</option>`).join("")}</select></label>
      <label for="mlg-w">What for<input id="mlg-w" maxlength="100" placeholder="e.g. Pricing a job, collecting materials"></label>
      ${formFoot(false, "Save")}`,
      async () => {
        const miles =
          Math.round((+String($("mlg-m").value).replace(/[^0-9.]/g, "") || 0) * 10) / 10;
        if (!(miles > 0)) return showErr("Put the miles.");
        const site = $("mlg-s").value;
        const why = $("mlg-w").value.trim();
        if (!site && !why) return showErr("Pick the job or say what the trip was for.");
        try {
          await save(
            trips().concat([
              { id: newId(), date: $("mlg-d").value || iso(new Date()), site, why, miles },
            ]),
          );
        } catch (e) {
          return showErr("Couldn't save – check your connection");
        }
        closeForm();
        toast("Trip saved");
        redraw();
      },
      "mlg-m",
    );
    /* a job's miles last time */
    $("mlg-s").onchange = () => {
      const last = trips()
        .filter((t) => t.site && t.site === $("mlg-s").value)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      if (last && !$("mlg-m").value) $("mlg-m").value = last.miles;
    };
  }
  return { claim, cardHtml, wire, trips };
})();
