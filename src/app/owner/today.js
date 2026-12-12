/* ================= NEW LOOK (owner): Today home screen, five sections, bottom bar on phones / side menu on big screens ================= */
import { clShowBook, clShowToSee } from "../clients/address-book.js";
import { CBK } from "../clients/callbacks.js";
import { GML } from "../clients/group-email.js";
import { KEY } from "../clients/keys-log.js";
import { NBR } from "../clients/neighbours.js";
import { RFL } from "../clients/referrals.js";
import { REVIEWS } from "../clients/reviews.js";
import { webEnqNew, webView } from "../clients/web-enquiries.js";
import { WKU } from "../clients/weekly-update.js";
import { $, esc, store } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { OWN_TABS, empTabs, render } from "../core/tabs-week.js";
import { scfHome } from "../drawing/scaffold-jobs.js";
import { wtdHome } from "../drawing/worktop-designer.js";
import { ACS } from "./account-setup.js";
import { brfCardHtml, brfWire } from "./briefing.js";
import { coData } from "./company-details.js";
import { OFF } from "./if-im-off.js";
import { jbView } from "./jobs-desk.js";
import { mnuSecHidden, mnuSecRenamed, mnuTabHidden, mnuTabRenamed } from "./menus.js";
import { startPreview } from "./owner.js";
import { searchOpen } from "./search.js";
import { SOCIAL } from "./social-posts.js";
import { STK } from "./sticky-notes.js";
import { tdChatCard, tdSitesCard, tdWire } from "./today-cards.js";
import { qaOpen, tdDeskWire, tdjCard, tdoCard, tdwCard } from "./today-desk.js";
import { pcTodayCard, pcTodayWire, wuTodayCard, wuTodayWire } from "./week-wrap.js";
import { SKL } from "../people/skills.js";
import { fcvTodayCard, fcvTodayWire, fcvView } from "../planner/forecast-view.js";
import { kitView } from "../planner/kit-out.js";
import { LLD } from "../planner/long-lead.js";
import { eqmView } from "../planner/plant-care.js";
import { TLR } from "../planner/tool-register.js";
import { VNS } from "../planner/van-stock.js";
import { wpCard, wpWire } from "../planner/weather-plan.js";
import { BRG } from "../safety/building-regs.js";
import { dueSoonCard } from "../safety/expiry-dates.js";
import { TIPRUN } from "../safety/tip-run.js";
import { jbTodayCard, jbTodayWire } from "../sales/job-budget.js";
import { JRV } from "../sales/job-review.js";
import { MNY } from "../sales/money-today.js";
import { BCL } from "../sites/bc-checklist.js";
import { onSiteNow, openRollCall } from "../sites/roll-call.js";
import { chsCardHtml, chsWire } from "../timesheets/chase-hours.js";
import { LWK } from "../timesheets/lone-work.js";
import { otmCardHtml, otmCardWire } from "../timesheets/overtime.js";
export {
  NL_BY,
  NL_SECTIONS,
  NL_SUBS,
  coTileOf,
  nlApply,
  nlBrandHtml,
  nlGo,
  nlName,
  nlOn,
  nlOpenTab,
  nlSectionView,
  todayView,
};
/* Switched on per device with the "✨ New look" button in the header (kept in jeb.newlook); off = the app as before.
   The old tab row stays in the page, hidden, and the section pages open a tab by pressing its button, so every tab
   behaves exactly as it does from the tab row. Layout agreed in docs/mockups/new-layout. */
const NL_SECTIONS = [
  ["today", "Today", ["todo"]],
  /* 📅 Calendar: the planner one tap from anywhere, for dates (James, Nov 2026: "a calendar tab for everyone to make it
     easier to access the calendar for dates") */
  ["cal", "Calendar", ["planner"]],
  [
    "jobs",
    "Jobs & clients",
    [
      "projects",
      "signin",
      /* Health & safety (CDM and RAMS) under Jobs & clients too (James, Nov 2026) */
      "hs",
      "clients",
      "leads",
      "planner",
      "portal",
      "photos",
      "draw",
      "daywork",
      "samples",
      "calc",
    ],
  ],
  [
    "people",
    "People",
    ["people", "firms", "selfemp", "inductions", "wages", "pcost", "time", "training", "chat"],
  ],
  /* 🙋 My page is the Me button at the top now, not in Paperwork (James, Nov 2026) */
  ["paper", "Paperwork", ["jobs", "hs", "policies", "checks", "accidents", "suppliers"]],
  /* Accounts: the money pages, their own area (James, Nov 2026) */
  /* The order James set (21 Nov 2026): Today, Calendar, Jobs, People, Papers, Estimating, Accounts, Setup. Estimating
     holds the estimates (the Estimates & invoices page opened on Estimates) and the estimating tool; the invoices are
     in Accounts (the same page opened on Invoices) – see NL_TAB_AS */
  ["estim", "Estimating", ["sales", "estim"]],
  ["money", "Accounts", ["accounts", "sales", "invoices", "cis", "costs", "wages", "pcost"]],
  ["setup", "Setup", ["setup"]],
];
const NL_ICON = {
  today:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/></svg>',
  jobs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
  people:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.4 3.5 5.2"/></svg>',
  paper:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/></svg>',
  money:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M14.5 8.5c-.6-.9-1.5-1.3-2.5-1.3-1.7 0-2.8 1.1-2.8 2.7V16M8 12.5h5M8 16h7.5"/></svg>',
  sales:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M14 11.2c-.4-.6-1-.9-1.7-.9-1.1 0-1.8.7-1.8 1.8V17M9 14h3.5M9 17h5"/></svg>',
  estim:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17L17 3l4 4L7 21H3z"/><path d="M14 6l1.5 1.5M11 9l2 2M8 12l1.5 1.5M5 15l2 2"/></svg>',
  setup:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
};
/* Orders and Materials are off James's menus (11 Nov 2026): trades' materials requests still reach him from
   Today ("Materials asked for"); price requests come back under Estimating once the Job Pack Estimator is in */
/* each section's page: groups of tabs, as in the layout pictures (a third item true = only James sees it) */
/* a page shown under another name in one section, opened on one part: [label, S.f.sv] */
const NL_TAB_AS = {
  estim: { sales: ["💰 Estimates", "est"] },
  money: { sales: ["📑 Invoices", "inv"] },
};
const nlTabAs = (sec, t) => (NL_TAB_AS[sec] || {})[t] || [];
/* the order of the rows in a group, where it mixes pages and sub-pages (James, 21 Nov 2026: "clients should be
   clients, address book, leads, samples, client portal, what clients see") */
const NL_ROW_ORDER = {
  jobs: {
    Clients: [
      "clients",
      "addrbook",
      "leads",
      "samples",
      "reviews",
      "social",
      "portal",
      "portalset",
    ],
  },
};
const NL_GROUPS = {
  jobs: [
    /* in the order James set (21 Nov 2026) */
    ["Jobs and sites", ["projects", "signin", "daywork", "planner", "photos", "hs", "draw"]],
    ["Clients", ["clients", "leads", "portal", "samples"]],
    ["Vans, tools and plant", ["calc"]],
  ],
  people: [
    ["Your team", ["people", "firms", "selfemp", "inductions", "training", "chat"]],
    ["Time and pay", ["time", "wages", "pcost"]],
  ],
  money: [
    ["Bank and accounts", ["accounts", "costs", "wages", "pcost"], true],
    ["Invoices and CIS", ["sales", "invoices", "cis"], true],
  ],
  paper: [
    ["Health & safety", ["hs", "checks", "accidents", "jobs"]],
    ["Company and suppliers", ["policies", "suppliers"]],
  ],
};
/* pages that live inside another page (an Accounts tab, a pop-up from Setup or the planner): listed on their
   section's page under the group named, and found by search like any tab. [key, label, section, group, more words, open] */
const NL_SUBS = [
  [
    "acc-gp",
    "📨 Getting paid",
    "money",
    "Invoices and CIS",
    "chase reminder statement retention owed",
    () => nlSub("accounts", { act: "gp" }),
  ],
  [
    "acc-app",
    "🏗 Applications for payment",
    "money",
    "Invoices and CIS",
    "valuation stage interim",
    () => nlSub("accounts", { act: "app" }),
  ],
  [
    "acc-due",
    "💳 Paid / not paid",
    "money",
    "Invoices and CIS",
    "bills owed due",
    () => nlSub("accounts", { act: "due" }),
  ],
  [
    "acc-cf",
    "📈 Cash flow",
    "money",
    "Bank and accounts",
    "forecast overdraft weeks ahead",
    () => nlSub("accounts", { act: "cf" }),
  ],
  [
    "acc-vat",
    "🧾 VAT return",
    "money",
    "Bank and accounts",
    "mtd hmrc quarter",
    () => nlSub("accounts", { act: "vat" }),
  ],
  [
    "acc-tx",
    "💰 Tax to put aside",
    "money",
    "Bank and accounts",
    "corporation self assessment",
    () => nlSub("accounts", { act: "tx" }),
  ],
  [
    "acc-jobs",
    "💷 Job costs",
    "money",
    "Bank and accounts",
    "profit spend per site",
    () => nlSub("accounts", { act: "jobs" }),
  ],
  /* one email to a chosen list, everyone in BCC (James, Dec 2026) – clients/group-email.js */
  [
    "gml",
    "📧 Group email",
    "jobs",
    "Clients",
    "email newsletter mailing list bcc everyone all clients news send lots",
    () => GML.open(),
  ],
  /* every Approved Document, the latest on gov.uk and his own saved copies (James, Dec 2026) – safety/building-regs.js */
  [
    "bregs",
    "📘 Building regulations",
    "paper",
    "Company and suppliers",
    "approved documents building regs part a b c d e f g h j k l m o p q r s t fire stairs drainage insulation",
    () => BRG.open(),
  ],
  /* James's scaffold designer, next to the Calculator: opens on his saved designs, with ＋ New design (Dec 2026) */
  [
    "scaf",
    "🏗️ Scaffold designer",
    "jobs",
    "Vans, tools and plant",
    "scaffold scaffolding tube fittings boards picking list design 3d elevation",
    () => scfHome(),
  ],
  /* and in Estimating (James, Nov 2026: "Scaffold opens in estimating and forms") */
  [
    "scf-est",
    "🏗️ Scaffold designer",
    "estim",
    "Estimating",
    "scaffold scaffolding price estimate tube fittings design 3d",
    () => scfHome(),
  ],
  /* the worktop designer next to the scaffold designer (James, Dec 2026: "do drawing like we did for scaffolding") */
  [
    "wtd",
    "🪨 Worktop designer",
    "jobs",
    "Vans, tools and plant",
    "worktop worktops kitchen quartz granite laminate sink belfast window board drawing manufacturer",
    () => wtdHome(),
  ],
  /* 🧮 the quick costing sheet for smaller work (sales/quick-costing.js) */
  [
    "qcs-est",
    "🧮 Quick costing",
    "estim",
    "Estimating",
    "costing cost price small job sheet spreadsheet labour materials mark-up total",
    () => {
      nlGo("estim");
    },
  ],
  [
    "wtd-est",
    "🪨 Worktop designer",
    "estim",
    "Estimating",
    "worktop worktops kitchen quartz granite laminate sink belfast window board price estimate",
    () => wtdHome(),
  ],
  [
    "wxfc",
    "🌦️ Weather forecast",
    "jobs",
    "Jobs and sites",
    "weather forecast rain wind frost 10 day",
    () => fcvView(),
  ],
  [
    "veh",
    "🚐 Vehicles & plant",
    "jobs",
    "Vans, tools and plant",
    "van mot service servicing insurance road tax due",
    () => eqmView(),
  ],
  [
    "kit",
    "🧰 Tools & plant: who has what",
    "jobs",
    "Vans, tools and plant",
    "book out back in qr sticker equipment",
    () => kitView(),
  ],
  [
    "tipruns",
    "🚛 Tip runs (waste to the tip)",
    "jobs",
    "Vans, tools and plant",
    "waste tip transfer station skip weighbridge ticket tracking carrier permit",
    () => TIPRUN.view(),
  ],
  [
    "hirechk",
    "🔧 Hired-in equipment checks",
    "jobs",
    "Vans, tools and plant",
    "hire hired plant damage before after photos video",
    () => nlSub("checks", { rcat: "hire" }),
  ],
  [
    "addrbook",
    "📒 Address book",
    "jobs",
    "Clients",
    "contacts people phone numbers emails",
    () => {
      clShowBook(true);
      nlGo("clients");
    },
  ],
  [
    "reviews",
    "⭐ Reviews",
    "jobs",
    "Clients",
    "google website feedback stars testimonial",
    () => REVIEWS.view(),
  ],
  [
    "social",
    "📣 Social media posts",
    "jobs",
    "Clients",
    "facebook instagram linkedin post marketing advert",
    () => SOCIAL.view(),
  ],
  [
    "portalset",
    "🏡 What clients see on the portal",
    "jobs",
    "Clients",
    "portal access choices",
    () => nlSub("setup", { stab: "portal" }),
  ],
  [
    "hols",
    "🌴 Holidays & leave: requests, booked and allowances",
    "people",
    "Time and pay",
    "leave time off bank holidays holiday year allowance",
    () => nlSub("planner", { pmode: "hol" }),
  ],
];
function nlSub(otab, f) {
  Object.assign(S.f, f);
  nlGo(otab);
}
/* what Today asks James to look at: [tab, words] – shown when that tab has a count */
const NL_NEEDS = [
  ["clients", "New enquiries"],
  ["planner", "Time off to answer"],
  ["jobs", "Jobs ready to sign off"],
  ["checks", "Problems reported"],
  ["invoices", "Invoices to check"],
  ["accounts", "Receipts to file"],
  ["materials", "Materials asked for"],
  ["training", "Cards running out"],
  ["people", "Details missing"],
  ["todo", "To-dos due"],
  ["photos", "Drawings to check"],
];

/* the switch, remembered on this device (and in memory where the browser won't keep it) */
let nlFlag = null;
function nlSet(v) {
  nlFlag = !!v;
  store.set("jeb.newlook", nlFlag);
}
/* The new look is the layout, on every screen, for good (James, Nov 2026): there is no switch back. Only automated
   test browsers (navigator.webdriver) start in the old look, which the older tests are written for, and keep the
   switch; tests/features/h416.js switches it on itself. */
/* the company's letters for its square: a leading word in capitals ("JEB"), else the first letters of its words */
const coTileOf = (name) => {
  const n = String(name || "").trim();
  return (/^[A-Z]{2,4}\b/.exec(n) || [
    n
      .split(/\s+/)
      .map((w) => w[0] || "")
      .join("")
      .slice(0, 3)
      .toUpperCase(),
  ])[0];
};
/* the top of the side menu (iPad, computer): the company first – its square, the first word bold and the rest under
   it – as in James's "JEB first, SiteHQ small" design (Nov 2026); used by the owner's, trades' and clients' menus */
function nlBrandHtml(name) {
  const n = String(name || "").trim();
  const [w1, ...rest] = n.split(/\s+/);
  return `<div class="nl-brand"><span class="nl-tile2" aria-hidden="true">${esc(coTileOf(n))}</span><span class="nl-bn"><b>${esc(w1 || "SiteHQ")}</b>${rest.length ? `<span>${esc(rest.join(" "))}</span>` : ""}</span></div>`;
}
/* the small credit at the foot of the side menu: SiteHQ by Stranix */
const NL_BY = `<div class="nl-by" aria-label="SiteHQ by Stranix"><span class="nl-sq">Site<span>HQ</span></span><span>by</span><svg viewBox="-124 -124 248 248" width="12" height="12" aria-hidden="true"><polyline points="86.6,-5 86.6,-50 0,-100 -86.6,-50 86.6,50 0,100 -86.6,50 -86.6,5" fill="none" stroke="#D0101C" stroke-width="36" stroke-linejoin="miter" stroke-miterlimit="4"/></svg><b>STRANIX</b></div>`;
const nlOn = () => {
  /* My forms (S.preview: James filling in forms as himself) keeps the new look too */
  if (!navigator.webdriver) return !!S.owner;
  if (nlFlag === null) {
    const saved = store.get("jeb.newlook", null);
    nlFlag = saved === null ? !navigator.webdriver : !!saved;
  }
  return !!S.owner && nlFlag;
};
/* the new look opens on Today each time the app is opened */
let nlLanded = false;
/* the section a tab (or a section page) belongs to */
function nlSecOf(t) {
  if (t === "today") return "today";
  if (/^sec-/.test(t)) return t.slice(4);
  /* a page in two sections (Estimates & invoices: Estimating and Accounts) belongs to the one it was opened from
     (James, Nov 2026: "in invoices the estimating takes me to the estimating tab not invoicing") */
  const from = NL_SECTIONS.find((x) => x[0] === S.f.nlFrom && x[2].includes(t));
  if (from) return from[0];
  const s = NL_SECTIONS.find((x) => x[2].includes(t));
  return s ? s[0] : "";
}
const nlName = (k) => (NL_SECTIONS.find((x) => x[0] === k) || [0, ""])[1];
const nlTabLabel = (k) => ((OWN_TABS.find((x) => x[0] === k) || [0, k])[1] || "").trim();
/* open a tab exactly as its button in the (hidden) tab row would */
function nlOpenTab(k) {
  const b = document.querySelector(`#tabs .tab[data-t="${k}"]`);
  if (b) b.click();
  window.scrollTo(0, 0);
}
function nlGo(otab) {
  S.otab = otab;
  store.set("jeb.otab", otab);
  render();
  window.scrollTo(0, 0);
}

/* called on every render: the body class, the header switch and the bar */
function nlApply() {
  /* 🙋 Me (James as himself) uses the trades' look instead (owner/trade-look.js) */
  const on = nlOn() && !S.preview;
  if (on && !nlLanded) S.otab = "today";
  nlLanded = true;
  document.body.classList.toggle("nl-on", on);
  /* the date / weather strip shows on Today only (see owner.css) */
  document.body.classList.toggle("nl-home", on && !S.preview && S.otab === "today");
  const head = document.querySelector("header.top");
  let tog = $("nl-tog");
  if (ownerMode() && !S.preview && head && navigator.webdriver) {
    if (!tog) {
      tog = document.createElement("button");
      tog.type = "button";
      tog.id = "nl-tog";
      tog.className = "pillbtn nl-tog";
      head.appendChild(tog);
      tog.onclick = () => {
        nlSet(!nlOn());
        nlGo(nlFlag ? "today" : "time");
      };
    }
    tog.hidden = false;
    tog.textContent = on ? "Old look" : "✨ New look";
  } else if (tog) tog.hidden = true;
  /* 🔍 search everything (owner/search.js), on every owner screen */
  let srb = $("sr-btn");
  if (ownerMode() && !S.preview && head) {
    if (!srb) {
      srb = document.createElement("button");
      srb.type = "button";
      srb.id = "sr-btn";
      srb.className = "pillbtn nl-tog";
      srb.textContent = "🔍 Search";
      srb.setAttribute("aria-label", "Search clients, sites, jobs, people, merchants and drawings");
      head.insertBefore(srb, tog);
      srb.onclick = () => searchOpen("");
    }
    srb.hidden = false;
  } else if (srb) srb.hidden = true;
  /* 🙋 Me: James's own page, like a trade's – his timesheet, day work, sign-in, forms and photos as himself. A button
     by Search, not another section, so the side menu doesn't grow (James, Nov 2026: "to many tabs on the main bar") */
  let meb = $("me-btn");
  if (ownerMode() && head && on) {
    if (!meb) {
      meb = document.createElement("button");
      meb.type = "button";
      meb.id = "me-btn";
      meb.className = "pillbtn nl-tog";
      meb.textContent = "🙋 Me";
      meb.setAttribute("aria-label", "My page – fill everything in as myself, like the trades");
      head.insertBefore(meb, srb);
      meb.onclick = () => startPreview();
    }
    meb.hidden = false;
  } else if (meb) meb.hidden = true;
  let bar = $("nlbar");
  nlCrumb(on);
  if (!on) {
    if (bar) bar.hidden = true;
    return;
  }
  if (!bar) {
    bar = document.createElement("nav");
    bar.id = "nlbar";
    bar.className = "nlbar";
    bar.setAttribute("aria-label", "Sections");
    document.body.appendChild(bar);
  }
  bar.hidden = false;
  /* My forms is under Paperwork */
  const cur = S.preview ? "paper" : nlSecOf(S.otab),
    badge = S.badgeNow || {};
  const coName = (coData().name || "SiteHQ").trim();
  const tile = coTileOf(coName);
  bar.innerHTML =
    nlBrandHtml(coName) +
    NL_SECTIONS.filter((x) => !mnuSecHidden(x[0]))
      .map(([k, name, tabs]) => {
        const n = k === "today" ? 0 : tabs.reduce((s, t) => s + (badge[t] || 0), 0);
        return `<button type="button" class="nl-b" data-s="${k}"${k === cur ? ' aria-current="page"' : ""}><span class="nl-ic">${NL_ICON[k]}${n ? `<span class="nl-dot">${n}</span>` : ""}</span><span class="nl-l nl-ls">${mnuSecRenamed(k) ? esc(name) : k === "jobs" ? "Jobs" : k === "estim" ? "Estimate" : k === "paper" ? "Papers" : name}</span><span class="nl-l nl-lw">${esc(name)}</span></button>`;
      })
      .join("") +
    `<button type="button" class="nl-add" id="nl-add" aria-label="Add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span class="nl-lw">Add</span></button>` +
    NL_BY;
  $("nl-add").onclick = qaOpen;
  /* the page title. No date above it: Today's date is on the weather and who's-on-site card (James, Dec 2026: "on
     the main screen the date is on there twice. only need it on the bit with the weather and who is on site") */
  const hd = document.querySelector("header.top>div");
  if (hd) hd.dataset.tile = tile;
  /* a section with one tab (Setup) opens it straight away */
  bar.querySelectorAll(".nl-b").forEach(
    (b) =>
      (b.onclick = () => {
        /* leaving My forms: back to your own view first */
        if (S.preview) {
          S.preview = false;
          render();
        }
        const s = b.dataset.s,
          tabs = (NL_SECTIONS.find((x) => x[0] === s) || [])[2] || [];
        /* 📅 Calendar opens on every job, not one left picked from before (James, Nov 2026: "in calendar it only
           shows one job i want to see all or one a choose") */
        if (s === "cal") {
          S.f.psite = "";
          S.f.pmjobs = [];
          S.f.pmshow = "all";
        }
        if (s === "today") nlGo("today");
        else if (tabs.length === 1) nlOpenTab(tabs[0]);
        else nlGo("sec-" + s);
      }),
  );
}

/* inside a section (e.g. Clients, under Jobs & clients): a way back to the section and a row of its other pages,
   kept above the page so it stays whatever the page draws */
function nlCrumb(on) {
  let cr = $("nl-crumb");
  if (on && S.preview) return nlCrumbForms();
  const t = S.otab || "";
  const sec =
    on && t !== "today" && !/^sec-/.test(t) ? NL_SECTIONS.find((x) => x[0] === nlSecOf(t)) : null;
  if (!sec || sec[2].length < 2) {
    if (cr) cr.hidden = true;
    return;
  }
  if (!cr) {
    cr = document.createElement("nav");
    cr.id = "nl-crumb";
    cr.className = "nl-crumb";
    cr.setAttribute("aria-label", "Pages in this section");
    const m = $("weekbar") || $("main");
    m.parentNode.insertBefore(cr, m);
  }
  cr.hidden = false;
  const badge = S.badgeNow || {};
  cr.innerHTML =
    `<button type="button" class="nl-cback" data-s="${sec[0]}">‹ ${esc(sec[1])}</button><div class="nl-cpages">` +
    sec[2]
      .filter((x) => x === t || !mnuTabHidden(x))
      .map(
        (x) =>
          `<button type="button" class="nl-cp" data-t="${x}"${x === t ? ' aria-current="page"' : ""}>${esc((!mnuTabRenamed(x) && nlTabAs(sec[0], x)[0]) || nlTabLabel(x))}${badge[x] ? ` <span class="nl-new">${badge[x]}</span>` : ""}</button>`,
      )
      .join("") +
    "</div>";
  cr.querySelector(".nl-cback").onclick = () => nlGo("sec-" + sec[0]);
  cr.querySelectorAll(".nl-cp").forEach(
    (b) =>
      (b.onclick = () => {
        const v = nlTabAs(sec[0], b.dataset.t)[1];
        if (v) S.f.sv = v;
        S.f.svLock = v || "";
        S.f.nlFrom = sec[0];
        nlOpenTab(b.dataset.t);
      }),
  );
  const curB = cr.querySelector(".nl-cp[aria-current]");
  if (curB) {
    const row = cr.querySelector(".nl-cpages");
    row.scrollLeft = Math.max(
      0,
      curB.offsetLeft - row.offsetLeft - (row.clientWidth - curB.offsetWidth) / 2,
    );
  }
}

/* My forms: the trades' pages as the strip, with a way back to your own view */
function nlCrumbForms() {
  let cr = $("nl-crumb");
  if (!cr) {
    cr = document.createElement("nav");
    cr.id = "nl-crumb";
    cr.className = "nl-crumb";
    cr.setAttribute("aria-label", "My forms pages");
    const m = $("weekbar") || $("main");
    m.parentNode.insertBefore(cr, m);
  }
  cr.hidden = false;
  const t = S.tab || "";
  cr.innerHTML =
    `<button type="button" class="nl-cback" data-s="paper">‹ My forms: back to your view</button><div class="nl-cpages">` +
    empTabs()
      .map(
        ([k, l]) =>
          `<button type="button" class="nl-cp" data-t="${k}"${k === t ? ' aria-current="page"' : ""}>${esc(String(l).replace(/^\S+\s/, ""))}</button>`,
      )
      .join("") +
    "</div>";
  cr.querySelector(".nl-cback").onclick = () => {
    S.preview = false;
    render();
  };
  cr.querySelectorAll(".nl-cp").forEach(
    (b) =>
      (b.onclick = () => {
        S.tab = b.dataset.t;
        store.set("jeb.tab", S.tab);
        render();
        window.scrollTo(0, 0);
      }),
  );
  const curB = cr.querySelector(".nl-cp[aria-current]");
  if (curB) {
    const row = cr.querySelector(".nl-cpages");
    row.scrollLeft = Math.max(
      0,
      curB.offsetLeft - row.offsetLeft - (row.clientWidth - curB.offsetWidth) / 2,
    );
  }
}
/* Today: who's on site, what needs James, what's coming up */
/* 🔕 a "waiting for you" tile on Today can be quietened (James, Dec 2026: "i need to silence / cancel notification
   for things i need to do on the front page"): it stays hidden until its number goes up (something new), on this
   device; "Show the quietened ones" brings them all back. */
let nlQuietMem = {};
const nlQuiet = () => store.get("jeb.tdQuiet", null) || nlQuietMem;
function nlQuietSet(q) {
  nlQuietMem = q;
  store.set("jeb.tdQuiet", q);
}
function todayView() {
  const badge = S.badgeNow || {};
  const q = nlQuiet();
  const all = NL_NEEDS.filter(([k]) => badge[k] > 0);
  const needs = all.filter(([k]) => !(q[k] >= badge[k]));
  const hushed = all.length - needs.length;
  $("main").innerHTML = `<div class="nl-today">
    <button type="button" class="nl-search" id="nl-search"><span aria-hidden="true">🔍</span> Search a job, a name, or RAMS, MOT, snags…</button>
    ${ACS.cardHtml("today")}
    ${brfCardHtml()}
    ${MNY.todayCard()}
    ${
      needs.length
        ? `<div class="nl-tiles nl-needs">${needs
            .map(
              ([k, l]) =>
                `<div class="nl-qw"><button type="button" class="nl-tile" data-t="${k}"><span class="nl-n">${badge[k]}</span><span>${esc(l)}</span></button><button type="button" class="nl-qb" data-q="${k}" aria-label="Quieten ${esc(l)} until something new" title="Quieten until something new">🔕</button></div>`,
            )
            .join(
              "",
            )}</div>${hushed ? `<button type="button" class="linkbtn nl-qshow" id="nl-qshow">🔔 Show the quietened ones (${hushed})</button>` : ""}`
        : `<div class="nl-card who">Nothing waiting for you. 👍${hushed ? ` <button type="button" class="linkbtn nl-qshow" id="nl-qshow">🔔 Show the quietened ones (${hushed})</button>` : ""}</div>`
    }
    ${STK.todayCard()}
    ${LWK.todayCard()}
    ${tdwCard()}
    ${jbTodayCard()}
    ${otmCardHtml()}${chsCardHtml()}${pcTodayCard()}
    ${wuTodayCard()}
    ${fcvTodayCard()}
    ${wpCard()}
    ${TIPRUN.todayCard()}
    ${WKU.todayCard()}
    ${LLD.todayCard()}
    ${BCL.todayCard()}
    ${CBK.todayCard()}
    ${NBR.todayCard()}
    ${VNS.todayCard()}
    ${RFL.todayCard()}
    ${KEY.todayCard()}
    ${TLR.todayCard()}
    ${OFF.todayCard()}
    ${SKL.todayCard()}
    ${JRV.todayCard()}
    ${BRG.todayCard()}
    <div class="nl-cols">
      <div class="nl-colL">${tdjCard()}<div class="td-two">${tdChatCard()}${tdSitesCard()}</div></div>
      <div class="nl-colR">${tdoCard()}${dueSoonCard("all")}</div>
    </div>
    ${webEnqNew().length ? `<button type="button" class="nl-card nl-web" id="nl-web"><b>🌐 ${webEnqNew().length} new enquir${webEnqNew().length === 1 ? "y" : "ies"} from your website</b><span class="who">Tap to see and make quick enquiries</span></button>` : ""}
  </div>`;
  $("nl-search").onclick = () => searchOpen("");
  $("main")
    .querySelectorAll(".nl-qb")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const q2 = nlQuiet();
          q2[b.dataset.q] = badge[b.dataset.q] || 0;
          nlQuietSet(q2);
          render();
        }),
    );
  if ($("nl-qshow"))
    $("nl-qshow").onclick = () => {
      nlQuietSet({});
      render();
    };
  ACS.wire();
  brfWire();
  MNY.wireToday();
  tdWire();
  tdDeskWire();
  jbTodayWire();
  pcTodayWire();
  chsWire();
  otmCardWire();
  wuTodayWire();
  TIPRUN.wireToday();
  WKU.wireToday();
  LLD.wireToday();
  BCL.wireToday();
  CBK.wireToday();
  NBR.wireToday();
  VNS.wireToday();
  RFL.wireToday();
  KEY.wireToday();
  TLR.wireToday();
  OFF.wireToday();
  SKL.wireToday();
  JRV.wireToday();
  BRG.wireToday();
  STK.wire($("main"));
  wpWire();
  fcvTodayWire();
  if ($("nl-web")) $("nl-web").onclick = () => webView();
  const rows = onSiteNow();
  $("nl-roll").onclick = () => (rows.length ? openRollCall() : nlOpenTab("signin"));
  $("main")
    .querySelectorAll(".nl-tile")
    .forEach(
      (x) =>
        (x.onclick = () => {
          nlOpenTab(x.dataset.t);
          /* New enquiries opens Clients on the new enquiries (Job to see), not Active site (James, Nov 2026) */
          if (x.dataset.t === "clients") {
            clShowToSee();
            render();
          }
        }),
    );
}

/* a section page: one big button per tab in it, with its count */
function nlSectionView(k, pre) {
  /* Jobs & clients: the jobs down the side, as in the picture (its More tab comes back here) */
  if (k === "jobs" && pre == null) return jbView();
  const sec = NL_SECTIONS.find((x) => x[0] === k) || NL_SECTIONS[1];
  const badge = S.badgeNow || {};
  const groups = (NL_GROUPS[sec[0]] || [[sec[1], sec[2]]]).map(([t, tabs, priv]) => [
    t,
    tabs.filter((x) => sec[2].includes(x) && !mnuTabHidden(x)),
    priv,
  ]);
  const left = sec[2].filter(
    (t) =>
      !mnuTabHidden(t) &&
      !groups.some((g) => g[1].includes(t)) &&
      !(NL_GROUPS[sec[0]] || []).some((g) => g[1].includes(t)),
  );
  if (left.length) groups.push(["More", left]);
  const waiting = NL_NEEDS.filter(([t]) => sec[2].includes(t) && badge[t] > 0);
  const nWait = waiting.reduce((a, [t]) => a + badge[t], 0);
  $("main").innerHTML = `<div class="nl-secpage">${pre || ""}
    ${nWait ? `<button type="button" class="nl-banner" data-t="${waiting[0][0]}"><span class="nl-bn">${nWait}</span><span><b>${nWait} waiting for you</b><br><small>${waiting.map(([t, l]) => badge[t] + " " + l.toLowerCase()).join(", ")}</small></span><span aria-hidden="true">Open ›</span></button>` : ""}
    <div class="nl-groups">${groups
      .filter((g) => g[1].length)
      .map(
        ([t, tabs, priv]) =>
          `<section class="nl-grp"><div class="nl-grph"><h2>${esc(t)}</h2>${priv ? '<span class="nl-only">🔒 Only you</span>' : ""}</div>${tabs
            .map(
              (x) =>
                `<button type="button" class="nl-row2 nl-go" data-t="${x}"><span class="nl-rl">${esc((!mnuTabRenamed(x) && nlTabAs(sec[0], x)[0]) || nlTabLabel(x))}</span>${badge[x] ? `<span class="nl-new">${badge[x]} new</span>` : ""}<span class="nl-chev" aria-hidden="true">›</span></button>`,
            )
            .join("")}${NL_SUBS.filter((s) => s[2] === sec[0] && s[3] === t)
            .map(
              (s) =>
                `<button type="button" class="nl-row2 nl-sub" data-s="${s[0]}"><span class="nl-rl">${esc(s[1])}</span><span class="nl-chev" aria-hidden="true">›</span></button>`,
            )
            .join("")}</section>`,
      )
      .join("")}</div>
    ${k === "setup" ? `<div class="notice" style="margin-top:14px">This is the new look. <button type="button" class="pillbtn" id="nl-old">Go back to the old look</button></div>` : ""}</div>`;
  /* rows in the order James set, pages and sub-pages mixed (NL_ROW_ORDER) */
  $("main")
    .querySelectorAll(".nl-grp")
    .forEach((g) => {
      const o = (NL_ROW_ORDER[sec[0]] || {})[(g.querySelector("h2") || {}).textContent];
      if (!o) return;
      const rk = (b) => {
        const i = o.indexOf(b.dataset.t || b.dataset.s);
        return i < 0 ? 99 : i;
      };
      [...g.querySelectorAll(".nl-row2")]
        .sort((x, y) => rk(x) - rk(y))
        .forEach((b) => g.appendChild(b));
    });
  $("main")
    .querySelectorAll(".nl-go, .nl-banner")
    .forEach(
      (x) =>
        (x.onclick = () => {
          const v = nlTabAs(sec[0], x.dataset.t)[1];
          if (v) S.f.sv = v;
          S.f.svLock = v || "";
          S.f.nlFrom = sec[0];
          nlOpenTab(x.dataset.t);
        }),
    );
  $("main")
    .querySelectorAll(".nl-sub")
    .forEach((x) => (x.onclick = () => (NL_SUBS.find((s) => s[0] === x.dataset.s) || [])[5]()));
  if ($("nl-old"))
    $("nl-old").onclick = () => {
      nlSet(false);
      nlGo("time");
    };
}
