/* ================= VAN ACCIDENT: a road accident report from SOS – what to give, what to take, the photos to get ================= */
import { apField } from "../clients/address-parts.js";
import { bossFirst } from "../core/company-names.js";
import { $, esc, iso, nowHM, shortDay, stamp, toast } from "../core/helpers.js";
import {
  closeForm,
  enhanceCamera,
  formFoot,
  openSheet,
  setEditing,
  setFormType,
  showErr,
} from "../core/sheet.js";
import { S, ownerMode } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { newId, submitJob } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { meInfo } from "../people/personal-details.js";
import { exifDate, readExif, stampPhoto } from "../photos/photos.js";
import { SOS_GEO } from "./sos.js";
export { vacOpen, vacRows };
/* James (Dec 2026): "for the trades that drive vans create a accident report for when they or someone his they van with
   details they need to provide and the details they need to take with prompts for photos they need to take. put that
   in sos". 🚐 Van accident on the SOS screen (and "Van or road accident" in Report an accident) opens a form that walks
   them through it:
   - first: safe, hazard lights, 999 if anyone's hurt, the road's blocked or the other driver drives off; don't say
     whose fault it was;
   - 📋 Give them these: their name, the van's owner (the company and its address), the reg, the insurer and policy –
     from the van set to them in Tools & vans, so they can show the screen;
   - ✍️ Take theirs: driver, phone, address, reg, make and colour, insurer and policy, the owner if not the driver,
     passengers, witnesses, police (officer and reference);
   - 📷 the photos to take, one prompt each (the scene, our damage, theirs, their plate, the road…);
   - where (GPS), when, the weather and light, what happened, anyone hurt, the damage.
   It's sent like any accident report (sheets/{uid}/signoffs/inc-*, type "incident", kind "vehicle", the van details in
   vac, each photo's prompt in photoLabels), so James sees it in Accidents & near misses, on Today and in What's new;
   kept on the phone with no signal. */
const VAC_HOW = [
  ["hitme", "Someone hit our van"],
  ["ihit", "I hit another vehicle"],
  ["thing", "I hit something else (parked car, wall, post, property)"],
  ["animal", "Hit an animal"],
];
const VAC_SHOTS = [
  [
    "scene",
    "Where it happened – the whole scene",
    "From a distance: both vehicles where they stopped, before they're moved if it's safe",
  ],
  ["ours", "Our van – the damage", "Close up, then from further back so it shows where on the van"],
  [
    "theirs",
    "The other vehicle – the damage (or the property hit)",
    "Every dent and scrape, close up and further back",
  ],
  ["plate", "Their number plate", "Front or back, so the reg is clear"],
  ["docs", "Their insurance or driving licence", "Only if they show you – or write it down below"],
  [
    "road",
    "The road – signs, lines and marks",
    "Signs, lines, the junction, skid marks, debris, anything blocking the view",
  ],
  [
    "more",
    "Anything else",
    "Weather, lighting, the dashcam, the other driver's vehicle from the side",
  ],
];
const VAC_THEM = [
  ["name", "Driver's name"],
  ["phone", "Phone", "tel"],
  ["address", "Address"],
  ["reg", "Their reg"],
  ["make", "Make, model and colour"],
  ["insurer", "Their insurer"],
  ["policy", "Policy number"],
  ["owner", "Vehicle owner, if not the driver (name and address)"],
];
/* the van set to this person in Tools & vans (or, for James, every van) */
function vacVans() {
  return (S.equipment || []).filter(
    (x) => x.kind === "vehicle" && (ownerMode() || x.assignee === S.me),
  );
}
function vacGive(v) {
  const co = coData();
  const i = (v && v.info) || {};
  const me = meInfo();
  const row = (l, x) =>
    x ? `<div class="drow"><span>${esc(l)}</span><span><b>${esc(x)}</b></span></div>` : "";
  return `<div class="details">${row("Driver", me.name || "")}${row("Van owner", co.name || "")}${row("Owner's address", co.address || "")}${row("Owner's phone", co.phone || co.mobile || "")}${row("Van reg", i.reg || "")}${row("Van", [i.make, i.colour].filter(Boolean).join(", "))}${row("Insurer", i.insurer || "")}${row("Policy number", i.policy || "")}</div>${i.insurer || i.policy ? "" : `<div class="who">No insurance details saved for this van – ${esc(bossFirst())} can add them in Tools &amp; vans.</div>`}`;
}
function vacOpen() {
  const old = document.querySelector(".sos-mask");
  if (old) old.remove();
  setFormType("incident");
  setEditing(null);
  const vans = vacVans();
  const g = SOS_GEO && SOS_GEO.lat != null ? SOS_GEO : null;
  const seg = (id, opts) =>
    `<div class="seg vac-seg" id="${id}">${opts.map(([v, t]) => `<button type="button" data-v="${esc(v)}" aria-pressed="false">${esc(t)}</button>`).join("")}</div>`;
  const inp = (id, l, t, ph) =>
    `<label for="${id}">${esc(l)}<input id="${id}" type="${t || "text"}" maxlength="200"${ph ? ` placeholder="${esc(ph)}"` : ""}></label>`;
  openSheet(
    `<h3 id="sheettitle">🚐 Van accident</h3>
    <div class="notice warn vac-first"><b>First:</b> stop somewhere safe, hazard lights on, engine off. <b>Ring 999</b> if anyone's hurt, the road is blocked, or the other driver drives off or seems drunk or uninsured.<div class="actions"><a class="btn danger" href="tel:999">📞 Ring 999</a></div>
      <div>Don't say whose fault it was or say sorry – just swap details. If you can't swap details (no one there, or they drive off), report it to the police within 24 hours on <a href="tel:101">101</a>.</div></div>
    <div><div class="flabel">What happened?</div>${seg("vac-how", VAC_HOW)}</div>
    <div class="who" id="vac-animal" hidden>Hit a dog, horse, cow, pig, goat, sheep, donkey or mule? You must tell the police (101).</div>
    <section class="vac-sec"><h4>📋 Give them these</h4><div class="who">Show them this screen, or read it out.</div>
      ${vans.length ? `<label for="vac-van">Which vehicle<select id="vac-van">${vans.map((v, k) => `<option value="${k}">${esc(v.name + ((v.info || {}).reg ? " – " + v.info.reg : ""))}</option>`).join("")}<option value="x">Another vehicle</option></select></label>` : ""}
      <div id="vac-give">${vacGive(vans[0])}</div>
      ${vans.length ? "" : inp("vac-ourreg", "Our van's reg", "text", "e.g. AB12 CDE")}
    </section>
    <section class="vac-sec"><h4>✍️ Take their details</h4>
      <div class="grid2">${VAC_THEM.slice(0, 2)
        .map(([k, l, t]) => inp("vac-t-" + k, l, t))
        .join("")}</div>
      ${inp("vac-t-address", "Address")}
      <div class="grid2">${VAC_THEM.slice(3, 7)
        .map(([k, l, t]) => inp("vac-t-" + k, l, t))
        .join("")}</div>
      ${inp("vac-t-owner", VAC_THEM[7][1])}
      ${inp("vac-pass", "Passengers in their vehicle (names)")}
      <div><div class="flabel">Did they have a dash cam?</div>${seg("vac-tdc", [
        ["yes", "Yes"],
        ["no", "No"],
        ["dk", "Don't know"],
      ])}</div>
      <div class="who" id="vac-tdcn" hidden>Ask them to keep the footage – your insurer may ask for it.</div>
      <div><div class="flabel">Did the police come?</div>${seg("vac-pol", [
        ["yes", "Yes"],
        ["no", "No"],
      ])}</div>
      <div class="grid2" id="vac-polbox" hidden>${inp("vac-officer", "Officer's name and number")}${inp("vac-ref", "Police reference")}</div>
    </section>
    <section class="vac-sec"><h4>👀 Witnesses</h4><div class="who">Anyone who saw it – a passer-by, another driver, someone in a shop. Their details help your insurer if the other driver argues.</div>
      <div><div class="flabel">Were there any witnesses?</div>${seg("vac-wq", [
        ["yes", "Yes"],
        ["no", "No"],
      ])}</div>
      <div id="vac-wbox" hidden><div id="vac-wits"></div><button type="button" class="btn vac-wadd" id="vac-wadd">➕ Another witness</button></div>
    </section>
    <section class="vac-sec"><h4>📷 Photos to take</h4><div class="who">Tap each one and take the photos. Get as many as you can before anything is moved – if it's safe.</div>
      ${VAC_SHOTS.map(([k, l, h]) => `<div class="vac-shot"><div class="vac-shot-h"><b>📷 ${esc(l)}</b><small class="who">${esc(h)}</small></div><label for="vac-p-${k}" class="vac-shot-l"><span class="pillbtn">📷 Add photos</span><input id="vac-p-${k}" class="vac-file" type="file" accept="image/*" multiple aria-label="Photos: ${esc(l)}"></label><small class="vac-n" id="vac-n-${k}"></small></div>`).join("")}
      <div id="vac-extra"></div>
      <button type="button" class="btn vac-addx" id="vac-addx">➕ Another photo</button>
    </section>
    <section class="vac-sec"><h4>📍 Where and when</h4>
      <div class="grid2"><label for="vac-date">Date<input id="vac-date" type="date" value="${iso(new Date())}"></label><label for="vac-time">Time<input id="vac-time" type="time" value="${nowHM()}"></label></div>
      <label for="vac-where">Where (road, town, junction)<input id="vac-where" maxlength="200" placeholder="e.g. A376 at the Exmouth roundabout"></label>
      <div class="actions"><button type="button" class="pillbtn" id="vac-gps">📍 Use where I am</button><span class="who" id="vac-ll">${g ? esc(g.lat.toFixed(5) + ", " + g.lon.toFixed(5)) : ""}</span></div>
      <div class="who" id="vac-wxnote" hidden>🌦 Weather and light filled in from where you are – tap another if it's wrong.</div>
      <div><div class="flabel">Weather</div>${seg("vac-wx", [
        ["dry", "Dry"],
        ["wet", "Wet"],
        ["ice", "Ice or snow"],
        ["fog", "Fog"],
      ])}</div>
      <div><div class="flabel">Light</div>${seg("vac-light", [
        ["day", "Daylight"],
        ["dusk", "Dusk"],
        ["dark", "Dark, street lights"],
        ["darkno", "Dark, no lights"],
      ])}</div>
      ${inp("vac-speed", "About how fast were you going (mph)?", "number")}
    </section>
    <section class="vac-sec"><h4>📝 What happened</h4>
      <label for="vac-what">In your own words<textarea id="vac-what" maxlength="1500" placeholder="Where you were going, what they did, what you did"></textarea></label>
      <div><div class="flabel">Was anyone hurt?</div>${seg("vac-hurt", [
        ["no", "No"],
        ["yes", "Yes"],
      ])}</div>
      <label for="vac-inj" id="vac-injl" hidden>Who, and what injuries<input id="vac-inj" maxlength="300"></label>
      <label for="vac-dmo">Damage to our van<input id="vac-dmo" maxlength="300" placeholder="e.g. Rear bumper cracked, offside light broken"></label>
      <label for="vac-dmt">Damage to theirs, or to the property<input id="vac-dmt" maxlength="300"></label>
    </section>
    ${formFoot(false, "Send report")}`,
    vacSave,
    null,
  );
  S.vacGeo = g ? { lat: g.lat, lon: g.lon } : null;
  S.vacWxSet = {};
  if (g) vacWx(g.lat, g.lon);
  /* no location yet: ask for it, for the weather and the report (it can still be typed) */ else if (
    navigator.geolocation
  )
    try {
      navigator.geolocation.getCurrentPosition(
        (p) => {
          if (!$("vac-ll") || S.vacGeo) return;
          S.vacGeo = { lat: p.coords.latitude, lon: p.coords.longitude };
          $("vac-ll").textContent = S.vacGeo.lat.toFixed(5) + ", " + S.vacGeo.lon.toFixed(5);
          vacWx(S.vacGeo.lat, S.vacGeo.lon);
        },
        () => {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
      );
    } catch (e) {}
  const F = $("form");
  F.querySelectorAll(".vac-seg").forEach((sg) =>
    sg.querySelectorAll("button").forEach(
      (b) =>
        (b.onclick = () => {
          sg.querySelectorAll("button").forEach((x) =>
            x.setAttribute("aria-pressed", String(x === b)),
          );
          S.vacWxSet[sg.id] = true;
          $("vac-animal").hidden = vacSeg("vac-how") !== "animal";
          $("vac-polbox").hidden = vacSeg("vac-pol") !== "yes";
          $("vac-injl").hidden = vacSeg("vac-hurt") !== "yes";
          $("vac-tdcn").hidden = vacSeg("vac-tdc") !== "yes";
          $("vac-wbox").hidden = vacSeg("vac-wq") !== "yes";
          if (vacSeg("vac-wq") === "yes" && !document.querySelector(".vac-wit")) vacWitAdd();
        }),
    ),
  );
  if ($("vac-van"))
    $("vac-van").onchange = () => {
      const v = vans[+$("vac-van").value];
      $("vac-give").innerHTML = v
        ? vacGive(v)
        : vacGive(null) +
          `<label for="vac-ourreg">Our vehicle's reg<input id="vac-ourreg" maxlength="20"></label>`;
    };
  F.querySelectorAll(".vac-file").forEach(
    (inp) =>
      (inp.onchange = () => {
        const n = (inp.files || []).length;
        $("vac-n-" + inp.id.slice(6)).textContent = n
          ? "✓ " + n + " photo" + (n === 1 ? "" : "s")
          : "";
      }),
  );
  /* more photos than the prompts ask for (James, Dec 2026: "in accident allow them to do extra photos if needed") */
  let vacX = 0;
  $("vac-wadd").onclick = () => vacWitAdd();
  $("vac-addx").onclick = () => {
    const n = ++vacX;
    const box = document.createElement("div");
    box.className = "vac-shot vac-x";
    box.innerHTML = `<label for="vac-xl-${n}">📷 What's this photo of?<input id="vac-xl-${n}" class="vac-xl" maxlength="80" placeholder="e.g. the other driver's dashcam, a witness's car"></label><label for="vac-xp-${n}" class="vac-shot-l"><span class="pillbtn">📷 Add photos</span><input id="vac-xp-${n}" class="vac-file vac-xp" type="file" accept="image/*" multiple aria-label="Extra photos"></label><small class="vac-n" id="vac-xn-${n}"></small>`;
    $("vac-extra").appendChild(box);
    const inp = $("vac-xp-" + n);
    inp.onchange = () => {
      const c = (inp.files || []).length;
      $("vac-xn-" + n).textContent = c ? "✓ " + c + " photo" + (c === 1 ? "" : "s") : "";
    };
    enhanceCamera(box);
    $("vac-xl-" + n).focus();
  };
  $("vac-gps").onclick = () => {
    if (!navigator.geolocation) return toast("This phone can't give its location");
    $("vac-ll").textContent = "Finding where you are…";
    navigator.geolocation.getCurrentPosition(
      (p) => {
        S.vacGeo = { lat: p.coords.latitude, lon: p.coords.longitude };
        vacWx(S.vacGeo.lat, S.vacGeo.lon);
        if ($("vac-ll"))
          $("vac-ll").textContent = S.vacGeo.lat.toFixed(5) + ", " + S.vacGeo.lon.toFixed(5);
      },
      () => {
        if ($("vac-ll")) $("vac-ll").textContent = "Location is turned off – type where you are";
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  };
}
/* the weather and light where they are, from the forecast service the weather planner uses – only filling in what
   they haven't chosen themselves (James: "auto fill in time and weather and what vehicle but allow override") */
async function vacWx(lat, lon) {
  try {
    const ctl = new AbortController();
    const tm = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        (+lat).toFixed(3) +
        "&longitude=" +
        (+lon).toFixed(3) +
        "&current=weather_code,temperature_2m,is_day&timezone=Europe%2FLondon",
      { signal: ctl.signal },
    );
    clearTimeout(tm);
    if (!r.ok) return;
    const c = ((await r.json()) || {}).current || {};
    const w = +c.weather_code;
    const wx =
      w === 45 || w === 48
        ? "fog"
        : (w >= 71 && w <= 77) || w === 85 || w === 86 || (c.temperature_2m <= 0 && w >= 51)
          ? "ice"
          : w >= 51
            ? "wet"
            : "dry";
    const set = (id, v) => {
      const sg = $(id);
      if (!sg || S.vacWxSet[id]) return;
      sg.querySelectorAll("button").forEach((x) =>
        x.setAttribute("aria-pressed", String(x.dataset.v === v)),
      );
    };
    if (isNaN(w)) return;
    set("vac-wx", wx);
    if (c.is_day === 1) set("vac-light", "day");
    if ($("vac-wxnote")) $("vac-wxnote").hidden = false;
  } catch (e) {}
}
/* 👀 a witness: name, phone, address, what they saw (James, Dec 2026: "tab to add witness information if there were any") */
function vacWitAdd() {
  const box = $("vac-wits");
  if (!box) return;
  const n = box.querySelectorAll(".vac-wit").length + 1;
  const d = document.createElement("div");
  d.className = "card vac-wit";
  d.innerHTML = `<b>Witness ${n}</b>
    <label>Name<input class="vac-wn" maxlength="80" autocapitalize="words"></label>
    <label>Phone<input class="vac-wp" type="tel" maxlength="30"></label>
    ${apField("Address (if they'll give it)", "", { cls: "vac-wa" })}
    <label>What they saw<input class="vac-ws" maxlength="300" placeholder="e.g. Saw the car pull out without looking"></label>`;
  box.appendChild(d);
}
function vacWits() {
  if (vacSeg("vac-wq") !== "yes") return [];
  return [...document.querySelectorAll(".vac-wit")]
    .map((d) => ({
      name: d.querySelector(".vac-wn").value.trim(),
      phone: d.querySelector(".vac-wp").value.trim(),
      address: d.querySelector(".vac-wa").value.trim(),
      saw: d.querySelector(".vac-ws").value.trim(),
    }))
    .filter((w) => w.name || w.phone || w.saw);
}
function vacSeg(id) {
  const b = $(id) && $(id).querySelector('[aria-pressed="true"]');
  return b ? b.dataset.v : "";
}
async function vacSave() {
  const v = (id) => ($(id) ? $(id).value.trim() : "");
  const how = vacSeg("vac-how");
  if (!how) return showErr("Choose what happened.");
  const g = S.vacGeo;
  const where = v("vac-where") || (g ? g.lat.toFixed(5) + ", " + g.lon.toFixed(5) : "");
  if (!where) return showErr("Say where it happened, or tap 📍 Use where I am.");
  const vans = vacVans();
  const van = $("vac-van") ? vans[+$("vac-van").value] : vans[0];
  const vi = (van && van.info) || {};
  const them = {};
  VAC_THEM.forEach(([k]) => (them[k] = v("vac-t-" + k)));
  const hurt = vacSeg("vac-hurt");
  const d = {
    type: "incident",
    kind: "vehicle",
    date: v("vac-date"),
    time: v("vac-time"),
    site: where,
    what: v("vac-what") || (VAC_HOW.find((x) => x[0] === how) || [, ""])[1],
    witnesses: vacWits()
      .map((w) =>
        [w.name, w.phone, w.address, w.saw ? "saw: " + w.saw : ""].filter(Boolean).join(", "),
      )
      .join("; "),
    action: "",
    name: (S.myProfile && S.myProfile.name) || S.ownerName || "",
    status: "open",
    created: Date.now(),
    vac: {
      how,
      van: van
        ? { id: van.id, name: van.name, reg: vi.reg || "", make: vi.make || "" }
        : { reg: v("vac-ourreg") },
      them,
      passengers: v("vac-pass"),
      theirDashcam: vacSeg("vac-tdc"),
      wits: vacWits(),
      police: vacSeg("vac-pol"),
      officer: v("vac-officer"),
      policeRef: v("vac-ref"),
      weather: vacSeg("vac-wx"),
      light: vacSeg("vac-light"),
      speed: v("vac-speed"),
      hurt,
      injuries: hurt === "yes" ? v("vac-inj") : "",
      ourDamage: v("vac-dmo"),
      theirDamage: v("vac-dmt"),
    },
  };
  if (g) Object.assign(d, { lat: g.lat, lon: g.lon });
  d.riddor = false;
  const shots = [];
  VAC_SHOTS.forEach(([k, l]) =>
    [...(($("vac-p-" + k) || {}).files || [])].forEach((f) => shots.push([f, l])),
  );
  document.querySelectorAll("#vac-extra .vac-x").forEach((b) => {
    const l = (b.querySelector(".vac-xl") || {}).value || "";
    [...((b.querySelector(".vac-xp") || {}).files || [])].forEach((f) =>
      shots.push([f, l.trim() || "Extra photo"]),
    );
  });
  if (shots.length && !S.assets)
    return showErr(
      `You don't have permission to upload photos. Remove them, or ask ${bossFirst()} to make you an Editor.`,
    );
  $("f-save").disabled = true;
  $("f-save").textContent = shots.length ? "Preparing photos…" : "Sending…";
  try {
    const files = [];
    d.photoLabels = [];
    for (const [f, l] of shots) {
      const ex = readExif(await f.slice(0, 262144).arrayBuffer());
      files.push({
        blob: await stampPhoto(f, {
          site: where + " – van accident",
          takenAt: exifDate(ex.date) || f.lastModified || Date.now(),
          lat: ex.lat ?? (g ? g.lat : null),
          lon: ex.lon ?? (g ? g.lon : null),
          name: d.name,
        }),
        name: "van-accident.jpg",
        field: "photos",
      });
      d.photoLabels.push(l);
    }
    const r = await submitJob({ coll: "signoffs", docId: "inc-" + newId(), data: d, files });
    closeForm();
    toast(
      r === "queued"
        ? "Report kept on this phone. It sends as soon as you have signal."
        : `Report sent to ${bossFirst()}`,
    );
    render();
  } catch (e) {
    showErr(
      e && e.message === "decode"
        ? 'A photo couldn\'t be opened. Set the camera to JPG ("Most Compatible" on iPhone).'
        : "Couldn't send. Check your connection.",
    );
    $("f-save").disabled = false;
    $("f-save").textContent = "Send report";
  }
}
/* the report's lines, for viewing and the PDF (safety/accidents.js) */
function vacRows(x) {
  const a = x.vac || {},
    t = a.them || {};
  const lab = (L, k) => (L.find((y) => y[0] === k) || [, ""])[1];
  return [
    ["Type", "🚐 Van or road accident" + (a.how ? " – " + lab(VAC_HOW, a.how) : "")],
    ["When", shortDay(x.date) + " " + (x.time || "")],
    [
      "Where",
      x.site + (x.lat != null ? " (" + (+x.lat).toFixed(5) + ", " + (+x.lon).toFixed(5) + ")" : ""),
    ],
    ["Reported by", x.name || nameOf(x.who)],
    [
      "Our van",
      [a.van && a.van.name, a.van && a.van.reg, a.van && a.van.make].filter(Boolean).join(" · "),
    ],
    ["What happened", x.what],
    ["Weather", { dry: "Dry", wet: "Wet", ice: "Ice or snow", fog: "Fog" }[a.weather] || ""],
    [
      "Light",
      { day: "Daylight", dusk: "Dusk", dark: "Dark, street lights", darkno: "Dark, no lights" }[
        a.light
      ] || "",
    ],
    ["Speed", a.speed ? a.speed + " mph" : ""],
    [
      "Anyone hurt",
      a.hurt === "yes"
        ? "Yes" + (a.injuries ? ": " + a.injuries : "")
        : a.hurt === "no"
          ? "No"
          : "",
    ],
    ["Damage to our van", a.ourDamage],
    ["Damage to theirs", a.theirDamage],
    ["Other driver", t.name],
    ["Their phone", t.phone],
    ["Their address", t.address],
    ["Their vehicle", [t.reg, t.make].filter(Boolean).join(" · ")],
    ["Their insurer", [t.insurer, t.policy ? "policy " + t.policy : ""].filter(Boolean).join(", ")],
    ["Vehicle owner", t.owner],
    ["Passengers", a.passengers],
    [
      "Their dash cam",
      { yes: "Yes – asked them to keep the footage", no: "No", dk: "Don't know" }[a.theirDashcam] ||
        "",
    ],
    ...((a.wits || []).length
      ? a.wits.map((w, i) => [
          a.wits.length > 1 ? "Witness " + (i + 1) : "Witness",
          [w.name, w.phone, w.address, w.saw ? "Saw: " + w.saw : ""].filter(Boolean).join(" · "),
        ])
      : [["Witnesses", x.witnesses]]),
    [
      "Police",
      a.police === "yes"
        ? ["Came", a.officer, a.policeRef ? "ref " + a.policeRef : ""].filter(Boolean).join(" · ")
        : a.police === "no"
          ? "Didn't come"
          : "",
    ],
    ["Sent", stamp(x.created)],
  ];
}
