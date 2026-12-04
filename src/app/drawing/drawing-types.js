/* ================= DRAWING TYPES: what kind of drawing it is, and James's own drawings on each site's Plans & drawings ================= */
import { esc, stamp } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { drawOpen, myDrawings } from "./drawings-tab.js";
import { wtdEdgeFix, wtdEdit } from "./worktop-designer.js";
import { blobUrl } from "../files/files.js";
import { same } from "../sites/project-pages.js";
export { DWTYPE };
/* James (Dec 2026): "drawings that are created and put to a job should be saved as a drawing/plan. also option for type
   of drawing it is a i need kitchen and worktop drawings". A drawing (✏️ Drawings) has a type (dtype) – floor plan,
   kitchen, worktop and so on – picked on its page. Once it's put to a job (its Site), it shows on that site's
   📐 Plans & drawings under "✏️ Your drawings for this job", grouped by type – only James sees it there (he chose
   that) until he shares it with 👁 Who can see, which files it in Plans › Drawings › <type> for the trades. The
   worktop designs for the site (🪨 Worktop designer) show in the same list as worktop drawings. Nothing is copied: the
   drawings stay in James's own records (sheets/{uid}/photos, todos/wtd-*), so the trades can't read them. */
const DWTYPE = (() => {
  const LIST = [
    ["plan", "📐 Floor plan"],
    ["elev", "🏠 Elevation"],
    ["section", "✂️ Section"],
    ["site", "🗺️ Site plan"],
    ["kitchen", "🍳 Kitchen"],
    ["worktop", "🪨 Worktop"],
    ["bath", "🛁 Bathroom"],
    ["elec", "⚡ Electrical"],
    ["plumb", "🔧 Plumbing / heating"],
    ["joinery", "🪚 Joinery"],
    ["scaffold", "🏗️ Scaffold"],
    ["detail", "🔍 Detail"],
    ["other", "📄 Other"],
  ];
  const label = (k) => (LIST.find((t) => t[0] === k) || [])[1] || "";
  /* the words without the emoji, for folder names */
  const word = (k) => label(k).replace(/^\S+\s/, "");
  const folder = (k) => (k && label(k) ? "Drawings/" + word(k) : "Drawings");
  const selectHtml = (id, cur) =>
    `<label for="${id}">Type of drawing<select id="${id}"><option value="">Not set</option>${LIST.map(([k, l]) => `<option value="${k}" ${cur === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  /* James's drawings and worktop designs put to this site, not yet shared with the trades */
  function forSite(site) {
    const dws = myDrawings().filter((p) => p.site && same(p.site, site) && !p.siteDoc);
    const wts = (S.worktops || []).filter((t) => t.site && same(t.site, site));
    return { dws, wts };
  }
  function siteHtml(site) {
    if (!ownerMode()) return "";
    const { dws, wts } = forSite(site);
    if (!dws.length && !wts.length) return "";
    const groups = LIST.map(([k, l]) => [
      l,
      dws
        .filter((p) => (p.dtype || "other") === k || (k === "other" && !label(p.dtype)))
        .map(
          (p) =>
            `<button type="button" class="drawtile dwt-d" data-id="${esc(p.id)}"><img src="${blobUrl(p.assetId)}" alt="" loading="lazy"><span class="dtt"><b>${esc(p.title || "Drawing")}</b><span class="who">${esc(stamp(p.editedAt || p.created))}</span></span></button>`,
        )
        .concat(
          k === "worktop"
            ? wts.map(
                (t) =>
                  `<button type="button" class="drawtile dwt-w" data-id="${esc(t.id)}"><span class="dwt-wi">🪨</span><span class="dtt"><b>${esc(t.name || "Worktops")}</b><span class="who">Worktop designer</span></span></button>`,
              )
            : [],
        ),
    ]).filter((g) => g[1].length);
    return `<section class="card dwt-site"><div class="dwt-head"><b>✏️ Your drawings for this job</b> <span class="tag">🔒 Only you see these</span></div>
      <div class="who">Drawings put to this site in ✏️ Drawings. To let the trades see one, open it and tap 👁 Who can see.</div>
      ${groups.map(([l, tiles]) => `<div class="flabel dwt-g">${esc(l)}</div><div class="drawgrid">${tiles.join("")}</div>`).join("")}</section>`;
  }
  function wireSite(site) {
    if (!ownerMode()) return;
    const { dws, wts } = forSite(site);
    document.querySelectorAll(".dwt-d").forEach((b) => {
      b.onclick = () => {
        const p = dws.find((x) => x.id === b.dataset.id);
        if (p) drawOpen(p);
      };
    });
    document.querySelectorAll(".dwt-w").forEach((b) => {
      b.onclick = () => {
        const t = wts.find((x) => x.id === b.dataset.id);
        if (t) wtdEdit(wtdEdgeFix(JSON.parse(JSON.stringify(t))), false);
      };
    });
  }
  return { LIST, label, folder, selectHtml, siteHtml, wireSite };
})();
