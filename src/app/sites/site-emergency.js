/* ================= SITE EMERGENCY: what to do in an emergency on each site – 999, the nearest A&E with directions, the site's own arrangements ================= */
import { apField } from "../clients/address-parts.js";
import { bossFirst } from "../core/company-names.js";
import { $, esc, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { coData } from "../owner/company-details.js";
import { siteRec } from "../photos/photos.js";
import { ensureSiteRec, siteLabel } from "./job-details.js";
import { W3W } from "./w3w.js";
export { EMG_HOSP, emgHosp, emgHtml, emgKm, emgWire };
/* James (Nov 2026): "Site emergency procedures and hospital routes". A 🚑 In an emergency card on each site's page,
   for James and for the trades on the site, and in the site induction:
   - 999 first, then the nearest A&E (emergency department) worked out from the site's map pin among the main
     hospitals in Devon, Cornwall, Somerset and Dorset, with its address, its switchboard number and 🚗 Directions
     from the site (Google Maps), or the one James picks or types for the site;
   - the site's own arrangements: the assembly point, where the first aid kit and fire extinguishers are, the first
     aider, and anything else;
   - who to ring out of hours (Setup › My company details) and the gas and power-cut emergency numbers.
   Stored on the site: sites/{id}.emerg { hosp: { name, addr, tel } | null (nearest), meet, kit, ext, aider, note }.
   The hospital list is a guide: James checks it once per site (✎ Edit). */
const EMG_HOSP = [
  [
    "Royal Devon & Exeter Hospital (Wonford)",
    "Barrack Road, Exeter EX2 5DW",
    "01392 411611",
    50.7162,
    -3.5069,
  ],
  ["Torbay Hospital", "Newton Road, Torquay TQ2 7AA", "0300 456 8000", 50.4846, -3.5453],
  [
    "North Devon District Hospital",
    "Raleigh Park, Barnstaple EX31 4JB",
    "01271 322577",
    51.0905,
    -4.0423,
  ],
  ["Derriford Hospital", "Derriford Road, Plymouth PL6 8DH", "01752 202082", 50.4166, -4.1137],
  ["Musgrove Park Hospital", "Parkfield Drive, Taunton TA1 5DA", "01823 333444", 51.0116, -3.1221],
  [
    "Dorset County Hospital",
    "Williams Avenue, Dorchester DT1 2JY",
    "01305 251150",
    50.7124,
    -2.4426,
  ],
  ["Yeovil District Hospital", "Higher Kingston, Yeovil BA21 4AT", "01935 475122", 50.944, -2.6345],
  ["Royal Cornwall Hospital", "Treliske, Truro TR1 3LJ", "01872 250000", 50.2667, -5.0936],
];
const emgKm = (a, b, c, d) => {
  const R = 6371,
    r = Math.PI / 180;
  const x = (d - b) * r * Math.cos(((a + c) / 2) * r),
    y = (c - a) * r;
  return Math.sqrt(x * x + y * y) * R;
};
/* the hospital for a site: the one set on it, else the nearest A&E to its map pin */
function emgHosp(site) {
  const sr = siteRec(site) || {};
  const E = sr.emerg || {};
  if (E.hosp && E.hosp.name) return Object.assign({ set: true }, E.hosp);
  if (sr.lat == null || sr.lon == null) return null;
  const h = EMG_HOSP.map((x) => [x, emgKm(+sr.lat, +sr.lon, x[3], x[4])]).sort(
    (a, b) => a[1] - b[1],
  )[0];
  return { name: h[0][0], addr: h[0][1], tel: h[0][2], km: h[1] };
}
const emgTel = (t) => String(t || "").replace(/[^\d+]/g, "");
function emgHtml(site, owner) {
  if (!site || site === "General") return "";
  const sr = siteRec(site) || {};
  const E = sr.emerg || {};
  const h = emgHosp(site);
  const co = coData();
  const from = sr.lat != null ? sr.lat + "," + sr.lon : site;
  const dir = h
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(h.name + ", " + h.addr)}&travelmode=driving`
    : "";
  const row = (l, v) =>
    v ? `<div class="drow"><span>${esc(l)}</span><span>${v}</span></div>` : "";
  const ooh = [
    [co.oohName, co.oohPhone],
    [co.oohName2, co.oohPhone2],
  ].filter(([, t]) => t);
  return `<section class="card emg-card"><div class="cardbody"><div class="checkhead"><b>🚑 In an emergency</b>${owner ? `<button type="button" class="pillbtn" id="emg-edit">✎ Edit</button>` : ""}</div>
    <a class="btn danger emg-999" href="tel:999">📞 Ring 999 first – ambulance, fire, police</a>
    ${sr.w3w || sr.lat != null ? `<div class="emg-w3w">${sr.w3w ? `<div class="who">Tell 999 the site is at what3words</div>` : ""}${W3W.link(sr.w3w, sr.lat, sr.lon)}</div>` : ""}
    ${
      h
        ? `<div class="emg-hosp"><div class="who">Nearest A&amp;E${h.set ? "" : h.km != null ? ` · about ${Math.round(h.km * 0.621)} miles in a straight line` : ""}</div><b>${esc(h.name)}</b><div>${esc(h.addr || "")}</div>
      <div class="actions">${dir ? `<a class="btn primary" href="${esc(dir)}" target="_blank" rel="noopener">🚗 Directions to A&amp;E</a>` : ""}${h.tel ? `<a class="btn" href="tel:${esc(emgTel(h.tel))}">📞 Hospital ${esc(h.tel)}</a>` : ""}</div></div>`
        : `<div class="who">${owner ? "Drop a pin on the site's map (or ✎ Edit and type the hospital) to show the nearest A&amp;E and the way there." : "Ask " + esc(bossFirst()) + " where the nearest A&amp;E is."}</div>`
    }
    ${row("Assembly point", esc(E.meet || ""))}${row("First aid kit", esc(E.kit || ""))}${row("Fire extinguishers", esc(E.ext || ""))}${row("First aider", esc(E.aider || co.firstAid || ""))}
    ${E.note ? `<div class="talkbody">${esc(E.note)}</div>` : ""}
    ${ooh.map(([n, t]) => row("Out of hours" + (n ? " – " + n : ""), `<a href="tel:${esc(emgTel(t))}">${esc(t)}</a>`)).join("")}
    ${row("Smell gas", `<a href="tel:0800111999">0800 111 999</a>`)}${row("Power cut or damaged cables", `<a href="tel:105">105</a>`)}
    ${owner && !E.meet && !E.kit ? `<div class="who">Add the assembly point and where the first aid kit is (✎ Edit) – the trades see this card.</div>` : ""}
  </div></section>`;
}
function emgWire(site) {
  if (!$("emg-edit")) return;
  $("emg-edit").onclick = () => {
    const sr = siteRec(site) || {};
    const E = sr.emerg || {};
    const near = (() => {
      if (sr.lat == null) return EMG_HOSP;
      return EMG_HOSP.slice().sort(
        (a, b) => emgKm(+sr.lat, +sr.lon, a[3], a[4]) - emgKm(+sr.lat, +sr.lon, b[3], b[4]),
      );
    })();
    const cur = E.hosp && E.hosp.name ? E.hosp : null;
    const isList = cur && EMG_HOSP.some((x) => x[0] === cur.name);
    openSheet(
      `<h3 id="sheettitle">🚑 In an emergency – ${esc(siteLabel(site))}</h3>
      <label for="emg-h">Hospital (A&amp;E)<select id="emg-h"><option value="">The nearest A&amp;E to the site's pin</option>${near.map((x) => `<option value="${esc(x[0])}"${cur && cur.name === x[0] ? " selected" : ""}>${esc(x[0])}</option>`).join("")}<option value="__own"${cur && !isList ? " selected" : ""}>Another – type it below</option></select></label>
      <div id="emg-own"${cur && !isList ? "" : " hidden"}><label for="emg-hn">Name<input id="emg-hn" maxlength="80" value="${esc(cur && !isList ? cur.name : "")}" placeholder="e.g. a minor injuries unit"></label>
      ${apField("Address", cur && !isList ? cur.addr || "" : "", { id: "emg-ha" })}
      <label for="emg-ht">Phone<input id="emg-ht" maxlength="30" inputmode="tel" value="${esc(cur && !isList ? cur.tel || "" : "")}"></label></div>
      <label for="emg-meet">Assembly point<input id="emg-meet" maxlength="120" value="${esc(E.meet || "")}" placeholder="e.g. Front gate, by the skip"></label>
      <label for="emg-kit">First aid kit<input id="emg-kit" maxlength="120" value="${esc(E.kit || "")}" placeholder="e.g. In the welfare van, by the door"></label>
      <label for="emg-ext">Fire extinguishers<input id="emg-ext" maxlength="120" value="${esc(E.ext || "")}" placeholder="e.g. Kitchen doorway and the stair tower"></label>
      <label for="emg-aid">First aider<input id="emg-aid" maxlength="80" value="${esc(E.aider || "")}" placeholder="${esc(coData().firstAid || "e.g. Sam")}"></label>
      <label for="emg-note">Anything else<textarea id="emg-note" maxlength="1000" placeholder="e.g. Isolate the gas at the meter in the front porch">${esc(E.note || "")}</textarea></label>
      ${formFoot(false, "Save")}`,
      async () => {
        const v = $("emg-h").value;
        const L = EMG_HOSP.find((x) => x[0] === v);
        const hosp =
          v === "__own"
            ? $("emg-hn").value.trim()
              ? {
                  name: $("emg-hn").value.trim(),
                  addr: $("emg-ha").value.trim(),
                  tel: $("emg-ht").value.trim(),
                }
              : null
            : L
              ? { name: L[0], addr: L[1], tel: L[2] }
              : null;
        const emerg = {
          hosp,
          meet: $("emg-meet").value.trim(),
          kit: $("emg-kit").value.trim(),
          ext: $("emg-ext").value.trim(),
          aider: $("emg-aid").value.trim(),
          note: $("emg-note").value.trim(),
        };
        try {
          const r = sr.id ? sr : await ensureSiteRec(site);
          await S.db.doc("sites/" + r.id).update({ emerg });
          r.emerg = emerg;
          closeForm();
          toast("Saved – the trades on this site see it");
          render();
        } catch (e) {
          showErr("Couldn't save. Check your connection.");
        }
      },
    );
    $("emg-h").onchange = () => ($("emg-own").hidden = $("emg-h").value !== "__own");
  };
}
