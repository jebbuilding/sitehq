/* ================= HIDE MONEY: one button at the top hides every £ amount on the screen, to show a client things ================= */
import { $, store, toast } from "./helpers.js";
import { S, ownerMode } from "./state.js";
import { render } from "./tabs-week.js";
import { acOffice } from "../people/access.js";
export { hmBtnShow, hmOn };
/* James, Dec 2026: "allow on the screen for me and managers a hide button for all money so we can show clients stuff
   from our side but no money is seen". 🙈 Hide money at the top (James and his managers – not an accounts person,
   and never the trades): every £ amount on the screen shows as £ •••• until 👁 Show money, the Money on this job box
   goes, and "How this job is going" leaves out its money. Only what's on the screen changes: nothing saved, no PDF,
   print or email is touched. Remembered on this device. */
const HM_RX = /[-−]?£\s?[-−]?\d[\d,]*(?:\.\d+)?\s?(?:k|m)?(?![a-z])/gi;
const HM_MASK = "£ ••••";
let hmFlag = null;
const hmOrig = new Map();
let hmObs = null;
function hmOn() {
  if (hmFlag == null) hmFlag = !!store.get("hideMoney", false);
  return hmFlag && hmAllowed();
}
/* James, or someone he made a Manager */
function hmAllowed() {
  if (!ownerMode() || window.__dualCopy) return false;
  const role = (acOffice().people || {})[S.me];
  return !role || role === "manager";
}
function hmMaskNode(t) {
  const p = t.parentNode;
  if (!p || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.nodeName) || p.isContentEditable) return;
  const v = t.nodeValue;
  if (!v || v.indexOf("£") < 0) return;
  const m = v.replace(HM_RX, HM_MASK);
  if (m === v) return;
  if (!hmOrig.has(t)) hmOrig.set(t, v);
  t.nodeValue = m;
}
function hmMaskIn(root) {
  if (!root) return;
  if (root.nodeType === 3) return hmMaskNode(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const L = [];
  while (w.nextNode()) L.push(w.currentNode);
  L.forEach(hmMaskNode);
}
function hmApply() {
  const on = hmOn();
  document.body.classList.toggle("hm-on", on);
  if (on) {
    hmMaskIn(document.body);
    if (!hmObs) {
      hmObs = new MutationObserver((recs) =>
        recs.forEach((r) => {
          if (r.type === "characterData") hmMaskNode(r.target);
          else r.addedNodes.forEach(hmMaskIn);
        }),
      );
      hmObs.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  } else {
    if (hmObs) hmObs.disconnect();
    hmObs = null;
    hmOrig.forEach((v, t) => {
      if (t.isConnected && t.nodeValue.indexOf(HM_MASK) >= 0) t.nodeValue = v;
    });
    hmOrig.clear();
  }
}
/* the button by ◧ Two screens at the top */
function hmBtnShow() {
  let b = $("hm-btn");
  if (!hmAllowed()) {
    if (b) b.remove();
    return;
  }
  if (!b) {
    const top = document.querySelector("header.top");
    if (!top) return;
    b = document.createElement("button");
    b.type = "button";
    b.id = "hm-btn";
    b.className = "pillbtn hm-btn";
    top.appendChild(b);
    b.onclick = () => {
      hmFlag = !hmOn();
      store.set("hideMoney", hmFlag);
      hmApply();
      render();
      toast(hmFlag ? "Money hidden – safe to show a client" : "Money showing again");
    };
  }
  const on = hmOn();
  b.textContent = on ? "👁 Show money" : "🙈 Hide money";
  b.setAttribute("aria-pressed", on ? "true" : "false");
  if (on !== document.body.classList.contains("hm-on")) hmApply();
}
