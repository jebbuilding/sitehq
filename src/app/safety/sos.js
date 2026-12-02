/* ================= SOS: an emergency button at the top of every screen – 999, where you are, your details, directions to A&E ================= */
import { bossFirst } from "../core/company-names.js";
import { $, esc } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { newId, saveOrKeep } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { meInfo, myDetails } from "../people/personal-details.js";
import { siteRec } from "../photos/photos.js";
import { siteLabel } from "../sites/job-details.js";
import { onSiteNow } from "../sites/roll-call.js";
import { EMG_HOSP, emgHosp, emgKm } from "../sites/site-emergency.js";
export { initSos, sosAlertSync, sosShow };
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
   when they have signal. James opening SOS himself records nothing. */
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
};
/* a trade's SOS goes to their own record, so James sees it at once (with no signal: as soon as there is) */
function sosSend() {
  if (!SOS_REC || !S.db || !S.me) return;
  saveOrKeep(
    "sheets/" + S.me,
    "update",
    { sos: Object.assign({}, SOS_REC, { acts: SOS_REC.acts.slice() }) },
    "🆘 SOS alert",
  ).catch(() => {});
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
  if (!ownerMode() && !S.client && S.me) {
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
  const say = [
    siteAddr ? "I'm at " + siteAddr + "." : "",
    ll
      ? "My location is " + ll + (g.acc ? " (to about " + Math.round(g.acc) + " metres)" : "") + "."
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const boss = co.phone || co.mobile || "";
  const txt = `SOS from ${me.name || "SiteHQ"}${site ? " at " + siteLabel(site) : ""}. ${ll ? "Location: https://maps.google.com/?q=" + (g.lat.toFixed(5) + "," + g.lon.toFixed(5)) : siteAddr}`;
  const ooh = [
    [co.oohName, co.oohPhone],
    [co.oohName2, co.oohPhone2],
  ].filter(([, t]) => t);
  const row = (l, v) =>
    v ? `<div class="sos-kv"><span>${esc(l)}</span><span>${v}</span></div>` : "";
  d.innerHTML = `<div class="dimbox sos-box" role="dialog" aria-label="Emergency"><div class="sos-head"><b>🆘 Emergency</b><button type="button" class="iconbtn sos-x" aria-label="Close">✕</button></div>
    <a data-sos="999" class="sos-999" href="tel:999">📞 Ring 999</a>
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
    <section class="sos-sec"><h4>👤 Your details</h4>
      ${row("Name", esc(me.name || ""))}${row("Date of birth", esc(det.dob ? new Date(det.dob + "T12:00:00").toLocaleDateString("en-GB") : ""))}
      ${row("Medical", esc(me.medical || "None given"))}
      ${me.nokName || me.nokPhone ? row("Next of kin", esc([me.nokName, det.nokRel ? "(" + det.nokRel + ")" : ""].filter(Boolean).join(" "))) : `<div class="who">No next of kin saved – add them in My details.</div>`}
      ${me.nokPhone ? `<a data-sos="nok" class="btn" href="tel:${esc(sosTel(me.nokPhone))}">📞 Ring ${esc(me.nokName || "next of kin")} · ${esc(me.nokPhone)}</a>` : ""}
    </section>
    ${
      boss || ooh.length
        ? `<section class="sos-sec"><h4>🏢 Tell the office</h4><div class="actions">${boss && !ownerMode() ? `<a data-sos="boss" class="btn" href="tel:${esc(sosTel(boss))}">📞 Ring ${esc(bossFirst())}</a><a data-sos="text" class="btn" href="sms:${esc(sosTel(boss))}?&amp;body=${esc(encodeURIComponent(txt))}">💬 Text ${esc(bossFirst())} where you are</a>` : ""}${ooh.map(([n, t]) => `<a data-sos="ooh" class="btn" href="tel:${esc(sosTel(t))}">📞 Out of hours${n ? " – " + esc(n) : ""}</a>`).join("")}</div></section>`
        : ""
    }
    <div class="sos-small">${row("Smell gas", `<a data-sos="gas" href="tel:0800111999">0800 111 999</a>`)}${row("Power cut or damaged cables", `<a data-sos="power" href="tel:105">105</a>`)}${row("Non-emergency medical", `<a data-sos="111" href="tel:111">111</a>`)}</div>
  </div>`;
  d.querySelector(".sos-x").onclick = () => d.remove();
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
