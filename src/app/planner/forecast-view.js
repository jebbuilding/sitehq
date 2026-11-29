/* ================= WEATHER FORECAST: the 10-day forecast for the base and each live site, with the days to watch ================= */
import { esc, iso, parse } from "../core/helpers.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { siteLabel } from "../sites/job-details.js";
export { fcvView };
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
/* what to watch on a day */
function fcvWatch(d) {
  const w = [];
  const mph = d.gust != null ? Math.round(+d.gust * 0.621) : null;
  if ((d.rain != null && +d.rain >= 70) || (d.mm != null && +d.mm >= 5)) w.push("🌧️ Heavy rain");
  if (mph != null && mph >= 40) w.push(`💨 Gusts ${mph} mph`);
  if (d.min != null && +d.min <= 0) w.push("🥶 Frost");
  return w;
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
    <div class="fcv-places" role="group" aria-label="Where">${P.map((p, k) => `<button type="button" class="pillbtn fcv-pl" data-i="${k}" aria-pressed="${k === i}">${p.site ? "🏗️ " : "🏠 "}${esc(name(p))}</button>`).join("")}</div>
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
    <div class="who" style="margin-top:10px">Marked: heavy rain (70% or more, or 5 mm or more), gusts of 40 mph or more, and frost (0 °C or below – concrete, mortar and render). The planner warns about bookings on days like these.</div>`);
  document
    .querySelectorAll("#viewer-body .fcv-pl")
    .forEach((b) => (b.onclick = () => fcvView(+b.dataset.i)));
}
const fcvMm = (v) => (Math.round(+v * 10) / 10).toString();
