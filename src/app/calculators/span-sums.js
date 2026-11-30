/* ================= SPAN SUMS: the app's own C24 span tables, worked out by Eurocode 5 – nothing copied from a publisher ================= */
export { spsTables };
/* James (Nov 2026): "build our own tables" – rather than his TDUK sheet's figures (copyright), the app works out the
   maximum clear span of solid C24 joists and rafters itself, by BS EN 1995-1-1 (Eurocode 5) and its UK National Annex,
   so every team member has span tables with nothing to upload. Per joist, simply supported, load-sharing (k_sys 1.1)
   for spread loads:
   – strength (ULS 1.35 Gk + 1.5 Qk): bending with k_mod (permanent 0.6, imposed floor 0.8, roof 0.9) and k_h, and
     shear (k_cr 0.67); a point load (Qk at mid-span, one joist, no load sharing) checked as well;
   – deflection: the final deflection (creep k_def 0.8, ψ2 0.3 for floors) of the spread loads, and of the dead load
     plus the point load, within 0.003 × span for ceilings, flat roofs and rafters and span ÷ 250 for floors; bending
     and shear deformation;
   – floors also: the 1 kN point-load deflection (a ≤ 1.8 mm, less over 4 m) and a natural frequency over 8 Hz (22 mm
     chipboard deck);
   – rafters at a 30° pitch (the worst between 30 and 45°), the span measured along the slope.
   Each span is then cut by 3% and rounded down. Checked against a published C24 table: never longer, typically 4–12%
   shorter. C24: f_m,k 24, f_v,k 4.0, E_0,mean 11 000, G_mean 690 N/mm², 420 kg/m³. */
const SPS_C24 = { fm: 24, fv: 4.0, E: 11000, G: 690, rho: 4.2 };
/* the sizes merchants sell (breadth × depth, mm) */
const SPS_SIZES = [
  [38, 89],
  [38, 140],
  [38, 184],
  [38, 235],
  [47, 75],
  [47, 100],
  [47, 125],
  [47, 150],
  [47, 175],
  [47, 200],
  [47, 225],
  [47, 250],
  [47, 300],
  [63, 150],
  [63, 175],
  [63, 200],
  [63, 225],
  [75, 200],
  [75, 225],
  [75, 250],
  [75, 300],
];
const SPS_KINDS = [
  {
    title: "Floor joists",
    note: "Domestic floors: imposed 1.5 kN/m², point load 2.0 kN",
    q: 1.5,
    Q: 2.0,
    kQ: 0.8,
    psi2: 0.3,
    defl: 250,
    floor: true,
    G: [0.25, 0.5, 1.25],
  },
  {
    title: "Ceiling joists",
    note: "Domestic ceilings: imposed 0.25 kN/m², point load 0.9 kN",
    q: 0.25,
    Q: 0.9,
    kQ: 0.9,
    psi2: 0,
    defl: 333,
    G: [0.25, 0.5],
  },
  {
    title: "Flat roof joists",
    note: "Access for maintenance only: imposed 0.6 kN/m², point load 0.9 kN",
    q: 0.6,
    Q: 0.9,
    kQ: 0.9,
    psi2: 0,
    defl: 333,
    G: [0.5, 0.75, 1.0],
  },
  {
    title: "Flat roof joists – snow",
    note: "Where snow can lie deeper: imposed 1.0 kN/m², point load 0.9 kN",
    q: 1.0,
    Q: 0.9,
    kQ: 0.9,
    psi2: 0,
    defl: 333,
    G: [0.5, 0.75, 1.0],
  },
  {
    title: "Rafters (30–45°)",
    note: "Common or jack rafters, single span along the slope: imposed 0.6 kN/m², point load 0.9 kN",
    q: 0.6,
    Q: 0.9,
    kQ: 0.9,
    psi2: 0,
    defl: 333,
    slope: 30,
    G: [0.5, 0.75, 1.0],
  },
  {
    title: "Rafters (30–45°) – snow",
    note: "Where snow can lie deeper: imposed 1.0 kN/m², point load 0.9 kN, span along the slope",
    q: 1.0,
    Q: 0.9,
    kQ: 0.9,
    psi2: 0,
    defl: 333,
    slope: 30,
    G: [0.5, 0.75, 1.0],
  },
];
const SPS_SPACINGS = [400, 450, 600];
/* the longest clear span (m) for one size, spacing and dead load */
function spsSpan(o) {
  const C = SPS_C24,
    { b, h, s } = o;
  const I = (b * h ** 3) / 12,
    W = (b * h * h) / 6,
    A = b * h;
  const kh = Math.max(1, Math.min(Math.pow(150 / h, 0.2), 1.3));
  const sw = (C.rho * b * h) / 1e6;
  const cosT = o.slope ? Math.cos((o.slope * Math.PI) / 180) : 1;
  const g = ((o.G * s) / 1000) * cosT + sw * cosT;
  const q = ((o.q * s) / 1000) * cosT * cosT;
  const Qp = o.Q * 1000 * cosT;
  const fmd = (k, sys) => (k * (sys ? 1.1 : 1) * kh * C.fm) / 1.3;
  const fvd = (k) => (k * C.fv) / 1.3;
  const ok = (L) => {
    const cases = [
      { w: 1.35 * g, P: 0, k: 0.6, sys: true },
      { w: 1.35 * g + 1.5 * q, P: 0, k: o.kQ, sys: true },
      { w: 1.35 * g, P: 1.5 * Qp, k: o.kQ, sys: false },
    ];
    for (const c of cases) {
      if (((c.w * L * L) / 8 + (c.P * L) / 4) / W > fmd(c.k, c.sys)) return false;
      if ((1.5 * ((c.w * L) / 2 + c.P)) / (0.67 * A) > fvd(c.k)) return false;
    }
    const d = (w) => (5 * w * L ** 4) / (384 * C.E * I) + (1.2 * w * L * L) / (8 * C.G * A);
    const dP = (P) => (P * L ** 3) / (48 * C.E * I) + (1.2 * P * L) / (4 * C.G * A);
    if (d(g) * 1.8 + d(q) * (1 + o.psi2 * 0.8) > L / o.defl) return false;
    if (d(g) * 1.8 + dP(Qp) > L / o.defl) return false;
    if (o.floor) {
      const EIb = ((3500 * 22 ** 3) / 12) * 1000;
      const kdist = Math.max(0.38 - 0.08 * Math.log((14 * EIb) / Math.pow(s, 4)), 0.3);
      const a = (1000 * kdist * L ** 3 * 1.05) / (48 * C.E * I);
      if (a > (L <= 4000 ? 1.8 : 16500 / Math.pow(L, 1.1))) return false;
      const EIL = C.E * I * 1e-6 * (1000 / s),
        m = ((o.G + (sw * 1000) / s) * 1000) / 9.81,
        Lm = L / 1000;
      if ((Math.PI / (2 * Lm * Lm)) * Math.sqrt(EIL / m) < 8) return false;
    }
    return true;
  };
  let lo = 300,
    hi = 12000;
  if (!ok(lo)) return 0;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return Math.floor((lo * 0.97) / 10) / 100;
}
/* the tables, in the span chart's own shape; worked out once */
let SPS_CACHE = null;
function spsTables() {
  if (SPS_CACHE) return SPS_CACHE;
  SPS_CACHE = SPS_KINDS.map((k, i) => ({
    id: "sps-" + i,
    builtin: true,
    title: k.title,
    grade: "C24",
    note: k.note + ". Dead load excludes the joist's own weight (that's added).",
    loads: k.G.map((G) => "Gk ≤ " + G + " kN/m²"),
    spacings: SPS_SPACINGS,
    rows: SPS_SIZES.map(([b, h]) => ({
      size: b + "×" + h,
      spans: k.G.map((G) => SPS_SPACINGS.map((s) => spsSpan(Object.assign({}, k, { b, h, s, G })))),
    })),
    source: "the app's own sums (Eurocode 5, C24)",
  }));
  return SPS_CACHE;
}
