/* ================= VIEWER ================= */
import { $ } from "./helpers.js";
import { S } from "./state.js";
import { enhanceAddrs } from "../sites/maps-pins.js";
export { closeViewer, initViewer, openViewer, setViewerBackTo };
function openViewer(html) {
  S.openJob = null;
  $("viewer-body").innerHTML = html;
  $("viewer").hidden = false;
  try {
    enhanceAddrs($("viewer-body"));
  } catch (e) {}
}
/* where closing this page goes back to (see setSheetBackTo in core/sheet.js). Used once, then cleared */
let viewerBackTo = null;
function setViewerBackTo(fn) {
  viewerBackTo = fn || null;
}
function closeViewer() {
  S.openJob = null;
  $("viewer").style.zIndex = "";
  $("viewer").hidden = true;
  $("viewer-body").innerHTML = "";
  const r = viewerBackTo;
  viewerBackTo = null;
  if (r) setTimeout(r, 150);
}

/* Runs once when the app starts, called from core/boot.js. Nothing else in this file runs at load. */
function initViewer() {
  $("viewer-close").onclick = closeViewer;
}
