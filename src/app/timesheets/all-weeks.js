/* ================= ALL WEEKS: team hours over recent weeks, and every timesheet a trade has sent ================= */
import { esc, hrs, iso, monday, parse } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { crewIds, nameOf } from "../owner/owner.js";
import { openPersonMonth, personEntries } from "./monthly-sheet.js";
export { awEmptyHtml, awMonthsHtml, awWire };
/* James (Nov 2026): "in time sheets is not showing team hours or any other hours nor does it show hours for each trade
   and I should be able to see each trades full time sheets". Timesheets only showed the chosen week, so a week with
   nothing in it read 0 everywhere: when the week is empty it says so and points at the latest week with hours. Each
   card has 📚 All timesheets: every week they have sent, newest first – days, hours, to approve, never checked out –
   each opening that week with their card open.
   James (Dec 2026): "in timesheets remove recent weeks and under each employee give me the hours worked per month" –
   the 📊 Recent weeks table went; under each name are their hours for this month and the five before. "When I click on to each person bring up the all details
   and month timesheet": tapping the person does that; ▾ Show this week's days opens the card for approving. */
function awOwn(id) {
  return ((id === S.me ? S.mine.entries : S.data.entries[id]) || []).filter(
    (e) => e.date && !e.forName && (e.type === "hours" || e.type === "job"),
  );
}
function awWeeks(id) {
  const W = {};
  awOwn(id).forEach((e) => {
    const k = iso(monday(parse(e.date)));
    const w = (W[k] = W[k] || { wk: k, h: 0, dj: 0, days: new Set(), pend: 0, open: 0 });
    if (e.type === "hours") {
      w.h += +e.hours || 0;
      w.days.add(e.date);
      if (e.open) w.open++;
    } else w.dj += +e.hours || 0;
    if (!e.approved) w.pend++;
  });
  return Object.values(W).sort((a, b) => b.wk.localeCompare(a.wk));
}
const awWkLabel = (k) =>
  "w/c " +
  parse(k).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
/* nothing logged in the week shown: say so, and go to the latest week with hours */
function awEmptyHtml() {
  const cur = iso(S.week),
    now = iso(monday(new Date()));
  let latest = "";
  for (const id of crewIds())
    for (const w of awWeeks(id)) {
      if (!(w.h > 0)) continue;
      if (w.wk === cur) return "";
      if (w.wk <= now && w.wk > latest) latest = w.wk;
    }
  return latest
    ? `<div class="notice aw-empty">No timesheet hours for the week you're looking at. The latest hours are in the <b>${esc(awWkLabel(latest))}</b> week. <button type="button" class="btn primary aw-go" data-k="${esc(latest)}">Go to that week</button></div>`
    : "";
}
/* under someone's name: the hours they worked each month, this month and the five before; tap one for that month */
function awMonthsHtml(id) {
  if (/^(px|off):/.test(id)) return "";
  const H = {};
  personEntries(id)
    .filter((e) => e.type === "hours" && e.date)
    .forEach((e) => (H[e.date.slice(0, 7)] = (H[e.date.slice(0, 7)] || 0) + (+e.hours || 0)));
  const n = new Date();
  const L = [0, 1, 2, 3, 4, 5].map((i) => iso(new Date(n.getFullYear(), n.getMonth() - i, 1)));
  return `<div class="aw-mons" role="group" aria-label="Hours worked each month">${L.map(
    (d, i) =>
      `<button type="button" class="aw-mon" data-w="${esc(id)}" data-m="${d.slice(0, 7)}"><small>${esc(parse(d).toLocaleDateString("en-GB", { month: "short" }))}${i ? "" : " so far"}</small><b>${hrs(H[d.slice(0, 7)] || 0)} h</b></button>`,
  ).join(
    "",
  )}</div><button type="button" class="pillbtn aw-days" aria-expanded="${S.open.has(id)}">${S.open.has(id) ? "▴ Hide" : "▾ Show"} this week's days</button>`;
}
function awOpen(id) {
  const L = awWeeks(id);
  const allH = L.reduce((a, w) => a + w.h, 0);
  openViewer(`<h2 class="aw-h">📚 ${esc(nameOf(id))}: all timesheets</h2>
    <div class="who">${L.length} week${L.length === 1 ? "" : "s"} · ${hrs(allH)} h on timesheets in all. Tap a week to open it.</div>
    ${
      L.length
        ? `<div class="tablewrap"><table class="aw-tbl"><thead><tr><th>Week</th><th class="num">Days</th><th class="num">Hours</th><th class="num">Day work</th><th>State</th><th></th></tr></thead><tbody>
      ${L.map((w) => `<tr><td><b>${esc(awWkLabel(w.wk))}</b></td><td class="num">${w.days.size}</td><td class="num"><b>${hrs(w.h)}</b></td><td class="num">${w.dj ? hrs(w.dj) : "–"}</td><td>${w.open ? `<span class="tag warn">⚠️ ${w.open} never checked out</span> ` : ""}${w.pend ? `<span class="tag">${w.pend} to approve</span>` : '<span class="tag ok">Approved</span>'}</td><td><button type="button" class="btn aw-wk" data-k="${esc(w.wk)}">Open ›</button></td></tr>`).join("")}
      </tbody></table></div>`
        : '<div class="nothing">No timesheets from them yet.</div>'
    }`);
  document.querySelectorAll("#viewer-body .aw-wk").forEach(
    (b) =>
      (b.onclick = () => {
        S.week = monday(parse(b.dataset.k));
        S.open.add(id);
        closeViewer();
        render();
      }),
  );
}
function awWire() {
  /* tapping the person opens all their details and the month (James, Dec 2026); this week's days have their own button */
  document.querySelectorAll(".aw-mons").forEach((m) => {
    const sum = m.closest("summary"),
      card = sum.parentElement;
    sum.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      const now = iso(monday(new Date())) === iso(S.week);
      S.f.tsmo = (now ? iso(new Date()) : iso(S.week)).slice(0, 7);
      openPersonMonth(card.dataset.id);
    });
    const b = sum.querySelector(".aw-days");
    b.onclick = (e) => {
      e.preventDefault();
      card.open = !card.open;
    };
    card.addEventListener("toggle", () => {
      b.setAttribute("aria-expanded", String(card.open));
      b.textContent = (card.open ? "▴ Hide" : "▾ Show") + " this week's days";
    });
  });
  document.querySelectorAll(".aw-mon").forEach(
    (b) =>
      (b.onclick = (e) => {
        /* it sits in the card's heading, so don't open or shut the card */
        e.preventDefault();
        S.f.tsmo = b.dataset.m;
        openPersonMonth(b.dataset.w);
      }),
  );
  document.querySelectorAll(".aw-go").forEach(
    (b) =>
      (b.onclick = () => {
        S.week = monday(parse(b.dataset.k));
        render();
      }),
  );
  document.querySelectorAll(".aw-all").forEach((b) => (b.onclick = () => awOpen(b.dataset.w)));
}
