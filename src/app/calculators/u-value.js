/* ================= U-VALUE: a wall, roof or floor's heat loss from its layers, against the Building Regulations targets ================= */
import { calcSave, calcState, fmtN, numv } from "./calculator.js";
import { $, esc } from "../core/helpers.js";
export { calcUval };
/* James (Nov 2026): "U value calculator". Calculator › U-value: pick the element (wall, pitched roof, flat roof,
   floor), then its layers from outside to inside – each a material from a list of common UK materials with their
   usual conductivity (λ, W/mK), or your own λ, and its thickness. R = thickness ÷ λ for each layer, plus the inside
   and outside surface resistances (BS EN ISO 6946), U = 1 ÷ total R. Insulation fitted between studs, joists or
   rafters is averaged with the timber by area (simplified: tick "between timbers" and say how much is timber). It
   shows the target for a new or replacement element in an existing home (Approved Document L 2021, Volume 1, Table
   4.2: walls and floors 0.18, roofs 0.15) and the new-build limit (Table 4.1), and if it falls short, how much
   thicker the main insulation layer needs to be. A rough check only: ground floors really depend on the floor's
   shape, and fixings and thermal bridges add a little – Building Control want the insulation maker's calculation. */
const UV_MAT = [
  ["brick", "Brick (outer leaf)", 0.77],
  ["brick-in", "Brick (inner leaf)", 0.56],
  ["block-dense", "Dense concrete block", 1.13],
  ["block-med", "Medium-density block", 0.51],
  ["block-light", "Lightweight block", 0.19],
  ["block-air", "Aircrete block", 0.11],
  ["stone", "Natural stone", 2.3],
  ["render", "Sand and cement render", 1.0],
  ["screed", "Sand and cement screed", 1.15],
  ["concrete", "Concrete slab", 1.35],
  ["plaster", "Gypsum plaster (wet)", 0.57],
  ["pboard", "Plasterboard", 0.21],
  ["pir", "PIR insulation board", 0.022],
  ["phenolic", "Phenolic insulation board", 0.02],
  ["xps", "XPS insulation board", 0.034],
  ["eps", "EPS (polystyrene) board", 0.036],
  ["mw-slab", "Mineral wool slab / cavity batt", 0.035],
  ["mw-roll", "Mineral wool roll (loft)", 0.04],
  ["timber", "Softwood timber", 0.13],
  ["osb", "OSB or plywood", 0.13],
  ["cavity", "Unventilated cavity (25 mm or more)", 0],
  ["own", "Something else – type its λ", 0],
];
const UV_INS = ["pir", "phenolic", "xps", "eps", "mw-slab", "mw-roll"];
/* element: [label, inside surface R, outside surface R, target for a new element in an existing home, new-build limit] */
const UV_EL = {
  wall: ["Wall", 0.13, 0.04, 0.18, 0.26],
  pitched: ["Pitched roof", 0.1, 0.04, 0.15, 0.16],
  flat: ["Flat roof", 0.1, 0.04, 0.15, 0.16],
  floor: ["Floor", 0.17, 0.04, 0.18, 0.18],
};
/* typical build-ups to start from */
const UV_PRE = [
  [
    "Cavity wall, full fill",
    "wall",
    [
      ["brick", 102],
      ["mw-slab", 100],
      ["block-light", 100],
      ["plaster", 13],
    ],
  ],
  [
    "Cavity wall, PIR partial fill",
    "wall",
    [
      ["brick", 102],
      ["cavity", 50],
      ["pir", 90],
      ["block-light", 100],
      ["plaster", 13],
    ],
  ],
  [
    "Timber frame wall",
    "wall",
    [
      ["render", 20],
      ["osb", 9],
      ["mw-slab", 140, 15],
      ["pboard", 12.5],
    ],
  ],
  [
    "Pitched roof, between and under rafters",
    "pitched",
    [
      ["pir", 100, 8],
      ["pir", 50],
      ["pboard", 12.5],
    ],
  ],
  [
    "Loft, quilt on the ceiling",
    "pitched",
    [
      ["mw-roll", 100, 8],
      ["mw-roll", 200],
      ["pboard", 12.5],
    ],
  ],
  [
    "Flat roof, warm deck",
    "flat",
    [
      ["pir", 150],
      ["osb", 18],
      ["pboard", 12.5],
    ],
  ],
  [
    "Solid floor, PIR under the screed",
    "floor",
    [
      ["concrete", 100],
      ["pir", 100],
      ["screed", 65],
    ],
  ],
];
const uvState = () => {
  const C = calcState();
  if (!C.uv)
    C.uv = {
      el: "wall",
      rows: UV_PRE[0][2].map(([m, t, f]) => ({ m, t: String(t), f: f ? String(f) : "", lam: "" })),
    };
  return C.uv;
};
const uvMat = (k) => UV_MAT.find((x) => x[0] === k) || UV_MAT[0];
/* one layer's R (m²K/W) */
function uvR(r) {
  const t = numv(r.t) / 1000;
  if (r.m === "cavity") return t >= 0.025 ? 0.18 : 0;
  const lam = r.m === "own" ? numv(r.lam) : uvMat(r.m)[2];
  if (!(lam > 0) || !(t > 0)) return 0;
  const f = Math.min(50, Math.max(0, numv(r.f))) / 100;
  const eff = f ? (1 - f) * lam + f * 0.13 : lam;
  return t / eff;
}
function uvCalc(U) {
  const E = UV_EL[U.el] || UV_EL.wall;
  const rs = U.rows.map(uvR);
  const tot = E[1] + E[2] + rs.reduce((a, r) => a + r, 0);
  const u = tot > 0 ? 1 / tot : 0;
  /* how much more of the main insulation to reach the target */
  const mi = U.rows
    .map((r, i) => [r, i])
    .filter(([r]) => UV_INS.includes(r.m) && !numv(r.f))
    .pop();
  let more = null;
  if (u > E[3] && mi) {
    const need = 1 / E[3] - tot;
    more = {
      row: mi[1],
      mm: Math.ceil((need * uvMat(mi[0].m)[2] * 1000) / 5) * 5,
      name: uvMat(mi[0].m)[1],
    };
  }
  return { E, rs, tot, u, more };
}
function calcUval() {
  const U = uvState(),
    B = $("calcbody");
  B.innerHTML = `<div class="notice">Add the layers <b>from the outside in</b>, with each thickness in <b>millimetres</b>. Start from a typical build-up, then change it to match the job.</div>
    <div class="flabel">What is it</div><div class="flchips" role="group" aria-label="Element">${Object.entries(
      UV_EL,
    )
      .map(
        ([k, e]) =>
          `<button type="button" class="pillbtn chip uv-el" data-k="${k}" aria-pressed="${U.el === k}">${e[0]}</button>`,
      )
      .join("")}</div>
    <div class="flabel">Start from</div><div class="flchips">${UV_PRE.map(([n], i) => `<button type="button" class="pillbtn uv-pre" data-i="${i}">${esc(n)}</button>`).join("")}</div>
    <div class="day uv-rows" id="uv-rows"></div>
    <div class="actions"><button type="button" class="btn" id="uv-add">＋ Add a layer</button></div>
    <div class="ctotal" id="uv-total" aria-live="polite"></div>
    <div class="tblwrap"><table class="fltbl"><thead><tr><th>Layer</th><th style="text-align:right">R (m²K/W)</th></tr></thead><tbody id="uv-tb"></tbody></table></div>
    <div class="who" style="margin-top:12px">A rough check (BS EN ISO 6946, with the usual surface resistances). A ground floor's real U-value also depends on its size and shape, and fixings and thermal bridges add a little – for Building Control, use the insulation maker's U-value calculation. Targets: Approved Document L 2021, Volume 1 – Table 4.2 for a new or replacement wall, roof or floor on an existing home (extensions), Table 4.1 for new homes.</div>`;
  const rows = () => {
    $("uv-rows").innerHTML = U.rows
      .map(
        (r, i) => `<div class="uv-row" data-i="${i}">
      <label>Layer ${i + 1}<select class="uv-m" data-i="${i}">${UV_MAT.map(([k, n, l]) => `<option value="${k}"${k === r.m ? " selected" : ""}>${esc(n)}${l ? " – λ " + l : ""}</option>`).join("")}</select></label>
      <label>mm<input class="uv-t" data-i="${i}" inputmode="decimal" value="${esc(r.t)}"></label>
      ${r.m === "own" ? `<label>λ W/mK<input class="uv-l" data-i="${i}" inputmode="decimal" value="${esc(r.lam)}" placeholder="e.g. 0.022"></label>` : ""}
      ${UV_INS.includes(r.m) ? `<label class="uv-fl">Between timbers – % timber<input class="uv-f" data-i="${i}" inputmode="decimal" value="${esc(r.f)}" placeholder="0 = a full layer"></label>` : ""}
      <button type="button" class="iconbtn uv-x" data-i="${i}" aria-label="Remove layer ${i + 1}">✕</button></div>`,
      )
      .join("");
    B.querySelectorAll(".uv-m").forEach(
      (s) =>
        (s.onchange = () => {
          U.rows[+s.dataset.i].m = s.value;
          calcSave();
          rows();
          upd();
        }),
    );
    [
      ["uv-t", "t"],
      ["uv-l", "lam"],
      ["uv-f", "f"],
    ].forEach(([c, k]) =>
      B.querySelectorAll("." + c).forEach(
        (inp) =>
          (inp.oninput = () => {
            U.rows[+inp.dataset.i][k] = inp.value;
            calcSave();
            upd();
          }),
      ),
    );
    B.querySelectorAll(".uv-x").forEach(
      (b) =>
        (b.onclick = () => {
          U.rows.splice(+b.dataset.i, 1);
          calcSave();
          rows();
          upd();
        }),
    );
  };
  const upd = () => {
    const c = uvCalc(U);
    const ok = c.u > 0 && c.u <= c.E[3];
    $("uv-total").innerHTML = c.u
      ? `<div><span>U-value</span><b>${fmtN(c.u, 2)} W/m²K</b></div><div><span>Extension / new element target</span><b class="${ok ? "uv-ok" : "uv-bad"}">${ok ? "✓ Meets" : "✕ Over"} ${fmtN(c.E[3], 2)}</b></div><div><span>New-build limit</span><b>${c.u <= c.E[4] ? "✓" : "✕"} ${fmtN(c.E[4], 2)}</b></div>${c.more ? `<div><span>To meet ${fmtN(c.E[3], 2)}</span><b>about ${c.more.mm} mm more ${esc(c.more.name)} (layer ${c.more.row + 1})</b></div>` : ""}`
      : `<div><span>U-value</span><b>Add the layers</b></div>`;
    $("uv-tb").innerHTML =
      `<tr><td>Outside surface</td><td style="text-align:right">${fmtN(c.E[2], 2)}</td></tr>` +
      U.rows
        .map(
          (r, i) =>
            `<tr><td>${esc(uvMat(r.m)[1])}${numv(r.t) ? ", " + esc(r.t) + " mm" : ""}${numv(r.f) ? ` (between timbers, ${esc(r.f)}% timber)` : ""}</td><td style="text-align:right">${fmtN(c.rs[i], 2)}</td></tr>`,
        )
        .join("") +
      `<tr><td>Inside surface</td><td style="text-align:right">${fmtN(c.E[1], 2)}</td></tr><tr><th>Total R</th><th style="text-align:right">${fmtN(c.tot, 2)}</th></tr>`;
  };
  B.querySelectorAll(".uv-el").forEach(
    (b) =>
      (b.onclick = () => {
        U.el = b.dataset.k;
        calcSave();
        calcUval();
      }),
  );
  B.querySelectorAll(".uv-pre").forEach(
    (b) =>
      (b.onclick = () => {
        const p = UV_PRE[+b.dataset.i];
        U.el = p[1];
        U.rows = p[2].map(([m, t, f]) => ({ m, t: String(t), f: f ? String(f) : "", lam: "" }));
        calcSave();
        calcUval();
      }),
  );
  $("uv-add").onclick = () => {
    U.rows.push({ m: "pir", t: "50", f: "", lam: "" });
    calcSave();
    rows();
    upd();
  };
  rows();
  upd();
}
