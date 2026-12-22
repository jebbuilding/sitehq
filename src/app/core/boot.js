/* ================= BOOT: get the platform (database, user, files, downloads), work out who is signed in, start the app ================= */
import { initRoofing } from "../calculators/roofing.js";
import { CHS } from "../chat/chat-seen.js";
import { CH, initChat, renderChatHead, syncSettings } from "../chat/chat.js";
import { initAddressParts } from "../clients/address-parts.js";
import { initCallbacks } from "../clients/callbacks.js";
import { initJobStory } from "../clients/job-story.js";
import { startClient, startPortalOwner } from "../clients/portal.js";
import { initQuickEnquiry } from "../clients/quick-enquiry.js";
import { soWatch } from "../clients/sign-offs.js";
import { webEnqWatch } from "../clients/web-enquiries.js";
import { startAi } from "./ask-claude.js";
import { initBackButton } from "./back-button.js";
import { mapDocs, startEmployee, startOwner } from "./data.js";
import { initDictation } from "./dictation.js";
import { initDualScreen } from "./dual-screen.js";
import { $ } from "./helpers.js";
import { wrapDb } from "./live-feed.js";
import { refreshNowWx, startNowBar } from "./now-bar.js";
import { initOpening } from "./opening-screen.js";
import { initReportIssue } from "./report-issue.js";
import { initSheet } from "./sheet.js";
import { smvBlock, smvIsOld } from "./site-moved.js";
import { initSpellCheck } from "./spell-check.js";
import { RAW, S, applyGone } from "./state.js";
import { curTab, initTabsWeek, refreshJobDetail, render } from "./tabs-week.js";
import { initViewer } from "./viewer.js";
import { initConstructionDetails } from "../drawing/construction-details.js";
import { initPaving } from "../drawing/paving.js";
import { initSymbolsMore } from "../drawing/symbols-more.js";
import { wrapAssets } from "../files/files.js";
import { fcOpen, initInAppFiles } from "../files/in-app-files.js";
import { OB, flushOutbox, initOutbox, obOpen, refreshOutbox } from "../files/outbox.js";
import { pdfSavedBar } from "../files/print.js";
import { initScaleRuler } from "../files/scale-ruler.js";
import { binAutoPurge } from "../owner/deleted-items.js";
import { initForeman } from "../people/foreman.js";
import { initPhotoTest } from "../photos/photo-test.js";
import { applyBrand } from "../photos/photos.js";
import { initSelectZip } from "../photos/select-zip.js";
import { initDayBrief } from "../planner/day-brief.js";
import { initOwnWeather } from "../planner/own-weather.js";
import { initToolSync } from "../planner/tool-register.js";
import { scheduleSupSync } from "../purchasing/suppliers.js";
import { initExpiryDates } from "../safety/expiry-dates.js";
import { initSos } from "../safety/sos.js";
import { acCatsRefresh } from "../sales/acct-data.js";
import { initHsQr } from "../sites/hs-qr.js";
import { initMapsPins } from "../sites/maps-pins.js";
import { initSdiWeather } from "../sites/site-diary.js";
import { initSiteQrIn } from "../sites/site-qr-in.js";
import { initLoneWork } from "../timesheets/lone-work.js";
/* Everything that happens when the page loads, in this order. Each init wires up the part of the page that its
   file owns. This is the only file with statements that run at load (npm run check enforces that). */
initDualScreen();
initSos();
initTabsWeek();
initSheet();
initOutbox();
initViewer();
initChat();
initInAppFiles();
initExpiryDates();
initForeman();
initQuickEnquiry();
initAddressParts();
initSdiWeather();
initCallbacks();
initLoneWork();
initOwnWeather();
initHsQr();
initSiteQrIn();
initToolSync();
initSymbolsMore();
initConstructionDetails();
initPaving();
initScaleRuler();
initMapsPins();
initReportIssue();
initSelectZip();
initRoofing();
initSpellCheck();
initDictation();
initDayBrief();
initPhotoTest();
initJobStory();
initOpening();

/* get the platform, work out who is signed in, start the app */
(async () => {
  const use = (n) =>
    window.claude && window.claude.use
      ? window.claude.use(n).catch(() => null)
      : Promise.resolve(null);
  const [db, user, assets, dl, invites] = await Promise.all([
    use("db"),
    use("user"),
    use("assets"),
    use("downloads"),
    use("people"),
  ]);
  const id = user ? await user.id() : null;
  if (!db || !user || !id) {
    $("weekbar").hidden = true;
    $("tabs").hidden = true;
    $("main").innerHTML =
      `<div class="empty"><strong>Sign in to use the app</strong>Open this page while signed in to claude.ai, using the email address you were invited with.</div>`;
    return;
  }
  const dl2 = dl
    ? {
        save: async (o) => {
          const r = await dl.save(o);
          try {
            if (/\.pdf$/i.test((o && o.filename) || "")) {
              const b =
                o.data instanceof Blob ? o.data : new Blob([o.data], { type: "application/pdf" });
              pdfSavedBar(b, o.filename);
            }
          } catch (e) {}
          return r;
        },
      }
    : null;
  Object.assign(S, { db: wrapDb(db), user, assets: wrapAssets(assets), dl: dl2, me: id, invites });
  fcOpen().then(() => render());
  OB.db = await obOpen();
  refreshOutbox().then(flushOutbox);
  S.owner = await user.isOwner();
  /* the old claude.ai copy, once the firm has moved to its own website: trades and clients get the moved screen
     (what is still on their phone keeps sending); the owner sees it as normal, with no banner (James, 20 Nov 2026:
     it covered the top of the page) – core/site-moved.js */
  if (smvIsOld() && !S.owner) return smvBlock();
  db.collection("sites").onSnapshot(
    (snap) => {
      S.sites = mapDocs(snap)
        .filter((x) => x.name)
        .sort((a, b) => a.name.localeCompare(b.name));
      applyGone();
      render();
    },
    () => {},
  );
  db.collection("equipment").onSnapshot(
    (snap) => {
      S.equipment = mapDocs(snap)
        .filter((x) => x.name)
        .sort((a, b) => a.name.localeCompare(b.name));
      render();
    },
    () => {},
  );
  db.collection("docs").onSnapshot(
    (snap) => {
      RAW.docs = mapDocs(snap);
      applyGone();
      render();
    },
    () => {},
  );
  db.collection("chats").onSnapshot(
    (snap) => {
      RAW.chats = mapDocs(snap);
      applyGone();
      S.chatsLoaded = true;
      if (S.owner) syncSettings();
      if (CH.open) {
        renderChatHead();
        CHS.paint();
      }
      render();
    },
    () => {},
  );
  db.doc("settings/app").onSnapshot(
    (s) => {
      S.settings = s.exists ? s.data() : {};
      applyBrand();
      applyGone();
      render();
    },
    () => {},
  );
  db.doc("settings/weather").onSnapshot(
    (s) => {
      S.wxFeed = s.exists ? s.data() : null;
      refreshNowWx();
    },
    () => {},
  );
  /* the 10-day forecast, written by the "JEB weather forecast" routine (weather-wise planner) */
  db.doc("settings/forecast").onSnapshot(
    (s) => {
      S.wxFc = s.exists ? s.data() : null;
      if (curTab() === "planner" || curTab() === "today") render();
    },
    () => {},
  );
  /* the forms made in Setup › Your forms (safety/form-builder.js) */
  db.doc("settings/cforms").onSnapshot(
    (s) => {
      S.cforms = s.exists ? s.data() : { forms: [] };
      render();
    },
    () => {},
  );
  db.doc("settings/matcalc").onSnapshot(
    (s) => {
      S.matcalc = s.exists ? s.data() : { lists: [] };
      if (curTab() === "calc") render();
    },
    () => {},
  );
  db.collection("plan").onSnapshot(
    (snap) => {
      RAW.plan = mapDocs(snap).filter((p) => p.from && p.title);
      applyGone();
      render();
    },
    () => {},
  );
  if (S.owner)
    db.collection("todos").onSnapshot(
      (snap) => {
        const all = mapDocs(snap);
        S.todos = all.filter((t) => t.text && !t.kind);
        S.suppliers = all.filter((t) => t.kind === "supplier");
        S.dwRates = all.find((t) => t.kind === "dwrates") || null;
        S.dwLines = all.filter((t) => t.kind === "dwline");
        S.sitejobs = all.filter((t) => t.kind === "sitejob");
        S.clients = all.filter((t) => t.kind === "client");
        S.cdmRecs = all.filter((t) => t.kind === "cdm");
        S.winSurveys = all.filter((t) => t.kind === "winsurvey");
        S.wsDesigns = all.filter((t) => t.kind === "wsdesign");
        S.worktops = all.filter((t) => t.kind === "worktop");
        S.cands = all.filter((t) => t.kind === "candidate");
        S.payroll = all.find((t) => t.kind === "payroll") || null;
        S.payRuns = all.filter((t) => t.kind === "payrun");
        S.staffMonths = all.filter((t) => t.kind === "staffmonth");
        S.fixedAssets = all.filter((t) => t.kind === "fixedasset");
        S.sosOwn = all.filter((t) => t.kind === "soslog");
        S.testReps = all.filter((t) => t.kind === "testrep");
        S.wtns = all.filter((t) => t.kind === "wtn");
        S.glassOrders = all.filter((t) => t.kind === "glassorder");
        S.glassColours = all.filter((t) => t.kind === "glasscolour");
        S.woodSamples = all.filter((t) => t.kind === "woodsample");
        S.handovers = all.filter((t) => t.kind === "handover");
        S.longLeads = all.filter((t) => t.kind === "longlead");
        S.vanStocks = all.filter((t) => t.kind === "vanstock");
        S.toolRegs = all.filter((t) => t.kind === "tool");
        S.myNumbers = all.filter((t) => t.kind === "mynumbers");
        S.bregs = all.filter((t) => t.kind === "bregs");
        S.stickies = all.filter((t) => t.kind === "sticky");
        S.chsOffs = all.filter((t) => t.kind === "chsoff");
        S.gmlTpls = all.filter((t) => t.kind === "gmltpl");
        S.gmlSent = all.filter((t) => t.kind === "gmlsent");
        S.gmlOut = all.find((t) => t.kind === "gmlout") || null;
        S.ahcOff = all.find((t) => t.kind === "ahcoff") || null;
        S.offPacks = all.filter((t) => t.kind === "offpack");
        S.skillSets = all.filter((t) => t.kind === "skills");
        S.catchUps = all.filter((t) => t.kind === "catchup");
        S.clips = all.filter((t) => t.kind === "clip");
        S.brochures = all.filter((t) => t.kind === "brochure");
        S.samples = all.filter((t) => t.kind === "sample");
        S.reviews = all.filter((t) => t.kind === "review");
        S.socialPosts = all.filter((t) => t.kind === "socialpost");
        S.qnotes = all.filter((t) => t.kind === "qnote");
        S.makers = all.filter((t) => t.kind === "maker");
        S.qrSites = all.filter((t) => t.kind === "qrsite");
        S.qrCfg = all.find((t) => t.kind === "qrcfg") || null;
        S.gosheets = all.filter((t) => t.kind === "gosheet" && t.signSheet);
        S.npTpls = all.filter((t) => t.kind === "nptpl");
        S.npSyms = all.filter((t) => t.kind === "npsym");
        S.wageCalcs = all.filter((t) => t.kind === "wagecalc");
        S.bizCosts = all.find((t) => t.kind === "bizcosts") || null;
        S.sales = all.filter((t) => t.kind === "sale");
        S.salesSet = all.find((t) => t.kind === "salesset") || null;
        S.cisSubs = all.find((t) => t.kind === "cissubs") || null;
        S.payBank = all.find((t) => t.kind === "paybank") || null;
        S.mileage = all.find((t) => t.kind === "mileage") || null;
        S.cisMonths = all.filter((t) => t.kind === "cismonth");
        S.acct = all.find((t) => t.kind === "acct") || null;
        S.coa = all.find((t) => t.kind === "coa") || null;
        acCatsRefresh();
        S.acctx = all.filter((t) => t.kind === "acctx");
        S.acRcpts = all.filter((t) => t.kind === "acrcpt");
        S.jobFiles = all.filter((t) => t.kind === "jobfile");
        S.jcSet = all.find((t) => t.kind === "jcset") || null;
        S.jobCosts = all.filter((t) => t.kind === "jobcost");
        S.variations = all.filter((t) => t.kind === "variation");
        S.priceLists = all.filter((t) => t.kind === "pricelist");
        S.purchaseOrders = all.filter((t) => t.kind === "purchaseorder");
        S.siteDiary = all.filter((t) => t.kind === "sitediary");
        S.bcReports = all.filter((t) => t.kind === "bcreport");
        S.bcChecks = all.filter((t) => t.kind === "bccheck");
        S.quickCosts = all.filter((t) => t.kind === "qcost");
        S.costSheets = all.filter((t) => t.kind === "costsheet");
        S.rfis = all.filter((t) => t.kind === "rfi");
        S.cpStates = all.filter((t) => t.kind === "cpstate");
        S.payPlans = all.filter((t) => t.kind === "payplan");
        S.docFolds = all.filter((t) => t.kind === "docfolders");
        S.wnSnooze = all.find((t) => t.kind === "wnsnooze") || null;
        S.stageTpls = all.filter((t) => t.kind === "stagetpl");
        S.programmes = all.filter((t) => t.kind === "programme");
        S.weekCloses = all.filter((t) => t.kind === "weekclose");
        S.payRates = all.find((t) => t.kind === "payrates") || null;
        S.vatReturns = all.filter((t) => t.kind === "vatreturn");
        S.rfqs = all.filter((t) => t.kind === "rfq");
        S.valuations = all.filter((t) => t.kind === "valuation");
        S.firms = all.filter((t) => t.kind === "firm");
        S.tradeInvs = all.filter((t) => t.kind === "tradeinv");
        S.bizBook = all.filter((t) => t.kind === "bizbook");
        S.audit = all.filter((t) => t.kind === "audit");
        S.bin = all.filter((t) => t.kind === "bin");
        if (!window.__binPurgeT)
          window.__binPurgeT = setTimeout(() => {
            try {
              binAutoPurge();
            } catch (e) {}
          }, 8000);
        RAW.privDocs = all
          .filter((t) => t.kind === "sitedoc")
          .map((t) => Object.assign({}, t, { _priv: true }));
        setTimeout(() => {
          try {
            soWatch();
          } catch (e) {}
        }, 400);
        S.seenDoc = all.find((t) => t.kind === "seen") || null;
        S.suppliersLoaded = true;
        applyGone();
        scheduleSupSync();
        render();
      },
      () => {},
    );
  if (S.owner)
    db.collection("offapp").onSnapshot(
      (snap) => {
        S.offapp = mapDocs(snap).filter((o) => o.details);
        render();
      },
      () => {},
    );
  if (S.owner) {
    /* the public website: enquiries from its contact form, and its page counts (server /api/public/*) */
    db.collection("webenq").onSnapshot(
      (snap) => {
        S.webEnq = mapDocs(snap);
        webEnqWatch();
        render();
      },
      () => {},
    );
    db.collection("webstats").onSnapshot(
      (snap) => {
        S.webStats = mapDocs(snap);
      },
      () => {},
    );
  }
  if (S.owner)
    db.collection("visitinds").onSnapshot(
      (snap) => {
        S.visitInds = mapDocs(snap);
        render();
      },
      () => {},
    );
  if (S.owner)
    db.collection("planprivate").onSnapshot(
      (snap) => {
        RAW.planPrivate = mapDocs(snap)
          .filter((p) => p.from && p.title)
          .map((p) => Object.assign({}, p, { vis: "me" }));
        applyGone();
        render();
      },
      () => {},
    );
  db.collection("talks").onSnapshot(
    (snap) => {
      S.talks = mapDocs(snap).filter((t) => t.title);
      render();
    },
    () => {},
  );
  db.collection("jobs").onSnapshot(
    (snap) => {
      RAW.jobs = mapDocs(snap).filter((j) => j.title && Array.isArray(j.tasks));
      applyGone();
      render();
      refreshJobDetail();
    },
    () => {},
  );
  db.collection("jobdone").onSnapshot(
    (snap) => {
      const m = {};
      mapDocs(snap).forEach((x) => {
        m[x.id] = x;
      });
      S.jobdone = m;
      render();
      refreshJobDetail();
    },
    () => {},
  );
  user.name &&
    user
      .name()
      .then((n) => {
        S.ownerName = n || "";
        if (S.owner) syncSettings();
      })
      .catch(() => {});
  db.collection("inductions").onSnapshot(
    (snap) => {
      RAW.inductions = mapDocs(snap).filter((i) => i.site && Array.isArray(i.items));
      applyGone();
      render();
    },
    () => {},
  );
  if (S.owner) {
    startOwner();
    startPortalOwner();
  } else {
    S.roleChecking = true;
    let pd = null;
    try {
      pd = await db.doc("portal/" + id).get();
    } catch (e) {}
    S.roleChecking = false;
    if (pd && pd.exists) startClient(pd.data());
    else {
      S.employeeStarted = true;
      startEmployee();
    }
  }
  render();
  startNowBar();
  startAi();
})();
initBackButton();
