/* ================= ENQUIRY STEPS: the steps along the top of an enquiry, and what's still to get ================= */
import { $ } from "../core/helpers.js";
export { EST };
/* James (Dec 2026): "how the form works – do the 2 bullet points also". The enquiry is one long form, so along the top
   (it stays there as you scroll) are its steps – 👤 Who · 📍 Where · 📝 The job · 🏠 The house · 📅 Visit – each
   ticked ✓ once it has what it needs; a tap jumps to it. Under them, "Still to get:" lists what's missing (phone or
   email, the address, what they want, budget, when, who owns it, the house, the visit), so nothing is forgotten on the
   phone. Nothing here is required – the enquiry saves with gaps, as before. */
const EST = (() => {
  let hooked = false;
  const val = (id) => {
    const el = $(id);
    return el ? String(el.value || "").trim() : "";
  };
  const nm = () => {
    const m = $("cf-main");
    return m
      ? String((m.querySelector(".cfm-f") || {}).value || "").trim() ||
          String((m.querySelector(".cfm-l") || {}).value || "").trim()
      : "";
  };
  /* [step, label, needs: [[words, test]]] */
  const STEPS = [
    [
      "who",
      "👤 Who",
      [
        ["their name", () => !!nm() || (!!$("cf-consec") && $("cf-consec").hidden)],
        [
          "a phone or email",
          () => !!(val("cf-phone") || val("cf-email")) || ($("cf-consec") && $("cf-consec").hidden),
        ],
      ],
    ],
    [
      "where",
      "📍 Where",
      [
        [
          "the address",
          () =>
            !!(val("cf-astreet") || val("cf-ano") || val("cf-addr")) ||
            ($("cf-consec") && $("cf-consec").hidden),
        ],
        ["the postcode", () => !!val("cf-pc") || ($("cf-consec") && $("cf-consec").hidden)],
      ],
    ],
    [
      "job",
      "📝 The job",
      [
        ["what they want done", () => !!val("cf-desc")],
        ["the type of work", () => !!val("cf-work")],
        ["the budget", () => !!val("cf-budget")],
        ["when they want it", () => !!val("cf-time")],
      ],
    ],
    [
      "house",
      "🏠 The house",
      [
        ["who owns it", () => !!val("ehs-own")],
        ["the type of house", () => !!val("ehs-type")],
        ["when it was built", () => !!val("ehs-built")],
      ],
    ],
    ["visit", "📅 Visit", [["the visit date", () => !!val("cf-vd") || !$("cf-vd")]]],
  ];
  const html = () =>
    `<div class="ces" id="ces"><div class="ces-steps" role="group" aria-label="Steps">${STEPS.map(([k, l]) => `<button type="button" class="ces-b" data-k="${k}">${l}<span class="ces-ok" aria-hidden="true"></span></button>`).join("")}</div><div class="ces-miss who" id="ces-miss" aria-live="polite"></div></div>`;
  /* where each step is on the form */
  const target = (k) =>
    ({
      who: $("cf-consec") && !$("cf-consec").hidden ? $("cf-main") : $("cf-showcon"),
      where: $("cf-where") || $("cf-pc"),
      job: $("cf-desc"),
      house: $("ehs"),
      visit: $("cf-vhead"),
    })[k];
  function upd() {
    if (!$("ces")) return;
    const miss = [];
    STEPS.forEach(([k, , needs]) => {
      const m = needs.filter(([, t]) => !t()).map(([w]) => w);
      miss.push(...m);
      const b = document.querySelector(`.ces-b[data-k="${k}"]`);
      if (b) {
        b.classList.toggle("done", !m.length);
        b.querySelector(".ces-ok").textContent = m.length ? "" : " ✓";
      }
    });
    $("ces-miss").textContent = miss.length
      ? "Still to get: " + miss.join(", ")
      : "✓ Everything's in";
  }
  function wire() {
    if (!$("ces")) return;
    document.querySelectorAll(".ces-b").forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.k;
          if (
            (k === "who" || k === "where") &&
            $("cf-consec") &&
            $("cf-consec").hidden &&
            $("cf-showcon")
          )
            $("cf-showcon").click();
          const t = target(k);
          if (!t) return;
          t.scrollIntoView({ block: "start", behavior: "smooth" });
          const f = t.matches("input,select,textarea")
            ? t
            : t.querySelector("input,select,textarea");
          if (f) setTimeout(() => f.focus({ preventScroll: true }), 300);
        }),
    );
    if (!hooked) {
      hooked = true;
      const sh = $("sheet");
      sh.addEventListener("input", upd);
      sh.addEventListener("change", upd);
      sh.addEventListener("click", () => setTimeout(upd, 50));
    }
    upd();
  }
  return { html, wire, upd };
})();
