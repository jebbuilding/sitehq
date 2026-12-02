/* ================= SIDE BY SIDE: an enquiry's details and plans in a panel beside whatever is open (costing, estimating) ================= */
import { dualFrame, dualOk } from "../core/dual-screen.js";
import { $, esc, store } from "../core/helpers.js";
import { S } from "../core/state.js";
import { blobUrl } from "../files/files.js";
import { getFileBlob, loadPdfJs, openFile } from "../files/in-app-files.js";
import { ejpEnquiries } from "./estimator-page.js";
export { SBS, SBS_APP, sbsBtnHtml, sbsClose, sbsOpen };
/* James (Dec 2026): "i will also need to be able to work on the different part of the app at the same time like
   estimating and looking at the new enquiry information or plans". ◧ Beside opens a panel on the right (on a phone,
   along the bottom) showing an enquiry or client: what they want, their budget, contact details and their plans,
   photos and documents – a plan opens inside the panel (zoom in and out), so the costing sheet, the estimate or the
   estimator stays open next to it. The panel stays put while he moves round the app, until he closes it. */
const SBS = { on: false, sel: "", file: null, zoom: 1, gen: 0, only: "" };
/* the panel's choice that shows a whole second SiteHQ (core/dual-screen.js) */
const SBS_APP = "__app";
function sbsList() {
  try {
    const L = ejpEnquiries();
    /* from the estimator: just the Jobs to cost (stage "visit") */
    return SBS.only ? L.filter((x) => x.st === SBS.only) : L;
  } catch (e) {
    return [];
  }
}
/* open the panel, on an enquiry if given (a client id or an enquiry id), else the last one looked at */
function sbsOpen(id, only) {
  SBS.only = id === SBS_APP ? "" : only || "";
  const L = sbsList();
  const want = id || SBS.sel || store.get("jeb.sbsSel", "");
  const hit = L.find((x) => x.id === want) || L.find((x) => x.clientId === want);
  SBS.sel =
    want === SBS_APP && dualOk() && !SBS.only
      ? SBS_APP
      : hit
        ? hit.id
        : L.length
          ? L[0].id
          : dualOk() && !SBS.only
            ? SBS_APP
            : "";
  store.set("jeb.sbsSel", SBS.sel);
  SBS.file = null;
  SBS.on = true;
  let el = $("sbs");
  if (!el) {
    el = document.createElement("aside");
    el.id = "sbs";
    el.className = "sbs-pane";
    el.setAttribute("aria-label", "Beside");
    el.innerHTML = `<div class="sbs-in" id="sbs-in"></div><div class="sbs-appbox" id="sbs-appbox" hidden></div>`;
    document.body.appendChild(el);
  }
  el.hidden = false;
  document.body.classList.add("sbs-on");
  sbsDraw();
}
function sbsClose() {
  SBS.on = false;
  SBS.gen++;
  const el = $("sbs");
  if (el) {
    el.hidden = true;
  }
  document.body.classList.remove("sbs-on", "sbs-dual");
}
function sbsDraw() {
  const el = $("sbs-in");
  if (!el || !SBS.on) return;
  const L = sbsList();
  const e = L.find((x) => x.id === SBS.sel);
  const app = SBS.sel === SBS_APP;
  const ab = $("sbs-appbox");
  ab.hidden = !app;
  el.classList.toggle("sbs-in-app", app);
  document.body.classList.toggle("sbs-dual", app);
  if (app && !ab.firstChild) ab.appendChild(dualFrame());
  const top = `<div class="sbs-top"><b class="sbs-h">${SBS.only === "visit" ? "📐 Jobs to cost" : "◧ Beside"}</b><select id="sbs-pick" aria-label="What to show beside">${
    dualOk() && !SBS.only
      ? `<option value="${SBS_APP}"${app ? " selected" : ""}>🖥 Second screen – any part of SiteHQ</option>`
      : ""
  }${
    L.length
      ? L.map(
          (x) =>
            `<option value="${esc(x.id)}"${x.id === SBS.sel ? " selected" : ""}>${esc([x.client, x.title].filter(Boolean).join(" – "))}</option>`,
        ).join("")
      : `<option value="">${SBS.only ? "No jobs to cost right now" : "No enquiries or clients yet"}</option>`
  }</select><button type="button" class="iconbtn sbs-x" id="sbs-x" aria-label="Close the side panel">✕</button></div>`;
  if (app) {
    el.innerHTML = top;
    sbsWire();
    return;
  }
  if (SBS.file && e) {
    const f = SBS.file;
    el.innerHTML = `${top}<div class="sbs-fbar"><button type="button" class="btn" id="sbs-back">‹ ${esc(e.client || "Back")}</button><span class="sbs-fn">${esc(f.name)}</span>
      <span class="sbs-zm"><button type="button" class="iconbtn" id="sbs-zo" aria-label="Zoom out">−</button><button type="button" class="iconbtn" id="sbs-zi" aria-label="Zoom in">＋</button><button type="button" class="iconbtn" id="sbs-full" aria-label="Open full screen">⤢</button></span></div>
      <div class="sbs-fbody" id="sbs-fbody"><div class="who">Opening…</div></div>`;
    sbsWire();
    $("sbs-back").onclick = () => {
      SBS.file = null;
      SBS.gen++;
      sbsDraw();
    };
    $("sbs-zo").onclick = () => sbsZoom(1 / 1.25);
    $("sbs-zi").onclick = () => sbsZoom(1.25);
    $("sbs-full").onclick = () => openFile(f.id, f.name, f.type);
    sbsShowFile(f);
    return;
  }
  if (!e) {
    el.innerHTML = `${top}<div class="sbs-body"><div class="who">${SBS.only ? "No jobs to cost right now – a job shows here once it's moved to Job to cost." : "Add an enquiry and it can be kept open here while you cost or estimate it."}</div></div>`;
    sbsWire();
    return;
  }
  const c = (S.clients || []).find((x) => x.id === e.clientId) || {};
  const row = (k, v) =>
    v
      ? `<div class="sbs-kv"><span class="who">${k}</span><span>${esc(String(v))}</span></div>`
      : "";
  const isImg = (f) => /^image\//.test(f.type) || /\.(jpe?g|png|gif|webp|heic)$/i.test(f.name);
  el.innerHTML = `${top}<div class="sbs-body">
    <h3 class="sbs-t">${esc(e.title || "Enquiry")}</h3>
    <div class="who">${esc(e.client || "")}${e.stage ? " · " + esc(String(e.stage)) : ""}</div>
    ${e.summary && e.summary !== e.title ? `<div class="sbs-desc">${esc(e.summary)}</div>` : ""}
    ${row("Address", e.address)}${row("Budget", e.budget)}${row("Phone", c.phone)}${row("Email", c.email)}${row("Heard about us", c.source)}
    ${c.notes ? `<div class="sbs-kv"><span class="who">Notes</span><span class="sbs-desc">${esc(c.notes)}</span></div>` : ""}
    <h4 class="sbs-st">Plans, photos &amp; documents</h4>
    ${
      e.files && e.files.length
        ? `<div class="sbs-files">${e.files
            .map(
              (f, i) =>
                `<button type="button" class="sbs-f" data-i="${i}">${isImg(f) ? `<img src="${esc(blobUrl(f.id))}" alt="">` : `<span class="sbs-ic">${/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) ? "📐" : "📄"}</span>`}<span class="sbs-fl">${esc(f.name)}</span></button>`,
            )
            .join("")}</div>`
        : `<div class="who">No plans or photos on this enquiry yet.</div>`
    }</div>`;
  sbsWire();
  el.querySelectorAll(".sbs-f").forEach(
    (b) =>
      (b.onclick = () => {
        SBS.file = e.files[+b.dataset.i];
        SBS.zoom = 1;
        sbsDraw();
      }),
  );
}
function sbsWire() {
  $("sbs-x").onclick = sbsClose;
  $("sbs-pick").onchange = (ev) => {
    SBS.sel = ev.target.value;
    store.set("jeb.sbsSel", SBS.sel);
    SBS.file = null;
    SBS.gen++;
    sbsDraw();
  };
}
function sbsZoom(by) {
  SBS.zoom = Math.min(6, Math.max(0.5, SBS.zoom * by));
  const b = $("sbs-fbody");
  if (!b) return;
  b.querySelectorAll(".sbs-pg").forEach((x) => (x.style.width = Math.round(SBS.zoom * 100) + "%"));
}
/* a picture shows as it is; a PDF is drawn page by page (pdf.js) so it works the same on an iPad */
async function sbsShowFile(f) {
  const gen = ++SBS.gen;
  const box = () => (gen === SBS.gen ? $("sbs-fbody") : null);
  let blob;
  try {
    blob = await getFileBlob(f.id);
  } catch (e) {
    if (box())
      box().innerHTML = `<div class="who">Couldn't open this file – check your signal and try again.</div>`;
    return;
  }
  if (!box()) return;
  const t = f.type || blob.type || "";
  const w = Math.round(SBS.zoom * 100) + "%";
  if (/^image\//.test(t) || /\.(jpe?g|png|gif|webp)$/i.test(f.name)) {
    box().innerHTML = `<img class="sbs-pg" style="width:${w}" src="${esc(URL.createObjectURL(blob))}" alt="${esc(f.name)}">`;
    return;
  }
  if (!(/pdf$/i.test(t) || /\.pdf$/i.test(f.name))) {
    box().innerHTML = `<div class="who">This kind of file can't be shown here. Tap ⤢ to open it full screen.</div>`;
    return;
  }
  try {
    await loadPdfJs();
    const pdf = await window.pdfjsLib.getDocument({
      data: new Uint8Array(await blob.arrayBuffer()),
    }).promise;
    if (!box()) return;
    box().innerHTML = "";
    const n = Math.min(pdf.numPages, 40);
    for (let i = 1; i <= n; i++) {
      const page = await pdf.getPage(i);
      if (!box()) return;
      const vp1 = page.getViewport({ scale: 1 });
      const px = Math.min(2600, Math.max(900, box().clientWidth * 2));
      const vp = page.getViewport({ scale: px / vp1.width });
      const cv = document.createElement("canvas");
      cv.className = "sbs-pg";
      cv.width = Math.round(vp.width);
      cv.height = Math.round(vp.height);
      cv.style.width = Math.round(SBS.zoom * 100) + "%";
      box().appendChild(cv);
      await page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    }
    if (pdf.numPages > n && box())
      box().insertAdjacentHTML(
        "beforeend",
        `<div class="who">The first ${n} pages – tap ⤢ for the rest.</div>`,
      );
  } catch (e) {
    if (box())
      box().innerHTML = `<div class="who">Couldn't show this PDF here. Tap ⤢ to open it full screen.</div>`;
  }
}
/* the ◧ button the costing sheet, quick costing, estimating and a client's page show */
function sbsBtnHtml(id, label) {
  return `<button type="button" class="btn sbs-open" id="${id}">${label || "◧ Enquiry &amp; plans beside"}</button>`;
}
