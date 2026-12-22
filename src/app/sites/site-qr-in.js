/* ================= SITE QR SIGN-IN: each site's own sign-in QR opens straight on that site – induction first if it's needed, then one tap in or out ================= */
import { bossFirst } from "../core/company-names.js";
import { $, esc, iso, shortDay, toast } from "../core/helpers.js";
import { RAW, S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { tsiIn, tsiLocate, tsiOpen, tsiSignOut, tsiWhere } from "../owner/trade-signin.js";
import { indFor, myInd } from "../safety/site-inductions.js";
import { HSQ_BASE, hsqView } from "./hs-qr.js";
import { siteLabel } from "./job-details.js";
import { same } from "./project-pages.js";
import { QRSITE } from "./qr-sign-in.js";
export { initSiteQrIn, sqiLink, sqiTag };
/* James, 22 Dec 2026: the sign-in QR was the same for every site, so it relied on the phone's location or picking the
   right one ("is that the best way" – "try it for now then show me how it would work"). The poster's code is now our
   website with #in=<site id> (sites/qr-sign-in.js › poster). Scanning it shows the one site: signed in or not, a
   single button, the site induction first if they haven't done the current one. The sign-in itself is the same as
   📍 Sign in on Today (owner/trade-signin.js). The phone's location is only a check: far from the site's pin on the
   map they can still sign in, they're told James will see it, and the sign-in book shows it (away: metres; locOff:
   true when the phone wouldn't say). Nothing happens just by scanning. */
const sqiLink = (site) => HSQ_BASE + "#in=" + QRSITE.sid(site);
const sqiFar = (m) => (m >= 1609 ? `${Math.round(m / 160.9) / 10} miles` : `${Math.round(m)} m`);
/* for the sign-in book and who's on site: "📍 2.4 miles away" */
function sqiTag(r) {
  return r.away
    ? ` <span class="tag bad">📍 ${esc(sqiFar(r.away))} away when signing in</span>`
    : r.locOff
      ? ' <span class="tag">📍 no location</span>'
      : "";
}
let sqiTimer = null;
function sqiWhereHtml(site) {
  const w = tsiWhere(site);
  if (w.st === "wait") return "📡 Checking where you are…";
  if (w.st === "near") return "📍 You're at this site";
  if (w.st === "far")
    return `<span class="sqi-far">📍 Your phone says you're about ${esc(sqiFar(w.m))} from this site. You can still sign in, but ${esc(bossFirst())} will see that.</span>`;
  if (w.st === "off")
    return `📍 Your phone isn't sharing its location. You can still sign in, but ${esc(bossFirst())} will see that.`;
  return "";
}
function sqiView(site) {
  clearInterval(sqiTimer);
  const head = `<div class="sqi"><div class="who">📱 Site sign-in</div><h2 class="sqi-h">${esc(siteLabel(site))}</h2>${siteLabel(site) !== site ? `<div class="who">📍 ${esc(site)}</div>` : ""}`;
  if (S.owner) {
    openViewer(
      `${head}<div class="notice">This is ${esc(siteLabel(site))}'s sign-in code. Your trades get one button here: the site induction if they need it, then Sign in or Sign out.</div><button type="button" class="btn primary big" id="sqi-site">Open the site page</button></div>`,
    );
    $("sqi-site").onclick = () => {
      closeViewer();
      S.otab = "projects";
      S.f.proj = site;
      S.f.projList = false;
      S.f.pjtab = "overview";
      render();
    };
    return;
  }
  const o = tsiOpen(),
    here = o && same(o.site, site),
    ind = indFor(site),
    rec = ind && myInd(ind),
    old = ind && !rec && (S.mine.signoffs || []).some((s) => s.inductionId === ind.id);
  const need = ind && !rec;
  openViewer(`${head}
    ${
      here
        ? `<div class="sqi-st sqi-on"><b>✅ You're signed in</b><span>Since ${esc(o.in || "")} today</span></div><button type="button" class="btn danger big" id="sqi-out">Sign out</button>`
        : `${o ? `<div class="notice">You're still signed in at <b>${esc(siteLabel(o.site))}</b>. Signing in here signs you out there.</div>` : ""}
      ${need ? `<div class="sqi-st"><b>🦺 ${old ? "The site induction has changed" : "First time here"}</b><span>${old ? "Read and sign it again" : "Do the site induction"} and you're signed in as soon as you've signed it.</span></div>` : ind ? `<div class="sqi-st"><b>✓ Site induction done</b><span>${esc(shortDay(iso(new Date(rec.signedAt))))}</span></div>` : ""}
      <button type="button" class="btn primary big" id="sqi-in">${need ? "🦺 Do the induction and sign in" : "📍 Sign in"}</button>
      <div class="who" id="sqi-loc" role="status">${sqiWhereHtml(site)}</div>`
    }
    <button type="button" class="btn" id="sqi-hs">🦺 RAMS, health &amp; safety and emergency</button></div>`);
  $("sqi-hs").onclick = () => hsqView(site);
  if ($("sqi-out"))
    $("sqi-out").onclick = async () => {
      $("sqi-out").disabled = true;
      await tsiSignOut(o);
      sqiView(site);
    };
  if ($("sqi-in")) {
    tsiLocate(false);
    const show = () => {
      if (!$("sqi-loc")) return clearInterval(sqiTimer);
      $("sqi-loc").innerHTML = sqiWhereHtml(site);
      if (tsiWhere(site).st !== "wait") clearInterval(sqiTimer);
    };
    sqiTimer = setInterval(show, 400);
    show();
    $("sqi-in").onclick = async () => {
      const b = $("sqi-in");
      b.disabled = true;
      /* a few seconds for the phone to say where it is; it never stops anyone signing in */
      for (let i = 0; i < 20 && tsiWhere(site).st === "wait"; i++)
        await new Promise((r) => setTimeout(r, 300));
      const go = async () => {
        const was = tsiOpen();
        if (was) await tsiSignOut(was);
      };
      if (need) closeViewer();
      await tsiIn(site, { before: go, after: () => sqiView(site) });
    };
  }
}
/* opened from the QR code, once the site, their inductions and today's sign-ins have loaded */
let sqiWait = null;
function sqiOpen() {
  const m = /#in=([\w-]+)/.exec(location.hash || "");
  if (!m) return;
  clearTimeout(sqiWait);
  let tries = 0;
  const go = () => {
    const s = (S.sites || []).find((x) => QRSITE.sid(x.name) === m[1]);
    const got = S.mineIn || {};
    if (s && S.db && (S.owner || (RAW.inductions && got.signoffs && got.entries && got.signins))) {
      try {
        history.replaceState(history.state, "", location.pathname + location.search);
      } catch (e) {}
      sqiView(s.name);
    } else if (++tries < 80) sqiWait = setTimeout(go, 400);
    else if (S.db)
      toast(
        s
          ? "Couldn't load your sign-ins. Check your signal and scan again."
          : `That site isn't on your list. Ask ${bossFirst()} to add you to it.`,
      );
  };
  sqiWait = setTimeout(go, 600);
}
function initSiteQrIn() {
  sqiOpen();
  /* scanned again with the app already open in the browser */
  addEventListener("hashchange", sqiOpen);
}
