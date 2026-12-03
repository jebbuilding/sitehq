/* ================= ENQUIRY HEAT: hot / warm / cold on an enquiry, which sets when to chase it ================= */
import { $, addDays, esc, iso } from "../core/helpers.js";
export { EHT };
/* James (Dec 2026): one tap when you take an enquiry – 🔥 Hot (chase in 2 days), 🌤 Warm (a week), ❄️ Cold (a month).
   It fills in "Follow up on", so the enquiry shows under Follow up due and in the diary on that day. Saved on the
   client as heat: "hot" | "warm" | "cold"; the address book shows it next to their name. */
const EHT = (() => {
  const H = [
    ["hot", "🔥 Hot", 2, "keen – chase in 2 days"],
    ["warm", "🌤 Warm", 7, "chase in a week"],
    ["cold", "❄️ Cold", 30, "just looking – chase in a month"],
  ];
  const formHtml = (c) => `<div class="flabel" style="margin-top:4px">How keen are they?</div>
    <div class="eht" role="group" aria-label="How keen are they">${H.map(([k, l, , w]) => `<button type="button" class="eht-b eht-${k}" data-k="${k}" aria-pressed="${(c && c.heat) === k}"><b>${l}</b><small>${esc(w)}</small></button>`).join("")}</div>`;
  function wire() {
    document.querySelectorAll(".eht-b").forEach(
      (b) =>
        (b.onclick = () => {
          const on = b.getAttribute("aria-pressed") !== "true";
          document
            .querySelectorAll(".eht-b")
            .forEach((x) => x.setAttribute("aria-pressed", "false"));
          b.setAttribute("aria-pressed", String(on));
          const h = H.find((x) => x[0] === b.dataset.k);
          if (on && h && $("cf-follow")) $("cf-follow").value = iso(addDays(new Date(), h[2]));
        }),
    );
  }
  const read = () => {
    const b = document.querySelector(".eht-b[aria-pressed=true]");
    return b ? b.dataset.k : "";
  };
  /* a small tag for lists */
  const tag = (c) => {
    const h =
      c && !["done", "lost", "won", "onsite"].includes(c.stage) && H.find((x) => x[0] === c.heat);
    return h ? ` <span class="tag eht-t eht-${h[0]}">${h[1]}</span>` : "";
  };
  return { formHtml, wire, read, tag };
})();
