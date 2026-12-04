/* ================= BUSINESS TYPE: limited company or sole trader, chosen in Setup ================= */
import { $, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { acSaveCfg } from "../sales/acct-data.js";
export { BIZT };
/* James, Dec 2026: "in tax you have limited company or sole trader. this should be in setup". Saved as bizType
   ("ltd" / "sole") on the accounts record (todos/acct), which Accounts › 💰 Tax works the tax out from. */
const BIZT = (() => {
  const NAMES = { ltd: "Limited company", sole: "Sole trader" };
  const label = (t) => NAMES[t] || "";
  const cardHtml = () => {
    const t = (S.acct || {}).bizType || "";
    return `<div class="card" id="bzt-card"><div class="cardbody" style="border:0"><b>🏢 How the business is set up</b>
      <div class="seg" id="bzt-seg">${Object.entries(NAMES)
        .map(
          ([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${t === k}">${l}</button>`,
        )
        .join("")}</div>
      <div class="who">Used to work out your tax (Accounts › 💰 Tax) – corporation tax for a limited company, income tax and National Insurance for a sole trader.</div></div></div>`;
  };
  const wire = () => {
    if (!$("bzt-seg")) return;
    $("bzt-seg")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = async () => {
            try {
              await acSaveCfg({ bizType: b.dataset.v });
              toast("Saved: " + label(b.dataset.v));
              render();
            } catch (e) {
              toast("Couldn't save");
            }
          }),
      );
  };
  /* from another page (the Tax page): straight to the card in Setup */
  const goSetup = () => {
    S.otab = "setup";
    S.f.stab = "setup";
    render();
    const c = $("bzt-card");
    if (c) c.scrollIntoView({ block: "center" });
  };
  return { label, cardHtml, wire, goSetup };
})();
