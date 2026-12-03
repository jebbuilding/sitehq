/* ================= TRADES' LOOK: the trades' app in the new look – a Today page, five buttons along the bottom and everything else under More ================= */
import { bossFirst } from "../core/company-names.js";
import { $, addDays, esc, iso, shortDay, store } from "../core/helpers.js";
import { S } from "../core/state.js";
import { curTab, empTabs, render } from "../core/tabs-week.js";
import { openFile } from "../files/in-app-files.js";
import { coData } from "./company-details.js";
import { NL_BY, coTileOf, nlBrandHtml, nlOn } from "./today.js";
import { tsiCardHtml, tsiWire } from "./trade-signin.js";
import { amForeman } from "../people/foreman.js";
import { qrsTradeScan } from "../planner/qr-stickers.js";
import { planEntries } from "../planner/time-off.js";
import { TLR } from "../planner/tool-register.js";
import { tradeMakersHtml, wireTradeMakers } from "../purchasing/merchants.js";
import { openIncident } from "../safety/accidents.js";
import { KINDS } from "../safety/checklists.js";
import { jobNameOf, siteLabel } from "../sites/job-details.js";
import { signOnly } from "../sites/sign-in-book.js";
export { TL_BAR, tlApply, tlBrochures, tlHome, tlMore, tlOn, tlTimeSwitch };
/* The trades get the same look as James (body.nl-on, the styles in owner.css): no wall of buttons at the top, but a bar
   along the bottom on a phone (a side menu on an iPad or computer) with 🏠 Today, 🗓️ Planner, 🏗️ Sites, 📷 Photos and
   ☰ More. The trades have no timesheets (James, Nov 2026): no Time page (Day work is in More),
   and Sign in is the plain site sign-in book (sites/sign-in-book.js, siPlain). Today lists their dates from the planner
   (today and what's coming up), whether they're signed in, and what's waiting for them (forms, things to sign, checks
   due, talks, policies, chat), each a tap away; big buttons for the things they do most. More lists every other page they're allowed (Setup › People & access), in
   groups. It opens on Today each time the app is opened. Tests (navigator.webdriver) start in the old layout, which
   the older tests are written for; store "jeb.tradelook" true switches it on (tests/features/h500.js). */
/* James (Dec 2026): "they should also have a timesheet tab thats easy and brings up there timesheets and day work
   sheets that they can input and adjust" – ⏱️ Timesheets is back, on the bar */
const TL_BAR = [
  ["home", "Today", "🏠"],
  ["time", "Timesheets", "⏱️"],
  ["planner", "Calendar", "📅"],
  ["plans", "Sites", "🏗️"],
  ["photos", "Photos", "📷"],
  ["more", "More", "☰"],
];
const TL_GROUPS = [
  [
    "Work",
    ["foreman", "time", "mydw", "jobs", "planner", "plans", "photos", "signin", "draw", "calc"],
  ],
  ["Materials and merchants", ["materials", "suppliers", "brochures"]],
  ["Safety and training", ["checks", "training"]],
  ["Policies and insurance", ["policies"]],
  ["Money", ["receipts", "invoices"]],
  ["You and the team", ["chat", "details"]],
];
/* left out of More (James, Nov 2026): Reports (Day work came back, 11 Nov 2026); an
   accident or near miss is reported from the button on Today, and a van check by scanning its sticker */
/* Sign in is on Today and at the top of Sites, found by the phone's location (owner/trade-signin.js) */
/* James (Dec 2026): "in people portal and me portal they should be able to access reports and write them and see the
   ones they do" – 📋 Reports is back in More (their own reports; James sees everyone's on the office side) */
const TL_MORE_HIDE = ["signin"];
let tlLanded = false;
const tlOn = () => {
  if (S.client) return false;
  /* 🙋 Me: James as himself, in the new look, gets the trades' look */
  if (S.owner) return !!S.preview && nlOn();
  if (!navigator.webdriver) return true;
  return !!store.get("jeb.tradelook", false);
};
/* the tabs this person has, as [key, label] (role access and sign-in-only already applied) */
const TL_HIDE = [];
const tlTabs = () =>
  (amForeman() ? [["foreman", "🦺 Foreman"]] : [])
    .concat(empTabs())
    .filter(([k]) => S.owner || !TL_HIDE.includes(k))
    .concat([["brochures", "📖 Brochures"]]);
const tlLabel = (k) =>
  ((tlTabs().find((x) => x[0] === k) || [0, k])[1] || "").replace(/^\S+\s/, "");
const tlIcon = (k) => ((tlTabs().find((x) => x[0] === k) || [0, ""])[1] || "").split(" ")[0];
/* the bar's buttons for this person: parts they don't have are left out */
function tlBar() {
  const have = new Set(tlTabs().map((x) => x[0]));
  return TL_BAR.filter(([k]) => k === "home" || k === "more" || have.has(k));
}
function tlGo(k) {
  if (k === "__office") {
    S.preview = false;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (k === "checks") S.f.rcat = "";
  if (k === "policies") S.f.polf = "";
  S.tab = k;
  store.set("jeb.tab", k);
  render();
  window.scrollTo(0, 0);
}
/* called on every render, after the owner's nlApply: the body class and the bar */
function tlApply() {
  const on = tlOn();
  let bar = $("tlbar");
  if (!on) {
    if (bar) bar.hidden = true;
    return;
  }
  if (!tlLanded || (!S.owner && TL_HIDE.includes(S.tab))) {
    tlLanded = true;
    S.tab = "home";
  }
  document.body.classList.add("nl-on");
  document.body.classList.toggle("nl-home", S.tab === "home");
  if (!bar) {
    bar = document.createElement("nav");
    bar.id = "tlbar";
    bar.className = "nlbar";
    bar.setAttribute("aria-label", "Sections");
    document.body.appendChild(bar);
  }
  bar.hidden = false;
  const hd = document.querySelector("header.top>div");
  /* 🙋 Me: a way back to the office at the end of the bar */
  const items = tlBar().concat(S.owner ? [["__office", "Office", "🏢"]] : []);
  const inBar = new Set(items.map((x) => x[0]));
  const badge = S.badgeNow || {};
  const t = curTab();
  const moreN = tlTabs()
    .filter(([k]) => !inBar.has(k) && !TL_MORE_HIDE.includes(k))
    .reduce((s, [k]) => s + (badge[k] || 0), 0);
  const cur = inBar.has(t) ? t : "more";
  const co = (coData().name || "SiteHQ").trim();
  const tile = coTileOf(co);
  /* the letters in the square beside the page title, as on James's */
  if (hd) hd.dataset.tile = tile;
  bar.innerHTML =
    nlBrandHtml(co) +
    items
      .map(([k, l, i]) => {
        const n = k === "more" ? moreN : k === "home" ? 0 : badge[k] || 0;
        return `<button type="button" class="nl-b tl-b" data-t="${k}"${k === cur ? ' aria-current="page"' : ""}><span class="nl-ic"><span class="tl-i" aria-hidden="true">${i}</span>${n ? `<span class="nl-dot">${n}</span>` : ""}</span><span class="nl-l">${esc(l)}</span></button>`;
      })
      .join("") +
    NL_BY;
  bar.querySelectorAll(".tl-b").forEach((b) => (b.onclick = () => tlGo(b.dataset.t)));
}
/* 🏠 Today */
function tlHome() {
  const today = iso(new Date());
  const badge = S.badgeNow || {};
  const first = String((S.myProfile && S.myProfile.name) || "").split(" ")[0];
  const hr = new Date().getHours();
  const hello = hr < 12 ? "Morning" : hr < 18 ? "Afternoon" : "Evening";
  const have = new Set(tlTabs().map((x) => x[0]));
  /* their dates from the planner: today and the next six weeks, in order */
  let dates = [];
  try {
    const end = iso(addDays(new Date(), 42));
    dates = planEntries()
      .filter((p) => !p.pending && (p.to || p.from) >= today && p.from <= end)
      .sort((a, b) => a.from.localeCompare(b.from))
      .slice(0, 8);
  } catch (e) {}
  const tomorrow = iso(addDays(new Date(), 1));
  const dayWord = (d) => (d === today ? "Today" : d === tomorrow ? "Tomorrow" : shortDay(d));
  const when = (p) =>
    p.from <= today && (p.to || p.from) >= today
      ? (p.to || p.from) > today
        ? "Today – " + shortDay(p.to)
        : "Today"
      : dayWord(p.from) + (p.to && p.to !== p.from ? " – " + shortDay(p.to) : "");
  /* stickers on the vans and machines: Do a check goes straight to the camera */
  const tagged = (S.equipment || []).some((e) => e.tag && KINDS[e.kind]);
  /* what's waiting */
  const waits = [
    ["jobs", badge.jobs, "form, job or to-do to do", "forms, jobs or to-dos to do"],
    [
      "plans",
      badge.plans,
      "thing to read and sign for a site",
      "things to read and sign for a site",
    ],
    ["checks", badge.checks, "check due", "checks due"],
    ["training", badge.training, "toolbox talk to sign", "toolbox talks to sign"],
    ["policies", badge.policies, "policy to read", "policies to read"],
    ["chat", badge.chat, "new chat message", "new chat messages"],
  ].filter(([k, n]) => n && have.has(k));
  const tiles = [
    have.has("foreman") ? ["foreman", "🦺 Foreman", "Your team and sites today"] : null,
    /* Reports is out of the trades' app; a van or machine check is still one scan of its sticker away */
    have.has("checks") && tagged
      ? ["__scan", "🚐 Do a check", "Opens the camera – point it at the van or machine's sticker"]
      : null,
    ["__inc", "🚑 Report an accident", "Or a near miss – straight away, from the site"],
    have.has("time")
      ? ["time", "⏱️ My timesheet", "Your hours this week – put in or change"]
      : null,
    have.has("mydw") ? ["mydw", "🧱 My day work", "Day work sheets – put in or change"] : null,
    have.has("checks")
      ? ["checks", "📋 Reports", "Write a report, see the ones you've done"]
      : null,
    have.has("photos") ? ["photos", "📷 Take a photo", "Progress, a problem or a drawing"] : null,
    have.has("jobs")
      ? ["jobs", "📋 Forms", badge.jobs ? `${badge.jobs} to do` : "Jobs, snags and to-dos"]
      : null,
    have.has("chat")
      ? ["chat", "💬 Chat", badge.chat ? `${badge.chat} new` : "Talk to the team"]
      : null,
  ].filter(Boolean);
  $("main").innerHTML = `<div class="nl-today tl-home">
    <h2 class="nl-h">${esc(hello)}${first ? ", " + esc(first) : ""}</h2>
    ${signOnly(S.me) || have.has("signin") || have.has("plans") ? tsiCardHtml() : ""}
    <section class="nl-card"><div class="nl-cardh"><h2>📅 Your dates</h2></div>
      ${
        dates.length
          ? dates
              .map(
                (p) =>
                  `<div class="nl-row tl-date"><b>${esc(when(p))}</b><span>${esc((p.site && siteLabel(p.site)) || p.title || "Booked")}</span>${p.site && jobNameOf(p.site) ? `<span class="who">📍 ${esc(p.site)}</span>` : ""}${p.site && p.title ? `<span class="who">${esc(String(p.title).replace(" – " + p.site, ""))}</span>` : ""}${p.type === "holiday" ? `<span class="who">Time off</span>` : ""}</div>`,
              )
              .join("")
          : `<div class="who">Nothing booked for you on the planner yet.</div>`
      }
      ${have.has("planner") ? `<button type="button" class="btn nl-wide tl-go" data-t="planner">🗓️ Open the planner</button>` : ""}
    </section>
    ${TLR.tradeCardHtml() ? `<section class="nl-card">${TLR.tradeCardHtml()}</section>` : ""}
    ${
      waits.length
        ? `<section class="nl-card"><div class="nl-cardh"><h2>Waiting for you</h2></div>${waits
            .map(
              ([k, n, l1, l2]) =>
                `<button type="button" class="nl-row2 tl-go" data-t="${k}"><span class="nl-rl"><b>${n}</b> ${esc(n === 1 ? l1 : l2)}</span><span class="nl-chev" aria-hidden="true">›</span></button>`,
            )
            .join("")}</section>`
        : `<section class="nl-card"><div class="who">✓ Nothing waiting for you. Good work.</div></section>`
    }
    <div class="nl-tiles">${tiles
      .map(
        ([k, l, s]) =>
          `<button type="button" class="nl-tile tl-go" data-t="${k}"><span>${esc(l)}</span><span class="who">${esc(s)}</span></button>`,
      )
      .join("")}</div>
  </div>`;
  if ($("tsi-card")) tsiWire();
  TLR.wireTrade();
  $("main")
    .querySelectorAll(".tl-go")
    .forEach(
      (b) =>
        (b.onclick = () =>
          b.dataset.t === "__scan"
            ? qrsTradeScan()
            : b.dataset.t === "__inc"
              ? openIncident()
              : tlGo(b.dataset.t)),
    );
}
/* 📖 Brochures: what James has sent them from Merchants (📤 Send on a supplier or merchant: a brochure, or their
   details as a PDF), newest first, then every supplier he shares with them (Merchants › Who sees what) with its
   brochures, phone and website */
function tlBrochures() {
  const sent = (S.docs || [])
    .filter((d) => d.brochure && (d.sentTo || []).includes(S.me))
    .sort((a, b) => (b.uploaded || 0) - (a.uploaded || 0));
  $("main").innerHTML = `<div class="tl-broch">
    <section class="nl-card"><div class="nl-cardh"><h2>📤 Sent to you</h2></div>
      ${
        sent.length
          ? sent
              .map(
                (d) =>
                  `<button type="button" class="nl-row2 tl-bro" data-id="${esc(d.id)}"><span class="nl-rl">📄 ${esc(d.title || d.fileName || "Brochure")}<span class="who"> ${esc(d.uploaded ? shortDay(iso(new Date(d.uploaded))) : "")}${d.note ? " · " + esc(d.note) : ""}</span></span><span class="nl-chev" aria-hidden="true">›</span></button>`,
              )
              .join("")
          : `<div class="who">Nothing sent to you yet. When ${esc(bossFirst())} sends you a brochure or a supplier's details, it's here.</div>`
      }
    </section>
    <section class="nl-card"><div class="nl-cardh"><h2>🏭 Suppliers and their brochures</h2></div>${tradeMakersHtml()}</section>
  </div>`;
  $("main")
    .querySelectorAll(".tl-bro")
    .forEach((b) => {
      const d = sent.find((x) => x.id === b.dataset.id);
      b.onclick = () => d && openFile(d.assetId, d.fileName || d.title, d.contentType);
    });
  wireTradeMakers($("main"));
}
/* ☰ More: every page they have that isn't in the bar */
/* James (Dec 2026): "you have all the tabs at the bottom of today tab but not in more" – More lists every page, the
   ones on the bar too */
function tlMore() {
  const have = tlTabs()
    .map((x) => x[0])
    .filter((k) => !TL_MORE_HIDE.includes(k));
  const badge = S.badgeNow || {};
  const groups = TL_GROUPS.map(([t, ks]) => [t, ks.filter((k) => have.includes(k))]);
  const left = have.filter((k) => !groups.some((g) => g[1].includes(k)));
  if (left.length) groups.push(["Other", left]);
  $("main").innerHTML = `<div class="nl-secpage tl-more"><div class="nl-groups">${groups
    .filter((g) => g[1].length)
    .map(
      ([t, ks]) =>
        `<section class="nl-grp"><div class="nl-grph"><h2>${esc(t)}</h2></div>${ks
          .map(
            (k) =>
              `<button type="button" class="nl-row2 tl-go" data-t="${k}"><span class="nl-rl">${tlIcon(k)} ${esc(tlLabel(k))}</span>${badge[k] ? `<span class="nl-new">${badge[k]}</span>` : ""}<span class="nl-chev" aria-hidden="true">›</span></button>`,
          )
          .join("")}</section>`,
    )
    .join("")}</div></div>`;
  $("main")
    .querySelectorAll(".tl-go")
    .forEach((b) => (b.onclick = () => tlGo(b.dataset.t)));
}
/* ⏱️ Timesheets in the trades' look: their timesheet and their day work sheets side by side, one tap between them */
function tlTimeSwitch(t) {
  if (!tlOn() || (t !== "time" && t !== "mydw")) return;
  const have = new Set(tlTabs().map((x) => x[0]));
  if (!have.has("time") || !have.has("mydw")) return;
  $("main").insertAdjacentHTML(
    "afterbegin",
    `<div class="seg tl-tsw" role="group" aria-label="Timesheet or day work"><button type="button" data-t="time" aria-pressed="${t === "time"}">⏱️ My timesheet</button><button type="button" data-t="mydw" aria-pressed="${t === "mydw"}">🧱 My day work</button></div>`,
  );
  document.querySelectorAll(".tl-tsw button").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.t !== S.tab) tlGo(b.dataset.t);
      }),
  );
}
