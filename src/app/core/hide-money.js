/* ================= HIDE MONEY: one button at the top hides every £ amount on the screen, to show a client things ================= */
import { $, store, toast } from "./helpers.js";
import { S, ownerMode } from "./state.js";
import { render } from "./tabs-week.js";
import { acOffice } from "../people/access.js";
export { hmBtnShow, hmOn };
/* James, Dec 2026: "allow on the screen for me and managers a hide button for all money so we can show clients stuff
   from our side but no money is seen". 🙈 Hide at the top (James and his managers – not an accounts person, and
   never the trades): every £ amount on the screen goes until 👁 Show (James, Dec 2026: "just have hide and remove
   everything, writing boxes disappear": the button just says Hide, figures are taken out rather than shown as
   £ ••••, and the boxes for money – a rate, price, cost – go too), the Money on this job box goes, and "How this
   job is going" leaves out its money. Only what's on the screen changes: nothing saved, no PDF, print or email is
   touched. Remembered on this device. */
const HM_RX = /[-−]?£\s?[-−]?\d[\d,]*(?:\.\d+)?\s?(?:k|m)?(?![a-z])/gi;
/* a box for money: its label, placeholder or the column heading above it has a £ in it, or says rate, price, cost… */
const HM_FIELD =
  /£|\b(rates?|prices?|costs?|wages?|salary|amounts?|pay|paid|charged?|fees?|budget|gross|net|vat)\b/i;
let hmFlag = null;
const hmOrig = new Map();
const hmGone = new Set();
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
function hmHide(el) {
  if (!el || hmGone.has(el) || el.id === "hm-btn") return;
  hmGone.add(el);
  el.classList.add("hm-x");
}
/* a £ figure is taken out; a bit that was only the figure goes altogether */
function hmMaskNode(t) {
  const p = t.parentNode;
  if (!p || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.nodeName) || p.isContentEditable) return;
  const v = t.nodeValue;
  if (!v || v.indexOf("£") < 0) return;
  const m = v
    .replace(HM_RX, "")
    .replace(/\s*[·:=]\s*$/, "")
    .replace(/[ \t]{2,}/g, " ");
  if (m === v) return;
  if (!hmOrig.has(t)) hmOrig.set(t, v);
  t.nodeValue = m;
  if (
    !m.trim() &&
    p.nodeType === 1 &&
    !p.textContent.trim() &&
    !p.querySelector("input,select,img,button") &&
    !/^(TD|TH|BODY|MAIN|OPTION)$/.test(p.nodeName)
  )
    hmHide(p);
}
function hmIsMoneyField(el) {
  if (el.id === "hm-btn" || el.closest("#hm-btn")) return false;
  if (
    el.type &&
    /^(hidden|checkbox|radio|date|time|month|week|file|button|submit|search|email|tel|url|color|range)$/.test(
      el.type,
    )
  )
    return false;
  const lab =
    el.closest("label") ||
    (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]'));
  const txt = [
    lab ? lab.textContent : "",
    el.getAttribute("aria-label") || "",
    el.getAttribute("placeholder") || "",
  ];
  const td = el.closest("td");
  const tb = td && td.closest("table");
  const th = tb && tb.tHead && tb.tHead.rows[0] && tb.tHead.rows[0].cells[td.cellIndex];
  if (th) txt.push(th.textContent);
  return HM_FIELD.test(txt.join(" "));
}
function hmFieldsIn(root) {
  if (!root || root.nodeType !== 1) return;
  const L = root.matches("input,select") ? [root] : root.querySelectorAll("input,select");
  L.forEach((el) => {
    if (!hmIsMoneyField(el)) return;
    const lab = el.closest("label");
    hmHide(
      lab && !lab.closest("td") && lab.querySelectorAll("input,select").length === 1 ? lab : el,
    );
  });
}
function hmMaskIn(root) {
  if (!root) return;
  if (root.nodeType === 3) return hmMaskNode(root);
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const L = [];
  while (w.nextNode()) L.push(w.currentNode);
  L.forEach(hmMaskNode);
  hmFieldsIn(root);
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
      if (t.isConnected) t.nodeValue = v;
    });
    hmOrig.clear();
    hmGone.forEach((el) => el.classList.remove("hm-x"));
    hmGone.clear();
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
  b.textContent = on ? "👁 Show" : "🙈 Hide";
  b.setAttribute("aria-label", on ? "Show the money" : "Hide the money");
  b.setAttribute("aria-pressed", on ? "true" : "false");
  if (on !== document.body.classList.contains("hm-on")) hmApply();
}
