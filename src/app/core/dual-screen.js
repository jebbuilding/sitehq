/* ================= DUAL SCREEN: a second, whole copy of SiteHQ beside the first, to see two things at once ================= */
import { $ } from "./helpers.js";
import { S } from "./state.js";
import { acOffice } from "../people/access.js";
import { SBS, SBS_APP, sbsClose, sbsOpen } from "../sales/side-by-side.js";
export { dualBtnShow, dualFrame, dualOk, initDualScreen };
/* James (Dec 2026): "can you do dual screens for for everything incase i need to see 2 things at once". ◧ Two screens
   (top of the page, owner) opens the side panel with a second SiteHQ in it: the same data, live, with every page –
   a job's plans on one side and the costing sheet on the other, the planner beside the diary, and so on. Each side
   is worked on its own. The copy is this page as it was when it started (taken before anything was drawn), with its
   own scripts only, using this page's platform (window.claude) – so it signs in as the same person and saves to the
   same place. The copy doesn't track the phone's back button (only the main screen does) and has no ◧ of its own. */
let DUAL_HTML = "";
function initDualScreen() {
  if (window.__dualCopy) {
    document.documentElement.classList.add("dual-copy");
    return;
  }
  try {
    const root = document.documentElement.cloneNode(true);
    root.querySelectorAll("script").forEach((s) => {
      if (!/initTabsWeek\(\);/.test(s.textContent || "")) s.remove();
    });
    DUAL_HTML = "<!doctype html>\n" + root.outerHTML;
  } catch (e) {
    DUAL_HTML = "";
  }
}
function dualOk() {
  return !!DUAL_HTML && !window.__dualCopy;
}
/* the second screen's frame: made once, then kept (so it stays where he left it while the panel shows an enquiry) */
let DUAL_FRAME = null;
function dualFrame() {
  if (DUAL_FRAME) return DUAL_FRAME;
  const f = document.createElement("iframe");
  f.className = "dual-frame";
  f.title = "Second screen";
  window.__dualClaude = window.claude;
  const boot =
    "<script>window.__dualCopy=1;try{window.claude=parent.__dualClaude}catch(e){}<" + "/script>";
  f.srcdoc = DUAL_HTML.replace(/<head[^>]*>/i, (h) => h + boot);
  DUAL_FRAME = f;
  return f;
}
/* the ◧ Two screens button by the name at the top (owner, not in the copy) */
/* only James and his managers – not an accounts person, and never the trades (James: "2 screens is only for me
   and managers"); the trades' app never calls this */
function dualBtnShow() {
  if (!dualOk()) return;
  const role = (acOffice().people || {})[S.me];
  if (role && role !== "manager") {
    const x = $("dual-btn");
    if (x) x.remove();
    return;
  }
  let b = $("dual-btn");
  if (!b) {
    const top = document.querySelector("header.top");
    if (!top) return;
    b = document.createElement("button");
    b.type = "button";
    b.id = "dual-btn";
    b.className = "pillbtn dual-btn";
    b.textContent = "◧ Two screens";
    top.appendChild(b);
  }
  b.onclick = () => (SBS.on && SBS.sel === SBS_APP ? sbsClose() : sbsOpen(SBS_APP));
}
