/* ================= TRIANGLES AND ANGLES: right-angled and any triangle, pitch and slope, square-check diagonals ================= */
import { calcSave, calcState, fmtN, numv } from "./calculator.js";
import { $, esc } from "../core/helpers.js";
export { calcTri };
/* James (Nov 2026): "in calculator I need to work out triangles and angles". Calculator › Triangles:
   – Right-angled: any two of the base (run), the height (rise), the sloping side and the angle – it works out the rest
     (the other angle, the area), with a drawing.
   – Any triangle: three of the sides and angles (at least one side) – all three sides, all three angles and the area;
     two sides and an angle not between them can make two triangles, and both are shown.
   – Angle and slope: an angle in degrees as a pitch, a gradient (1 in …), a percentage and mm rise per metre, or back.
   – Square check: the diagonal for a rectangle (setting out), and 3-4-5 multiples. */
const TRI_R = Math.PI / 180;
const triDeg = (r) => r / TRI_R;
function triSolveRight(O) {
  /* a = base, b = height, c = sloping side, A = angle at the base (between base and sloping side) */
  let a = numv(O.a),
    b = numv(O.b),
    c = numv(O.c),
    A = numv(O.A);
  if (A >= 90) return { err: "The angle must be under 90°." };
  const n = [a, b, c, A].filter((x) => x > 0).length;
  if (n < 2) return { err: "Put in any two." };
  if (A > 0) {
    const t = A * TRI_R;
    if (a > 0) {
      b = a * Math.tan(t);
      c = a / Math.cos(t);
    } else if (b > 0) {
      a = b / Math.tan(t);
      c = b / Math.sin(t);
    } else {
      a = c * Math.cos(t);
      b = c * Math.sin(t);
    }
  } else if (a > 0 && b > 0) c = Math.hypot(a, b);
  else if (c > 0 && a > 0) {
    if (a >= c) return { err: "The sloping side must be the longest." };
    b = Math.sqrt(c * c - a * a);
  } else if (c > 0 && b > 0) {
    if (b >= c) return { err: "The sloping side must be the longest." };
    a = Math.sqrt(c * c - b * b);
  }
  A = triDeg(Math.atan2(b, a));
  return { a, b, c, A, B: 90 - A, area: (a * b) / 2 };
}
/* any triangle: sides a, b, c opposite angles A, B, C */
function triSolveAny(O) {
  const s = [numv(O.sa), numv(O.sb), numv(O.sc)],
    g = [numv(O.ga), numv(O.gb), numv(O.gc)];
  const ns = s.filter((x) => x > 0).length,
    ng = g.filter((x) => x > 0).length;
  if (ns + ng < 3) return { err: "Put in three of them – at least one side." };
  if (!ns) return { err: "Angles alone don't give the size – put in at least one side." };
  if (g.reduce((t, x) => t + x, 0) >= 180 && ng >= 2)
    return { err: "The angles add up to 180° or more." };
  const done = (S3, G3) => {
    const [a, b, c] = S3;
    const p = (a + b + c) / 2;
    return { s: S3, g: G3, area: Math.sqrt(Math.max(0, p * (p - a) * (p - b) * (p - c))) };
  };
  if (ns === 3) {
    const [a, b, c] = s;
    if (a + b <= c || a + c <= b || b + c <= a)
      return {
        err: "Those sides can't meet – the two shorter ones together must be longer than the longest.",
      };
    const A = triDeg(Math.acos((b * b + c * c - a * a) / (2 * b * c))),
      B = triDeg(Math.acos((a * a + c * c - b * b) / (2 * a * c)));
    return { one: done(s, [A, B, 180 - A - B]) };
  }
  if (ng >= 2) {
    /* two angles and a side: the third angle, then the sine rule */
    const G = g.slice();
    const miss = G.findIndex((x) => !(x > 0));
    if (miss >= 0) G[miss] = 180 - G.reduce((t, x) => t + (x > 0 ? x : 0), 0);
    const k = s.findIndex((x) => x > 0);
    const ratio = s[k] / Math.sin(G[k] * TRI_R);
    return {
      one: done(
        G.map((x) => ratio * Math.sin(x * TRI_R)),
        G,
      ),
    };
  }
  /* two sides and one angle */
  const gi = g.findIndex((x) => x > 0),
    si = [0, 1, 2].filter((i) => s[i] > 0);
  if (!si.includes(gi)) {
    /* the angle between the two sides: cosine rule */
    const [i, j] = si;
    const x = s[i],
      y = s[j],
      t = g[gi] * TRI_R;
    const S3 = s.slice();
    S3[gi] = Math.sqrt(x * x + y * y - 2 * x * y * Math.cos(t));
    const a = S3[0],
      b = S3[1],
      c = S3[2];
    const A = triDeg(Math.acos((b * b + c * c - a * a) / (2 * b * c))),
      B = triDeg(Math.acos((a * a + c * c - b * b) / (2 * a * c)));
    return { one: done(S3, [A, B, 180 - A - B]) };
  }
  /* the angle is opposite one of the sides: the sine rule, which may give two triangles */
  const oi = si.find((i) => i !== gi);
  const sinO = (s[oi] * Math.sin(g[gi] * TRI_R)) / s[gi];
  if (sinO > 1 + 1e-9)
    return { err: "No triangle has those – the side opposite the angle is too short." };
  const mk = (Odeg) => {
    const G = [0, 0, 0];
    G[gi] = g[gi];
    G[oi] = Odeg;
    const ri = 3 - gi - oi;
    G[ri] = 180 - g[gi] - Odeg;
    if (G[ri] <= 0) return null;
    const ratio = s[gi] / Math.sin(g[gi] * TRI_R);
    const S3 = G.map((x) => ratio * Math.sin(x * TRI_R));
    return done(S3, G);
  };
  const O1 = triDeg(Math.asin(Math.min(1, sinO)));
  const t1 = mk(O1),
    t2 = Math.abs(O1 - 90) > 1e-6 ? mk(180 - O1) : null;
  if (!t1 && !t2) return { err: "No triangle has those sizes." };
  return t1 && t2 ? { one: t1, two: t2 } : { one: t1 || t2 };
}
/* a drawing of the triangle, scaled to fit, sides labelled */
function triSvg(P, labels) {
  const xs = P.map((p) => p[0]),
    ys = P.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs) || 1,
    h = Math.max(...ys) - Math.min(...ys) || 1;
  const k = Math.min(260 / w, 150 / h);
  const Q = P.map(([x, y]) => [30 + (x - Math.min(...xs)) * k, 175 - (y - Math.min(...ys)) * k]);
  const cx = (Q[0][0] + Q[1][0] + Q[2][0]) / 3,
    cy = (Q[0][1] + Q[1][1] + Q[2][1]) / 3;
  const lab = labels
    .map(([i, j, t]) => {
      const mx = (Q[i][0] + Q[j][0]) / 2,
        my = (Q[i][1] + Q[j][1]) / 2,
        dx = mx - cx,
        dy = my - cy,
        d = Math.hypot(dx, dy) || 1;
      return `<text x="${(mx + (dx / d) * 16).toFixed(1)}" y="${(my + (dy / d) * 16 + 4).toFixed(1)}" text-anchor="middle">${esc(t)}</text>`;
    })
    .join("");
  return `<svg class="tri-svg" viewBox="0 0 ${Math.max(320, 60 + w * k)} 205" role="img" aria-label="The triangle"><polygon points="${Q.map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ")}"/>${lab}</svg>`;
}
const triRows = (rows) =>
  rows.map(([l, v]) => `<div><span>${esc(l)}</span><b>${v}</b></div>`).join("");
const triMm = (m) => fmtN(m, 1) + " mm";
const triA = (d) => fmtN(d, 2) + "°";
/* small areas in mm² rather than "0 m²" */
const triM2 = (mm2) => (mm2 / 1e6 >= 0.01 ? fmtN(mm2 / 1e6, 3) + " m²" : fmtN(mm2, 0) + " mm²");
/* James: "show a drawing with which angle or side each box is for" – a fixed key drawing above the boxes */
function triKey(kind) {
  if (kind === "right")
    return `<svg class="tri-key" viewBox="0 0 420 200" role="img" aria-label="Which side and angle is which: the base along the bottom, the height up the right, the sloping side between them, the angle at the base on the left and the angle at the top">
      <polygon points="40,160 280,160 280,40"/><path class="tri-sq" d="M266 160 V146 H280"/>
      <path class="tri-arc" d="M82 160 A42 42 0 0 0 77.6 141.2"/><path class="tri-arc" d="M280 74 A34 34 0 0 1 249.6 55.2"/>
      <text x="160" y="186" text-anchor="middle">Base / run</text>
      <text x="290" y="106">Height / rise</text>
      <text x="146" y="84" text-anchor="middle" transform="rotate(-26.57 146 84)">Sloping side</text>
      <text x="90" y="154" class="tri-sm">Angle at the base</text>
      <text x="290" y="44" class="tri-sm">Angle at the top</text>
    </svg>`;
  if (kind === "any")
    return `<svg class="tri-key" viewBox="0 0 360 200" role="img" aria-label="Which side and angle is which: corners A, B and C, and each side named after the corner opposite it – side a opposite A, b opposite B, c opposite C">
      <polygon points="40,165 320,165 220,35"/>
      <path class="tri-arc" d="M80 165 A40 40 0 0 0 72 141"/><path class="tri-arc" d="M285 165 A35 35 0 0 1 299 138"/><path class="tri-arc" d="M200 61 A32 32 0 0 0 238 59"/>
      <text x="26" y="180" class="tri-big">A</text><text x="326" y="180" class="tri-big">B</text><text x="214" y="27" class="tri-big">C</text>
      <text x="180" y="188" text-anchor="middle">side c</text>
      <text x="282" y="96">side a</text>
      <text x="108" y="94" text-anchor="end">side b</text>
    </svg>`;
  return "";
}
function calcTri() {
  const C = calcState(),
    B = $("calcbody");
  if (!C.tri) C.tri = { k: "right" };
  const O = C.tri;
  const KINDS = [
    ["right", "Right-angled"],
    ["any", "Any triangle"],
    ["slope", "Angle & slope"],
    ["sq", "Square check"],
  ];
  const inp = (id, k, l, ph) =>
    `<label for="${id}">${l}<input id="${id}" data-k="${k}" inputmode="decimal" value="${esc(O[k] || "")}" placeholder="${esc(ph || "")}"></label>`;
  let body = "";
  if (O.k === "right")
    body = `<div class="notice">Put in <b>any two</b> – lengths in mm, the angle in degrees. Clear a box to work it out instead.</div>${triKey("right")}
      <div class="cv-in">${inp("tr-a", "a", "Base / run (mm)", "e.g. 3000")}${inp("tr-b", "b", "Height / rise (mm)", "")}${inp("tr-c", "c", "Sloping side (mm)", "")}${inp("tr-A", "A", "Angle at the base (°)", "e.g. 35")}</div>`;
  else if (O.k === "any")
    body = `<div class="notice">Put in <b>any three</b>, with at least one side. Each side is named after the corner opposite it. Lengths in mm, angles in degrees.</div>${triKey("any")}
      <div class="cv-in">${inp("tr-sa", "sa", "Side a (mm)", "")}${inp("tr-sb", "sb", "Side b (mm)", "")}${inp("tr-sc", "sc", "Side c (mm)", "")}</div>
      <div class="cv-in">${inp("tr-ga", "ga", "Angle A (°)", "")}${inp("tr-gb", "gb", "Angle B (°)", "")}${inp("tr-gc", "gc", "Angle C (°)", "")}</div>`;
  else if (O.k === "slope")
    body = `<div class="notice">Put in <b>one</b>: the angle, a gradient (1 in …), a percentage, or the rise over a run.</div>
      <div class="cv-in">${inp("tr-deg", "deg", "Angle (°)", "e.g. 22.5")}${inp("tr-one", "one", "Gradient 1 in …", "e.g. 40")}${inp("tr-pct", "pct", "Slope %", "")}</div>
      <div class="cv-in">${inp("tr-rise", "rise", "Rise (mm)", "")}${inp("tr-run", "run", "over a run of (mm)", "")}</div>`;
  else
    body = `<div class="notice">Setting out: the two sides of a rectangle give the diagonal to measure corner to corner – both diagonals the same means it's square.</div>
      <div class="cv-in">${inp("tr-w", "w", "Length (mm)", "e.g. 6000")}${inp("tr-h", "h", "Width (mm)", "e.g. 4000")}</div>`;
  B.innerHTML = `<div class="flchips tri-kinds" role="group" aria-label="Which">${KINDS.map(([k, l]) => `<button type="button" class="pillbtn chip tri-k" data-k="${k}" aria-pressed="${O.k === k}">${l}</button>`).join("")}</div>
    ${body}<div class="ctotal" id="tri-out" aria-live="polite"></div><div id="tri-pic"></div>`;
  const out = () => {
    let rows = [],
      pic = "";
    if (O.k === "right") {
      const r = triSolveRight(O);
      if (r.err) rows = [["Triangle", esc(r.err)]];
      else {
        rows = [
          ["Area of the triangle", triM2(r.area)],
          ["Base / run", triMm(r.a)],
          ["Height / rise", triMm(r.b)],
          ["Sloping side", triMm(r.c)],
          ["Angle at the base", triA(r.A)],
          ["Angle at the top", triA(r.B)],
        ];
        pic = triSvg(
          [
            [0, 0],
            [r.a, 0],
            [r.a, r.b],
          ],
          [
            [0, 1, fmtN(r.a, 0)],
            [1, 2, fmtN(r.b, 0)],
            [0, 2, fmtN(r.c, 0)],
          ],
        );
      }
    } else if (O.k === "any") {
      const r = triSolveAny(O);
      if (r.err) rows = [["Triangle", esc(r.err)]];
      else {
        const one = (t, h) => [
          ...(h ? [[h, ""]] : []),
          ["Area of the triangle", triM2(t.area)],
          ["Sides a · b · c", t.s.map((x) => fmtN(x, 1)).join(" · ") + " mm"],
          ["Angles A · B · C", t.g.map((x) => fmtN(x, 2) + "°").join(" · ")],
        ];
        rows = r.two
          ? [...one(r.one, "Two triangles fit – the first:"), ...one(r.two, "…and the second:")]
          : one(r.one);
        const t = r.one,
          [a, b, c] = t.s,
          A = t.g[0] * TRI_R;
        /* c along the bottom from A, b up from A at angle A */
        pic = triSvg(
          [
            [0, 0],
            [c, 0],
            [b * Math.cos(A), b * Math.sin(A)],
          ],
          [
            [0, 1, "c " + fmtN(c, 0)],
            [1, 2, "a " + fmtN(a, 0)],
            [0, 2, "b " + fmtN(b, 0)],
          ],
        );
      }
    } else if (O.k === "slope") {
      let t = 0;
      if (numv(O.deg) > 0) t = numv(O.deg) * TRI_R;
      else if (numv(O.one) > 0) t = Math.atan(1 / numv(O.one));
      else if (numv(O.pct) > 0) t = Math.atan(numv(O.pct) / 100);
      else if (numv(O.rise) > 0 && numv(O.run) > 0) t = Math.atan(numv(O.rise) / numv(O.run));
      if (t > 0 && t < Math.PI / 2) {
        const g = Math.tan(t);
        rows = [
          ["Angle", triA(triDeg(t))],
          ["Gradient", "1 in " + fmtN(1 / g, 2)],
          ["Slope", fmtN(g * 100, 2) + "%"],
          ["Rise per metre", fmtN(g * 1000, 1) + " mm"],
          ["Sloping length per metre run", fmtN(1000 / Math.cos(t), 1) + " mm"],
        ];
        if (numv(O.run) > 0) rows.push(["Rise over your run", triMm(g * numv(O.run))]);
      } else rows = [["Angle and slope", "Put one in"]];
    } else {
      const w = numv(O.w),
        h = numv(O.h);
      if (w > 0 && h > 0) {
        const d = Math.hypot(w, h);
        rows = [
          ["Diagonal, corner to corner", triMm(d)],
          ["Area of the rectangle", triM2(w * h)],
          ["Both diagonals equal = square", ""],
          [
            "3-4-5 check",
            `${fmtN(w * 0.6, 0)} along one side, ${fmtN(w * 0.8, 0)} along the other, ${fmtN(w, 0)} between them`,
          ],
        ];
      } else rows = [["Square check", "Put the length and width"]];
    }
    $("tri-out").innerHTML = triRows(rows);
    $("tri-pic").innerHTML = pic;
  };
  B.querySelectorAll(".tri-k").forEach(
    (b) =>
      (b.onclick = () => {
        O.k = b.dataset.k;
        calcSave();
        calcTri();
      }),
  );
  B.querySelectorAll("[data-k]:not(.tri-k)").forEach(
    (el) =>
      (el.oninput = () => {
        O[el.dataset.k] = el.value;
        /* angle & slope: one at a time, so the others don't fight it */
        if (O.k === "slope" && el.value.trim()) {
          const grp = ["deg", "one", "pct"].includes(el.dataset.k)
            ? ["deg", "one", "pct", "rise"]
            : ["deg", "one", "pct"];
          grp
            .filter((k) => k !== el.dataset.k)
            .forEach((k) => {
              O[k] = "";
              const e = B.querySelector(`[data-k="${k}"]`);
              if (e) e.value = "";
            });
        }
        calcSave();
        out();
      }),
  );
  out();
}
