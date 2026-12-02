/* ================= ACCIDENT BOOK: every accident, near miss and van accident report, for James and managers ================= */
import { $ } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { allTeam } from "../owner/owner.js";
import { incidentsBlock, wireIncidents } from "./accidents.js";
export { accBookView };
/* James (Dec 2026): "it needs somewhere to be stored on the app maybe a new tab that only me and managers see". The
   reports themselves stay where they are (sheets/{uid}/signoffs, type "incident"); this tab lists all of them, newest
   first, with the van accidents on their own, and each one opens with Download and Print. Trades never see the owner
   tabs; on our own hosting it is in Setup › People & access as an office area, ticked for managers. */
const ACB_SEGS = [
  ["all", "All", null],
  ["van", "🚐 Van and road", (x) => x.kind === "vehicle"],
  ["hurt", "🩹 Someone hurt", (x) => x.kind === "injury"],
  ["near", "⚠️ Near misses", (x) => x.kind === "nearmiss"],
  ["other", "🏚️ Damage and dangerous", (x) => x.kind === "damage" || x.kind === "dangerous"],
];
function accBookView() {
  const seg = ACB_SEGS.find((s) => s[0] === S.f.acb) || ACB_SEGS[0];
  const all = allTeam("signoffs").filter((x) => x.type === "incident");
  const n = (f) => all.filter((x) => !f || f(x)).length;
  $("main").innerHTML =
    `<div class="notice acb-note">🚑 Every accident, near miss and van accident your team reports is kept here. Tap one to read it, add your notes, and download, save or print it.</div>
    <div class="seg acb-seg" role="tablist">${ACB_SEGS.map(([k, l, f]) => `<button type="button" data-k="${k}" aria-pressed="${k === seg[0]}">${l} (${n(f)})</button>`).join("")}</div>
    ${incidentsBlock(true, { all: true, kind: seg[2] })}`;
  $("main")
    .querySelectorAll(".acb-seg button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          S.f.acb = b.dataset.k;
          render();
        }),
    );
  wireIncidents(true);
}
