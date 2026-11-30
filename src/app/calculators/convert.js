/* ================= CONVERTER AND CIRCLES: units both ways, and circles, cylinders and tubes ================= */
import { calcSave, calcState, fmtN, numv } from "./calculator.js";
import { $, esc } from "../core/helpers.js";
export { calcCirc, calcConv };
/* James (Nov 2026): "Convertor and circle or tube volume". Calculator › Converter: a number in any unit of length, area,
   volume or weight, shown in all the others (lengths in feet and inches too, to the nearest ⅛"). Calculator › Circle &
   tube: from a diameter, the circumference and area; with a depth or length, a cylinder's volume (a post hole, a pile, a
   column) in m³ and litres, times how many; and a tube's (pipe's) material and what it holds, from its outside diameter
   and wall thickness or inside diameter. */
const CV_UNITS = {
  length: [
    ["mm", "millimetres", 0.001],
    ["cm", "centimetres", 0.01],
    ["m", "metres", 1],
    ["km", "kilometres", 1000],
    ["in", "inches", 0.0254],
    ["ft", "feet", 0.3048],
    ["yd", "yards", 0.9144],
    ["mi", "miles", 1609.344],
  ],
  area: [
    ["mm2", "mm²", 1e-6],
    ["m2", "m²", 1],
    ["ha", "hectares", 10000],
    ["in2", "square inches", 0.00064516],
    ["ft2", "square feet", 0.09290304],
    ["yd2", "square yards", 0.83612736],
    ["acre", "acres", 4046.8564224],
  ],
  volume: [
    ["ml", "millilitres", 1e-6],
    ["l", "litres", 0.001],
    ["m3", "m³", 1],
    ["in3", "cubic inches", 0.000016387064],
    ["ft3", "cubic feet", 0.028316846592],
    ["yd3", "cubic yards", 0.764554857984],
    ["gal", "gallons (UK)", 0.00454609],
  ],
  weight: [
    ["g", "grams", 0.001],
    ["kg", "kilograms", 1],
    ["t", "tonnes", 1000],
    ["oz", "ounces", 0.028349523125],
    ["lb", "pounds", 0.45359237],
    ["st", "stone", 6.35029318],
    ["ton", "tons (UK, long)", 1016.0469088],
  ],
};
const CV_KIND = [
  ["length", "Length"],
  ["area", "Area"],
  ["volume", "Volume"],
  ["weight", "Weight"],
];
/* a length in metres as feet and inches, to the nearest eighth */
function cvFtIn(m) {
  const tot = Math.round((m / 0.0254) * 8) / 8;
  const ft = Math.floor(tot / 12);
  let inch = tot - ft * 12;
  const whole = Math.floor(inch),
    fr = Math.round((inch - whole) * 8);
  const F = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"][fr] || "";
  return `${ft} ft ${whole}${F} in`;
}
const cvNum = (v) =>
  Math.abs(v) >= 1e6 || (Math.abs(v) < 0.001 && v)
    ? v.toExponential(3)
    : fmtN(v, Math.abs(v) < 1 ? 4 : Math.abs(v) < 100 ? 3 : 2);
function calcConv() {
  const C = calcState(),
    B = $("calcbody");
  if (!C.cv) C.cv = { k: "length", u: "m", v: "" };
  const O = C.cv;
  const U = CV_UNITS[O.k] || CV_UNITS.length;
  if (!U.some((x) => x[0] === O.u)) O.u = U[0][0];
  B.innerHTML = `<div class="flchips" role="group" aria-label="What to convert">${CV_KIND.map(([k, l]) => `<button type="button" class="pillbtn chip cv-k" data-k="${k}" aria-pressed="${O.k === k}">${l}</button>`).join("")}</div>
    <div class="cv-in"><label for="cv-v">Amount<input id="cv-v" inputmode="decimal" value="${esc(O.v)}" placeholder="e.g. 2.4"></label><label for="cv-u">In<select id="cv-u">${U.map(([k, , ,], i) => `<option value="${k}"${k === O.u ? " selected" : ""}>${esc(U[i][1])}</option>`).join("")}</select></label></div>
    <div class="tblwrap"><table class="fltbl"><tbody id="cv-out"></tbody></table></div>`;
  const out = () => {
    const v = numv(O.v);
    const f = (U.find((x) => x[0] === O.u) || U[0])[2];
    const base = v * f;
    $("cv-out").innerHTML = O.v.trim()
      ? U.map(
          ([k, n, m]) =>
            `<tr${k === O.u ? ' class="cv-me"' : ""}><td>${esc(n)}</td><td style="text-align:right"><b>${cvNum(base / m)}</b></td></tr>`,
        ).join("") +
        (O.k === "length"
          ? `<tr><td>feet and inches</td><td style="text-align:right"><b>${esc(cvFtIn(base))}</b></td></tr>`
          : "")
      : `<tr><td class="who">Type an amount.</td><td></td></tr>`;
  };
  B.querySelectorAll(".cv-k").forEach(
    (b) =>
      (b.onclick = () => {
        O.k = b.dataset.k;
        O.u = { length: "m", area: "m2", volume: "m3", weight: "kg" }[O.k];
        calcSave();
        calcConv();
      }),
  );
  $("cv-v").oninput = () => {
    O.v = $("cv-v").value;
    calcSave();
    out();
  };
  $("cv-u").onchange = () => {
    O.u = $("cv-u").value;
    calcSave();
    out();
  };
  out();
}
/* James: "for circles and tube do a visual also" – which box is which, on a drawing */
function ciKey() {
  return `<svg class="ci-key" viewBox="0 0 430 215" role="img" aria-label="Which size is which: the diameter across the outside, the depth or length from top to bottom, and for a tube the wall thickness and the inside diameter">
    <defs><marker id="ci-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>
    <path class="ci-body" d="M70 55 V185 A70 18 0 0 0 210 185 V55"/>
    <path class="ci-back" d="M70 185 A70 18 0 0 1 210 185"/>
    <ellipse class="ci-top" cx="140" cy="55" rx="70" ry="18"/>
    <ellipse class="ci-in" cx="140" cy="55" rx="54" ry="13"/>
    <line class="ci-dim" x1="70" y1="24" x2="210" y2="24" marker-start="url(#ci-ar)" marker-end="url(#ci-ar)"/><text x="140" y="16" text-anchor="middle">Diameter (outside)</text>
    <line class="ci-dim" x1="232" y1="55" x2="232" y2="185" marker-start="url(#ci-ar)" marker-end="url(#ci-ar)"/><text x="242" y="124">Depth or length</text>
    <line class="ci-dim" x1="88" y1="55" x2="192" y2="55" marker-start="url(#ci-ar)" marker-end="url(#ci-ar)"/>
    <path class="ci-lead" d="M168 60 L300 92"/><text x="304" y="96">Inside diameter</text>
    <path class="ci-lead" d="M202 50 L300 40"/><text x="304" y="44">Wall thickness</text>
    <text x="304" y="60" class="ci-sm">(tube or pipe only)</text>
  </svg>`;
}
function calcCirc() {
  const C = calcState(),
    B = $("calcbody");
  if (!C.ci) C.ci = { d: "", len: "", n: "1", wall: "", id: "" };
  const O = C.ci;
  const inp = (id, k, l, ph) =>
    `<label for="${id}">${l}<input id="${id}" data-k="${k}" inputmode="decimal" value="${esc(O[k])}" placeholder="${esc(ph || "")}"></label>`;
  B.innerHTML = `<div class="notice">Sizes in <b>millimetres</b>. The diameter is across the middle; give a depth or length for the volume (a post hole, a pile, a column, a pipe).</div>${ciKey()}
    <div class="cv-in">${inp("ci-d", "d", "Diameter (outside) mm", "e.g. 300")}${inp("ci-len", "len", "Depth or length mm", "e.g. 900")}${inp("ci-n", "n", "How many", "1")}</div>
    <div class="flabel">For a tube or pipe (optional)</div>
    <div class="cv-in">${inp("ci-wall", "wall", "Wall thickness mm", "e.g. 4")}${inp("ci-id", "id", "or inside diameter mm", "")}</div>
    <div class="ctotal" id="ci-total" aria-live="polite"></div>
    <div class="who" style="margin-top:10px">For concrete, add 5–10% for waste and the sides of the hole.</div>`;
  const out = () => {
    const d = numv(O.d) / 1000,
      L = numv(O.len) / 1000,
      n = Math.max(1, Math.round(numv(O.n) || 1));
    const wall = numv(O.wall) / 1000,
      idm = numv(O.id) / 1000;
    const di = idm > 0 && idm < d ? idm : wall > 0 && wall * 2 < d ? d - 2 * wall : 0;
    const area = (Math.PI * d * d) / 4;
    const rows = [];
    if (d > 0) {
      rows.push(["Circumference", fmtN(Math.PI * d * 1000, 0) + " mm"]);
      rows.push(["Area of the circle", fmtN(area, 4) + " m²"]);
    }
    if (d > 0 && L > 0) {
      const v = area * L * n;
      rows.push([
        n > 1 ? `Volume of ${n}` : "Volume",
        `${fmtN(v, 3)} m³ · ${fmtN(v * 1000, 1)} litres`,
      ]);
      if (di > 0) {
        const hold = ((Math.PI * di * di) / 4) * L * n;
        rows.push(["Inside diameter", fmtN(di * 1000, 1) + " mm"]);
        rows.push(["The tube itself (material)", fmtN(v - hold, 4) + " m³"]);
        rows.push(["What it holds", `${fmtN(hold * 1000, 2)} litres`]);
        rows.push(["Outside surface", fmtN(Math.PI * d * L * n, 3) + " m²"]);
      }
    }
    $("ci-total").innerHTML = rows.length
      ? rows.map(([l, v]) => `<div><span>${esc(l)}</span><b>${v}</b></div>`).join("")
      : `<div><span>Circle</span><b>Put the diameter</b></div>`;
  };
  B.querySelectorAll("[data-k]").forEach(
    (el) =>
      (el.oninput = () => {
        O[el.dataset.k] = el.value;
        calcSave();
        out();
      }),
  );
  out();
}
