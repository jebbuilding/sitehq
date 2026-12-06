/* ================= WEATHER FORECAST: the 10-day forecast for the base and each live site, with the days to watch ================= */
import { $, esc, iso, parse, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { owxNow } from "./own-weather.js";
import { siteLabel } from "../sites/job-details.js";
import { pcGeo, pcOf } from "../sites/maps-pins.js";
export { fcvTodayCard, fcvTodayWire, fcvView };
/* James (Nov 2026): "Weather forecast". Tap the weather on the date bar (or Jobs & clients › 🌦️ Weather forecast): the
   forecast the app already keeps (settings/forecast – planner/own-weather.js) for his base and each live site with a
   map pin, one place at a time (chips along the top), each day with its sky, high and low, chance of rain and how
   much, and the strongest gusts in mph. Days to watch are marked: heavy rain (70%+ or 5 mm+), gusts of 40 mph or
   more (scaffold, roofing, crane lifts), and frost (0 °C or below: concrete, mortar, render). */
const FCV_ICON = (k) =>
  /snow|sleet/i.test(k)
    ? "❄️"
    : /thunder/i.test(k)
      ? "⛈️"
      : /heavy rain|freezing rain|rain|showers/i.test(k)
        ? "🌧️"
        : /drizzle/i.test(k)
          ? "🌦️"
          : /fog/i.test(k)
            ? "🌫️"
            : /mostly sunny|partly/i.test(k)
              ? "⛅"
              : /sunny|clear/i.test(k)
                ? "☀️"
                : "☁️";
const fcvPlaces = () =>
  ((S.wxFc && S.wxFc.places) || []).filter((p) => Array.isArray(p.days) && p.days.length);
/* what to watch on a day (James, Dec 2026: "give me weather warnings for heavy rain, below 5 cold and anything that
   could cause issues for building works") */
function fcvWatch(d) {
  return fcvWarns(d).map((x) => x.t);
}
/* each warning: t (short), why (what it means on site) */
function fcvWarns(d) {
  const w = [];
  const mph = d.gust != null ? Math.round(+d.gust * 0.621) : null;
  const ph = String(d.phrase || "");
  if ((d.rain != null && +d.rain >= 70) || (d.mm != null && +d.mm >= 5))
    w.push({
      k: "rain",
      t: "🌧️ Heavy rain" + (d.mm ? ` (${fcvMm(d.mm)} mm)` : ""),
      why: "no concrete, render or roof stripping; cover materials and open roofs, watch trenches",
    });
  if (/thunder/i.test(ph))
    w.push({
      k: "storm",
      t: "⛈️ Thunderstorms",
      why: "off scaffolds, roofs and cranes when there's lightning",
    });
  if (/snow|sleet/i.test(ph))
    w.push({
      k: "snow",
      t: "❄️ Snow or sleet",
      why: "slippery access and roofs; materials may not get delivered",
    });
  if (d.min != null && +d.min <= 0)
    w.push({
      k: "frost",
      t: `🧊 Frost (${Math.round(d.min)}°C)`,
      why: "no concrete, mortar or render without protection; icy scaffold boards, ladders and roofs",
    });
  else if (d.min != null && +d.min < 5)
    w.push({
      k: "cold",
      t: `🥶 Cold – down to ${Math.round(d.min)}°C`,
      why: "below 5°C: mortar, concrete, render, plaster and paint won't set or cure well – protect them or wait",
    });
  if (mph != null && mph >= 40)
    w.push({
      k: "wind",
      t: `💨 Gusts ${mph} mph`,
      why: "scaffold sheeting, roofing, ladders, crane and skip lifts, loose sheets on site",
    });
  if (/fog/i.test(ph)) w.push({ k: "fog", t: "🌫️ Fog", why: "take care driving and moving plant" });
  if (d.max != null && +d.max >= 28)
    w.push({
      k: "heat",
      t: `🥵 Hot – ${Math.round(d.max)}°C`,
      why: "water and shade for the team; keep concrete and render damp",
    });
  return w;
}
/* ⚠️ Weather warnings on Today: the next 7 days with anything to watch, the base and each site with a forecast */
function fcvTodayCard() {
  const P = fcvPlaces();
  if (!P.length) return "";
  const today = iso(new Date()),
    end = iso(new Date(Date.now() + 6 * 864e5));
  const name = (p) => (p.site ? siteLabel(p.site) : String(p.name || "").split(",")[0] || "Base");
  const by = {};
  P.forEach((pl, i) =>
    pl.days
      .filter((d) => d.d >= today && d.d <= end)
      .forEach((d) =>
        fcvWarns(d).forEach((w) => {
          const day = (by[d.d] = by[d.d] || {});
          const x = (day[w.k] = day[w.k] || { w, at: [] });
          if (!x.at.some((a) => a.n === name(pl))) x.at.push({ n: name(pl), i });
          /* the worst of it across the places */
          if (w.k === "cold" || w.k === "frost" ? d.min < (x.min ?? 99) : false) {
            x.min = d.min;
            x.w = w;
          }
        }),
      ),
  );
  const days = Object.keys(by).sort();
  if (!days.length) return "";
  const dn = (d) =>
    d === today
      ? "Today"
      : parse(d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return `<div class="card fcw-card"><div class="cardbody" style="border:0"><div class="fcw-h"><b>⚠️ Weather warnings – next 7 days</b><button type="button" class="pillbtn" id="fcw-open">🌦️ Forecast</button></div>${days
    .map(
      (d) =>
        `<div class="fcw-day"><b>${esc(dn(d))}</b>${Object.values(by[d])
          .map(
            (x) =>
              `<button type="button" class="fcw-row" data-i="${x.at[0].i}"><span><b>${esc(x.w.t)}</b> <span class="who">· ${esc(x.at.map((a) => a.n).join(", "))}</span></span><span class="who">${esc(x.w.why)}</span></button>`,
          )
          .join("")}</div>`,
    )
    .join("")}</div></div>`;
}
function fcvTodayWire() {
  if ($("fcw-open")) $("fcw-open").onclick = () => fcvView();
  document
    .querySelectorAll("#main .fcw-row")
    .forEach((b) => (b.onclick = () => fcvView(+b.dataset.i)));
}
function fcvView(pick) {
  const P = fcvPlaces();
  if (!P.length) {
    openViewer(
      `<h2 class="fcv-h">🌦️ Weather forecast</h2><div class="nothing">No forecast yet. It comes in every few hours once the app is open on our own website; the claude.ai copy can't fetch it.</div>`,
    );
    return;
  }
  const i = Math.max(0, Math.min(P.length - 1, pick == null ? 0 : pick));
  const pl = P[i];
  const today = iso(new Date());
  const days = pl.days.filter((d) => d.d >= today).slice(0, 10);
  const at = S.wxFc && S.wxFc.at ? new Date(S.wxFc.at) : null;
  const name = (p) => (p.site ? siteLabel(p.site) : String(p.name || "").split(",")[0] || "Base");
  openViewer(`<h2 class="fcv-h">🌦️ Weather forecast</h2>${at ? `<div class="who">Updated ${esc(at.toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" }))}</div>` : ""}
    <div class="fcv-places" role="group" aria-label="Where">${P.map((p, k) => `<button type="button" class="pillbtn fcv-pl" data-i="${k}" aria-pressed="${k === i}">${p.site ? "🏗️ " : p.extra ? "📍 " : "🏠 "}${esc(name(p))}</button>`).join("")}</div>
    ${S.owner ? `<div class="actions"><button type="button" class="btn" id="fcv-add">＋ Add a place</button>${pl.extra ? `<button type="button" class="linkdanger" id="fcv-rm">Remove ${esc(name(pl))}</button>` : ""}</div>` : ""}
    <div class="fcv-days">${days
      .map((d) => {
        const w = fcvWatch(d);
        const mph = d.gust != null ? Math.round(+d.gust * 0.621) : null;
        return `<div class="fcv-day${w.length ? " fcv-warn" : ""}"><b>${esc(d.d === today ? "Today" : parse(d.d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }))}</b>
          <span class="fcv-ic" aria-hidden="true">${FCV_ICON(d.phrase || "")}</span><span class="fcv-ph">${esc(d.phrase || "")}</span>
          <span class="fcv-t">${d.max != null ? `<b>${Math.round(d.max)}°</b>` : ""}${d.min != null ? ` / ${Math.round(d.min)}°` : ""}</span>
          <span class="who">${d.rain != null ? `☔ ${Math.round(d.rain)}%` : ""}${d.mm ? ` · ${fcvMm(d.mm)} mm` : ""}</span>
          ${mph != null ? `<span class="who">💨 gusts ${mph} mph</span>` : ""}
          ${w.length ? `<span class="fcv-w">${w.map(esc).join("<br>")}</span>` : ""}</div>`;
      })
      .join("")}</div>
    ${pl.lat != null && pl.lon != null ? `<div class="actions"><button type="button" class="btn primary" id="fcv-cmp">🔍 Compare 4 forecasts</button></div><div id="fcv-cmpbox"></div>` : ""}
    <div class="who" style="margin-top:10px">Marked: heavy rain (70% or more, or 5 mm or more), cold below 5 °C and frost (concrete, mortar, render and paint), gusts of 40 mph or more, thunderstorms, snow, fog and heat of 28 °C or more. Today shows the warnings for the next 7 days, and the planner warns about bookings on days like these.</div>`);
  document
    .querySelectorAll("#viewer-body .fcv-pl")
    .forEach((b) => (b.onclick = () => fcvView(+b.dataset.i)));
  if ($("fcv-add")) $("fcv-add").onclick = () => fcvAdd();
  if ($("fcv-cmp")) $("fcv-cmp").onclick = () => fcvCompare(pl);
  if ($("fcv-rm"))
    $("fcv-rm").onclick = async () => {
      const L = ((S.settings || {}).wxPlaces || []).filter((p) => p.name !== pl.name);
      try {
        await S.db.doc("settings/app").update({ wxPlaces: L });
        S.settings = Object.assign({}, S.settings, { wxPlaces: L });
        S.wxFc = Object.assign({}, S.wxFc, { places: S.wxFc.places.filter((p) => p !== pl) });
        fcvView(0);
      } catch (e) {
        toast("Couldn't save. Check your connection.");
      }
    };
}
const fcvMm = (v) => (Math.round(+v * 10) / 10).toString();
/* 🔍 Compare 4 forecasts (James, Dec 2026: "on the main weather page can you take multi sources of weather and compare
   them to get a better idea of the weather"): for the place shown, the Met Office, European (ECMWF), American (GFS)
   and German (DWD) forecasts side by side for each day – rain, high and low, gusts – and whether they agree. When
   they don't, the weather's less certain: keep an eye on it. Fetched from Open-Meteo when asked, only the place's
   rough map position is sent; nothing is saved. */
const FCV_MODELS = [
  ["ukmo_seamless", "Met Office (UK)"],
  ["ecmwf_ifs025", "European (ECMWF)"],
  ["gfs_seamless", "American (GFS)"],
  ["icon_seamless", "German (DWD)"],
];
async function fcvCompare(pl) {
  const box = $("fcv-cmpbox");
  if (!box) return;
  box.innerHTML = `<div class="who">Getting the forecasts…</div>`;
  let j;
  try {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), 10000);
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        (+pl.lat).toFixed(3) +
        "&longitude=" +
        (+pl.lon).toFixed(3) +
        "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_gusts_10m_max&models=" +
        FCV_MODELS.map((m) => m[0]).join(",") +
        "&timezone=Europe%2FLondon&forecast_days=7",
      { signal: ctl.signal },
    );
    clearTimeout(tm);
    if (!r.ok) throw new Error("weather " + r.status);
    j = await r.json();
  } catch (e) {
    box.innerHTML = `<div class="notice">Couldn't get the other forecasts – it needs the internet, and only works on our own website (not the claude.ai copy).</div>`;
    return;
  }
  const d = j.daily || {};
  const v = (k, m, i) => {
    const a = d[k + "_" + m];
    return Array.isArray(a) && a[i] != null ? +a[i] : null;
  };
  const today = iso(new Date());
  const rng = (L, f) => {
    const x = L.filter((n) => n != null);
    if (!x.length) return "–";
    const lo = Math.min(...x),
      hi = Math.max(...x);
    return lo === hi ? f(lo) : f(lo) + " to " + f(hi);
  };
  const days = (d.time || [])
    .map((t, i) => {
      const rows = FCV_MODELS.map(([m, n]) => ({
        n,
        mm: v("precipitation_sum", m, i),
        max: v("temperature_2m_max", m, i),
        min: v("temperature_2m_min", m, i),
        g: v("wind_gusts_10m_max", m, i),
      })).filter((r) => r.mm != null || r.max != null);
      if (!rows.length) return "";
      const wet = rows.filter((r) => r.mm != null && r.mm >= 1).length,
        has = rows.filter((r) => r.mm != null).length;
      const mins = rows.map((r) => r.min).filter((x) => x != null),
        gs = rows
          .map((r) => (r.g != null ? Math.round(r.g * 0.621) : null))
          .filter((x) => x != null);
      const split =
        (wet && wet < has) ||
        (mins.length > 1 && Math.max(...mins) - Math.min(...mins) >= 4) ||
        (gs.length > 1 && Math.max(...gs) - Math.min(...gs) >= 15);
      const sum = [
        has
          ? wet === has
            ? `🌧️ All say rain`
            : wet
              ? `🌧️ ${wet} of ${has} say rain`
              : "☀️ All say dry"
          : "",
        mins.length ? `🌡️ Low ${rng(mins, (x) => Math.round(x) + "°")}` : "",
        gs.length ? `💨 Gusts ${rng(gs, (x) => x + " mph")}` : "",
      ].filter(Boolean);
      return `<div class="fcv-cday${split ? " fcv-split" : ""}"><div class="fcv-chead"><b>${esc(t === today ? "Today" : parse(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }))}</b><span class="fcv-agree">${split ? "⚠️ They don't agree – keep an eye on it" : "✅ They agree"}</span></div>
        <div class="fcv-csum">${sum.map(esc).join(" · ")}</div>
        <table class="fcv-ctbl"><thead><tr><th>Forecast</th><th>Rain</th><th>High / low</th><th>Gusts</th></tr></thead><tbody>${rows
          .map(
            (r) =>
              `<tr><td>${esc(r.n)}</td><td>${r.mm != null ? fcvMm(r.mm) + " mm" : "–"}</td><td>${r.max != null ? Math.round(r.max) + "°" : "–"} / ${r.min != null ? Math.round(r.min) + "°" : "–"}</td><td>${r.g != null ? Math.round(r.g * 0.621) + " mph" : "–"}</td></tr>`,
          )
          .join("")}</tbody></table></div>`;
    })
    .join("");
  box.innerHTML = days
    ? `<h3 class="fcv-ch">🔍 Four forecasts compared – next 7 days</h3><div class="who">When they all say the same, you can trust it more. When they don't, the weather's less certain.</div>${days}`
    : `<div class="nothing">No other forecasts came back for here.</div>`;
}
/* ＋ Add a place: a postcode or a town (Open-Meteo's place search), kept in settings/app.wxPlaces and fetched with
   the rest */
function fcvAdd() {
  openSheet(
    `<h3 id="sheettitle">＋ Add a place to the forecast</h3><div class="who">A postcode or a town – a job you're pricing, a supplier, where you're off to. Your sites are added by themselves.</div>
    <label for="fcv-q">Postcode or town<input id="fcv-q" maxlength="60" placeholder="e.g. EX1 1AA or Sidmouth"></label>
    <label for="fcv-n">Call it (optional)<input id="fcv-n" maxlength="40" placeholder="e.g. Smith quote"></label>
    ${formFoot(false, "Add it")}`,
    async () => {
      const q = $("fcv-q").value.trim();
      if (!q) return showErr("Type a postcode or a town");
      $("f-save").disabled = true;
      let ll = null,
        found = "";
      try {
        if (pcOf(q)) {
          ll = await pcGeo(q);
          found = pcOf(q);
        } else {
          const r = await fetch(
            "https://geocoding-api.open-meteo.com/v1/search?count=1&countryCode=GB&name=" +
              encodeURIComponent(q),
          );
          const j = await r.json();
          const x = j && j.results && j.results[0];
          if (x) {
            ll = { lat: x.latitude, lon: x.longitude };
            found = x.name + (x.admin2 ? ", " + x.admin2 : "");
          }
        }
      } catch (e) {}
      if (!ll) {
        $("f-save").disabled = false;
        return showErr("Couldn't find that place (or there's no internet here). Try a postcode.");
      }
      const p = { name: $("fcv-n").value.trim() || found || q, lat: +ll.lat, lon: +ll.lon };
      const L = ((S.settings || {}).wxPlaces || []).filter((x) => x.name !== p.name).concat([p]);
      try {
        await S.db.doc("settings/app").update({ wxPlaces: L });
        S.settings = Object.assign({}, S.settings, { wxPlaces: L });
        closeForm();
        toast("Added – getting its forecast");
        await owxNow();
        fcvView(fcvPlaces().findIndex((x) => x.name === p.name));
      } catch (e) {
        $("f-save").disabled = false;
        showErr("Couldn't save. Check your connection.");
      }
    },
    "fcv-q",
  );
}
