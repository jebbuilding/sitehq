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
   touched. Remembered on this device. And (James, Dec 2026: "remove more than just the money any wording or charts
   anything that someone could make out something to do with money") any bit of wording that talks about money –
   invoice, paid, profit, cost, price, VAT, wages, quote… – goes with the line, button, heading or row it's on, and
   so do charts about money (their label, or the heading above them, says so). */
const HM_RX = /[-−]?£\s?[-−]?\d[\d,]*(?:\.\d+)?\s?(?:k|m)?(?![a-z])/gi;
/* a box for money: its label, placeholder or the column heading above it has a £ in it, or says rate, price, cost… */
const HM_FIELD =
  /£|\b(rates?|prices?|costs?|wages?|salary|amounts?|pay|paid|charged?|fees?|budget|gross|net|vat)\b/i;
/* wording that gives money away: the line, button, heading or table row it's in goes */
const HM_WORDS =
  /£|\b(money|cash|profits?|loss(es)?|invoic\w*|paid|unpaid|pay|payments?|payroll|payslips?|wages?|salar\w*|costs?|costing\w*|prices?|priced|pricing|vat|tax(es)?|cis|bank\w*|balances?|budgets?|spen[dt]\w*|earn\w*|income|expenses?|fees?|charged?|charges|charge-out|refund\w*|deposits?|retentions?|owe[ds]?|owing|debts?|margins?|takings|turnover|sales|accounts|accountants?|accountancy|quotes?|quoted|estimat\w*|mtd|hmrc|financ\w*|loans?|credit|debit|statements?|receipts?|petty|day ?work|cost-plus|valuations?|variations?)\b/i;
/* the nearest thing that can go as a whole */
const HM_BLOCK =
  "tr,li,button,a,label,h1,h2,h3,h4,h5,h6,p,summary,legend,small,.who,.tag,.flabel,.pillbtn,.btn,.nl-go,.nl-sub";
const HM_KEEP = /^(BODY|MAIN|HEADER|NAV|ASIDE|SECTION|FORM|TABLE|TBODY|THEAD|HTML)$/;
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
let hmNew = [];
function hmHide(el) {
  if (!el || hmGone.has(el) || el.id === "hm-btn") return;
  hmGone.add(el);
  el.classList.add("hm-x");
  hmNew.push(el);
}
/* a box left with nothing showing in it goes too (the Money card on Today once its lines have gone) */
function hmEmptyUp() {
  const L = hmNew;
  hmNew = [];
  L.forEach((el) => {
    for (
      let a = el.parentElement;
      a && a.id !== "main" && !HM_KEEP.test(a.nodeName);
      a = a.parentElement
    ) {
      if (hmGone.has(a) || a.closest("#hm-btn")) return;
      if (
        /[\p{L}\p{N}]/u.test(a.innerText) ||
        a.querySelector("input:not(.hm-x),select:not(.hm-x),img,canvas,video")
      )
        return;
      hmGone.add(a);
      a.classList.add("hm-x");
    }
  });
}
/* something already hidden whose words have changed (the page title, a reused button): look again */
function hmRecheck(n) {
  for (let e = n && (n.nodeType === 1 ? n : n.parentElement); e; e = e.parentElement)
    if (hmGone.has(e)) {
      hmGone.delete(e);
      e.classList.remove("hm-x");
      hmMaskIn(e);
      return;
    }
}
function hmBlockOf(p) {
  if (p.closest("#hm-btn,.toast,#toast")) return null;
  const b = p.closest(HM_BLOCK);
  if (
    b &&
    !HM_KEEP.test(b.nodeName) &&
    b.id !== "main" &&
    (b.textContent.length < 400 || /^(TR|BUTTON|H\d)$/.test(b.nodeName))
  )
    return b;
  if (
    !HM_KEEP.test(p.nodeName) &&
    p.id !== "main" &&
    p.textContent.length < 400 &&
    p.children.length < 8
  )
    return p;
  return null;
}
/* wording about money: the line it's on goes; a £ figure on its own is taken out; a bit that was only the figure
   goes altogether */
function hmMaskNode(t) {
  const p = t.parentNode;
  if (!p || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.nodeName) || p.isContentEditable) return;
  const v = t.nodeValue;
  if (!v || !v.trim()) return;
  if (p.nodeName !== "OPTION" && HM_WORDS.test(v.replace(HM_RX, ""))) {
    const b = hmBlockOf(p);
    if (b) return hmHide(b);
  }
  if (v.indexOf("£") < 0) return;
  const m = v
    .replace(HM_RX, "")
    .replace(/\s*[·:=]\s*$/, "")
    .replace(/[ \t]{2,}/g, " ")
    /* what's left of "£x of £y" */
    .replace(/^[\s·:\-–/|,]*(of|for|from|to|and|at|on|was|is|each|a|an|per)?[\s·:\-–/|,]*$/i, "");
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
  /* a pick list whose choices are money headings */
  if (el.nodeName === "SELECT")
    txt.push(
      Array.from(el.options)
        .map((o) => o.textContent)
        .join(" "),
    );
  return HM_FIELD.test(txt.join(" ")) || HM_WORDS.test(txt.join(" "));
}
/* a chart about money: its label says so, or the heading just above it */
const HM_HEAD = "h1,h2,h3,h4,h5,.flabel,legend";
function hmChartsIn(root) {
  const L = root.matches("svg,canvas,[role=img]")
    ? [root]
    : root.querySelectorAll("svg,canvas,[role=img]");
  L.forEach((el) => {
    /* not the little icons on buttons and in the menu */
    if (
      el.nodeName === "svg" &&
      !el.getAttribute("role") &&
      (el.closest("button,a,nav,header,label") || el.getBoundingClientRect().width < 80)
    )
      return;
    if (
      el.closest(".hm-x") ||
      (el.parentNode && el.parentNode.closest && el.parentNode.closest("svg"))
    )
      return;
    const own =
      (el.getAttribute("aria-label") || "") +
      " " +
      ((el.querySelector && el.querySelector("title")) || {}).textContent;
    let money = HM_WORDS.test(own);
    for (let a = el, i = 0; !money && a && i < 3; a = a.parentElement, i++) {
      let s = a.previousElementSibling;
      while (s && !s.matches(HM_HEAD) && !s.querySelector(HM_HEAD)) s = s.previousElementSibling;
      const h = s && (s.matches(HM_HEAD) ? s : s.querySelector(HM_HEAD));
      if (h) {
        money = HM_WORDS.test(h.textContent);
        break;
      }
    }
    if (money) hmHide(el.closest("figure,.chart,.ac-chart") || el);
  });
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
  hmChartsIn(root);
  hmEmptyUp();
}
function hmApply() {
  const on = hmOn();
  document.body.classList.toggle("hm-on", on);
  if (on) {
    hmMaskIn(document.body);
    if (!hmObs) {
      hmObs = new MutationObserver((recs) =>
        recs.forEach((r) => {
          hmRecheck(r.target);
          if (r.type === "characterData") hmMaskNode(r.target);
          else r.addedNodes.forEach(hmMaskIn);
          hmEmptyUp();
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
      toast(hmFlag ? "Hidden – safe to show a client" : "Showing everything again");
    };
  }
  const on = hmOn();
  b.textContent = on ? "👁 Show" : "🙈 Hide";
  b.setAttribute("aria-label", on ? "Show the money" : "Hide the money");
  b.setAttribute("aria-pressed", on ? "true" : "false");
  if (on !== document.body.classList.contains("hm-on")) hmApply();
}
