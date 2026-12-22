/* ================= TODAY DESK: This week, Today's jobs, On site now, and the + Add sheet ================= */
import { clStage, newEnquiryFor } from "../clients/clients.js";
import { quickEnquiry } from "../clients/quick-enquiry.js";
import { $, addDays, esc, hrs, iso, parse, toast } from "../core/helpers.js";
import { S, isArchivedSite } from "../core/state.js";
import { OWN_TABS } from "../core/tabs-week.js";
import { allTeam, nameOf, teamIds } from "./owner.js";
import { QNOTE } from "./quick-notes.js";
import { STK } from "./sticky-notes.js";
import { NL_SUBS, nlGo, nlOpenTab } from "./today.js";
import { openPhoto } from "../photos/photos.js";
import { openPlanEditor } from "../planner/board.js";
import { onDay } from "../planner/time-off.js";
import { openIncident } from "../safety/accidents.js";
import { sdEdit } from "../sales/sales-edit.js";
import { vrNew } from "../sales/variations.js";
import { BKT } from "../sites/book-trades.js";
import { goSite } from "../sites/go-site.js";
import { jobNameOf, siteLabel } from "../sites/job-details.js";
import { projectSites, same } from "../sites/project-pages.js";
import { onSiteNow } from "../sites/roll-call.js";
import { sqiTag } from "../sites/site-qr-in.js";
import { siteClient } from "../sites/summary.js";
import { pickPersonFor } from "../timesheets/day-work.js";
import { sumH } from "../timesheets/time.js";
export { qaOpen, qaSetupCard, qaSetupWire, tdDeskWire, tdjCard, tdoCard, tdwCard };
/* The Today page as in the layout pictures: This week (Mon–Fri, who's booked on each job from the planner, with
   gaps – a job nobody's booked on that day – and clashes – someone on two jobs), Today's jobs (live jobs with the
   client, stage, who and hours this week), On site now (each person, where, since when). + Add: one place to add a
   photo, enquiry, receipt, hours, to-do, planner booking, estimate or drawing. */
const TDW_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
/* this week's Monday–Friday dates */
function tdwDates() {
  const d = new Date();
  /* at the weekend, the week coming up */
  const mon =
    d.getDay() === 6
      ? addDays(d, 2)
      : d.getDay() === 0
        ? addDays(d, 1)
        : addDays(d, -((d.getDay() + 6) % 7));
  return TDW_DAYS.map((_, i) => iso(addDays(mon, i)));
}
/* who's booked on which job each day, from the planner (work bookings with a site and people) */
function tdwGrid() {
  const days = tdwDates();
  const plan = (S.plan || [])
    .concat(S.planPrivate || [])
    .filter((p) => p.site && p.type !== "holiday" && p.from);
  const off = (S.plan || []).filter((p) => p.type === "holiday");
  const sites = projectSites().filter((n) => !isArchivedSite(n));
  const team = teamIds();
  const rows = sites
    .map((s) => ({
      site: s,
      days: days.map((d) => [
        ...new Set(
          plan
            .filter((p) => same(p.site, s) && onDay(p, d))
            .flatMap((p) => (Array.isArray(p.people) ? p.people : [])),
        ),
      ]),
    }))
    .filter((r) => r.days.some((x) => x.length));
  const today = iso(new Date());
  /* clashes: someone on two jobs the same day */
  const clash = days.map((d, i) => {
    const seen = {},
      two = new Set();
    rows.forEach((r) => r.days[i].forEach((w) => (seen[w] ? two.add(w) : (seen[w] = 1))));
    return two;
  });
  /* gaps: a job with people some days this week but nobody on this one (today or later) */
  const gaps = rows.map((r) =>
    days.map((d, i) => d >= today && !r.days[i].length && r.days.some((x) => x.length)),
  );
  const free = days.map((d, i) =>
    team.filter(
      (w) =>
        !rows.some((r) => r.days[i].includes(w)) &&
        !off.some(
          (p) => onDay(p, d) && (Array.isArray(p.people) ? p.people.includes(w) : p.who === w),
        ),
    ),
  );
  const toSort = gaps.flat().filter(Boolean).length + clash.reduce((a, s) => a + s.size, 0);
  return { days, rows, clash, gaps, free, toSort, today };
}
function tdwCard() {
  const g = tdwGrid();
  const fmt = (d) => parse(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const nm = (w) => esc(nameOf(w).split(" ")[0]);
  const cell = (r, ri, i) => {
    const who = r.days[i];
    if (g.gaps[ri][i]) return `<td class="tdw-gap"><b>Nobody booked</b></td>`;
    if (!who.length) return `<td class="tdw-none">–</td>`;
    return `<td${who.some((w) => g.clash[i].has(w)) ? ' class="tdw-clash"' : ""}>${who.map((w) => (g.clash[i].has(w) ? `<b>${nm(w)}</b>` : nm(w))).join(", ")}${
      who.some((w) => g.clash[i].has(w))
        ? `<br><small>${who
            .filter((w) => g.clash[i].has(w))
            .map(nm)
            .join(", ")} on two jobs</small>`
        : ""
    }</td>`;
  };
  /* the phone version: a count for each day, with the gaps and clashes */
  const strip = g.days
    .map((d, i) => {
      const n = new Set(g.rows.flatMap((r) => r.days[i])).size;
      const bad = g.gaps.some((x) => x[i]) ? "gap" : g.clash[i].size ? "clash" : "";
      return `<span class="tdw-d${bad ? " bad" : ""}${d === g.today ? " now" : ""}"><small>${TDW_DAYS[i]}</small><b>${n}</b><small>${bad || "on site"}</small></span>`;
    })
    .join("");
  return `<section class="nl-card tdw" id="tdw"><div class="nl-cardh"><h2>This week <small class="who">${esc(fmt(g.days[0]))} – ${esc(fmt(g.days[4]))}</small></h2>${g.toSort ? `<span class="tdw-sort">${g.toSort} to sort out</span>` : ""}</div>
    ${
      g.rows.length
        ? `<div class="tdw-strip">${strip}</div><div class="tdw-wrap"><table class="tdw-t"><thead><tr><th>Job</th>${g.days.map((d, i) => `<th${d === g.today ? ' class="now"' : ""}>${TDW_DAYS[i]}</th>`).join("")}</tr></thead><tbody>${g.rows
            .map(
              (r, ri) =>
                `<tr><td class="tdw-job">${esc(siteLabel(r.site))}</td>${g.days.map((_, i) => cell(r, ri, i)).join("")}</tr>`,
            )
            .join(
              "",
            )}<tr class="tdw-free"><td>Free</td>${g.free.map((f) => `<td>${f.length ? f.map(nm).join(", ") : "–"}</td>`).join("")}</tr></tbody></table></div>`
        : `<div class="who">Nobody's booked on a job in the planner this week. Book people on jobs in the Planner and they show here.</div>`
    }
    <button type="button" class="btn tdw-go" id="tdw-go">Open the planner</button></section>`;
}
/* live jobs today: who's booked or on site, the client and stage, hours this week */
function tdjCard() {
  const today = iso(new Date()),
    wk0 = iso(addDays(new Date(), -6));
  const ents = allTeam("entries");
  const plan = (S.plan || [])
    .concat(S.planPrivate || [])
    .filter((p) => p.site && p.type !== "holiday");
  const on = onSiteNow();
  const jobs = projectSites()
    .filter((n) => !isArchivedSite(n))
    .map((n) => {
      const c = siteClient(n);
      const who = [
        ...new Set(
          on
            .filter((r) => same(r.job, n))
            .map((r) => r.who)
            .concat(
              plan.filter((p) => same(p.site, n) && onDay(p, today)).flatMap((p) => p.people || []),
            ),
        ),
      ];
      const h = sumH(
        ents.filter((x) => x.type === "hours" && same(x.job, n) && x.date >= wk0),
        () => true,
      );
      return { n, c, who, h };
    })
    .sort((a, b) => b.who.length - a.who.length || b.h - a.h)
    .slice(0, 8);
  return `<section class="nl-card tdj"><h2 class="tdj-h">Today's jobs</h2>${
    jobs.length
      ? `<div class="tdw-wrap"><table class="tdj-t"><thead><tr><th>Job</th><th>Stage</th><th>Who</th><th class="num">This week</th></tr></thead><tbody>${jobs
          .map(
            (j) =>
              `<tr class="tdj-r" data-s="${esc(j.n)}" tabindex="0"><td><b>${esc(siteLabel(j.n))}</b>${j.c || jobNameOf(j.n) ? `<br><small class="who">${esc([jobNameOf(j.n) ? j.n : "", j.c && j.c.name, j.c && j.c.work].filter(Boolean).join(" – "))}</small>` : ""}</td><td>${j.c ? `<span class="tdj-st">${esc(clStage(j.c.stage))}</span>` : ""}</td><td class="who">${j.who.length ? j.who.map((w) => esc(nameOf(w))).join(", ") : "–"}</td><td class="num">${hrs(j.h)} h</td></tr>`,
          )
          .join("")}</tbody></table></div>`
      : '<div class="who">No live jobs.</div>'
  }</section>`;
}
function tdoCard() {
  const rows = onSiteNow().sort((a, b) =>
    (a.actualIn || a.start || "").localeCompare(b.actualIn || b.start || ""),
  );
  const ini = (n) =>
    String(n || "?")
      .split(/\s+/)
      .map((x) => x[0] || "")
      .join("")
      .slice(0, 2)
      .toUpperCase();
  return `<section class="nl-card tdo"><div class="nl-cardh"><h2>On site now</h2><span class="nl-big">${rows.length}</span></div>${
    rows.length
      ? `<div class="td-list">` +
        rows
          .map(
            (r) =>
              `<div class="tdo-r"><span class="tdo-av" aria-hidden="true">${esc(ini(nameOf(r.who)))}</span><span><b>${esc(nameOf(r.who))}</b><br><small class="who">${esc(siteLabel(r.job) || "No site")} · since ${esc(r.actualIn || r.start || "")}</small>${r.away ? sqiTag(r) : ""}</span></div>`,
          )
          .join("") +
        `</div>`
      : '<div class="who">Nobody has checked in yet today.</div>'
  }<button type="button" class="btn nl-wide" id="nl-roll">${rows.length ? `See all ${rows.length} and the sign-in book` : "Sign-in book"}</button></section>`;
}
function tdDeskWire() {
  if ($("tdw-go")) $("tdw-go").onclick = () => nlOpenTab("planner");
  document.querySelectorAll("#main .tdj-r").forEach(
    (r) =>
      (r.onclick = r.onkeydown =
        (e) => {
          if (e.type === "keydown" && e.key !== "Enter") return;
          goSite(r.dataset.s);
        }),
  );
}
/* + Add: one place to add anything. James chooses what's in it on Setup (settings/app.qaItems, the keys ticked;
   none saved = QA_DEFAULT) – James, Nov 2026 */
const QA_ITEMS = [
  ["photo", "📷", "Photo"],
  /* 📝 Quick note: speak or type, Claude tidies it (owner/quick-notes.js) */
  ["note", "🗒️", "Quick note"],
  ["enq", "⚡", "Quick enquiry"],
  /* the full enquiry: an existing client or a new one (James, Nov 2026: "in + Add include new enquiry") */
  ["newenq", "📝", "New enquiry"],
  ["rcpt", "🧾", "Receipt"],
  ["hours", "⏱️", "Hours for someone"],
  ["dw", "🧱", "Day work"],
  ["todo", "✅", "To-do"],
  ["plan", "🗓️", "Planner booking"],
  ["est", "💷", "Estimate"],
  ["var", "📝", "Variation"],
  ["draw", "✏️", "Drawing"],
  ["inc", "🚑", "Accident or near miss"],
  /* James, Dec 2026: "not all tabs are in what in + add" */
  ["sticky", "📌", "Sticky note"],
  ["book", "👷", "Book trades"],
];
const QA_DEFAULT = [
  "photo",
  "note",
  "newenq",
  "enq",
  "rcpt",
  "hours",
  "todo",
  "plan",
  "est",
  "var",
  "draw",
  "sticky",
  "book",
  "sub:bregs",
];
const qaKeys = () => {
  const k = (S.settings || {}).qaItems;
  if (!Array.isArray(k)) return QA_DEFAULT;
  /* a list saved before 📝 New enquiry was a choice gets it too, until + Add is saved again in Setup */
  const v = (S.settings || {}).qaItemsV || 0;
  const out = k.includes("newenq") || v >= 2 ? k : ["newenq"].concat(k);
  /* and 🗒️ Quick note, added Nov 2026 */
  const o2 = out.includes("note") || v >= 3 ? out : ["note"].concat(out);
  /* and 📌 Sticky note, 👷 Book trades and 📘 Building regulations, added Dec 2026 */
  return v >= 4 ? o2 : o2.concat(["sticky", "book", "sub:bregs"].filter((x) => !o2.includes(x)));
};
/* James (Dec 2026): "i want all the tabs i have to chose from" – every tab can go in + Add too (key "tab:planner"),
   so + Add takes him straight to it */
const qaTabs = () =>
  OWN_TABS.filter(([k]) => k !== "materials" /* off his menus since Nov 2026, like search */).map(
    ([k, l]) => {
      const m = String(l).match(/^(\S+)\s+(.*)$/);
      return ["tab:" + k, m ? m[1] : "📂", m ? m[2] : l];
    },
  );
/* …and every page inside the sections (📘 Building regulations, 🏗️ Scaffold designer, 📒 Address book…), key "sub:bregs" */
const qaSubs = () =>
  NL_SUBS.map(([k, l]) => {
    const m = String(l).match(/^(\S+)\s+(.*)$/);
    return ["sub:" + k, m ? m[1] : "📂", m ? m[2] : l];
  });
const qaAll = () => QA_ITEMS.concat(qaTabs(), qaSubs());
/* Setup: tick what goes in + Add. James (Dec 2026): "every time i try to untick a box it re ticks itself" – the Setup page is
   redrawn whenever a live update comes in (settings, the forecast…), which put the boxes back to what was saved. Now what he's
   ticked is kept through a redraw (qaDraft) and each tick saves itself a moment later. */
let qaDraft = null;
let qaSaveT = 0;
function qaSetupCard() {
  const on = new Set(qaDraft || qaKeys());
  const tick = ([k, i, l]) =>
    `<label class="inl"><input type="checkbox" class="qa-tick" value="${esc(k)}"${on.has(k) ? " checked" : ""}> ${i} ${esc(l)}</label>`;
  return `<div class="card"><div class="cardbody" style="border:0"><b>➕ What's in + Add</b><div class="who">Tick what you want when you tap <b>+ Add</b>. Each tick saves itself.</div>
    <div class="flabel">Add something</div>
    <div class="qa-set">${QA_ITEMS.map(tick).join("")}</div>
    <div class="flabel">Open a tab</div>
    <div class="qa-set qa-tabs">${qaTabs().map(tick).join("")}</div>
    <div class="flabel">Open a page</div>
    <div class="qa-set qa-tabs">${qaSubs().map(tick).join("")}</div>
    <div><button class="btn primary" id="qa-save" type="button">Save + Add</button></div></div></div>`;
}
async function qaSaveKeys(keys) {
  try {
    await S.db.doc("settings/app").update({ qaItems: keys, qaItemsV: 4 });
  } catch (e) {
    await S.db
      .doc("settings/app")
      .set(Object.assign({}, S.settings, { qaItems: keys, qaItemsV: 4 }));
  }
  S.settings = Object.assign({}, S.settings, { qaItems: keys, qaItemsV: 4 });
  /* saved: the next redraw can show the saved list again, unless he's ticked something else meanwhile */
  if (qaDraft && qaDraft.join() === keys.join()) qaDraft = null;
}
function qaSetupWire() {
  if (!$("qa-save")) return;
  const now = () => [...document.querySelectorAll(".qa-tick:checked")].map((x) => x.value);
  const save = async (said) => {
    clearTimeout(qaSaveT);
    const keys = qaDraft || now();
    if (!keys.length) {
      toast("Tick at least one");
      return;
    }
    if ($("qa-save")) $("qa-save").disabled = true;
    try {
      await qaSaveKeys(keys);
      if (said) toast("+ Add saved");
    } catch (x) {
      toast("Couldn't save. Check your connection.");
    }
    if ($("qa-save")) $("qa-save").disabled = false;
  };
  document.querySelectorAll(".qa-tick").forEach(
    (t) =>
      (t.onchange = () => {
        qaDraft = now();
        clearTimeout(qaSaveT);
        if (qaDraft.length) qaSaveT = setTimeout(() => save(true), 700);
        else toast("Tick at least one");
      }),
  );
  $("qa-save").onclick = () => save(true);
}
function qaOpen() {
  const d = document.createElement("div");
  d.className = "dimask qa-pop";
  const on = new Set(qaKeys());
  d.innerHTML = `<div class="dimbox" role="dialog" aria-labelledby="qa-h"><b id="qa-h">➕ Add</b><div class="qa-grid">${qaAll()
    .filter(([k]) => on.has(k))
    .map(
      ([k, i, l]) =>
        `<button type="button" class="qa-b" data-k="${k}"><span aria-hidden="true">${i}</span>${esc(l)}</button>`,
    )
    .join(
      "",
    )}</div><div class="dimbtns"><button type="button" class="btn" id="qa-x">Close</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector("#qa-x").onclick = () => d.remove();
  d.onclick = (e) => e.target === d && d.remove();
  d.querySelectorAll(".qa-b").forEach(
    (b) =>
      (b.onclick = () => {
        d.remove();
        const k = b.dataset.k;
        if (k.startsWith("tab:")) nlGo(k.slice(4));
        else if (k.startsWith("sub:")) {
          const x = NL_SUBS.find((y) => y[0] === k.slice(4));
          if (x) x[5]();
        } else if (k === "sticky") STK.add();
        else if (k === "book") BKT.pick();
        else if (k === "photo") openPhoto();
        else if (k === "note") QNOTE.open();
        else if (k === "enq") quickEnquiry();
        else if (k === "newenq") newEnquiryFor();
        else if (k === "hours") pickPersonFor("hours");
        else if (k === "dw") pickPersonFor("job");
        else if (k === "inc") openIncident();
        else if (k === "plan") openPlanEditor(null, iso(new Date()));
        else if (k === "est") sdEdit({ type: "estimate" });
        else if (k === "var") vrNew();
        else if (k === "rcpt") {
          S.f.act = "rcpt";
          nlGo("accounts");
          const fi = document.querySelector("#main .ac-rfile");
          if (fi) fi.click();
        } else if (k === "todo") {
          nlGo("todo");
          if ($("td-text")) $("td-text").focus();
        } else if (k === "draw") {
          nlGo("draw");
          if ($("dw-new")) $("dw-new").click();
        }
      }),
  );
}
