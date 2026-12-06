/* ================= PHOTO PLAN: put up a site's plan, tap where you are, take the photo and say what it is ================= */
import { bossFirst } from "../core/company-names.js";
import { $, esc, stamp, toast } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { blobUrl, uploadErr, uploadFile } from "../files/files.js";
import { loadPdfJs, openFile } from "../files/in-app-files.js";
import { allTeam, nameOf } from "../owner/owner.js";
import { openPhoto } from "../photos/photos.js";
import { shrinkImage } from "../safety/training.js";
import { siteLabel } from "./job-details.js";
import { same } from "./project-pages.js";
import { loadSitePhotos, sitePhotosFor } from "./trade-sites.js";
export { PPL };
/* James, Dec 2026: "In site an area maybe that I upload the plan of the works/property and you choose a position on it
   that you then take a picture of, so you know where it was taken and for what reason, like pipe run or cables".
   📍 Photo plan on each site (James's site page and the trades' site page). James puts up the plan (a picture or a
   PDF – its first page is used) – kept on the site record as pinPlan. Anyone on the site taps the spot on the plan,
   then takes the photo as usual and says what it is (pipe run, cables, drain…). The photo is kept with the rest of
   the site's photos, with pin {x, y} (0–1 across and down the plan), and shows as a numbered pin; tap a pin or its
   line in the list to see the photo. */
const PPL = (() => {
  let cur = null; /* { site, zoom } while the plan is open */
  function rec(site) {
    return (S.sites || []).find((x) => same(x.name, site)) || null;
  }
  /* every photo on this site with a spot on the plan, oldest first so the numbers stay put */
  function pins(site) {
    const seen = new Set(),
      out = [];
    const add = (p, who) => {
      if (!p || !p.pin || !p.assetId || seen.has(p.assetId) || !same(p.site, site)) return;
      seen.add(p.assetId);
      out.push(Object.assign({}, p, { who: p.who || who }));
    };
    if (ownerMode()) allTeam("photos").forEach((p) => add(p, p.who));
    (S.mine.photos || []).forEach((p) => add(p, S.me));
    (sitePhotosFor(site) || []).forEach((p) => add(p, p.who));
    return out.sort((a, b) => (a.takenAt || 0) - (b.takenAt || 0));
  }
  function html(site) {
    const r = rec(site) || {},
      L = pins(site),
      z = cur.zoom || 1;
    const own = ownerMode();
    const up = own
      ? `<label class="btn ${r.pinPlan ? "" : "primary"} pplan-up">📄 ${r.pinPlan ? "Change the plan" : "Put up the plan"}<input type="file" accept="image/*,application/pdf,.pdf" id="pplan-file"></label>`
      : "";
    return `<h3 id="pplan-head" style="font-family:var(--f-display);margin:0 0 4px">📍 Photo plan · ${esc(siteLabel(site))}</h3>
      ${
        r.pinPlan
          ? `<div class="who">Tap the spot on the plan where you are, then take the photo and say what it is – pipe run, cables, drain…</div>
      <div class="actions pplan-bar"><button type="button" class="pillbtn" id="pplan-zout" aria-label="Zoom out" ${z <= 1 ? "disabled" : ""}>➖</button><button type="button" class="pillbtn" id="pplan-zin" aria-label="Zoom in" ${z >= 4 ? "disabled" : ""}>➕</button>${up}</div>
      <div class="pplan-wrap"><div class="pplan-plan" id="pplan-plan" style="width:${z * 100}%"><img src="${blobUrl(r.pinPlan)}" alt="Plan of ${esc(siteLabel(site))}" draggable="false">${L.map(
        (p, i) =>
          `<button type="button" class="pplan-pin" data-i="${i}" style="left:${(p.pin.x * 100).toFixed(2)}%;top:${(p.pin.y * 100).toFixed(2)}%" aria-label="Photo ${i + 1}: ${esc(p.caption || "photo")}">${i + 1}</button>`,
      ).join("")}</div></div>
      ${
        L.length
          ? `<div class="flabel" style="margin-top:12px">Photos on the plan (${L.length})</div>${L.map(
              (p, i) =>
                `<button type="button" class="pplan-row" data-i="${i}"><span class="pplan-n">${i + 1}</span><img src="${blobUrl(p.assetId)}" alt="" loading="lazy"><span><b>${esc(p.caption || "Photo")}</b><br><span class="who">${esc(p.who === S.me ? "You" : nameOf(p.who))} · ${esc(stamp(p.takenAt))}</span></span></button>`,
            ).join("")}`
          : '<div class="nothing">No photos on the plan yet.</div>'
      }`
          : `<div class="empty"><strong>No plan put up yet</strong>${own ? "Put up a plan of the works or the property – a picture or a PDF. Then anyone on the site can tap where they are on it and take a photo." : esc(bossFirst()) + " hasn't put a plan up for this site yet."}</div>${up ? `<div class="actions">${up}</div>` : ""}`
      }`;
  }
  function draw() {
    if (!cur || $("viewer").hidden || !$("pplan-head")) return;
    const sc = document.querySelector(".pplan-wrap"),
      sx = sc ? sc.scrollLeft : 0,
      sy = $("viewer").scrollTop;
    $("viewer-body").innerHTML = html(cur.site);
    wire();
    const sc2 = document.querySelector(".pplan-wrap");
    if (sc2) sc2.scrollLeft = sx;
    $("viewer").scrollTop = sy;
  }
  function open(site) {
    cur = { site, zoom: 1 };
    openViewer(html(site));
    wire();
    if (!ownerMode()) loadSitePhotos();
  }
  function refresh() {
    draw();
  }
  function wire() {
    const site = cur.site;
    const L = pins(site);
    const zoom = (d) => {
      cur.zoom = Math.max(1, Math.min(4, (cur.zoom || 1) + d));
      draw();
    };
    if ($("pplan-zin")) $("pplan-zin").onclick = () => zoom(1);
    if ($("pplan-zout")) $("pplan-zout").onclick = () => zoom(-1);
    $("viewer-body")
      .querySelectorAll(".pplan-pin,.pplan-row")
      .forEach(
        (b) =>
          (b.onclick = (e) => {
            e.stopPropagation();
            const p = L[+b.dataset.i];
            if (p) show(p, +b.dataset.i);
          }),
      );
    const plan = $("pplan-plan");
    if (plan)
      plan.onclick = (e) => {
        if (e.target.closest(".pplan-pin")) return;
        const bx = plan.getBoundingClientRect();
        const x = (e.clientX - bx.left) / bx.width,
          y = (e.clientY - bx.top) / bx.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) return;
        plan.querySelectorAll(".pplan-new").forEach((m) => m.remove());
        plan.insertAdjacentHTML(
          "beforeend",
          `<span class="pplan-pin pplan-new" style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%" aria-hidden="true">📷</span>`,
        );
        openPhoto({ site, pin: { x: +x.toFixed(4), y: +y.toFixed(4) } });
      };
    const fi = $("pplan-file");
    if (fi) fi.onchange = () => putPlan(site, fi);
  }
  function show(p, i) {
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox pplan-box" role="dialog" aria-label="Photo ${i + 1}">
      <b>${i + 1}. ${esc(p.caption || "Photo")}</b>
      <div class="who">${esc(p.who === S.me ? "You" : nameOf(p.who))} · ${esc(stamp(p.takenAt))}${p.category ? " · " + esc(p.category) : ""}</div>
      <img class="pplan-big" src="${blobUrl(p.assetId)}" alt="${esc(p.caption || "Site photo")}">
      <div class="dimbtns"><button type="button" class="btn pplan-full">🔍 Full size</button><button type="button" class="btn primary pplan-x">Close</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector(".pplan-x").onclick = () => d.remove();
    d.querySelector(".pplan-full").onclick = () => {
      d.remove();
      openFile(p.assetId, (p.caption || "Site photo") + ".jpg", "image/jpeg");
    };
    d.onclick = (e) => {
      if (e.target === d) d.remove();
    };
  }
  /* James: a picture, or the first page of a PDF made into one */
  async function putPlan(site, fi) {
    const f = fi.files && fi.files[0];
    fi.value = "";
    if (!f) return;
    const r = rec(site);
    if (!r) return toast("Add this site in Setup first");
    if (!S.assets) return toast(uploadErr({ code: "not_granted" }));
    toast("Putting up the plan…");
    try {
      let b = f;
      if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name || "")) {
        await loadPdfJs();
        const pdf = await window.pdfjsLib.getDocument({
          data: new Uint8Array(await f.arrayBuffer()),
        }).promise;
        const pg = await pdf.getPage(1);
        const v0 = pg.getViewport({ scale: 1 });
        const vp = pg.getViewport({ scale: 2400 / Math.max(v0.width, v0.height) });
        const cv = document.createElement("canvas");
        cv.width = Math.round(vp.width);
        cv.height = Math.round(vp.height);
        const g = cv.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, cv.width, cv.height);
        await pg.render({ canvasContext: g, viewport: vp }).promise;
        b = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.9));
      } else {
        try {
          b = await shrinkImage(f, 2400);
        } catch (x) {}
      }
      const a = await uploadFile(b, "Plan - " + site + ".jpg");
      await S.db.doc("sites/" + r.id).update({ pinPlan: a.id });
      r.pinPlan = a.id;
      draw();
      toast("Plan put up");
    } catch (x) {
      toast(x && x.code ? uploadErr(x) : "Couldn't open that file");
    }
  }
  return { open, refresh };
})();
