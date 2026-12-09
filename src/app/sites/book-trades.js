/* ================= BOOK TRADES: 👷 the site page's Book trades tab – who's on this site and when, and booking them in ================= */
import { $, addDays, esc, iso, monday, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { newId } from "../files/outbox.js";
import { crewIds, nameOf, sheetOf } from "../owner/owner.js";
import { openPlanEditor } from "../planner/board.js";
import { leaveOf, planEntries } from "../planner/time-off.js";
import { siteLabel } from "./job-details.js";
import { same } from "./project-pages.js";
export { BKT };
/* James (Dec 2026): "at the top of each site page allow a tab to book trades in". The site's 👷 Book trades tab
   shows the next two weeks, day by day, with who is booked on the site, then every booking still to come (tap one to
   change it in the planner's own form). ＋ Book trades is a short form: who, from and to, a start time, what for and
   notes. While picking it warns if someone is already booked somewhere else, or off, on those days. A booking is an
   ordinary planner entry (plan/{id}: type "work", site, people, vis "all"), so it is on the Planner and the calendar
   like any other, and with "Tell them" ticked each person gets the same pop-up as from the planner. */
const BKT = (() => {
  const today = () => iso(new Date());
  const onSite = (site) =>
    planEntries()
      .filter((p) => p.site && same(p.site, site) && p.type !== "holiday" && p.vis !== "me")
      .filter((p) => (p.to || p.from) >= today())
      .sort((a, b) => a.from.localeCompare(b.from) || (a.time || "").localeCompare(b.time || ""));
  const covers = (p, d) => p.from <= d && (p.to || p.from) >= d;
  const when = (p) =>
    shortDay(p.from) +
    ((p.to || p.from) !== p.from ? " – " + shortDay(p.to) : "") +
    (p.time ? " · " + p.time : "");
  const count = (site) => onSite(site).length;
  /* the days ahead, Mon–Fri, two weeks from this week's Monday */
  function days() {
    const m = monday(new Date());
    const out = [];
    for (let i = 0; i < 14; i++) {
      const d = addDays(m, i);
      if (d.getDay() && d.getDay() !== 6) out.push(iso(d));
    }
    return out;
  }
  function html(site) {
    const L = onSite(site);
    const D = days();
    const grid = D.map((d) => {
      const who = [
        ...new Set(
          L.filter((p) => covers(p, d)).flatMap((p) => (p.people || []).map((id) => nameOf(id))),
        ),
      ];
      return `<div class="bkt-day${d === today() ? " bkt-today" : ""}${d < today() ? " bkt-past" : ""}"><div class="bkt-dh">${esc(shortDay(d))}</div>${who.map((n) => `<span class="bkt-who">${esc(n)}</span>`).join("") || '<span class="who">–</span>'}</div>`;
    }).join("");
    return `<div class="actions"><button type="button" class="btn primary" id="bkt-add">＋ Book trades</button></div>
      <div class="flabel">The next two weeks</div><div class="bkt-grid">${grid}</div>
      <div class="flabel">Booked on this site</div>${
        L.length
          ? L.map(
              (p) =>
                `<button type="button" class="incrow bkt-row" data-id="${esc(p.id)}"><span><b>${esc(when(p))}</b> · ${esc(p.title)}<br><span class="who">${esc((p.people || []).map(nameOf).join(", ") || "No one named yet")}</span></span><span>›</span></button>`,
            ).join("")
          : '<div class="nothing">No one booked on this site yet. ＋ Book trades to put people on it.</div>'
      }`;
  }
  function wire(site) {
    if ($("bkt-add")) $("bkt-add").onclick = () => form(site);
    document.querySelectorAll(".bkt-row").forEach((b) => {
      b.onclick = () => {
        const p = planEntries().find((x) => x.id === b.dataset.id);
        if (p) openPlanEditor(p);
      };
    });
  }
  /* who is busy elsewhere (or off) on any of those days */
  function clashes(site, ids, from, to) {
    if (!from) return [];
    to = to || from;
    const out = [];
    ids.forEach((id) => {
      planEntries()
        .filter(
          (p) =>
            (p.people || []).includes(id) &&
            p.from <= to &&
            (p.to || p.from) >= from &&
            !(p.site && same(p.site, site) && p.type !== "holiday"),
        )
        .forEach((p) =>
          out.push(
            `${nameOf(id)}: ${p.away ? "not working for us" : p.type === "holiday" ? "off" : p.title + (p.site ? " at " + siteLabel(p.site) : "")} (${when(p)})`,
          ),
        );
      leaveOf(sheetOf("signoffs", id))
        .filter((l) => l.status !== "declined" && l.from <= to && (l.to || l.from) >= from)
        .forEach((l) =>
          out.push(
            `${nameOf(id)}: ${l.status === "approved" ? "off" : "has asked for time off"} (${shortDay(l.from)}${l.to && l.to !== l.from ? " – " + shortDay(l.to) : ""})`,
          ),
        );
    });
    return [...new Set(out)];
  }
  function form(site) {
    const ids = crewIds();
    const nextDay = (() => {
      let d = addDays(new Date(), 1);
      while (!d.getDay() || d.getDay() === 6) d = addDays(d, 1);
      return iso(d);
    })();
    openSheet(
      `<h3 id="sheettitle">👷 Book trades – ${esc(siteLabel(site))}</h3>
      <div><div class="flabel">Who</div><div class="seg bkt-ppl" id="bkt-who">${ids.map((id) => `<button type="button" data-v="${esc(id)}" aria-pressed="false">${esc(nameOf(id))}</button>`).join("") || '<span class="nothing">No one set up yet – add people in Setup › People.</span>'}</div></div>
      <div class="grid2"><label for="bkt-from">From<input id="bkt-from" type="date" required value="${nextDay}"></label><label for="bkt-to">To<input id="bkt-to" type="date" required value="${nextDay}"></label></div>
      <label for="bkt-time">Start time (optional)<input id="bkt-time" type="time"></label>
      <label for="bkt-what">What for<input id="bkt-what" maxlength="100" value="On site" placeholder="e.g. First fix, Plastering, Groundworks"></label>
      <label for="bkt-notes">Notes (optional)<textarea id="bkt-notes" maxlength="2000" placeholder="Anything they need to know: access, what to bring, who to ask for…"></textarea></label>
      <div class="notice warn" id="bkt-clash" hidden></div>
      <label class="tick"><input type="checkbox" id="bkt-tell" checked> <span>Tell them (it pops up in their app)</span></label>
      ${formFoot(false, "Book them in")}`,
      async () => {
        const people = picked();
        const from = $("bkt-from").value,
          to = $("bkt-to").value || from;
        const title = $("bkt-what").value.trim() || "On site";
        if (!people.length) return showErr("Choose who you're booking.");
        if (!from) return showErr("Choose the day they start.");
        if (to < from) return showErr("The end date must be on or after the start date.");
        $("f-save").disabled = true;
        const id = newId();
        const data = {
          title,
          type: "work",
          from,
          to,
          time: $("bkt-time").value,
          site,
          people,
          notes: $("bkt-notes").value.trim(),
          vis: "all",
          created: Date.now(),
          updated: Date.now(),
          booked: "site",
        };
        await S.db.doc("plan/" + id).set(data);
        let told = 0;
        if ($("bkt-tell").checked) {
          const w =
            shortDay(from) +
            (to !== from ? " – " + shortDay(to) : "") +
            (data.time ? " " + data.time : "");
          for (const who of people.filter((x) => x !== S.me && S.team[x])) {
            try {
              await S.db.doc("sheets/" + who + "/signoffs/pr-pl" + newId()).set({
                type: "prompt",
                form: "plan",
                ref: id,
                refLabel: title,
                note: w + " · " + site,
                status: "open",
                created: Date.now(),
              });
              told++;
            } catch (e) {}
          }
        }
        closeForm();
        toast(`👷 Booked in${told ? ` · told ${told}` : ""}`);
        render();
      },
      "bkt-from",
    );
    const picked = () =>
      [...$("bkt-who").querySelectorAll('[aria-pressed="true"]')].map((b) => b.dataset.v);
    const check = () => {
      if ($("bkt-to").value < $("bkt-from").value) $("bkt-to").value = $("bkt-from").value;
      const c = clashes(site, picked(), $("bkt-from").value, $("bkt-to").value);
      $("bkt-clash").hidden = !c.length;
      $("bkt-clash").innerHTML = c.length
        ? `<b>⚠ Already busy:</b><br>${c.map(esc).join("<br>")}<br><span class="who">You can still book them in.</span>`
        : "";
    };
    $("bkt-who")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
            check();
          }),
      );
    $("bkt-from").onchange = check;
    $("bkt-to").onchange = check;
  }
  /* ＋ Add › 👷 Book trades: which site first, then the same form (James, Dec 2026) */
  function pick() {
    const sites = siteNames();
    openSheet(
      `<h3 id="sheettitle">👷 Book trades – which site?</h3>
      <div class="bkt-sites">${sites.map((s) => `<button type="button" class="incrow bkt-site" data-s="${esc(s)}"><span><b>${esc(siteLabel(s))}</b></span><span>›</span></button>`).join("") || '<div class="nothing">No sites yet – add one first.</div>'}</div>
      ${formFoot(false, "Cancel")}`,
      () => closeForm(),
    );
    $("f-save").hidden = true;
    document.querySelectorAll(".bkt-site").forEach(
      (b) =>
        (b.onclick = () => {
          closeForm();
          setTimeout(() => form(b.dataset.s), 120);
        }),
    );
  }
  return { html, wire, count, pick };
})();
