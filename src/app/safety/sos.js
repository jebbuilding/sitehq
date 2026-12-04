/* ================= SOS: an emergency button at the top of every screen – 999, where you are, your details, directions to A&E ================= */
import { bossFirst } from "../core/company-names.js";
import { $, esc, toast } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { newId, saveOrKeep } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { meInfo, myDetails } from "../people/personal-details.js";
import { siteRec } from "../photos/photos.js";
import { SOSLOG } from "./sos-log.js";
import { vacOpen } from "./van-accident.js";
import { siteLabel } from "../sites/job-details.js";
import { onSiteNow } from "../sites/roll-call.js";
import { EMG_HOSP, emgHosp, emgKm } from "../sites/site-emergency.js";
import { W3W } from "../sites/w3w.js";
export { SOS_ACTS, SOS_GEO, initSos, sosAlertSync, sosShow };
/* James (Dec 2026): "at the top of the page on the whole app and emergency sos button that brings up my details,
   emergency number and directions and there location". 🆘 SOS (top right, on every page, for James and the trades)
   opens a red screen:
   - 📞 Ring 999, big, first;
   - Where you are: the phone's location (GPS), as numbers to read out and a map link, and the site you're on today
     with its address – "Read this to them" puts it in one sentence;
   - 🚗 Directions to the nearest A&E from where you are (the main hospitals in Devon, Cornwall, Somerset and Dorset
     – sites/site-emergency.js), with its phone number;
   - Your details: name, date of birth, medical conditions, and your next of kin to ring;
   - Tell the office: ring or text the boss, the text with your location filled in; the out-of-hours numbers.
   When a trade opens it, James gets a red alert at the top of his screen, wherever he is in the app: who, when,
   where, and what they tapped (Ring 999, directions to A&E, next of kin…), updating as they tap (James: "notifies me
   if they go onto it and for what for like call 999"). It's kept on their own record (sheets/{uid}.sos), and goes
   when they have signal. James opening SOS himself is kept in the SOS log only (no alert). */
let SOS_GEO = null;
let SOS_REC = null;
const SOS_ACTS = {
  999: "Rang 999",
  map: "Opened the map",
  dir: "Directions to A&E",
  hosp: "Rang the hospital",
  nok: "Rang next of kin",
  boss: "Rang you",
  text: "Texted you",
  ooh: "Rang out of hours",
  gas: "Rang the gas line",
  power: "Rang 105 (power)",
  111: "Rang 111",
  vac: "Started a van accident report",
  w3w: "Opened what3words",
  log: "Opened the SOS log",
  water: "Rang the water company",
};
/* the numbers for a leak, or a pipe or cable that's been hit (James, Dec 2026: "have the number for water, gas and
   electric when they are leaks or gone through a pipe or cable"). James can change them on the SOS screen
   (settings/app.emgNums { gas, elec, water, waterName }); the water company is South West Water unless he does. */
const SOS_UTIL_DEF = {
  gas: "0800 111 999",
  elec: "105",
  water: "0344 346 2020",
  waterName: "South West Water",
};
const sosUtil = () => Object.assign({}, SOS_UTIL_DEF, (S.settings || {}).emgNums || {});
function sosUtilEdit(d) {
  const u = sosUtil();
  const m = document.createElement("div");
  m.className = "dimask sos-um";
  m.style.zIndex = "400";
  m.innerHTML = `<div class="dimbox" role="dialog" aria-label="Leak and damage numbers"><b>Numbers for leaks and damage</b>
    <label for="sos-u-gas">Gas emergency<input id="sos-u-gas" type="tel" value="${esc(u.gas)}"></label>
    <label for="sos-u-elec">Electricity (power cut or damaged cable)<input id="sos-u-elec" type="tel" value="${esc(u.elec)}"></label>
    <label for="sos-u-wn">Water company<input id="sos-u-wn" value="${esc(u.waterName)}"></label>
    <label for="sos-u-water">Its leaks and bursts number<input id="sos-u-water" type="tel" value="${esc(u.water)}"></label>
    <div class="dimbtns"><button type="button" class="btn sos-u-x">Cancel</button><button type="button" class="btn primary sos-u-ok">Save</button></div></div>`;
  document.body.appendChild(m);
  m.querySelector(".sos-u-x").onclick = () => m.remove();
  m.querySelector(".sos-u-ok").onclick = async () => {
    const emgNums = {
      gas: $("sos-u-gas").value.trim(),
      elec: $("sos-u-elec").value.trim(),
      water: $("sos-u-water").value.trim(),
      waterName: $("sos-u-wn").value.trim(),
    };
    try {
      await S.db.doc("settings/app").update({ emgNums });
      S.settings = Object.assign({}, S.settings, { emgNums });
      m.remove();
      toast("Saved – everyone sees the new numbers");
      if (d.isConnected) sosDraw(d);
    } catch (e) {
      toast("Couldn't save");
    }
  };
}
/* a trade's SOS goes to their own record, so James sees it at once (with no signal: as soon as there is) */
/* James (Dec 2026): "can we keep a log of sos somewhere when they click on where, who and what they did on it". Every
   time SOS is opened it's kept in a log (safety/sos-log.js): a trade's on their own record as sosLog { id: record }
   (the newest 40), James's own in todos/sos-{id} (kind "soslog") – so he isn't alerted about himself. */
function sosSend() {
  if (!SOS_REC || !S.db || !S.me) return;
  const rec = Object.assign({}, SOS_REC, { acts: SOS_REC.acts.slice() });
  if (ownerMode()) {
    S.db
      .doc("todos/sos-" + rec.id)
      .set(Object.assign({ kind: "soslog", who: S.me }, rec))
      .catch(() => {});
    return;
  }
  const log = Object.assign({}, (S.myProfile || {}).sosLog || {});
  log[rec.id] = rec;
  const keep = Object.keys(log)
    .sort((a, b) => (log[b].at || 0) - (log[a].at || 0))
    .slice(0, 40);
  const sosLog = {};
  keep.forEach((k) => (sosLog[k] = log[k]));
  S.myProfile = Object.assign({}, S.myProfile || {}, { sosLog });
  saveOrKeep("sheets/" + S.me, "update", { sos: rec, sosLog }, "🆘 SOS alert").catch(() => {});
}
function sosAct(k) {
  if (!SOS_REC) return;
  SOS_REC.acts.push({ k, t: Date.now() });
  sosSend();
}
function initSos() {
  const b = $("sosbtn");
  if (b) b.onclick = sosOpen;
  /* what was tapped on the SOS screen – caught first, as the app takes over ring and text links (core/sheet.js) */
  window.addEventListener(
    "click",
    (e) => {
      const a = e.target.closest && e.target.closest(".sos-box [data-sos]");
      if (a) sosAct(a.dataset.sos);
    },
    true,
  );
}
/* shown once someone is signed in (owner or trade), not on the client portal */
function sosShow() {
  const b = $("sosbtn");
  if (b) b.hidden = false;
}
const sosTel = (t) => String(t || "").replace(/[^\d+]/g, "");
function sosSiteToday() {
  try {
    const r = onSiteNow().find((x) => x.who === S.me);
    if (r) return r.job || r.site || "";
  } catch (e) {}
  return "";
}
function sosNearest(lat, lon) {
  const L = EMG_HOSP.map((x) => [x, emgKm(lat, lon, x[3], x[4])]).sort((a, b) => a[1] - b[1]);
  const h = L[0];
  return h
    ? { name: h[0][0], addr: h[0][1], tel: h[0][2], km: h[1], lat: h[0][3], lon: h[0][4] }
    : null;
}
function sosOpen() {
  const old = document.querySelector(".sos-mask");
  if (old) old.remove();
  const d = document.createElement("div");
  d.className = "dimask sos-mask";
  document.body.appendChild(d);
  if (!S.client && S.me) {
    SOS_REC = {
      id: newId(),
      at: Date.now(),
      name: meInfo().name || "",
      site: sosSiteToday(),
      acts: [],
    };
    sosSend();
  } else SOS_REC = null;
  sosDraw(d);
  /* where the phone is */
  if (navigator.geolocation) {
    SOS_GEO = SOS_GEO && Date.now() - SOS_GEO.at < 60000 ? SOS_GEO : { wait: true };
    sosDraw(d);
    try {
      navigator.geolocation.getCurrentPosition(
        (p) => {
          SOS_GEO = {
            lat: p.coords.latitude,
            lon: p.coords.longitude,
            acc: p.coords.accuracy,
            at: Date.now(),
          };
          if (d.isConnected) sosDraw(d);
          if (SOS_REC) {
            Object.assign(SOS_REC, {
              lat: SOS_GEO.lat,
              lon: SOS_GEO.lon,
              acc: Math.round(SOS_GEO.acc || 0),
            });
            sosSend();
          }
        },
        () => {
          SOS_GEO = { err: true };
          if (d.isConnected) sosDraw(d);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
      );
    } catch (e) {
      SOS_GEO = { err: true };
    }
  }
}
function sosDraw(d) {
  const me = meInfo();
  const det = myDetails() || {};
  const co = coData();
  const site = sosSiteToday();
  const sr = site ? siteRec(site) || {} : {};
  const g = SOS_GEO && SOS_GEO.lat != null ? SOS_GEO : null;
  const siteAddr = site
    ? [siteLabel(site), sr.address || "", sr.postcode || ""].filter(Boolean).join(", ")
    : "";
  const ll = g ? g.lat.toFixed(5) + ", " + g.lon.toFixed(5) : "";
  const h = g ? sosNearest(g.lat, g.lon) : site ? emgHosp(site) : null;
  const from = g ? g.lat + "," + g.lon : siteAddr;
  const dir = h
    ? `https://www.google.com/maps/dir/?api=1${from ? "&origin=" + encodeURIComponent(from) : ""}&destination=${encodeURIComponent(h.name + ", " + (h.addr || ""))}&travelmode=driving`
    : "";
  /* "sos should have 3 words in it also" (James, Dec 2026): the /// what3words button below is always shown – with no
     GPS yet and no site pin it opens what3words' own map, which finds the spot and shows the 3 words. */
  const say = [
    siteAddr ? "I'm at " + siteAddr + "." : "",
    sr.w3w ? "what3words: " + sr.w3w + "." : "",
    ll
      ? "My location is " + ll + (g.acc ? " (to about " + Math.round(g.acc) + " metres)" : "") + "."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const boss = co.phone || co.mobile || "";
  const txt = `SOS from ${me.name || "SiteHQ"}${site ? " at " + siteLabel(site) : ""}. ${ll ? "Location: https://maps.google.com/?q=" + (g.lat.toFixed(5) + "," + g.lon.toFixed(5)) : siteAddr}${sr.w3w ? " what3words: ///" + sr.w3w : ""}`;
  const ooh = [
    [co.oohName, co.oohPhone],
    [co.oohName2, co.oohPhone2],
  ].filter(([, t]) => t);
  const row = (l, v) =>
    v ? `<div class="sos-kv"><span>${esc(l)}</span><span>${v}</span></div>` : "";
  d.innerHTML = `<div class="dimbox sos-box" role="dialog" aria-label="Emergency"><div class="sos-head"><b>🆘 Emergency</b>${ownerMode() ? `<button type="button" class="pillbtn sos-logb" id="sos-logb">📋 SOS log${SOSLOG.count() ? " (" + SOSLOG.count() + ")" : ""}</button>` : ""}<button type="button" class="iconbtn sos-x" aria-label="Close">✕</button></div>
    <a data-sos="999" class="sos-999" href="tel:999">📞 Ring 999</a>
    <button type="button" data-sos="vac" class="btn sos-vac">🚐 Van accident – what to do and the report</button>
    <div class="who sos-c">Ambulance, fire, police, coastguard. Say which service, then where you are.</div>
    <section class="sos-sec"><h4>📍 Where you are</h4>
      ${site ? row("Site", esc(siteAddr)) : ""}
      ${
        g
          ? row(
              "GPS",
              `<b>${esc(ll)}</b>${g.acc ? ` <span class="who">to about ${Math.round(g.acc)} m</span>` : ""}`,
            ) +
            `<a data-sos="map" class="btn" href="https://maps.google.com/?q=${esc(g.lat.toFixed(5) + "," + g.lon.toFixed(5))}" target="_blank" rel="noopener">🗺 Show on a map</a>`
          : SOS_GEO && SOS_GEO.wait
            ? `<div class="who">Finding where you are…</div>`
            : `<div class="who">The phone's location isn't available${SOS_GEO && SOS_GEO.err ? " (location is turned off for the app)" : ""}.${site ? " Use the site address above." : ""}</div>`
      }
      <div class="actions sos-w3wrow">${(W3W.link(sr.w3w, g ? g.lat : sr.lat, g ? g.lon : sr.lon, "btn sos-w3w") || `<a class="btn sos-w3w w3w-l" href="https://map.what3words.com/" target="_blank" rel="noopener">/// what3words – find your 3 words</a>`).replace("<a ", '<a data-sos="w3w" ')}${sr.w3w && g ? W3W.link("", g.lat, g.lon, "btn sos-w3w").replace("show the 3 words", "where I am now").replace("<a ", '<a data-sos="w3w" ') : ""}</div>
      <div class="who">Read the 3 words to 999 – they find you to within 3 metres.</div>
      ${say ? `<div class="sos-say"><span class="who">Read this to them:</span><br>${esc(say)}</div>` : ""}
    </section>
    <section class="sos-sec"><h4>🏥 Nearest A&amp;E</h4>
      ${
        h
          ? `<b>${esc(h.name)}</b><div>${esc(h.addr || "")}</div>${h.km != null ? `<div class="who">About ${Math.round(h.km * 0.621)} miles in a straight line</div>` : ""}
        <div class="actions">${dir ? `<a data-sos="dir" class="btn primary" href="${esc(dir)}" target="_blank" rel="noopener">🚗 Directions to A&amp;E</a>` : ""}${h.tel ? `<a data-sos="hosp" class="btn" href="tel:${esc(sosTel(h.tel))}">📞 ${esc(h.tel)}</a>` : ""}</div>`
          : `<div class="who">Waiting for your location to find the nearest A&amp;E…</div>`
      }
    </section>
${
  ownerMode()
    ? ""
    : `
    <section class="sos-sec"><h4>👤 Your details</h4>
      ${row("Name", esc(me.name || ""))}${row("Date of birth", esc(det.dob ? new Date(det.dob + "T12:00:00").toLocaleDateString("en-GB") : ""))}
      ${row("Medical", esc(me.medical || "None given"))}
      ${me.nokName || me.nokPhone ? row("Next of kin", esc([me.nokName, det.nokRel ? "(" + det.nokRel + ")" : ""].filter(Boolean).join(" "))) : `<div class="who">No next of kin saved – add them in My details.</div>`}
      ${me.nokPhone ? `<a data-sos="nok" class="btn" href="tel:${esc(sosTel(me.nokPhone))}">📞 Ring ${esc(me.nokName || "next of kin")} · ${esc(me.nokPhone)}</a>` : ""}
    </section>
`
}
    <section class="sos-sec sos-biz"><h4>🏢 Business details</h4>
      ${row("Business", esc(co.name || ""))}${row("Address", esc([co.address, co.postcode].filter(Boolean).join(", ")))}
      ${row("Office phone", co.phone ? `<a data-sos="boss" href="tel:${esc(sosTel(co.phone))}">${esc(co.phone)}</a>` : "")}${row("Mobile", co.mobile ? `<a data-sos="boss" href="tel:${esc(sosTel(co.mobile))}">${esc(co.mobile)}</a>` : "")}
      ${row("Email", esc(co.email || ""))}${row("First aider(s)", esc(co.firstAid || ""))}
    </section>
    ${
      boss || ooh.length
        ? `<section class="sos-sec"><h4>🏢 Tell the office</h4>${ownerMode() ? `<div class="who">Your trades see 📞 Ring ${esc(bossFirst())} and 💬 Text ${esc(bossFirst())} where you are here${boss ? " (to " + esc(boss) + ")" : ""}, and their SOS shows on your screen.</div>` : ""}<div class="actions">${boss && !ownerMode() ? `<a data-sos="boss" class="btn" href="tel:${esc(sosTel(boss))}">📞 Ring ${esc(bossFirst())}</a><a data-sos="text" class="btn" href="sms:${esc(sosTel(boss))}?&amp;body=${esc(encodeURIComponent(txt))}">💬 Text ${esc(bossFirst())} where you are</a>` : ""}${ooh.map(([n, t]) => `<a data-sos="ooh" class="btn" href="tel:${esc(sosTel(t))}">📞 Out of hours${n ? " – " + esc(n) : ""}</a>`).join("")}</div></section>`
        : ""
    }
    ${(() => {
      const u = sosUtil();
      const L = (k, t, n, what) =>
        `<div class="sos-util"><a data-sos="${k}" class="btn" href="tel:${esc(sosTel(n))}">${t} · ${esc(n)}</a><div class="who">${what}</div></div>`;
      return `<section class="sos-sec"><h4>🔧 A leak, or hit a pipe or cable</h4>
      ${L("gas", "🔥 Gas", u.gas, "Smell gas or hit a gas pipe: get everyone out, no switches, flames or phones near it, turn it off at the meter if it's safe, then ring from outside.")}
      ${L("power", "⚡ Electric", u.elec, "Hit a cable or a power cut: stand clear, don't touch it or anything touching it, keep everyone away. Ring 999 if it's sparking, on fire or anyone's hurt.")}
      ${L("water", "💧 Water – " + esc(u.waterName || "water company"), u.water, "A burst or a pipe gone through: turn off the stopcock if you can, keep water away from electrics.")}
      ${ownerMode() ? `<button type="button" class="linkbtn sos-uedit">✏️ Change these numbers</button>` : ""}</section>`;
    })()}
    <div class="sos-small">${row("Non-emergency medical", `<a data-sos="111" href="tel:111">111</a>`)}${row("Police, not an emergency", `<a href="tel:101">101</a>`)}</div>
  </div>`;
  d.querySelector(".sos-x").onclick = () => d.remove();
  if (d.querySelector("#sos-logb"))
    d.querySelector("#sos-logb").onclick = () => {
      d.remove();
      SOSLOG.open();
    };
  d.querySelector(".sos-vac").onclick = () => vacOpen();
  if (d.querySelector(".sos-uedit")) d.querySelector(".sos-uedit").onclick = () => sosUtilEdit(d);
}
/* ---- James's side: a red alert at the top of every screen while someone's SOS is new to him ---- */
function sosSeen() {
  try {
    return JSON.parse(localStorage.getItem("jeb.sosSeen") || "[]");
  } catch (e) {
    return [];
  }
}
/* seen = this alert with this many taps and its location; anything new brings it back */
const sosKey = (s) => s.id + ":" + (s.acts || []).length + ":" + (s.lat != null ? 1 : 0);
function sosAlerts() {
  const seen = sosSeen();
  return Object.entries(S.team || {})
    .filter(
      ([id, t]) => id !== S.me && t && t.sos && t.sos.id && Date.now() - (t.sos.at || 0) < 864e5,
    )
    .filter(([, t]) => !seen.includes(sosKey(t.sos)))
    .map(([id, t]) => Object.assign({ who: id, tel: (t.details || {}).mobile || "" }, t.sos))
    .sort((a, b) => b.at - a.at);
}
/* called whenever the team's records change */
function sosAlertSync() {
  if (!ownerMode() || window.__dualCopy) return;
  const L = sosAlerts();
  let box = $("sos-alert");
  if (!L.length) {
    if (box) box.remove();
    return;
  }
  if (!box) {
    box = document.createElement("div");
    box.id = "sos-alert";
    box.className = "sos-alert";
    box.setAttribute("role", "alert");
    document.body.appendChild(box);
  }
  const hm = (t) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  box.innerHTML = L.map((a) => {
    const who = a.name || nameOf(a.who);
    const acts = (a.acts || []).map((x) => esc((SOS_ACTS[x.k] || x.k) + " " + hm(x.t))).join(" · ");
    const ll = a.lat != null ? (+a.lat).toFixed(5) + "," + (+a.lon).toFixed(5) : "";
    return `<div class="sos-al"><div class="sos-al-t"><b>🆘 ${esc(who)} opened SOS</b> at ${esc(hm(a.at))}${a.site ? " · " + esc(siteLabel(a.site)) : ""}</div>
      <div class="sos-al-d">${acts ? "Tapped: " + acts : "Nothing tapped yet"}</div>
      <div class="sos-al-b">${a.tel ? `<a class="btn primary" href="tel:${esc(sosTel(a.tel))}">📞 Ring ${esc(String(who).split(" ")[0])}</a>` : ""}${ll ? `<a class="btn" href="https://maps.google.com/?q=${esc(ll)}" target="_blank" rel="noopener">🗺 Where they are</a>` : ""}<button type="button" class="btn sos-al-ok" data-k="${esc(sosKey(a))}">✓ Seen</button></div></div>`;
  }).join("");
  box.querySelectorAll(".sos-al-ok").forEach(
    (b) =>
      (b.onclick = () => {
        const s = sosSeen().concat(b.dataset.k).slice(-200);
        try {
          localStorage.setItem("jeb.sosSeen", JSON.stringify(s));
        } catch (e) {}
        sosAlertSync();
      }),
  );
}
