/* ================= WORKTOP DESIGNER: worktops drawn to size, with edges, joints and cut-outs, as a PDF and DXF for the manufacturer ================= */
import { apField } from "../clients/address-parts.js";
import { $, esc, toast } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { WT3 } from "./worktop-3d.js";
import { blobUrl, uploadErr, uploadFile } from "../files/files.js";
import { getFileBlob } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { shrinkImage } from "../safety/training.js";
import { lhFinish, lhFrame } from "../sales/letterhead-setup.js";
import { siteFull, siteLabel } from "../sites/job-details.js";
import { siteClient } from "../sites/summary.js";
export {
  wtdAdd,
  wtdCutGeo,
  wtdCutPts,
  wtdEdgeFix,
  wtdEdit,
  wtdForClient,
  wtdForSite,
  wtdHome,
  wtdLayout,
  wtdMul,
  wtdNum,
  wtdSaveSoon,
  wtdUpEnds,
  wtdUpSegs,
};
/* James (Nov 2026): "In drawing tab I need to be able to design worktops to send to manufacturers", then "cut out
   positions, measurements, hole placement and sizes … thickness, types … edges details all on my pdf to send out to the
   clients and manufacture … circles and other shapes … backsplashes and upstands with the details for them, and window
   boards". Drawings › 🪨 Worktop designer (owner only).
   A design is a chain of runs measured along the wall – the first along the back wall, each next one carrying straight
   on, turning an inside corner (an L or U) or an outside corner, or a separate piece (an island, a round table, another
   wall). A corner is a butt joint (one run goes through to the wall – you say which) or a mitre. A separate piece can be
   a rectangle, a circle or have rounded ends; any corner where two finished edges meet can be rounded or cut at an
   angle. Window boards are pieces of their own: the reveal width, the depth, the nosing past the wall and the horns
   (ears) each side.
   Each run has its front edge profile, what its ends are (against a wall, a finished end, or cut square against a
   unit), upstands along the back and up the end walls, splashbacks (e.g. behind the hob) and its cut-outs: sinks
   (undermount, inset or flush, square or round, drainer grooves), hobs, tap holes, pop-up sockets, other holes and other
   cut-outs, placed by their centre from the start of the run and their set-back from the front edge (holes: from the
   back edge).
   📄 PDF: the drawing with every length and every cut-out and hole measured from the start of its run, the material,
   the pieces, cut-outs, upstands and splashbacks, window boards, a drawing of each edge profile used, and notes – the
   same PDF does for the client and the manufacturer. 📐 DXF: every piece, cut-out, hole and splashback at full size in
   mm. 📧 Send: to a manufacturer (the merchants list, PDF + DXF) or to the client (the PDF to approve). Kept in
   todos/wtd-* (kind "worktop"). Nothing here is copied from a manufacturer's form or drawings – it's the usual list any
   worktop firm asks for, and the edge drawings are plain generic shapes. */
const WTD_MATS = [
  "Not chosen yet",
  "Quartz",
  "Granite",
  "Marble",
  "Sintered stone / porcelain",
  "Solid surface (e.g. acrylic)",
  "Laminate",
  "Compact laminate",
  "Solid wood",
  "Other",
];
const WTD_FIN = [
  "Not chosen yet",
  "Polished",
  "Honed / matt",
  "Textured / leather",
  "Not applicable",
];
/* pencil rounds come in sizes (James, Dec 2026: "different size pencil rounds"); designs saved with plain "Pencil round"
   read as 3 mm (wtdEdgeFix) */
const WTD_EDGES = [
  "Pencil round 2 mm",
  "Pencil round 3 mm",
  "Pencil round 5 mm",
  "Pencil round 10 mm",
  "Square (eased arris)",
  "Half bullnose",
  "Full bullnose",
  "Chamfer / bevel",
  "Ogee",
  "Mitred apron (deeper edge)",
  /* more (James, Dec 2026: "worktops need more edge profile") – plain generic shapes */
  "Large bevel 45°",
  "Double bevel (top and bottom)",
  "Dupont",
  "Cove (scooped top)",
  "Shark nose (undercut)",
  "Stepped (double square)",
];
const WTD_ENDS = {
  wall: "Against a wall",
  fin: "Finished end (edge profile)",
  sq: "Cut square (against a unit or appliance)",
  wf: "Waterfall – runs down to the floor",
};
const WTD_JOIN = {
  straight: "Carries straight on (a joint in the run)",
  in: "Turns an inside corner (L or U shape)",
  out: "Turns an outside corner",
  sep: "Separate piece (island, table or another wall)",
};
const WTD_SHAPES = {
  rect: "Rectangle",
  circle: "Circle (round table)",
  dend: "Rounded ends",
};
const WTD_CUTS = {
  sink: "Sink",
  belf: "Belfast / butler sink",
  hob: "Hob",
  tap: "Tap hole",
  sock: "Pop-up socket",
  hole: "Other hole",
  other: "Other cut-out",
};
const WTD_HOLES = ["tap", "sock", "hole"];
const WTD_SLAB = 3000; /* about the longest piece most slabs give */
const WTD_GAP = 50; /* the least worktop to leave round a cut-out */
let WTD_CUR = null;
let WTD_SAVE_T = null;
let WTD_BUSY = false;
const setWtdBusy = (v) => (WTD_BUSY = v);
const wtdList = () =>
  (S.worktops || []).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
const wtdNum = (v, d) => {
  const n = parseFloat(v);
  return isFinite(n) ? n : d;
};
const wtdMm = (n) => Math.round(n) + "";
const wtdIsHole = (c) => WTD_HOLES.includes(c.t);
function wtdRun(i, len) {
  return {
    id: newId(),
    kind: "top",
    name: "Run " + (i + 1),
    len: len || 3000,
    dep: 600,
    join: i ? "in" : "first",
    jt: "butt",
    thr: "prev",
    shape: "rect",
    front: WTD_EDGES[1],
    ang: 90,
    offA: 0,
    offB: 0,
    sEnd: "wall",
    eEnd: "wall",
    back: "wall",
    cornerK: "square",
    cornerR: 10,
    up: false,
    upEnds: false,
    spl: [],
    cuts: [],
  };
}
function wtdWin(n) {
  return {
    id: newId(),
    kind: "win",
    name: "Window board " + n,
    len: 1200,
    dep: 250,
    nose: 40,
    horns: 30,
    join: "sep",
    front: WTD_EDGES[1],
    back: "wall",
    cuts: [],
    spl: [],
  };
}
function wtdCut(t, run) {
  const L = wtdNum(run.len, 3000);
  const base = { id: newId(), t, at: Math.round(L / 2), model: "" };
  if (t === "sink")
    return Object.assign(base, {
      sh: "rect",
      w: 500,
      d: 400,
      fb: 75,
      r: 10,
      mount: "Undermount",
      drain: "None",
    });
  /* a Belfast / butler sink sits under the worktop with its front showing: the worktop has a notch cut into its front
     edge, the width of the gap between the sink's sides and as deep as the sink's bowl reaches back */
  if (t === "belf")
    return Object.assign(base, {
      w: 560,
      d: 440,
      r: 5,
      pos: "Sink front stands proud of the units",
      drain: "None",
    });
  if (t === "hob")
    return Object.assign(base, { sh: "rect", w: 560, d: 490, fb: 50, r: 0, mount: "Inset" });
  if (t === "tap") return Object.assign(base, { dia: 35, fbk: 60 });
  if (t === "sock") return Object.assign(base, { dia: 60, fbk: 100 });
  if (t === "hole") return Object.assign(base, { dia: 30, fbk: 60, note: "" });
  return Object.assign(base, { sh: "rect", w: 300, d: 300, fb: 100, r: 0, note: "" });
}
function wtdBlank() {
  return {
    id: "wtd-" + newId(),
    kind: "worktop",
    name: "",
    site: "",
    client: "",
    mat: { type: "Not chosen yet", make: "", colour: "", finish: "Not chosen yet", th: 20 },
    runs: [wtdRun(0)],
    upH: 100,
    upTh: "",
    upEdge: "Square (eased arris)",
    splTh: "",
    template: true,
    notes: "",
    photos: [],
    extras: [],
  };
}
/* the client: picked from the client list (enquiries too) or typed in, with their details like any other job (James,
   Dec 2026: "make sure I can add all the details of the client like other jobs") */
const wtdClients = () =>
  (S.clients || [])
    .filter((c) => c && c.name && c.stage !== "lost")
    .sort((a, b) => (b.created || 0) - (a.created || 0));
function wtdFillClient(D, c) {
  D.clientId = c.id || D.clientId || "";
  D.client = c.name || D.client || "";
  D.cPhone = c.phone || D.cPhone || "";
  D.cEmail = c.email || D.cEmail || "";
  D.cAddr = String(c.address || "").replace(/\s*\n\s*/g, ", ") || D.cAddr || "";
  D.cPc = c.postcode || D.cPc || "";
  return D;
}
/* 🪨 Worktops from a job (next to 🏗️ Design scaffold) and from a client's details: the design already started for
   it, or a new one filled in with the job and client */
function wtdForSite(n) {
  if (!ownerMode()) return;
  const have = wtdList().find((d) => d.site === n);
  if (have) return wtdEdit(wtdEdgeFix(JSON.parse(JSON.stringify(have))), false);
  const D = wtdBlank();
  D.site = n;
  D.name = siteLabel(n) + " – worktops";
  const c = siteClient(n);
  if (c) wtdFillClient(D, c);
  wtdEdit(D, true);
}
function wtdForClient(c) {
  if (!ownerMode() || !c) return;
  const have = wtdList().find((d) => d.clientId && d.clientId === c.id);
  if (have) return wtdEdit(wtdEdgeFix(JSON.parse(JSON.stringify(have))), false);
  const D = wtdFillClient(wtdBlank(), c);
  D.name = [c.name, c.work].filter(Boolean).join(" – ") || "Worktops";
  wtdEdit(D, true);
}
/* older designs: plain "Pencil round" is the 3 mm one */
function wtdEdgeFix(D) {
  const fix = (v) => (v === "Pencil round" ? "Pencil round 3 mm" : v);
  (D.runs || []).forEach((r) => (r.front = fix(r.front)));
  D.upEdge = fix(D.upEdge);
  return D;
}
/* ---------- the shape: every piece, in mm on the plan (y down, walls at the back) ---------- */
const wtdAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const wtdSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const wtdMul = (a, k) => [a[0] * k, a[1] * k];
const wtdRot = (v) => [-v[1], v[0]];
const wtdDot = (a, b) => a[0] * b[0] + a[1] * b[1];
const wtdLen = (a) => Math.hypot(a[0], a[1]);
const wtdUnit = (a) => {
  const l = wtdLen(a) || 1;
  return [a[0] / l, a[1] / l];
};
/* turn a direction by th radians (towards the front for th > 0), and where two lines cross */
const wtdTurn = (v, th) => {
  const c = Math.abs(Math.cos(th)) < 1e-12 ? 0 : Math.cos(th),
    s = Math.abs(Math.sin(th)) < 1e-12 ? 0 : Math.sin(th);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
};
function wtdX(p1, d1, p2, d2) {
  const cr = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(cr) < 1e-9) return p2;
  const w = wtdSub(p2, p1);
  return wtdAdd(p1, wtdMul(d1, (w[0] * d2[1] - w[1] * d2[0]) / cr));
}
/* a closed outline with the chosen corners rounded (radius) or cut at an angle */
function wtdCorners(pts, which, r, kind) {
  if (!r || kind === "square") return pts;
  const out = [];
  pts.forEach((C, i) => {
    if (!which[i]) return out.push(C);
    const A = pts[(i + pts.length - 1) % pts.length],
      B = pts[(i + 1) % pts.length];
    const rr = Math.min(r, wtdLen(wtdSub(A, C)) / 2, wtdLen(wtdSub(B, C)) / 2);
    const ua = wtdUnit(wtdSub(A, C)),
      ub = wtdUnit(wtdSub(B, C));
    const S0 = wtdAdd(C, wtdMul(ua, rr)),
      E0 = wtdAdd(C, wtdMul(ub, rr));
    if (kind === "angle") return out.push(S0, E0);
    const Ce = wtdAdd(C, wtdAdd(wtdMul(ua, rr), wtdMul(ub, rr)));
    for (let k = 0; k <= 8; k++) {
      const t = (k / 8) * (Math.PI / 2);
      out.push(wtdAdd(Ce, wtdAdd(wtdMul(ub, -rr * Math.cos(t)), wtdMul(ua, -rr * Math.sin(t)))));
    }
  });
  return out;
}
function wtdLayout(D) {
  const P = [];
  let bx0 = 0,
    by0 = 0,
    bx1 = 0,
    by1 = 0;
  (D.runs || []).forEach((r, i) => {
    const win = r.kind === "win";
    const shape = win ? "rect" : r.shape || "rect";
    const L = Math.max(1, wtdNum(r.len, 0)),
      Dp = shape === "circle" ? L : Math.max(1, wtdNum(r.dep, 600));
    const prev = P[i - 1];
    let O = [0, 0],
      d = [1, 0];
    let join = i ? r.join || "in" : "first";
    if (win || shape !== "rect" || (prev && (prev.win || prev.shape !== "rect")))
      join = i ? "sep" : "first";
    /* a corner needn't be square (James, Dec 2026: "sometimes worktops aren't at 90 degrees"): ang is the corner's
       angle, 90 square, 135 a splayed corner; and a run can start offset from the end of the one before ("or start
       off set to the first one") – moved along (offA) and stepped forward (offB, e.g. round a chimney breast), when
       the two pieces aren't joined */
    const ang = Math.max(30, Math.min(175, wtdNum(r.ang, 90) || 90));
    const offA = wtdNum(r.offA, 0) || 0,
      offB = wtdNum(r.offB, 0) || 0;
    const offset = !!(prev && join !== "sep" && (offA || offB));
    if (prev && join !== "sep") {
      const th = (((180 - ang) * Math.PI) / 180) * (join === "out" ? -1 : 1);
      O = wtdAdd(wtdAdd(prev.Be0, wtdMul(prev.d, offA)), wtdMul(prev.n, offB));
      d = join === "in" || join === "out" ? wtdTurn(prev.d, th) : prev.d;
    } else if (prev) {
      /* a separate piece goes beside what's drawn when that's taller than it is wide, else under it */
      const hz = win ? wtdNum(r.horns, 0) : 0;
      O = bx1 - bx0 <= by1 - by0 ? [bx1 + 900 + hz, by0] : [bx0 + hz, by1 + 900];
      d = [1, 0];
    }
    const n = wtdRot(d);
    const Bs = O,
      Be = wtdAdd(O, wtdMul(d, L));
    const pc = {
      r,
      i,
      win,
      shape,
      O,
      d,
      n,
      L,
      D: Dp,
      Bs,
      Be,
      Be0: Be,
      Fe: wtdAdd(Be, wtdMul(n, Dp)),
      Fs: wtdAdd(Bs, wtdMul(n, Dp)),
      join,
      ang,
      offA,
      offB,
      offset,
      sJoint: !!(prev && join !== "sep" && !offset),
      eJoint: false,
    };
    pc.at = (uu, v) => wtdAdd(wtdAdd(pc.O, wtdMul(pc.d, uu)), wtdMul(pc.n, v));
    if (pc.sJoint) {
      prev.eJoint = true;
      const a = prev,
        b = pc,
        Pt = b.O;
      /* the lines each edge lies on: a's back (a.O, a.d) and front (aF), b's back (Pt, b.d) and front (bF); where the
         two fronts cross (Q) is the mitre's outer point – the same sums for a square corner or any other angle */
      const aF = wtdAdd(a.O, wtdMul(a.n, a.D)),
        bF = wtdAdd(Pt, wtdMul(b.n, b.D));
      const Q = wtdX(aF, a.d, bF, b.d);
      if (join === "in") {
        if (r.jt === "mitre") {
          a.Fe = Q;
          b.Fs = Q;
          b.jline = [Pt, Q];
        } else if (r.thr === "this") {
          a.Be = wtdX(a.O, a.d, bF, b.d);
          a.Fe = Q;
          b.Fs = a.Be;
          b.jline = [a.Be, a.Fe];
          b.sType = "wall";
        } else {
          b.Bs = wtdX(Pt, b.d, aF, a.d);
          b.Fs = Q;
          a.Fe = b.Bs;
          b.jline = [b.Bs, b.Fs];
          a.eType = "wall";
        }
      } else if (join === "out") {
        if (r.jt === "mitre") {
          a.Fe = Q;
          b.Fs = Q;
          b.jline = [Pt, Q];
        } else if (r.thr === "this") {
          b.Bs = wtdX(Pt, b.d, aF, a.d);
          b.Fs = Q;
          a.Fe = b.Bs;
          b.jline = [a.Be, a.Fe];
          b.sType = "fin";
        } else {
          a.Be = wtdX(a.O, a.d, bF, b.d);
          a.Fe = Q;
          b.Fs = a.Be;
          b.jline = [Pt, a.Be];
          a.eType = "fin";
        }
      } else b.jline = [b.Bs, b.Fs];
    }
    P.push(pc);
    const hz = win ? wtdNum(r.horns, 0) : 0;
    [pc.at(-hz, 0), pc.at(L + hz, 0), pc.at(L + hz, Dp), pc.at(-hz, Dp)].forEach((p, k) => {
      if (!i && !k) [bx0, by0, bx1, by1] = [p[0], p[1], p[0], p[1]];
      bx0 = Math.min(bx0, p[0]);
      by0 = Math.min(by0, p[1]);
      bx1 = Math.max(bx1, p[0]);
      by1 = Math.max(by1, p[1]);
    });
  });
  /* what each end is: a joint, or (round a corner) against the wall or a finished edge, else the run's own choice */
  P.forEach((pc) => {
    if (pc.win) {
      pc.sType = pc.eType = "wall";
    } else if (pc.shape !== "rect") {
      pc.sType = pc.eType = "fin";
    } else {
      pc.sType = pc.sType || (pc.sJoint ? "joint" : pc.r.sEnd || "wall");
      pc.eType = pc.eType || (pc.eJoint ? "joint" : pc.r.eEnd || "wall");
    }
    pc.backT = pc.shape !== "rect" ? "fin" : pc.r.back === "fin" ? "fin" : "wall";
  });
  P.forEach((pc) => {
    const r = pc.r;
    const u = (p) => wtdDot(wtdSub(p, pc.O), pc.d);
    pc.uMin = Math.max(u(pc.Bs), u(pc.Fs));
    pc.uMax = Math.min(u(pc.Be), u(pc.Fe));
    pc.back = wtdLen(wtdSub(pc.Be, pc.Bs));
    pc.front = wtdLen(wtdSub(pc.Fe, pc.Fs));
    pc.cutL = Math.max(u(pc.Be), u(pc.Fe)) - Math.min(u(pc.Bs), u(pc.Fs));
    /* the outline */
    if (pc.shape === "circle") {
      const c = pc.at(pc.L / 2, pc.L / 2);
      pc.outline = [...Array(48).keys()].map((k) =>
        wtdAdd(c, [
          (Math.cos((k / 48) * 2 * Math.PI) * pc.L) / 2,
          (Math.sin((k / 48) * 2 * Math.PI) * pc.L) / 2,
        ]),
      );
    } else if (pc.shape === "dend") {
      const rr = Math.min(pc.D / 2, pc.L / 2),
        o = [];
      for (let k = 0; k <= 12; k++) {
        const t = -Math.PI / 2 + (k / 12) * Math.PI;
        o.push(pc.at(pc.L - rr + rr * Math.cos(t), pc.D / 2 + rr * Math.sin(t)));
      }
      for (let k = 0; k <= 12; k++) {
        const t = Math.PI / 2 + (k / 12) * Math.PI;
        o.push(pc.at(rr + rr * Math.cos(t), pc.D / 2 + rr * Math.sin(t)));
      }
      pc.outline = o;
    } else if (pc.win) {
      const h = Math.max(0, wtdNum(r.horns, 0)),
        nz = Math.max(0, Math.min(pc.D, wtdNum(r.nose, 0)));
      const L = pc.L,
        Dp = pc.D;
      pc.inner = Dp - nz;
      pc.outline = (
        h && nz
          ? [
              [0, 0],
              [L, 0],
              [L, Dp - nz],
              [L + h, Dp - nz],
              [L + h, Dp],
              [-h, Dp],
              [-h, Dp - nz],
              [0, Dp - nz],
            ]
          : [
              [0, 0],
              [L, 0],
              [L, Dp],
              [0, Dp],
            ]
      ).map(([uu, v]) => pc.at(uu, v));
      pc.cutL = L + 2 * (nz ? h : 0);
      pc.uMin = 0;
      pc.uMax = L;
    } else {
      const fin = (t) => t === "fin";
      const which = [
        fin(pc.backT) && fin(pc.sType),
        fin(pc.backT) && fin(pc.eType),
        fin(pc.eType),
        fin(pc.sType),
      ];
      pc.outline = wtdCorners(
        [pc.Bs, pc.Be, pc.Fe, pc.Fs],
        which,
        wtdNum(r.cornerR, 0),
        r.cornerK || "square",
      );
      pc.rounded = which.some(Boolean) && r.cornerK && r.cornerK !== "square" && +r.cornerR > 0;
      /* Belfast sinks: a notch in the front edge (the front runs from the far end back to the start) */
      const notch = (r.cuts || [])
        .filter((c) => c.t === "belf")
        .map((c) => wtdCutGeo(pc, c))
        .filter((g) => g.u1 > g.u0 && g.v0 < pc.D)
        .sort((a, b) => b.u0 - a.u0);
      if (notch.length) {
        const uu = (p) => wtdDot(wtdSub(p, pc.O), pc.d),
          vv = (p) => wtdDot(wtdSub(p, pc.O), pc.n);
        const o = pc.outline,
          out = [];
        o.forEach((A, k) => {
          out.push(A);
          const B = o[(k + 1) % o.length];
          if (Math.abs(vv(A) - pc.D) > 0.5 || Math.abs(vv(B) - pc.D) > 0.5 || uu(A) <= uu(B))
            return;
          notch.forEach((g) => {
            if (g.u1 <= uu(A) + 0.5 && g.u0 >= uu(B) - 0.5)
              out.push(
                ...wtdCorners(
                  [pc.at(g.u1, pc.D), pc.at(g.u1, g.v0), pc.at(g.u0, g.v0), pc.at(g.u0, pc.D)],
                  [0, 1, 1, 0],
                  g.r,
                  g.r > 0 ? "round" : "square",
                ),
              );
          });
        });
        pc.outline = out;
      }
    }
    if (pc.shape !== "rect") {
      pc.uMin = 0;
      pc.uMax = pc.L;
      pc.cutL = pc.L;
    }
  });
  return P;
}
/* the wall-side lines of a piece (grey), its square-cut ends (dark) – the rest of its outline is finished edge */
function wtdWallSegs(pc) {
  const W = [],
    Q = [],
    F = [];
  if (pc.win) {
    const a = (uu, v) => pc.at(uu, v);
    W.push([a(0, 0), a(pc.L, 0)], [a(0, 0), a(0, pc.inner)], [a(pc.L, 0), a(pc.L, pc.inner)]);
    if (+pc.r.horns > 0 && pc.inner < pc.D)
      W.push(
        [a(-+pc.r.horns, pc.inner), a(0, pc.inner)],
        [a(pc.L, pc.inner), a(pc.L + +pc.r.horns, pc.inner)],
      );
    return { W, Q, F };
  }
  if (pc.shape !== "rect") return { W, Q, F };
  if (pc.backT === "wall") W.push([pc.Bs, pc.Be]);
  [
    [pc.sType, pc.Bs, pc.Fs],
    [pc.eType, pc.Be, pc.Fe],
  ].forEach(([t, a, b]) => {
    if (t === "wall") W.push([a, b]);
    else if (t === "sq") Q.push([a, b]);
    else if (t === "wf") F.push([a, b]);
  });
  return { W, Q, F };
}
/* the LED groove routed underneath a run (James, Dec 2026: "groove underneath for led lighting"): along the run
   from ledFrom to ledTo (empty = the whole run), its centre ledSb back from the front edge, ledW wide, ledD deep */
function wtdLed(pc) {
  const r = pc.r;
  if (!r.led || pc.win || pc.shape !== "rect") return null;
  const u0 = Math.max(
    pc.uMin,
    r.ledFrom === "" || r.ledFrom == null ? pc.uMin : wtdNum(r.ledFrom, pc.uMin),
  );
  const u1 = Math.min(
    pc.uMax,
    r.ledTo === "" || r.ledTo == null ? pc.uMax : wtdNum(r.ledTo, pc.uMax),
  );
  const sb = wtdNum(r.ledSb, 30),
    w = wtdNum(r.ledW, 10),
    dd = wtdNum(r.ledD, 8);
  return u1 > u0 ? { u0, u1, v: pc.D - sb, sb, w, dd } : null;
}
/* what's polished (James, Dec 2026: "the template needs to state the top and edges are polished and which ones and the
   underside like where it overhangs and under the breakfast bar areas"): the top in the slab's finish; every finished
   edge (the front, a finished back, finished or waterfall ends – not edges against a wall, joints or square cuts);
   the underside in a strip wherever the piece overhangs the units – ovF / ovB / ovS / ovE mm in from the front, back,
   start and end (e.g. 300 at the back of a breakfast bar); and the inside edges of undermount sink cut-outs. */
const wtdFinName = (D) => {
  const f = (D.mat || {}).finish;
  return f && f !== "Not chosen yet" && f !== "Not applicable" ? f : "Polished";
};
function wtdOvh(pc) {
  const r = pc.r;
  if (pc.win || pc.shape !== "rect" || !r.ovh) return [];
  const out = [];
  const a = (k) => Math.max(0, Math.min(pc.D, wtdNum(r[k], 0)));
  const al = (k) => Math.max(0, Math.min(pc.uMax - pc.uMin, wtdNum(r[k], 0)));
  if (a("ovF")) out.push(["front", a("ovF"), [pc.uMin, pc.uMax, pc.D - a("ovF"), pc.D]]);
  if (a("ovB")) out.push(["back", a("ovB"), [pc.uMin, pc.uMax, 0, a("ovB")]]);
  if (al("ovS")) out.push(["start end", al("ovS"), [pc.uMin, pc.uMin + al("ovS"), 0, pc.D]]);
  if (al("ovE")) out.push(["far end", al("ovE"), [pc.uMax - al("ovE"), pc.uMax, 0, pc.D]]);
  return out.map(([w, mm, [u0, u1, v0, v1]]) => ({
    w,
    mm,
    pts: [pc.at(u0, v0), pc.at(u1, v0), pc.at(u1, v1), pc.at(u0, v1)],
    mid: pc.at((u0 + u1) / 2, (v0 + v1) / 2),
  }));
}
function wtdPolished(D, pc) {
  const r = pc.r;
  const fin = wtdFinName(D);
  const edges = [];
  if (pc.win) edges.push("front", "both horns");
  else if (pc.shape !== "rect") edges.push("all round");
  else {
    edges.push("front");
    if (pc.backT === "fin") edges.push("back");
    if (pc.sType === "fin") edges.push("start end");
    if (pc.eType === "fin") edges.push("far end");
    if (pc.sType === "wf" || pc.eType === "wf")
      edges.push("waterfall panel (both faces and its edges)");
  }
  const not = [];
  if (!pc.win && pc.shape === "rect") {
    if (pc.backT === "wall") not.push("back (against the wall)");
    [
      ["start", pc.sType],
      ["far", pc.eType],
    ].forEach(([w, t]) => {
      if (t === "wall") not.push(w + " end (against the wall)");
      else if (t === "joint") not.push(w + " end (joint)");
      else if (t === "sq") not.push(w + " end (cut square)");
    });
  }
  const under = wtdOvh(pc).map((o) => `${wtdMm(o.mm)} in from the ${o.w}`);
  const sinks = (r.cuts || []).filter(
    (c) => c.t === "sink" && /Undermount/.test(c.mount || ""),
  ).length;
  return { top: fin, edges, not, under, sinks };
}
/* a cut-out on its piece: its rectangle (u0..u1 along, v0..v1 from the back), round cut-out or hole, and any warning */
function wtdCutGeo(pc, c) {
  const at = wtdNum(c.at, 0);
  if (wtdIsHole(c)) {
    const rr = wtdNum(c.dia, 35) / 2,
      v = wtdNum(c.fbk, 60);
    const warn =
      at - rr < pc.uMin + WTD_GAP ||
      at + rr > pc.uMax - WTD_GAP ||
      v - rr < 20 ||
      v + rr > pc.D - 20
        ? "close to an edge"
        : "";
    return { hole: true, u: at, v, rr, warn };
  }
  if (c.t === "belf") {
    const w = wtdNum(c.w, 0),
      dd = wtdNum(c.d, 0);
    const u0 = at - w / 2,
      u1 = at + w / 2,
      v0 = pc.D - dd;
    let warn = "";
    if (pc.shape !== "rect" || pc.win) warn = "only fits a straight piece";
    else if (u0 < pc.uMin || u1 > pc.uMax || v0 < 0) warn = "runs off the worktop";
    else if (u0 < pc.uMin + WTD_GAP || u1 > pc.uMax - WTD_GAP)
      warn = "leaves less than " + WTD_GAP + " mm of worktop beside it";
    else if (v0 < 60)
      warn =
        "leaves less than 60 mm of worktop behind it – that may have to be a separate strip, check with the manufacturer";
    return { notch: true, u0, u1, v0, v1: pc.D, r: wtdNum(c.r, 0), warn };
  }
  const round = c.sh === "round";
  const w = wtdNum(c.w, 0),
    dd = round ? w : wtdNum(c.d, 0),
    fb = wtdNum(c.fb, 0);
  const u0 = at - w / 2,
    u1 = at + w / 2,
    v1 = pc.D - fb,
    v0 = v1 - dd;
  let warn = "";
  if (u0 < pc.uMin || u1 > pc.uMax || v0 < 0 || fb < 0) warn = "runs off the worktop";
  else if (u0 < pc.uMin + WTD_GAP || u1 > pc.uMax - WTD_GAP || v0 < WTD_GAP || fb < WTD_GAP)
    warn = "less than " + WTD_GAP + " mm of worktop left round it";
  return { hole: false, round, u0, u1, v0, v1, r: wtdNum(c.r, 0), warn };
}
/* a rectangular cut-out's outline with its corner radius */
const wtdCutPts = (pc, g) =>
  wtdCorners(
    [pc.at(g.u0, g.v0), pc.at(g.u1, g.v0), pc.at(g.u1, g.v1), pc.at(g.u0, g.v1)],
    [1, 1, 1, 1],
    g.r,
    g.r > 0 ? "round" : "square",
  );
/* upstands along the back: the stretches of the back edge not taken by a splashback (u from..to) */
function wtdUpSegs(pc) {
  if (!pc.r.up || pc.win || pc.backT !== "wall") return [];
  const u = (p) => wtdDot(wtdSub(p, pc.O), pc.d);
  let segs = [[u(pc.Bs), u(pc.Be)]];
  (pc.r.spl || []).forEach((s) => {
    const a = wtdNum(s.at, 0) - wtdNum(s.w, 0) / 2,
      b = wtdNum(s.at, 0) + wtdNum(s.w, 0) / 2;
    segs = segs.flatMap(([x, y]) =>
      b <= x || a >= y
        ? [[x, y]]
        : [
            [x, a],
            [b, y],
          ].filter(([p, q]) => q - p > 1),
    );
  });
  return segs;
}
const wtdUpEnds = (pc) =>
  pc.r.up && pc.r.upEnds && !pc.win && pc.shape === "rect"
    ? [
        pc.sType === "wall" ? ["start", pc.Bs, pc.Fs] : null,
        pc.eType === "wall" ? ["end", pc.Be, pc.Fe] : null,
      ].filter(Boolean)
    : [];
const wtdEndTxt = (pc, s) => {
  const t = s ? pc.sType : pc.eType;
  return t === "joint" ? "Joint" : WTD_ENDS[t] || "";
};
const wtdJoinTxt = (pc) => {
  const sq = pc.join === "in" || pc.join === "out";
  const angT = sq && Math.round(pc.ang) !== 90 ? ` (${Math.round(pc.ang)}°)` : "";
  if (pc.offset) {
    const bits = [
      pc.offA ? `${wtdMm(Math.abs(pc.offA))} ${pc.offA > 0 ? "along from" : "back from"}` : "",
      pc.offB ? `${wtdMm(Math.abs(pc.offB))} ${pc.offB > 0 ? "forward of" : "back from"}` : "",
    ].filter(Boolean);
    return (
      (sq
        ? (pc.join === "in" ? "Turns an inside corner" : "Turns an outside corner") + angT + ", s"
        : "S") + `tarts ${bits.join(" and ")} the end of ${pc.prevName} (not joined)`
    );
  }
  if (!pc.sJoint) return pc.join === "sep" && pc.i ? "Separate piece" : "";
  const r = pc.r;
  const k =
    (pc.join === "in" ? "Inside corner" : pc.join === "out" ? "Outside corner" : "Straight joint") +
    angT;
  if (pc.join === "straight") return k + " with " + pc.prevName;
  return (
    k +
    " with " +
    pc.prevName +
    " – " +
    (r.jt === "mitre"
      ? "mitre"
      : "butt, " + (r.thr === "this" ? r.name : pc.prevName) + " goes through")
  );
};
const wtdShapeTxt = (pc) => {
  const r = pc.r;
  if (pc.win)
    return `Window board: reveal ${wtdMm(pc.L)}, depth ${wtdMm(pc.D)} (${wtdMm(wtdNum(r.nose, 0))} past the wall)${+r.horns > 0 && +r.nose > 0 ? `, horns ${wtdMm(r.horns)} each side` : ""}`;
  if (pc.shape === "circle") return `Circle, ${wtdMm(pc.L)} diameter`;
  if (pc.shape === "dend") return `Rounded ends (${wtdMm(pc.D / 2)} radius)`;
  return pc.rounded
    ? (r.cornerK === "angle" ? "Corners cut at 45°, " : "Corners rounded, ") +
        wtdMm(r.cornerR) +
        (r.cornerK === "angle" ? " mm" : " mm radius")
    : "";
};
function wtdWarns(D, P) {
  const W = [];
  P.forEach((pc) => {
    if (pc.cutL > WTD_SLAB)
      W.push(
        `${pc.r.name} is ${wtdMm(pc.cutL)} mm long – longer than most slabs (about ${WTD_SLAB} mm), so it will probably need a joint. Check with the manufacturer.`,
      );
    (pc.r.cuts || []).forEach((c) => {
      const g = wtdCutGeo(pc, c);
      if (g.warn) W.push(`${pc.r.name}: the ${WTD_CUTS[c.t].toLowerCase()} ${g.warn}.`);
    });
  });
  return W;
}
/* ---------- edge profiles: a plain section of each (front to the right), in mm for a slab t thick ---------- */
function wtdProfile(name, t) {
  const W = Math.max(3 * t, 50);
  const arc = (cx, cy, r, a0, a1, n) =>
    [...Array(n + 1).keys()].map((k) => {
      const a = a0 + ((a1 - a0) * k) / n;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
  const H = Math.PI / 2;
  let pts,
    extra = [],
    note = "";
  if (/Pencil/.test(name)) {
    const sz = wtdNum((/(\d+(?:\.\d+)?) ?mm/.exec(name) || [])[1], 3);
    const r = Math.min(sz, t / 2 - 0.5);
    note = `${wtdMm(sz)} mm radius`;
    pts = [[0, 0], ...arc(W - r, r, r, -H, 0, 4), ...arc(W - r, t - r, r, 0, H, 4), [0, t]];
  } else if (/Half bullnose/.test(name)) {
    const r = t * 0.8;
    pts = [[0, 0], ...arc(W - r, r, r, -H, 0, 10), [W, t - 1], [W - 1, t], [0, t]];
  } else if (/Full bullnose/.test(name)) {
    pts = [[0, 0], ...arc(W - t / 2, t / 2, t / 2, -H, H, 16), [0, t]];
  } else if (/Chamfer/.test(name)) {
    const c = t * 0.3;
    pts = [
      [0, 0],
      [W - c, 0],
      [W, c],
      [W, t - 1],
      [W - 1, t],
      [0, t],
    ];
  } else if (/Large bevel/.test(name)) {
    const c = t * 0.5;
    pts = [
      [0, 0],
      [W - c, 0],
      [W, c],
      [W, t - 1],
      [W - 1, t],
      [0, t],
    ];
  } else if (/Double bevel/.test(name)) {
    const c = t * 0.25;
    pts = [
      [0, 0],
      [W - c, 0],
      [W, c],
      [W, t - c],
      [W - c, t],
      [0, t],
    ];
  } else if (/Dupont/.test(name)) {
    const r = t * 0.65;
    pts = [[0, 0], [W - 1, 0], [W, 1], ...arc(W - r, t - r, r, 0, H, 10), [0, t]];
  } else if (/Cove/.test(name)) {
    const r = t * 0.4;
    pts = [[0, 0], ...arc(W, 0, r, Math.PI, H, 10), [W, t - 1], [W - 1, t], [0, t]];
  } else if (/Shark nose/.test(name)) {
    pts = [
      [0, 0],
      [W - 1, 0],
      [W, 1],
      [W, t * 0.4],
      [W - t * 0.6, t],
      [0, t],
    ];
  } else if (/Stepped/.test(name)) {
    const a = t * 0.3,
      b = t * 0.4;
    pts = [
      [0, 0],
      [W - a, 0],
      [W - a, b],
      [W, b],
      [W, t - 1],
      [W - 1, t],
      [0, t],
    ];
  } else if (/Ogee/.test(name)) {
    const s = [...Array(13).keys()].map((k) => {
      const f = k / 12;
      return [W - t * 0.55 + t * 0.55 * f, t * 0.55 * (0.5 - 0.5 * Math.cos(Math.PI * f))];
    });
    pts = [[0, 0], ...s, [W, t - 1], [W - 1, t], [0, t]];
  } else if (/apron/.test(name)) {
    const A = 3 * t;
    pts = [
      [0, 0],
      [W, 0],
      [W, A],
      [W - t, A],
      [W - t, t],
      [0, t],
    ];
    extra = [
      [
        [W, 0],
        [W - t, t],
      ],
    ];
    note = `apron ${wtdMm(A)} mm deep`;
  } else {
    pts = [
      [0, 0],
      [W - 1, 0],
      [W, 1],
      [W, t - 1],
      [W - 1, t],
      [0, t],
    ];
  }
  return { pts, extra, note, W, H: /apron/.test(name) ? 3 * t : t };
}
function wtdProfSvg(name, t) {
  const p = wtdProfile(name, wtdNum(t, 20) || 20);
  const pad = 4;
  return `<svg class="wtd-prof" viewBox="${-pad} ${-pad} ${p.W + 2 * pad} ${p.H + 2 * pad}" aria-hidden="true"><polygon points="${p.pts.map((q) => q.map((x) => x.toFixed(1)).join(",")).join(" ")}"/>${p.extra.map(([a, b]) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`).join("")}</svg>`;
}
/* where a run's name goes: in the middle of the widest stretch of the piece clear of cut-outs (inside the piece, so it
   never lands on another run in a U shape); with the wall length outside the wall when nothing is wide enough */
function wtdLabelAt(pc, need) {
  const busy = (pc.r.cuts || [])
    .map((c) => {
      const g = wtdCutGeo(pc, c);
      return g.hole ? [g.u - g.rr - 40, g.u + g.rr + 40] : [g.u0 - 40, g.u1 + 40];
    })
    .sort((a, b) => a[0] - b[0]);
  let best = null,
    at = pc.uMin;
  busy.concat([[pc.uMax, pc.uMax]]).forEach(([a, b]) => {
    if (a - at > (best ? best[1] - best[0] : -1)) best = [at, a];
    at = Math.max(at, b);
  });
  if (best && best[1] - best[0] >= need)
    return { u: (best[0] + best[1]) / 2, v: pc.D / 2, out: false };
  return { u: (pc.uMin + pc.uMax) / 2, v: pc.D, out: true };
}
const wtdBox = (P) => {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  P.forEach((pc) =>
    pc.outline.forEach(([x, y]) => {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }),
  );
  return [x0, y0, x1, y1];
};
const wtdCutName = (c) =>
  c.t === "sink"
    ? "Sink"
    : c.t === "belf"
      ? "Belfast sink"
      : c.t === "hob"
        ? "Hob"
        : c.t === "other"
          ? "Cut-out"
          : WTD_CUTS[c.t];
/* ---------- the plan as a picture (SVG), sized to fit ---------- */
function wtdSvg(D, P, wpx) {
  if (!P.length) return "";
  let [x0, y0, x1, y1] = wtdBox(P);
  const pad = 520;
  x0 -= pad;
  y0 -= pad;
  x1 += pad;
  y1 += pad;
  const W = x1 - x0,
    H = y1 - y0;
  const fs = Math.max(60, Math.min(110, W / 40));
  const pt = (p) => `${(p[0] - x0).toFixed(1)},${(p[1] - y0).toFixed(1)}`;
  const X = (p) => (p[0] - x0).toFixed(1),
    Y = (p) => (p[1] - y0).toFixed(1);
  let g = "";
  const seg = (a, b, cls) =>
    (g += `<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" class="${cls}"/>`);
  P.forEach((pc) => {
    const r = pc.r;
    g += `<polygon points="${pc.outline.map(pt).join(" ")}" class="wtd-pc wtd-ol"/>`;
    const ws = wtdWallSegs(pc);
    ws.W.forEach(([a, b]) => seg(a, b, "wtd-wall"));
    ws.Q.forEach(([a, b]) => seg(a, b, "wtd-sq"));
    ws.F.forEach(([a, b]) => seg(a, b, "wtd-wf"));
    wtdOvh(pc).forEach((o) => {
      g += `<polygon points="${o.pts.map(pt).join(" ")}" class="wtd-ovh"/>`;
    });
    const led = wtdLed(pc);
    if (led) seg(pc.at(led.u0, led.v), pc.at(led.u1, led.v), "wtd-led");
    if (pc.jline) seg(pc.jline[0], pc.jline[1], "wtd-joint");
    wtdUpSegs(pc).forEach(([a, b]) => seg(pc.at(a, -45), pc.at(b, -45), "wtd-up"));
    wtdUpEnds(pc).forEach(([, a, b]) => {
      const off = wtdMul(pc.d, a === pc.Bs ? -45 : 45);
      seg(wtdAdd(a, off), wtdAdd(b, off), "wtd-up");
    });
    (r.spl || []).forEach((s) => {
      const a = wtdNum(s.at, 0) - wtdNum(s.w, 0) / 2,
        b = wtdNum(s.at, 0) + wtdNum(s.w, 0) / 2;
      const q = [pc.at(a, -110), pc.at(b, -110), pc.at(b, -10), pc.at(a, -10)];
      g += `<polygon points="${q.map(pt).join(" ")}" class="wtd-spl"/>`;
    });
    (r.cuts || []).forEach((c) => {
      const cg = wtdCutGeo(pc, c);
      const cls = "wtd-cut" + (cg.warn ? " wtd-warn" : "");
      if (cg.hole) {
        const p = pc.at(cg.u, cg.v);
        g += `<circle cx="${X(p)}" cy="${Y(p)}" r="${Math.max(cg.rr, 18)}" class="${cls}"/>`;
      } else {
        const m = pc.at((cg.u0 + cg.u1) / 2, (cg.v0 + cg.v1) / 2);
        if (cg.notch) {
          /* the notch is part of the piece's outline; outlined in red as well when it doesn't fit */
          if (cg.warn)
            g += `<polygon points="${wtdCutPts(pc, cg).map(pt).join(" ")}" class="${cls}"/>`;
        } else if (cg.round)
          g += `<circle cx="${X(m)}" cy="${Y(m)}" r="${(cg.u1 - cg.u0) / 2}" class="${cls}"/>`;
        else g += `<polygon points="${wtdCutPts(pc, cg).map(pt).join(" ")}" class="${cls}"/>`;
        g += `<text x="${X(m)}" y="${Y(m)}" class="wtd-ct" font-size="${fs * 0.75}" text-anchor="middle"><tspan x="${X(m)}" dy="-0.2em">${esc(wtdCutName(c))}</tspan><tspan x="${X(m)}" dy="1.2em">℄ ${esc(String(c.at))}</tspan></text>`;
      }
    });
    /* the run's size, outside its back edge; its name inside it (or with the size when there's no room) */
    const ang = (Math.atan2(pc.d[1], pc.d[0]) * 180) / Math.PI;
    const up = ang > 90 || ang < -90 ? ang + 180 : ang;
    const mb =
      pc.shape === "circle"
        ? pc.at(pc.L / 2, -fs * 1.2)
        : pc.at(pc.L / 2, -fs * 1.6 - ((r.spl || []).length ? 110 : 0));
    const la = wtdLabelAt(pc, fs * 12);
    const nm = `${esc(r.name || "Run")} · ${pc.shape === "circle" ? "Ø " + wtdMm(pc.L) : wtdMm(pc.cutL) + " × " + wtdMm(pc.D)}`;
    g += `<text x="${X(mb)}" y="${Y(mb)}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" class="wtd-dim" transform="rotate(${up.toFixed(1)} ${X(mb)} ${Y(mb)})">${pc.shape === "circle" ? "" : wtdMm(pc.L)}${la.out ? `<tspan class="wtd-nm" font-weight="400">${pc.shape === "circle" ? "" : " – "}${nm}</tspan>` : ""}</text>`;
    if (!la.out) {
      const mc = pc.at(la.u, la.v);
      g += `<text x="${X(mc)}" y="${Y(mc)}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" class="wtd-nm" transform="rotate(${up.toFixed(1)} ${X(mc)} ${Y(mc)})">${nm}</text>`;
    }
  });
  return `<svg class="wtd-svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" style="max-width:${wpx || 900}px" role="img" aria-label="Plan of the worktops">${g}</svg>`;
}
/* ---------- extra pieces: loose pieces cut from the same slab that aren't part of the templated worktops (James, Dec
   2026: "round works or extra worktop that wouldn't be part of the template drawing … like a block board … with
   different angle") – a chopping block, a round board, a shelf, a piece with one or both ends cut at an angle. Kept in
   D.extras [{ id, name, shape, len, wid, ang, rad, th, qty, edge, notes }]; drawn on their own on the PDF and in the
   DXF, never in the plan. ---------- */
const WTD_XSHAPES = {
  rect: "Rectangle (e.g. a chopping block)",
  round: "Round",
  dend: "Rounded ends",
  angle: "One end cut at an angle",
  angle2: "Both ends cut at an angle",
};
function wtdExtra(n) {
  return {
    id: newId(),
    name: "Extra piece " + n,
    shape: "rect",
    len: 450,
    wid: 300,
    ang: 45,
    rad: 0,
    th: "",
    qty: 1,
    edge: WTD_EDGES[1],
    notes: "",
  };
}
/* its outline in mm (x along, y across), and what it is in words */
function wtdExtraPts(x) {
  const L = Math.max(1, wtdNum(x.len, 0)),
    W = x.shape === "round" ? L : Math.max(1, wtdNum(x.wid, 0));
  if (x.shape === "round")
    return [...Array(48).keys()].map((k) => [
      L / 2 + (Math.cos((k / 48) * 2 * Math.PI) * L) / 2,
      L / 2 + (Math.sin((k / 48) * 2 * Math.PI) * L) / 2,
    ]);
  if (x.shape === "dend") {
    const rr = Math.min(W / 2, L / 2),
      o = [];
    for (let k = 0; k <= 12; k++) {
      const t = -Math.PI / 2 + (k / 12) * Math.PI;
      o.push([L - rr + rr * Math.cos(t), W / 2 + rr * Math.sin(t)]);
    }
    for (let k = 0; k <= 12; k++) {
      const t = Math.PI / 2 + (k / 12) * Math.PI;
      o.push([rr + rr * Math.cos(t), W / 2 + rr * Math.sin(t)]);
    }
    return o;
  }
  if (x.shape === "angle" || x.shape === "angle2") {
    const a = Math.max(0, Math.min(75, wtdNum(x.ang, 45)));
    const off = Math.min(L / (x.shape === "angle2" ? 2 : 1) - 1, W * Math.tan((a * Math.PI) / 180));
    return x.shape === "angle2"
      ? [
          [0, 0],
          [L, 0],
          [L - off, W],
          [off, W],
        ]
      : [
          [0, 0],
          [L, 0],
          [L - off, W],
          [0, W],
        ];
  }
  const rad = wtdNum(x.rad, 0);
  return wtdCorners(
    [
      [0, 0],
      [L, 0],
      [L, W],
      [0, W],
    ],
    [1, 1, 1, 1],
    rad,
    rad > 0 ? "round" : "square",
  );
}
function wtdExtraTxt(x, th) {
  const L = wtdMm(wtdNum(x.len, 0)),
    W = wtdMm(wtdNum(x.wid, 0)),
    t = wtdNum(x.th, 0) || th;
  const size =
    (x.shape === "round" ? `${L} dia` : `${L} x ${W}`) + (t ? ` x ${wtdMm(t)} thick` : "");
  const a = wtdMm(Math.max(0, Math.min(75, wtdNum(x.ang, 45))));
  const shape =
    x.shape === "angle"
      ? `one end cut at ${a}° (back ${L}, front shorter)`
      : x.shape === "angle2"
        ? `both ends cut at ${a}°`
        : x.shape === "dend"
          ? "rounded ends"
          : x.shape === "round"
            ? "round"
            : +x.rad > 0
              ? `corners rounded ${wtdMm(x.rad)} mm`
              : "square corners";
  return { size, shape };
}
function wtdExtraSvg(x) {
  const pts = wtdExtraPts(x);
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs) || 1,
    h = Math.max(...ys) - Math.min(...ys) || 1;
  const pad = Math.max(w, h) * 0.06;
  return `<svg class="wtd-xsvg" viewBox="${-pad} ${-pad} ${w + 2 * pad} ${h + 2 * pad}" aria-hidden="true"><polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" style="stroke-width:${(Math.max(w, h) / 120).toFixed(1)}"/></svg>`;
}
function wtdExtraCard(D, x, xi) {
  const f = (k, l, extra) =>
    `<label>${l}<input data-x="${xi}" data-xf="${k}" value="${esc(x[k] == null ? "" : String(x[k]))}" ${extra || 'type="number" min="0" step="1" inputmode="numeric"'}></label>`;
  const sel = (k, l, pairs) =>
    `<label>${l}${wtdSel(pairs, x[k], `data-x="${xi}" data-xf="${k}"`)}</label>`;
  return `<div class="card wtd-run wtd-xcard"><div class="wtd-run-h"><input class="wtd-rname" data-x="${xi}" data-xf="name" maxlength="40" value="${esc(x.name || "")}" aria-label="Name of this piece"><span class="who">not on the template</span><button type="button" class="linkdanger wtd-xdel" data-x="${xi}">Remove</button></div>
    <div class="wtd-xrow"><div class="wtd-xprev" data-x="${xi}">${wtdExtraSvg(x)}</div><div class="wtd-g">
    ${sel("shape", "Shape", Object.entries(WTD_XSHAPES))}
    ${f("len", x.shape === "round" ? "Diameter (mm)" : "Length (mm)")}
    ${x.shape === "round" ? "" : f("wid", "Width (mm)")}
    ${x.shape === "angle" || x.shape === "angle2" ? f("ang", "Angle of the cut, from square (°)") : ""}
    ${x.shape === "rect" ? f("rad", "Corner radius (mm)") : ""}
    ${f("th", "Thickness (mm)", `type="number" min="0" step="1" inputmode="numeric" placeholder="Same as the worktop"`)}
    ${f("qty", "How many")}
    <label>Edges${wtdSel(wtdPairs(WTD_EDGES), x.edge, `data-x="${xi}" data-xf="edge"`)}</label>
    ${f("notes", "Notes", 'maxlength="120" autocomplete="off" placeholder="e.g. Chopping block, feet underneath"')}</div></div></div>`;
}
/* ---------- the designs list ---------- */
function wtdHome() {
  if (!ownerMode()) return;
  const L = wtdList();
  openViewer(`<div class="wtd-page"><h2>🪨 Worktop designer</h2>
    <div class="who">Draw the worktops, window boards, upstands and splashbacks to size – runs, corners, round and shaped pieces, edges, joints, sink, hob and tap cut-outs – and send a measured drawing (PDF) to the client, or the PDF and a CAD file (DXF) to the manufacturer, with everything they need to price and make them.</div>
    <div class="actions"><button type="button" class="btn primary" id="wtd-new">＋ New worktop design</button></div>
    ${
      L.length
        ? `<div class="flabel">Saved designs (${L.length})</div><div class="wtd-list">${L.map(
            (d) =>
              `<button type="button" class="btn wtd-open" data-id="${esc(d.id)}"><b>${esc(d.name || "Worktops")}</b><small class="who">${esc([d.site ? siteLabel(d.site) : d.client, (d.mat && [d.mat.type, d.mat.colour].filter(Boolean).join(" ")) || "", d.updated ? new Date(d.updated).toLocaleDateString("en-GB") : ""].filter(Boolean).join(" · "))}</small></button>`,
          ).join("")}</div>`
        : `<div class="empty"><strong>No worktop designs yet</strong>Tap “New worktop design” to start.</div>`
    }</div>`);
  $("wtd-new").onclick = () => wtdEdit(wtdBlank(), true);
  document.querySelectorAll(".wtd-open").forEach(
    (b) =>
      (b.onclick = () => {
        const d = wtdList().find((x) => x.id === b.dataset.id);
        if (d) wtdEdit(JSON.parse(JSON.stringify(d)), false);
      }),
  );
}
/* ---------- the editor ---------- */
function wtdSel(opts, cur, attrs) {
  return `<select ${attrs}>${opts
    .map(
      ([v, l]) =>
        `<option value="${esc(v)}"${String(v) === String(cur) ? " selected" : ""}>${esc(l)}</option>`,
    )
    .join("")}</select>`;
}
const wtdPairs = (a) => a.map((x) => [x, x]);
function wtdCutRow(ri, ci, c, pc) {
  const f = (k, l, v, extra) =>
    `<label>${l}<input data-r="${ri}" data-c="${ci}" data-cf="${k}" value="${esc(v == null ? "" : String(v))}" ${extra || 'type="number" min="0" step="1" inputmode="numeric"'}></label>`;
  const sel = (k, l, opts) =>
    `<label>${l}${wtdSel(opts, c[k], `data-r="${ri}" data-c="${ci}" data-cf="${k}"`)}</label>`;
  const g = pc ? wtdCutGeo(pc, c) : {};
  let h = `<div class="wtd-cut-row card"><div class="wtd-cut-h"><b>${esc(WTD_CUTS[c.t])}</b><button type="button" class="linkdanger wtd-cdel" data-r="${ri}" data-c="${ci}" aria-label="Remove this ${esc(WTD_CUTS[c.t].toLowerCase())}">Remove</button></div>${c.t === "belf" ? `<div class="who">The sink sits under the worktop with its front showing, so the worktop has a notch cut out of its front edge.</div>` : ""}<div class="wtd-g">`;
  h += f("at", "Centre from start of run (mm)", c.at);
  if (c.t === "belf") {
    h += f("w", "Gap in the worktop, side to side (mm)", c.w);
    h += f("d", "Cut back from the front edge (mm)", c.d);
    h += f("r", "Radius of the back corners (mm)", c.r);
    h += sel(
      "pos",
      "Sink front",
      wtdPairs([
        "Sink front stands proud of the units",
        "Sink front flush with the units",
        "Sink front set back",
      ]),
    );
    h += sel("drain", "Drainer grooves", wtdPairs(["None", "Left", "Right", "Both sides"]));
    h += f("model", "Make and model", c.model, 'maxlength="80" autocomplete="off"');
  } else if (wtdIsHole(c)) {
    h += f("fbk", "Centre from back edge (mm)", c.fbk);
    h += f("dia", "Hole size Ø (mm)", c.dia);
    if (c.t === "hole")
      h += f(
        "note",
        "What it's for",
        c.note,
        'maxlength="60" autocomplete="off" placeholder="e.g. Soap dispenser, boiling water tap"',
      );
  } else {
    if (c.t !== "hob")
      h += sel("sh", "Shape", [
        ["rect", "Square / oblong"],
        ["round", "Round"],
      ]);
    h += f("fb", "Set back from front edge (mm)", c.fb);
    h += f("w", c.sh === "round" ? "Diameter (mm)" : "Width (mm)", c.w);
    if (c.sh !== "round") {
      h += f("d", "Front to back (mm)", c.d);
      h += f("r", "Corner radius (mm)", c.r);
    }
  }
  if (c.t === "sink")
    h +=
      sel("mount", "Fitted", wtdPairs(["Undermount", "Inset (sits on top)", "Flush fit"])) +
      sel("drain", "Drainer grooves", wtdPairs(["None", "Left", "Right", "Both sides"]));
  if (c.t === "hob") h += sel("mount", "Fitted", wtdPairs(["Inset", "Flush fit"]));
  if (c.t === "sink" || c.t === "hob")
    h += f("model", "Make and model", c.model, 'maxlength="80" autocomplete="off"');
  if (c.t === "other") h += f("note", "What it's for", c.note, 'maxlength="80" autocomplete="off"');
  h += `</div>${g.warn ? `<div class="wtd-wmsg">⚠ ${esc(g.warn)}</div>` : ""}</div>`;
  return h;
}
function wtdSplRow(ri, si, s) {
  const f = (k, l, v, extra) =>
    `<label>${l}<input data-r="${ri}" data-s="${si}" data-sf="${k}" value="${esc(v == null ? "" : String(v))}" ${extra || 'type="number" min="0" step="1" inputmode="numeric"'}></label>`;
  return `<div class="wtd-cut-row card"><div class="wtd-cut-h"><b>Splashback</b><button type="button" class="linkdanger wtd-sdel" data-r="${ri}" data-s="${si}">Remove</button></div><div class="wtd-g">${f("at", "Centre from start of run (mm)", s.at)}${f("w", "Width (mm)", s.w)}${f("h", "Height (mm)", s.h)}${f("note", "Where / notes", s.note, 'maxlength="80" autocomplete="off" placeholder="e.g. Behind the hob, up to the cooker hood"')}</div></div>`;
}
function wtdWinCard(D, r, i, pc) {
  const num = (k, l) =>
    `<label>${l}<input data-r="${i}" data-f="${k}" type="number" min="0" step="1" inputmode="numeric" value="${esc(String(r[k] == null ? "" : r[k]))}"></label>`;
  return `<div class="card wtd-run" data-ri="${i}"><div class="wtd-run-h"><input class="wtd-rname" data-r="${i}" data-f="name" maxlength="40" value="${esc(r.name || "")}" aria-label="Name of this window board"><span class="who">${pc ? `cut size ${wtdMm(pc.cutL)} × ${wtdMm(pc.D)} mm` : ""}</span><button type="button" class="linkdanger wtd-rdel" data-r="${i}">Remove</button></div>
    <div class="who">🪟 A window board: the back sits against the window frame, the ends go into the reveals; the horns (ears) run past the reveal along the wall.</div>
    <div class="wtd-g">${num("len", "Reveal width, wall to wall (mm)")}${num("dep", "Depth, frame to front edge (mm)")}${num("nose", "Sticks out past the wall face (mm)")}${num("horns", "Horns each side (mm)")}
    <label>Front edge${wtdSel(wtdPairs(WTD_EDGES), r.front, `data-r="${i}" data-f="front"`)}${wtdProfSvg(r.front, (D.mat || {}).th)}</label></div></div>`;
}
function wtdRunCard(D, r, i, pc) {
  if (r.kind === "win") return wtdWinCard(D, r, i, pc);
  const sel = (k, pairs) => wtdSel(pairs, r[k], `data-r="${i}" data-f="${k}"`);
  const num = (k, l) =>
    `<label>${l}<input data-r="${i}" data-f="${k}" type="number" min="1" step="1" inputmode="numeric" value="${esc(String(r[k] == null ? "" : r[k]))}"></label>`;
  const prevR = i ? D.runs[i - 1] : null;
  const canJoin =
    i &&
    prevR.kind !== "win" &&
    (prevR.shape || "rect") === "rect" &&
    (r.shape || "rect") === "rect";
  const join = canJoin ? r.join : i ? "sep" : "first";
  const off = !!(canJoin && join !== "sep" && (+r.offA || +r.offB));
  const isCorner = join === "in" || join === "out";
  const next = D.runs[i + 1];
  const nextJoined =
    next &&
    next.kind !== "win" &&
    next.join !== "sep" &&
    !(+next.offA || +next.offB) &&
    (next.shape || "rect") === "rect" &&
    (r.shape || "rect") === "rect";
  const alone = !i || join === "sep";
  const numS = (k, l) =>
    `<label>${l}<input data-r="${i}" data-f="${k}" type="number" step="1" inputmode="decimal" value="${esc(String(r[k] == null ? "" : r[k]))}"></label>`;
  const shape = alone && !nextJoined ? r.shape || "rect" : "rect";
  const prevName = prevR ? prevR.name || "the run before" : "";
  const th = (D.mat || {}).th;
  return `<div class="card wtd-run" data-ri="${i}"><div class="wtd-run-h"><input class="wtd-rname" data-r="${i}" data-f="name" maxlength="40" value="${esc(r.name || "")}" aria-label="Name of this run"><span class="who">${pc ? `cut size ${wtdMm(pc.cutL)} × ${wtdMm(pc.D)} mm` : ""}</span>${D.runs.length > 1 ? `<button type="button" class="linkdanger wtd-rdel" data-r="${i}">Remove run</button>` : ""}</div>
    ${canJoin ? `<label>How it joins ${esc(prevName)}${sel("join", Object.entries(WTD_JOIN))}</label>` : i ? `<div class="who">A separate piece.</div>` : `<div class="who">The first run, along the back wall.</div>`}
    ${isCorner ? `<div class="wtd-g">${numS("ang", "Corner angle (°) – 90 is square, 135 a splayed corner")}</div>` : ""}
    ${
      canJoin && join !== "sep"
        ? `<div class="wtd-g">${numS("offA", "Start moved along from the end of " + esc(prevName) + " (mm)")}${numS("offB", "Start stepped forward, e.g. round a chimney breast (mm)")}</div><div class="who">Leave both at 0 when it joins ${esc(prevName)}. With a step or a gap the two pieces aren't joined, so set each end yourself.</div>`
        : ""
    }
    ${
      isCorner && !off
        ? `<div class="wtd-g"><label>Corner joint${sel("jt", [
            ["butt", "Butt joint"],
            ["mitre", "Mitre (diagonal)"],
          ])}</label>${
            r.jt === "mitre"
              ? ""
              : `<label>Which goes through to the corner${sel("thr", [
                  ["prev", esc(prevName)],
                  ["this", esc(r.name || "This run")],
                ])}</label>`
          }</div>`
        : ""
    }
    ${alone && !nextJoined ? `<label>Shape${sel("shape", Object.entries(WTD_SHAPES))}</label>` : ""}
    <div class="wtd-g">${shape === "circle" ? num("len", "Diameter (mm)") : num("len", isCorner || join === "straight" ? "Length along the wall, from the corner or joint (mm)" : alone && join === "sep" ? "Length (mm)" : "Length along the wall (mm)")}${shape === "circle" ? "" : num("dep", "Depth, front to back (mm)")}</div>
    <div class="wtd-g"><label>${shape === "rect" ? "Front edge" : "Edge"}${sel("front", wtdPairs(WTD_EDGES))}${wtdProfSvg(r.front, th)}</label>
      ${shape !== "rect" || (i && join !== "sep" && !off) ? "" : `<label>Start end${sel("sEnd", Object.entries(WTD_ENDS))}</label>`}
      ${shape !== "rect" || nextJoined ? "" : `<label>Far end${sel("eEnd", Object.entries(WTD_ENDS))}</label>`}
      ${
        shape !== "rect"
          ? ""
          : `<label>Back edge${sel("back", [
              ["wall", "Against a wall"],
              ["fin", "Finished (island or breakfast bar)"],
            ])}</label>`
      }
      ${
        shape !== "rect"
          ? ""
          : `<label>Corners where finished edges meet${sel("cornerK", [
              ["square", "Square"],
              ["round", "Rounded"],
              ["angle", "Cut at an angle"],
            ])}</label>${r.cornerK && r.cornerK !== "square" ? num("cornerR", r.cornerK === "angle" ? "Size of the cut (mm)" : "Radius (mm)") : ""}`
      }</div>
    ${shape === "rect" && r.back !== "fin" ? `<label class="tick"><input type="checkbox" data-r="${i}" data-f="up" ${r.up ? "checked" : ""}> <span>Upstand along the back (${esc(String(D.upH || 100))} mm high)</span></label>${r.up ? `<label class="tick"><input type="checkbox" data-r="${i}" data-f="upEnds" ${r.upEnds ? "checked" : ""}> <span>Upstands up the end walls too</span></label>` : ""}` : ""}
    ${shape === "rect" && (r.sEnd === "wf" || r.eEnd === "wf") ? `<div class="wtd-g">${num("wfH", "Waterfall drop, top of the worktop to the floor (mm)")}</div><div class="who">The waterfall panel is mitred to the top, so the grain or veining carries on down to the floor.</div>` : ""}
    ${shape === "rect" ? `<label class="tick"><input type="checkbox" data-r="${i}" data-f="ovh" ${r.ovh ? "checked" : ""}> <span>✨ Underside polished where it overhangs (e.g. a breakfast bar)</span></label>${r.ovh ? `<div class="who">How far it overhangs the units on each side – the underside is polished that far in.</div><div class="wtd-g">${numS("ovF", "Overhang at the front (mm)")}${numS("ovB", "Overhang at the back (mm)")}${numS("ovS", "Overhang at the start end (mm)")}${numS("ovE", "Overhang at the far end (mm)")}</div>` : ""}` : ""}
    ${shape === "rect" ? `<label class="tick"><input type="checkbox" data-r="${i}" data-f="led" ${r.led ? "checked" : ""}> <span>💡 LED groove routed underneath</span></label>${r.led ? `<div class="wtd-g">${numS("ledSb", "Groove centre, back from the front edge (mm)")}${numS("ledW", "Groove width (mm)")}${numS("ledD", "Groove depth (mm)")}${numS("ledFrom", "Starts, from the start of the run (mm) – blank for the whole run")}${numS("ledTo", "Stops, from the start of the run (mm) – blank for the whole run")}</div>` : ""}` : ""}
    ${(r.spl || []).map((s, si) => wtdSplRow(i, si, s)).join("")}
    ${(r.cuts || []).map((c, ci) => wtdCutRow(i, ci, c, pc)).join("")}
    <div class="actions wtd-adds">${Object.entries(WTD_CUTS)
      .filter(([k]) => k !== "belf" || shape === "rect")
      .map(
        ([k, l]) =>
          `<button type="button" class="btn wtd-cadd" data-r="${i}" data-t="${k}">＋ ${esc(l)}</button>`,
      )
      .join(
        "",
      )}${shape === "rect" && r.back !== "fin" ? `<button type="button" class="btn wtd-sadd" data-r="${i}">＋ Splashback</button>` : ""}</div></div>`;
}
function wtdEdit(D, isNew) {
  if (!ownerMode()) return;
  wtdEdgeFix(D);
  WTD_CUR = { D, saved: !isNew };
  const sites = (S.sites || []).filter((x) => !x.archived && x.name).map((x) => x.name);
  const P = wtdLayout(D);
  P.forEach((pc, i) => (pc.prevName = i ? D.runs[i - 1].name || "the run before" : ""));
  const m = D.mat || {};
  const tops = D.runs.filter((r) => r.kind !== "win"),
    wins = D.runs.filter((r) => r.kind === "win");
  const card = (r) => {
    const i = D.runs.indexOf(r);
    return wtdRunCard(D, r, i, P[i]);
  };
  openViewer(`<div class="wtd-page" id="wtd">
    <div class="actions"><button type="button" class="btn" id="wtd-back">‹ All worktop designs</button></div>
    <h2>🪨 ${esc(D.name || "New worktop design")}</h2>
    <div class="card"><div class="wtd-g">
      <label>Name<input id="wtd-name" maxlength="80" value="${esc(D.name || "")}" placeholder="e.g. 12 High Street – kitchen" autocomplete="off"></label>
      <label>Job${wtdSel([["", "Not on a job"]].concat(sites.map((s) => [s, siteLabel(s)])), D.site || "", 'id="wtd-site"')}</label>
      <label>Client or enquiry${wtdSel(
        [["", "Not on the client list – type below"]].concat(
          wtdClients().map((c) => [
            c.id,
            [c.name, c.work, c.stage === "enquiry" ? "enquiry" : ""].filter(Boolean).join(" – "),
          ]),
        ),
        D.clientId || "",
        'id="wtd-cl"',
      )}</label></div>
      <div class="flabel">Client's details</div>
      <div class="wtd-g">
      <label>Client's name<input id="wtd-client" data-c="client" maxlength="80" value="${esc(D.client || "")}" autocomplete="off"></label>
      <label>Phone<input data-c="cPhone" type="tel" maxlength="30" value="${esc(D.cPhone || "")}" autocomplete="off"></label>
      <label>Email<input data-c="cEmail" type="email" maxlength="120" value="${esc(D.cEmail || "")}" autocomplete="off"></label>
      ${apField("Address", D.cAddr || "", { attr: 'data-c="cAddr"', pc: false, style: "grid-column:1/-1" })}
      <label>Postcode<input data-c="cPc" maxlength="10" value="${esc(D.cPc || "")}" autocomplete="off" style="text-transform:uppercase"></label></div></div>
    <div class="flabel">Material</div>
    <div class="card"><div class="wtd-g">
      <label>Type${wtdSel(wtdPairs(WTD_MATS), m.type, 'id="wtd-mt" data-m="type"')}</label>
      <label>Make / brand<input data-m="make" maxlength="60" value="${esc(m.make || "")}" autocomplete="off"></label>
      <label>Colour / name<input data-m="colour" maxlength="60" value="${esc(m.colour || "")}" autocomplete="off"></label>
      <label>Finish${wtdSel(wtdPairs(WTD_FIN), m.finish, 'data-m="finish"')}</label>
      <label>Thickness (mm)<input data-m="th" type="number" min="1" step="1" inputmode="numeric" value="${esc(String(m.th || ""))}"></label></div></div>
    <div class="flabel">The plan</div>
    <div class="card wtd-plan" id="wtd-plan">${wtdSvg(D, P)}</div>
    <div class="wtd-key who"><span><i class="wtd-k wtd-kw"></i> Against a wall</span><span><i class="wtd-k wtd-kf"></i> Finished edge (polished)</span><span><i class="wtd-k wtd-kov"></i> Underside polished</span><span><i class="wtd-k wtd-kj"></i> Joint</span><span><i class="wtd-k wtd-ku"></i> Upstand</span><span><i class="wtd-k wtd-ks"></i> Splashback</span><span><i class="wtd-k wtd-kwf"></i> Waterfall end</span><span><i class="wtd-k wtd-kled"></i> LED groove (underneath)</span></div>
    <div id="wtd-warns"></div>
    <div class="flabel">Worktops</div>
    ${tops.map(card).join("")}
    <div class="actions"><button type="button" class="btn" id="wtd-radd">＋ Add a run</button></div>
    <div class="flabel">Window boards</div>
    ${wins.map(card).join("") || `<div class="who">None yet.</div>`}
    <div class="actions"><button type="button" class="btn" id="wtd-wadd">＋ Add a window board</button></div>
    <div class="flabel">Extra pieces – not part of the template</div>
    <div class="who">Loose pieces cut to size from the same slab: a chopping block, a round board, a shelf, a piece with an angled end. They go on the PDF on their own, not on the plan.</div>
    ${(D.extras || []).map((x, xi) => wtdExtraCard(D, x, xi)).join("")}
    <div class="actions"><button type="button" class="btn" id="wtd-xadd">＋ Add an extra piece</button></div>
    <div class="flabel">Upstands, splashbacks and notes</div>
    <div class="card"><div class="wtd-g"><label>Upstand height (mm)<input id="wtd-uph" type="number" min="0" step="1" inputmode="numeric" value="${esc(String(D.upH == null ? "" : D.upH))}"></label>
      <label>Upstand thickness (mm)<input id="wtd-upth" type="number" min="0" step="1" inputmode="numeric" placeholder="Same as the worktop" value="${esc(String(D.upTh == null ? "" : D.upTh))}"></label>
      <label>Upstand top edge${wtdSel(wtdPairs(WTD_EDGES), D.upEdge || "Square (eased arris)", 'id="wtd-upedge"')}</label>
      <label>Splashback thickness (mm)<input id="wtd-splth" type="number" min="0" step="1" inputmode="numeric" placeholder="Same as the worktop" value="${esc(String(D.splTh == null ? "" : D.splTh))}"></label></div>
      <label class="tick"><input type="checkbox" id="wtd-tpl" ${D.template !== false ? "checked" : ""}> <span>Ask them to template on site once the units are fitted</span></label>
      <label>Notes<textarea id="wtd-notes" rows="3" maxlength="1500" placeholder="e.g. Walls out of square – allow for scribing. Delivery to first floor.">${esc(D.notes || "")}</textarea></label></div>
    <div class="flabel">Photos</div>
    <div class="card"><div class="who">Photos of the kitchen, the units, the walls or the sink and hob – they go on the PDF with a note under each.</div>
      <div class="wtd-photos">${(D.photos || [])
        .map(
          (ph, pi) =>
            `<div class="wtd-ph"><img src="${esc(blobUrl(ph.id))}" alt="${esc(ph.cap || "Photo " + (pi + 1))}"><input data-ph="${pi}" maxlength="120" value="${esc(ph.cap || "")}" placeholder="Note, e.g. Wall behind the sink" aria-label="Note for photo ${pi + 1}" autocomplete="off"><button type="button" class="linkdanger wtd-phdel" data-ph="${pi}">Remove</button></div>`,
        )
        .join("")}</div>
      <div class="actions"><label class="btn fhpickbtn">📷 Take a photo<input type="file" class="wtd-phin" accept="image/*" capture="environment"></label><label class="btn fhpickbtn">🖼 Choose photos<input type="file" class="wtd-phin" accept="image/*" multiple></label></div></div>
    <div class="actions wtd-out"><button type="button" class="btn primary" id="wtd-send">📧 Send</button><button type="button" class="btn" id="wtd-pdf">📄 PDF drawing</button><button type="button" class="btn" id="wtd-3d">🧊 3D view</button><button type="button" class="btn" id="wtd-dxf">📐 DXF (CAD file)</button>${WTD_CUR.saved ? `<button type="button" class="linkdanger" id="wtd-del">Delete this design</button>` : ""}</div>
    <div class="who" id="wtd-st">${WTD_CUR.saved ? "Saved." : "It's saved as soon as you change something."}</div></div>`);
  wtdWarnBox();
  wtdWire();
}
function wtdWarnBox() {
  const D = WTD_CUR.D;
  const W = wtdWarns(D, wtdLayout(D));
  const box = $("wtd-warns");
  if (box)
    box.innerHTML = W.length
      ? `<div class="notice warn">${W.map((w) => "⚠ " + esc(w)).join("<br>")}</div>`
      : "";
}
/* after typing: the plan, the cut sizes and warnings, then save (the form stays as it is, so typing isn't lost) */
function wtdQuick() {
  const D = WTD_CUR.D;
  const P = wtdLayout(D);
  P.forEach((pc, i) => (pc.prevName = i ? D.runs[i - 1].name || "the run before" : ""));
  $("wtd-plan").innerHTML = wtdSvg(D, P);
  document.querySelectorAll("#wtd .wtd-run").forEach((el) => {
    const pc = P[+el.dataset.ri];
    const s = el.querySelector(".wtd-run-h .who");
    if (s && pc) s.textContent = `cut size ${wtdMm(pc.cutL)} × ${wtdMm(pc.D)} mm`;
  });
  wtdWarnBox();
  wtdSaveSoon();
}
function wtdSaveSoon() {
  clearTimeout(WTD_SAVE_T);
  const st = $("wtd-st");
  if (st) st.textContent = "Saving…";
  WTD_SAVE_T = setTimeout(wtdSaveNow, 700);
}
async function wtdSaveNow() {
  clearTimeout(WTD_SAVE_T);
  WTD_SAVE_T = null;
  if (!WTD_CUR) return;
  const D = WTD_CUR.D;
  const rec = JSON.parse(JSON.stringify(D));
  delete rec.id;
  rec.kind = "worktop";
  rec.updated = Date.now();
  try {
    await S.db.doc("todos/" + D.id).set(rec);
    D.updated = rec.updated;
    WTD_CUR.saved = true;
    const st = $("wtd-st");
    if (st) st.textContent = "Saved.";
  } catch (e) {
    const st = $("wtd-st");
    if (st) st.textContent = "Couldn't save – check your signal.";
  }
}
const WTD_TXT = ["name", "model", "note", "mount", "drain", "sh"];
function wtdWire() {
  const root = $("wtd");
  const D = WTD_CUR.D;
  const full = () => {
    const vb = $("viewer-body");
    const sy = vb ? vb.scrollTop : 0,
      wy = window.scrollY;
    wtdEdit(D, !WTD_CUR.saved);
    wtdSaveSoon();
    if (vb) vb.scrollTop = sy;
    window.scrollTo(0, wy);
  };
  $("wtd-back").onclick = async () => {
    if (WTD_SAVE_T) await wtdSaveNow();
    WTD_CUR = null;
    wtdHome();
  };
  $("wtd-name").oninput = (e) => {
    D.name = e.target.value;
    wtdSaveSoon();
  };
  $("wtd-site").onchange = (e) => {
    D.site = e.target.value;
    if (D.site && !D.client) {
      const c = siteClient(D.site);
      if (c && c.name) {
        wtdFillClient(D, c);
        return full();
      }
    }
    wtdSaveSoon();
  };
  $("wtd-cl").onchange = (e) => {
    const c = wtdClients().find((x) => x.id === e.target.value);
    D.clientId = c ? c.id : "";
    if (c) {
      wtdFillClient(D, c);
      if (!D.name) D.name = [c.name, c.work].filter(Boolean).join(" – ");
    }
    full();
  };
  root.querySelectorAll("input[data-c]").forEach(
    (el) =>
      (el.oninput = () => {
        D[el.dataset.c] = el.dataset.c === "cPc" ? el.value.toUpperCase() : el.value;
        wtdSaveSoon();
      }),
  );
  root.querySelectorAll("[data-m]").forEach((el) => {
    const set = () => {
      D.mat = D.mat || {};
      D.mat[el.dataset.m] = el.dataset.m === "th" ? wtdNum(el.value, "") : el.value;
      if (el.dataset.m === "type") {
        const lam = /laminate|wood/i.test(el.value);
        D.mat.th = lam ? 38 : 20;
        if (lam) D.mat.finish = "Not applicable";
        return full();
      }
      wtdSaveSoon();
    };
    el.oninput = set;
    if (el.tagName === "SELECT") el.onchange = set;
  });
  root.querySelectorAll("[data-f]").forEach((el) => {
    const r = D.runs[+el.dataset.r],
      k = el.dataset.f;
    if (el.type === "checkbox")
      el.onchange = () => {
        r[k] = el.checked;
        /* a new LED groove starts with the usual sizes for LED strip in an aluminium channel */
        if (k === "ovh" && el.checked && !r.ovF && !r.ovB && !r.ovS && !r.ovE)
          Object.assign(r, r.back === "fin" ? { ovB: 300 } : { ovF: 25 });
        if (k === "led" && el.checked)
          Object.assign(r, { ledSb: r.ledSb || 40, ledW: r.ledW || 12, ledD: r.ledD || 8 });
        full();
      };
    else if (el.tagName === "SELECT")
      el.onchange = () => {
        r[k] = el.value;
        if (el.value === "wf" && !r.wfH) r.wfH = 900;
        full();
      };
    else {
      el.oninput = () => {
        r[k] = k === "name" ? el.value : wtdNum(el.value, "");
        wtdQuick();
      };
      /* a step or a gap changes which ends there are to choose, so the form redraws when it's done */
      if (k === "offA" || k === "offB")
        el.onchange = () => {
          /* only once: redrawing takes the box away, which can fire its change again */
          if (WTD_BUSY || !el.isConnected) return;
          setWtdBusy(true);
          try {
            full();
          } finally {
            setWtdBusy(false);
          }
        };
    }
  });
  root.querySelectorAll("[data-cf]").forEach((el) => {
    const c = D.runs[+el.dataset.r].cuts[+el.dataset.c],
      k = el.dataset.cf;
    if (el.tagName === "SELECT") {
      el.onchange = () => {
        c[k] = el.value;
        full();
      };
      return;
    }
    el.oninput = () => {
      c[k] = WTD_TXT.includes(k) ? el.value : wtdNum(el.value, "");
      wtdQuick();
      const row = el.closest(".wtd-cut-row");
      if (row && !WTD_TXT.includes(k)) {
        const g = wtdCutGeo(wtdLayout(D)[+el.dataset.r], c);
        let w = row.querySelector(".wtd-wmsg");
        if (g.warn) {
          if (!w) {
            w = document.createElement("div");
            w.className = "wtd-wmsg";
            row.appendChild(w);
          }
          w.textContent = "⚠ " + g.warn;
        } else if (w) w.remove();
      }
    };
  });
  root.querySelectorAll("[data-sf]").forEach((el) => {
    const s = D.runs[+el.dataset.r].spl[+el.dataset.s],
      k = el.dataset.sf;
    el.oninput = () => {
      s[k] = k === "note" ? el.value : wtdNum(el.value, "");
      wtdQuick();
    };
  });
  root.querySelectorAll(".wtd-cadd").forEach(
    (b) =>
      (b.onclick = () => {
        const r = D.runs[+b.dataset.r];
        r.cuts = (r.cuts || []).concat([wtdCut(b.dataset.t, r)]);
        full();
      }),
  );
  root.querySelectorAll(".wtd-cdel").forEach(
    (b) =>
      (b.onclick = () => {
        D.runs[+b.dataset.r].cuts.splice(+b.dataset.c, 1);
        full();
      }),
  );
  root.querySelectorAll(".wtd-sadd").forEach(
    (b) =>
      (b.onclick = () => {
        const r = D.runs[+b.dataset.r];
        r.spl = (r.spl || []).concat([
          { id: newId(), at: Math.round(wtdNum(r.len, 3000) / 2), w: 600, h: 750, note: "" },
        ]);
        full();
      }),
  );
  root.querySelectorAll(".wtd-sdel").forEach(
    (b) =>
      (b.onclick = () => {
        D.runs[+b.dataset.r].spl.splice(+b.dataset.s, 1);
        full();
      }),
  );
  root.querySelectorAll(".wtd-rdel").forEach(
    (b) =>
      (b.onclick = () => {
        D.runs.splice(+b.dataset.r, 1);
        if (D.runs[0] && D.runs[0].kind !== "win") D.runs[0].join = "first";
        full();
      }),
  );
  /* a new run goes after the last worktop run (window boards stay at the end) */
  $("wtd-radd").onclick = () => {
    const at = D.runs.filter((r) => r.kind !== "win").length;
    D.runs.splice(at, 0, wtdRun(at, 2000));
    full();
  };
  $("wtd-xadd").onclick = () => {
    D.extras = (D.extras || []).concat([wtdExtra((D.extras || []).length + 1)]);
    full();
  };
  root.querySelectorAll(".wtd-xdel").forEach(
    (b) =>
      (b.onclick = () => {
        D.extras.splice(+b.dataset.x, 1);
        full();
      }),
  );
  root.querySelectorAll("[data-xf]").forEach((el) => {
    const x = (D.extras || [])[+el.dataset.x],
      k = el.dataset.xf;
    if (!x) return;
    if (el.tagName === "SELECT") {
      el.onchange = () => {
        x[k] = el.value;
        full();
      };
      return;
    }
    el.oninput = () => {
      x[k] = k === "name" || k === "notes" ? el.value : wtdNum(el.value, "");
      const pv = root.querySelector(`.wtd-xprev[data-x="${el.dataset.x}"]`);
      if (pv) pv.innerHTML = wtdExtraSvg(x);
      wtdSaveSoon();
    };
  });
  $("wtd-wadd").onclick = () => {
    D.runs.push(wtdWin(D.runs.filter((r) => r.kind === "win").length + 1));
    full();
  };
  $("wtd-uph").oninput = (e) => {
    D.upH = wtdNum(e.target.value, "");
    wtdSaveSoon();
  };
  $("wtd-upth").oninput = (e) => {
    D.upTh = wtdNum(e.target.value, "");
    wtdSaveSoon();
  };
  $("wtd-splth").oninput = (e) => {
    D.splTh = wtdNum(e.target.value, "");
    wtdSaveSoon();
  };
  $("wtd-upedge").onchange = (e) => {
    D.upEdge = e.target.value;
    wtdSaveSoon();
  };
  $("wtd-tpl").onchange = (e) => {
    D.template = e.target.checked;
    wtdSaveSoon();
  };
  $("wtd-notes").oninput = (e) => {
    D.notes = e.target.value;
    wtdSaveSoon();
  };
  /* photos (James, Dec 2026: "allow me to add photos into it") */
  root.querySelectorAll(".wtd-phin").forEach(
    (inp) =>
      (inp.onchange = async () => {
        const files = [...(inp.files || [])];
        inp.value = "";
        if (!files.length) return;
        const st = $("wtd-st");
        if (st) st.textContent = "Adding the photo…";
        let added = 0;
        for (const f of files) {
          try {
            const small = await shrinkImage(f, 1600);
            const id = (await uploadFile(small, "worktop-photo.jpg")).id;
            D.photos = (D.photos || []).concat([{ id, cap: "" }]);
            added++;
          } catch (e) {
            toast(uploadErr(e));
          }
        }
        if (added) full();
        else if (st) st.textContent = "Couldn't add the photo.";
      }),
  );
  root.querySelectorAll("input[data-ph]").forEach(
    (el) =>
      (el.oninput = () => {
        const ph = (D.photos || [])[+el.dataset.ph];
        if (ph) ph.cap = el.value;
        wtdSaveSoon();
      }),
  );
  root.querySelectorAll(".wtd-phdel").forEach(
    (b) =>
      (b.onclick = () => {
        (D.photos || []).splice(+b.dataset.ph, 1);
        full();
      }),
  );
  $("wtd-pdf").onclick = async () => {
    try {
      const blob = await wtdPdf(D);
      await S.dl.save({ filename: wtdFile(D) + ".pdf", data: blob });
    } catch (e) {
      toast("Couldn't make the PDF");
    }
  };
  $("wtd-dxf").onclick = async () => {
    try {
      await S.dl.save({
        filename: wtdFile(D) + ".dxf",
        data: new Blob([wtdDxf(D)], { type: "application/dxf" }),
      });
    } catch (e) {
      toast("Couldn't make the file");
    }
  };
  $("wtd-send").onclick = () => wtdSend(D);
  $("wtd-3d").onclick = () => WT3.open(D);
  if ($("wtd-del"))
    $("wtd-del").onclick = () => {
      const d = document.createElement("div");
      d.className = "dimask";
      d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Delete this design"><b>Delete “${esc(D.name || "Worktops")}”?</b><div class="who">It goes to Deleted items for 30 days, so it can be brought back.</div><div class="dimbtns"><button type="button" class="btn wtd-dx">Cancel</button><button type="button" class="btn danger wtd-dok">Delete</button></div></div>`;
      document.body.appendChild(d);
      d.querySelector(".wtd-dx").onclick = () => d.remove();
      d.querySelector(".wtd-dok").onclick = async () => {
        d.remove();
        clearTimeout(WTD_SAVE_T);
        WTD_SAVE_T = null;
        try {
          await S.db.doc("todos/" + D.id).delete();
          S.worktops = (S.worktops || []).filter((x) => x.id !== D.id);
          WTD_CUR = null;
          toast("Deleted – it's in Deleted items for 30 days");
          wtdHome();
        } catch (e) {
          toast("Couldn't delete it");
        }
      };
    };
}
const wtdFile = (D) =>
  ((D.name || "Worktops").replace(/[\\/:*?"<>|]+/g, " ").trim() || "Worktops") + " – worktops";
/* ---------- the PDF: the drawing with every size, then the schedule and the edge drawings ---------- */
async function wtdPdf(D) {
  await loadJsPdf();
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  const LH = await lhFrame();
  const Wp = 210,
    M = 15,
    CW = Wp - 2 * M;
  const clean = (t) =>
    String(t == null ? "" : t)
      .replace(/[–—]/g, "-")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/×/g, "x")
      .replace(/Ø ?/g, "dia ")
      .replace(/[^\x09\x0A\x0D\x20-\x7E£°]/g, "");
  if (!LH.pics) {
    doc.setFillColor(...BRGB());
    doc.rect(0, 0, Wp, 5, "F");
    try {
      await pdfLogo(doc, Wp - M, 9, 44, 18);
    } catch (e) {}
  }
  const top = LH.top || 32,
    bot = LH.pics ? LH.bot : 285;
  let y = top;
  const co = coData();
  const need = (h) => {
    if (y + h > bot) {
      doc.addPage();
      y = LH.top || 18;
    }
  };
  const txt = (t, x, size, bold, col) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...(col || [17, 17, 17]));
    doc.text(clean(t), x, y);
  };
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...BRGB());
  doc.text(clean("Worktop drawing" + (D.name ? " - " + D.name : "")), M, y);
  y += 7;
  const m = D.mat || {};
  const th = wtdNum(m.th, 0);
  const info = [
    ["From", [co.name, co.phone, co.email].filter(Boolean).join(" · ")],
    ["Job", D.site ? siteFull(D.site) || D.site : ""],
    ["Client", [D.client, D.cPhone, D.cEmail].filter(Boolean).join(" · ")],
    ["Address", D.site ? "" : [D.cAddr, D.cPc].filter(Boolean).join(", ")],
    ["Date", new Date().toLocaleDateString("en-GB")],
    [
      "Material",
      m.type === "Not chosen yet" && !m.make && !m.colour
        ? "Not chosen yet - please price the options"
        : [m.type === "Not chosen yet" ? "" : m.type, m.make, m.colour].filter(Boolean).join(" - "),
    ],
    ["Finish", m.finish === "Not chosen yet" ? "" : m.finish || ""],
    ["Thickness", th ? th + " mm" : ""],
  ].filter((x) => x[1]);
  info.forEach(([k, v]) => {
    need(5.5);
    txt(k, M, 9.5, true, [90, 90, 90]);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(17, 17, 17);
    doc.text(doc.splitTextToSize(clean(v), CW - 38)[0], M + 38, y);
    y += 5.2;
  });
  y += 3;
  /* the plan, with every length and every cut-out and hole measured from the start of its run */
  const P = wtdLayout(D);
  P.forEach((pc, i) => (pc.prevName = i ? D.runs[i - 1].name || "the run before" : ""));
  const RED = [200, 30, 40],
    GREY = [120, 120, 120],
    INK = [17, 17, 17],
    BLUE = [40, 110, 180],
    AMB = [200, 130, 0],
    GREEN = [40, 130, 70],
    ACC = BRGB();
  if (P.length) {
    let [x0, y0, x1, y1] = wtdBox(P);
    const rows = Math.max(1, ...P.map((pc) => (pc.r.cuts || []).length + (pc.r.spl || []).length));
    const padTop = 350 + rows * 260;
    x0 -= padTop;
    y0 -= padTop;
    x1 += padTop;
    y1 += 350;
    const maxH = Math.min(165, bot - y - 10);
    const k = Math.min(CW / (x1 - x0), maxH / (y1 - y0));
    const ox = M + (CW - (x1 - x0) * k) / 2,
      oy = y;
    const X = (p) => ox + (p[0] - x0) * k,
      Y = (p) => oy + (p[1] - y0) * k;
    const seg = (a, b, w, col, dash) => {
      doc.setLineWidth(w);
      doc.setDrawColor(...col);
      if (dash) doc.setLineDashPattern(dash, 0);
      doc.line(X(a), Y(a), X(b), Y(b));
      if (dash) doc.setLineDashPattern([], 0);
    };
    const poly = (pts, style, fill) => {
      if (fill) doc.setFillColor(...fill);
      doc.lines(
        pts.slice(1).map((p, i) => [X(p) - X(pts[i]), Y(p) - Y(pts[i])]),
        X(pts[0]),
        Y(pts[0]),
        [1, 1],
        style,
        true,
      );
    };
    /* text turned to run along a piece, centred on the point (jsPDF centres turned text along the page, not the text) */
    const rtext = (str, x, yy, rot) => {
      const a = (rot * Math.PI) / 180,
        w = doc.getTextWidth(str),
        fh = (doc.getFontSize() * 0.3528) / 2.8;
      doc.text(
        str,
        x - Math.cos(a) * (w / 2) + Math.sin(a) * fh,
        yy + Math.sin(a) * (w / 2) + Math.cos(a) * fh,
        { angle: rot },
      );
    };
    /* a measurement: a line with end ticks at so far out from the back edge, its figure in the middle */
    const dim = (pc, u0, u1, off, label) => {
      const a = pc.at(u0, -off),
        b = pc.at(u1, -off);
      seg(a, b, 0.2, INK);
      const tk = 1.2 / k;
      [a, b].forEach((p) =>
        seg(wtdAdd(p, wtdMul(pc.n, -tk)), wtdAdd(p, wtdMul(pc.n, tk)), 0.2, INK),
      );
      const ang = (Math.atan2(pc.d[1], pc.d[0]) * 180) / Math.PI;
      const rot = -(ang > 90 || ang < -90 ? ang + 180 : ang);
      const mid = pc.at((u0 + u1) / 2, -off - 1.4 / k);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...INK);
      rtext(clean(label), X(mid), Y(mid), rot);
    };
    P.forEach((pc) => {
      const r = pc.r;
      doc.setLineWidth(0.6);
      doc.setDrawColor(...ACC);
      poly(pc.outline, "FD", [238, 234, 228]);
      const ws = wtdWallSegs(pc);
      ws.W.forEach(([a, b]) => seg(a, b, 1.4, GREY));
      ws.Q.forEach(([a, b]) => seg(a, b, 0.6, INK));
      /* a waterfall end: a heavy line, "WATERFALL" and its drop written along it */
      ws.F.forEach(([a, b]) => {
        seg(a, b, 1.6, ACC);
        const mid = wtdAdd(wtdMul(wtdAdd(a, b), 0.5), wtdMul(pc.d, (a === pc.Bs ? -2.6 : 2.6) / k));
        const an = (Math.atan2(pc.n[1], pc.n[0]) * 180) / Math.PI;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(5.6);
        doc.setTextColor(...ACC);
        rtext(
          `WATERFALL ${wtdMm(wtdNum(pc.r.wfH, 900))}`,
          X(mid),
          Y(mid),
          -(an > 90 || an < -90 ? an + 180 : an),
        );
      });
      wtdOvh(pc).forEach((o) => {
        doc.setLineWidth(0.3);
        doc.setDrawColor(...GREEN);
        doc.setLineDashPattern([0.8, 0.6], 0);
        poly(o.pts, "FD", [214, 236, 220]);
        doc.setLineDashPattern([], 0);
        /* the label runs along the strip: along the run for the front and back, across it for an end */
        const dir = /end/.test(o.w) ? pc.n : pc.d;
        const ang = (Math.atan2(dir[1], dir[0]) * 180) / Math.PI;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.4);
        doc.setTextColor(...GREEN);
        rtext(
          `underside polished ${wtdMm(o.mm)}`,
          X(o.mid),
          Y(o.mid),
          -(ang > 90 || ang < -90 ? ang + 180 : ang),
        );
      });
      /* the piece's edges again on top of the strips, so the finished (polished) edges still show */
      if (wtdOvh(pc).length) {
        doc.setLineWidth(0.6);
        doc.setDrawColor(...ACC);
        poly(pc.outline, "S");
        ws.W.forEach(([a, b]) => seg(a, b, 1.4, GREY));
        ws.Q.forEach(([a, b]) => seg(a, b, 0.6, INK));
        ws.F.forEach(([a, b]) => seg(a, b, 1.6, ACC));
      }
      const led = wtdLed(pc);
      if (led) {
        seg(pc.at(led.u0, led.v), pc.at(led.u1, led.v), 0.45, AMB, [1.4, 0.9]);
        const q = pc.at((led.u0 + led.u1) / 2, led.v - 1.6 / k);
        const ang = (Math.atan2(pc.d[1], pc.d[0]) * 180) / Math.PI;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.4);
        doc.setTextColor(...AMB);
        rtext(
          `LED groove underneath, ${led.sb} from front`,
          X(q),
          Y(q),
          -(ang > 90 || ang < -90 ? ang + 180 : ang),
        );
      }
      if (pc.jline) seg(pc.jline[0], pc.jline[1], 0.5, RED, [1.2, 1]);
      /* a corner that isn't square has its angle written in it */
      if (pc.i && (pc.join === "in" || pc.join === "out") && Math.round(pc.ang) !== 90) {
        const q = wtdAdd(pc.O, wtdMul(wtdUnit(wtdSub(pc.n, pc.d)), 4.5 / k));
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.setTextColor(...RED);
        doc.text(Math.round(pc.ang) + "°", X(q), Y(q), { align: "center", baseline: "middle" });
      }
      wtdUpSegs(pc).forEach(([a, b]) => seg(pc.at(a, -40), pc.at(b, -40), 0.5, BLUE));
      wtdUpEnds(pc).forEach(([, a, b]) => {
        const off = wtdMul(pc.d, a === pc.Bs ? -40 : 40);
        seg(wtdAdd(a, off), wtdAdd(b, off), 0.5, BLUE);
      });
      (r.spl || []).forEach((s) => {
        const a = wtdNum(s.at, 0) - wtdNum(s.w, 0) / 2,
          b = wtdNum(s.at, 0) + wtdNum(s.w, 0) / 2;
        doc.setLineWidth(0.3);
        doc.setDrawColor(...BLUE);
        poly([pc.at(a, -100), pc.at(b, -100), pc.at(b, -10), pc.at(a, -10)], "FD", [205, 224, 242]);
      });
      (r.cuts || []).forEach((c) => {
        const g = wtdCutGeo(pc, c);
        doc.setLineWidth(0.35);
        doc.setDrawColor(...(g.warn ? RED : INK));
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.6);
        doc.setTextColor(...INK);
        if (g.hole) {
          const p = pc.at(g.u, g.v);
          doc.circle(X(p), Y(p), Math.max(g.rr * k, 0.8), "S");
          const q = pc.at(g.u, g.v + g.rr + 1.6 / k);
          doc.text(clean(`${c.dia} dia`), X(q), Y(q), { align: "center", baseline: "middle" });
        } else {
          const mm = pc.at((g.u0 + g.u1) / 2, (g.v0 + g.v1) / 2);
          if (g.notch) {
            if (g.warn) poly(wtdCutPts(pc, g), "S");
          } else if (g.round) doc.circle(X(mm), Y(mm), ((g.u1 - g.u0) / 2) * k, "S");
          else poly(wtdCutPts(pc, g), "S");
          const lines = g.notch
            ? [wtdCutName(c).toUpperCase(), `${c.w} x ${c.d}`, "open at front"]
            : [
                wtdCutName(c).toUpperCase(),
                g.round ? `dia ${c.w}` : `${c.w} x ${c.d}`,
                `${c.fb} from front`,
              ];
          lines.forEach((l, li) =>
            doc.text(clean(l), X(mm), Y(mm) + (li - 1) * 2.3, {
              align: "center",
              baseline: "middle",
            }),
          );
        }
      });
      /* the measurements: the run along the wall, then each cut-out, hole and splashback from the start of the run */
      if (pc.shape === "circle") {
        const c0 = pc.at(0, pc.L / 2),
          c1 = pc.at(pc.L, pc.L / 2);
        seg(c0, c1, 0.2, INK, [0.8, 0.8]);
        const mid = pc.at(pc.L / 2, pc.L / 2 - 2 / k);
        doc.setFontSize(7);
        doc.text(clean(`dia ${wtdMm(pc.L)}`), X(mid), Y(mid), {
          align: "center",
          baseline: "middle",
        });
      } else {
        const la0 = wtdLabelAt(pc, 34 / k);
        const nm0 = clean(`${r.name || "Run"}: ${wtdMm(pc.cutL)} x ${wtdMm(pc.D)}`);
        const u = (p) => wtdDot(wtdSub(p, pc.O), pc.d);
        const u0 = Math.min(u(pc.Bs), u(pc.Fs), pc.win ? -wtdNum(r.horns, 0) : 0),
          u1 = Math.max(u(pc.Be), u(pc.Fe), pc.win ? pc.L + wtdNum(r.horns, 0) : pc.L);
        dim(
          pc,
          0,
          pc.L,
          3.5 / k,
          wtdMm(pc.L) + (pc.win ? " reveal" : "") + (la0.out ? "   " + nm0 : ""),
        );
        if (pc.win && u1 - u0 > pc.L + 1) dim(pc, u0, u1, 7 / k, wtdMm(u1 - u0) + " overall");
        let row = pc.win ? 2 : 1;
        (r.cuts || [])
          .slice()
          .sort((a, b) => wtdNum(a.at, 0) - wtdNum(b.at, 0))
          .forEach((c) => {
            const g = wtdCutGeo(pc, c);
            const off = (3.5 + 3.5 * row) / k;
            dim(pc, 0, wtdNum(c.at, 0), off, `${c.at} to ${wtdCutName(c).toLowerCase()} c/l`);
            seg(
              pc.at(wtdNum(c.at, 0), -off),
              pc.at(wtdNum(c.at, 0), g.hole ? g.v : g.v0),
              0.15,
              GREY,
              [0.6, 0.8],
            );
            row++;
          });
        (r.spl || []).forEach((s) => {
          const off = (3.5 + 3.5 * row) / k;
          dim(pc, 0, wtdNum(s.at, 0), off, `${s.at} to splashback c/l`);
          row++;
        });
        /* the depth, at the far end */
        if (pc.shape === "rect" || pc.win) {
          const an = (Math.atan2(pc.n[1], pc.n[0]) * 180) / Math.PI;
          const rot = -(an > 90 || an < -90 ? an + 180 : an);
          const q = pc.at(pc.uMax - 2.4 / k, pc.D / 2);
          doc.setFontSize(6.5);
          rtext(wtdMm(pc.D), X(q), Y(q), rot);
        }
      }
      const ang = (Math.atan2(pc.d[1], pc.d[0]) * 180) / Math.PI;
      const rot = -(ang > 90 || ang < -90 ? ang + 180 : ang);
      const la = wtdLabelAt(pc, 34 / k);
      const nm = clean(
        `${r.name || "Run"}: ${pc.shape === "circle" ? "dia " + wtdMm(pc.L) : wtdMm(pc.cutL) + " x " + wtdMm(pc.D)}`,
      );
      if (!la.out || pc.shape === "circle") {
        const mc = la.out ? pc.at(la.u, pc.D + 3 / k) : pc.at(la.u, la.v);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(...INK);
        rtext(nm, X(mc), Y(mc), rot);
      }
    });
    y = oy + (y1 - y0) * k + 4;
    /* the key */
    const key = [
      [GREY, 1.4, "Against a wall", null],
      [ACC, 0.6, "Finished edge (polished)", null],
      [RED, 0.5, "Joint", [1.2, 1]],
      [BLUE, 0.5, "Upstand", null],
      [BLUE, 2.2, "Splashback", null],
    ];
    if (P.some((pc) => wtdWallSegs(pc).F.length)) key.push([ACC, 1.6, "Waterfall end", null]);
    if (P.some((pc) => wtdLed(pc))) key.push([AMB, 0.45, "LED groove (underneath)", [1.4, 0.9]]);
    if (P.some((pc) => wtdOvh(pc).length))
      key.push([GREEN, 2.2, "Underside polished (overhang)", null]);
    let kx = M;
    doc.setFontSize(8);
    key.forEach(([col, w, l, dash]) => {
      if (kx + 18 + doc.getTextWidth(l) > M + CW) {
        kx = M;
        y += 5;
      }
      need(6);
      doc.setLineWidth(w);
      doc.setDrawColor(...col);
      if (dash) doc.setLineDashPattern(dash, 0);
      doc.line(kx, y - 1, kx + 8, y - 1);
      if (dash) doc.setLineDashPattern([], 0);
      doc.setTextColor(60, 60, 60);
      doc.text(l, kx + 10, y);
      kx += 12 + doc.getTextWidth(l) + 6;
    });
    y += 4;
    txt(
      "Sizes in mm. Lengths are along the wall; cut-outs, holes and splashbacks are measured from the start of their run to their centre line (c/l).",
      M,
      7.5,
      false,
      [90, 90, 90],
    );
    y += 7;
  }
  /* the schedule */
  const table = (head, rows, widths) => {
    const lh = 4.2;
    const draw = (cells, bold) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(8.5);
      const lines = cells.map((c, i) => doc.splitTextToSize(clean(c), widths[i] - 2));
      const h = Math.max(...lines.map((l) => l.length)) * lh + 2;
      need(h + 1);
      let x = M;
      doc.setTextColor(17, 17, 17);
      lines.forEach((l, i) => {
        doc.text(l, x + 1, y + 3.4);
        x += widths[i];
      });
      y += h;
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.2);
      doc.line(M, y, M + CW, y);
    };
    draw(head, true);
    rows.forEach((r) => draw(r, false));
    y += 4;
  };
  const head2 = (t) => {
    need(14);
    txt(t, M, 11.5, true, BRGB());
    y += 5;
  };
  const tops = P.filter((pc) => !pc.win),
    wins = P.filter((pc) => pc.win);
  if (tops.length) {
    head2("Worktops");
    table(
      ["Piece", "Cut size (mm)", "Edge", "Ends", "Joins / shape"],
      tops.map((pc) => [
        pc.r.name || "Run",
        (pc.shape === "circle" ? `${wtdMm(pc.L)} dia` : `${wtdMm(pc.cutL)} x ${wtdMm(pc.D)}`) +
          (th ? ` x ${th} thick` : "") +
          (Math.abs(pc.back - pc.front) > 1 && pc.shape === "rect"
            ? ` (back ${wtdMm(pc.back)}, front ${wtdMm(pc.front)})`
            : ""),
        (pc.shape === "rect" ? "Front: " : "All round: ") +
          (pc.r.front || "") +
          (pc.backT === "fin" && pc.shape === "rect" ? ". Back finished too" : ""),
        pc.shape === "rect" ? `Start: ${wtdEndTxt(pc, true)}. End: ${wtdEndTxt(pc, false)}` : "-",
        [wtdJoinTxt(pc), wtdShapeTxt(pc)].filter(Boolean).join(". "),
      ]),
      [24, 38, 38, 40, 40],
    );
  }
  const cuts = [];
  P.forEach((pc) =>
    (pc.r.cuts || []).forEach((c) => {
      const hole = wtdIsHole(c);
      cuts.push([
        pc.r.name || "Run",
        WTD_CUTS[c.t] +
          (c.t === "hole" && c.note ? " (" + c.note + ")" : "") +
          (c.mount ? " - " + c.mount : "") +
          (c.t === "belf" && c.pos ? " - " + c.pos.toLowerCase() : "") +
          (c.drain && c.drain !== "None" ? ", drainer grooves " + c.drain.toLowerCase() : ""),
        hole
          ? `${c.dia} dia`
          : c.t === "belf"
            ? `notch ${c.w} wide x ${c.d} back from the front` +
              (+c.r ? `, ${c.r} radius back corners` : "")
            : c.sh === "round"
              ? `${c.w} dia (round)`
              : `${c.w} x ${c.d}` + (+c.r ? `, ${c.r} radius corners` : ""),
        `${c.at} from start of run`,
        hole
          ? `centre ${c.fbk} from back edge`
          : c.t === "belf"
            ? "open at the front edge"
            : `${c.fb} back from front edge`,
        c.model || (c.t === "other" ? c.note : "") || "",
      ]);
    }),
  );
  if (cuts.length) {
    head2("Cut-outs and holes");
    table(
      ["Piece", "What", "Size (mm)", "Centre line", "Set back", "Make / model"],
      cuts,
      [22, 40, 30, 30, 30, 28],
    );
  }
  const ups = [];
  const upTh = wtdNum(D.upTh, 0) || th,
    splTh = wtdNum(D.splTh, 0) || th,
    upH = wtdNum(D.upH, 100);
  P.forEach((pc) => {
    const segs = wtdUpSegs(pc);
    if (segs.length)
      ups.push([
        (pc.r.name || "Run") + " - upstand",
        segs.map(([a, b]) => wtdMm(b - a)).join(" + ") +
          ` long x ${upH} high` +
          (upTh ? ` x ${upTh} thick` : ""),
        "Along the back" +
          (segs.length > 1 ? ", in " + segs.length + " lengths round the splashback" : ""),
        "Top: " + (D.upEdge || "Square (eased arris)"),
      ]);
    wtdUpEnds(pc).forEach(([w]) =>
      ups.push([
        (pc.r.name || "Run") + " - end upstand",
        `${wtdMm(pc.D)} long x ${upH} high` + (upTh ? ` x ${upTh} thick` : ""),
        `Up the wall at the ${w} of the run`,
        "Top: " + (D.upEdge || "Square (eased arris)"),
      ]),
    );
    (pc.r.spl || []).forEach((s) =>
      ups.push([
        (pc.r.name || "Run") + " - splashback",
        `${s.w} wide x ${s.h} high` + (splTh ? ` x ${splTh} thick` : ""),
        `Centre line ${s.at} from start of run` + (s.note ? ". " + s.note : ""),
        "Sits on the worktop",
      ]),
    );
  });
  if (ups.length) {
    head2("Upstands and splashbacks");
    table(["Piece", "Size (mm)", "Where", "Edge"], ups, [40, 50, 55, 35]);
  }
  const pol = P.map((pc) => [pc, wtdPolished(D, pc)]);
  if (pol.length) {
    head2("Polished faces");
    table(
      ["Piece", "Top", "Edges polished", "Not polished", "Underside polished"],
      pol.map(([pc, p]) => [
        pc.r.name || (pc.win ? "Window board" : "Run"),
        p.top,
        p.edges.join(", ") +
          (p.sinks ? `; inside edges of the undermount sink cut-out${p.sinks > 1 ? "s" : ""}` : ""),
        p.not.join(", ") || "-",
        p.under.length ? p.under.join(", ") + " (overhang)" : "None",
      ]),
      [24, 22, 50, 46, 38],
    );
  }
  if (wins.length) {
    head2("Window boards");
    table(
      ["Piece", "Cut size (mm)", "Front edge", "Details"],
      wins.map((pc) => [
        pc.r.name || "Window board",
        `${wtdMm(pc.cutL)} x ${wtdMm(pc.D)}` + (th ? ` x ${th} thick` : ""),
        pc.r.front || "",
        wtdShapeTxt(pc),
      ]),
      [34, 40, 36, 70],
    );
  }
  const wfs = [];
  P.forEach((pc) => {
    if (pc.win || pc.shape !== "rect") return;
    [
      ["start", pc.sType, pc.Bs, pc.Fs],
      ["end", pc.eType, pc.Be, pc.Fe],
    ].forEach(([w, t, a, b]) => {
      if (t !== "wf") return;
      wfs.push([
        (pc.r.name || "Run") + " - waterfall",
        `${wtdMm(wtdLen(wtdSub(b, a)))} deep x ${wtdMm(wtdNum(pc.r.wfH, 900))} high` +
          (th ? ` x ${th} thick` : ""),
        `At the ${w} of the run, down to the floor, mitred to the top`,
        "Grain / veining to run on from the top",
      ]);
    });
  });
  if (wfs.length) {
    head2("Waterfall ends");
    table(["Piece", "Size (mm)", "Where", "Notes"], wfs, [40, 45, 60, 35]);
  }
  const leds = P.map((pc) => [pc, wtdLed(pc)]).filter(([, l]) => l);
  if (leds.length) {
    head2("LED grooves (routed underneath)");
    table(
      ["Piece", "Groove (mm)", "Along the run", "Where"],
      leds.map(([pc, l]) => [
        pc.r.name || "Run",
        `${l.w} wide x ${l.dd} deep`,
        `${wtdMm(l.u0)} to ${wtdMm(l.u1)} from the start of the run`,
        `Centre ${l.sb} back from the front edge, on the underside`,
      ]),
      [30, 35, 55, 60],
    );
  }
  wtdPdfExtras(doc, D, th, {
    M,
    CW,
    need,
    head2,
    table,
    clean,
    ACC: BRGB(),
    getY: () => y,
    setY: (v) => (y = v),
  });
  /* the edges used, drawn as plain sections */
  const used = [];
  P.forEach((pc) => {
    if (pc.r.front && !used.includes(pc.r.front)) used.push(pc.r.front);
  });
  if (ups.length && D.upEdge && !used.includes(D.upEdge)) used.push(D.upEdge);
  (D.extras || []).forEach((x) => {
    if (x.edge && !used.includes(x.edge)) used.push(x.edge);
  });
  if (used.length && th) {
    need(48); /* the heading stays with the first row of drawings */
    head2("Edge details (sections, front to the right)");
    const cell = CW / 3;
    /* three to a row, each row as tall as its tallest drawing */
    const sized = used.map((name) => {
      const pf = wtdProfile(name, th);
      const s = Math.min((cell - 10) / pf.W, 22 / pf.H);
      return { name, pf, s, hgt: pf.H * s + 12 };
    });
    for (let r0 = 0; r0 < sized.length; r0 += 3) {
      const row = sized.slice(r0, r0 + 3);
      const rowH = Math.max(...row.map((x) => x.hgt));
      need(rowH + 2);
      row.forEach(({ name, pf, s }, col) => {
        const bx = M + col * cell + 2,
          by = y + 2;
        doc.setLineWidth(0.35);
        doc.setDrawColor(...INK);
        doc.setFillColor(230, 226, 220);
        doc.lines(
          pf.pts.slice(1).map((p, i) => [(p[0] - pf.pts[i][0]) * s, (p[1] - pf.pts[i][1]) * s]),
          bx + pf.pts[0][0] * s,
          by + pf.pts[0][1] * s,
          [1, 1],
          "FD",
          true,
        );
        pf.extra.forEach(([a, b]) =>
          doc.line(bx + a[0] * s, by + a[1] * s, bx + b[0] * s, by + b[1] * s),
        );
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(...INK);
        doc.text(clean(name), bx, by + pf.H * s + 5);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.text(clean(th + " mm thick" + (pf.note ? ", " + pf.note : "")), bx, by + pf.H * s + 9);
      });
      y += rowH + 2;
    }
    y += 3;
  }
  head2("Notes");
  const notes = [];
  if (D.template !== false)
    notes.push(
      "Please template on site once the base units are fitted - sizes here are for pricing and approval.",
    );
  notes.push(
    "Lengths are measured along the wall; cut sizes include any corner the piece runs through.",
  );
  if (D.notes) notes.push(D.notes);
  wtdWarns(D, P).forEach((w) => notes.push("Check: " + w));
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);
  notes.forEach((n) =>
    doc.splitTextToSize(clean("- " + n), CW).forEach((l) => {
      need(5);
      doc.text(l, M, y);
      y += 4.6;
    }),
  );
  /* the photos, two to a row, each with its note under it */
  const pics = [];
  for (const ph of D.photos || []) {
    try {
      const b = await getFileBlob(ph.id);
      const url = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = rej;
        fr.readAsDataURL(b);
      });
      const im = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = url;
      });
      pics.push({ url, w: im.naturalWidth || 4, h: im.naturalHeight || 3, cap: ph.cap || "" });
    } catch (e) {
      /* a photo that can't be read is left out */
    }
  }
  if (pics.length) {
    y += 3;
    head2("Photos");
    const pw = (CW - 6) / 2;
    for (let i = 0; i < pics.length; i += 2) {
      const row = pics.slice(i, i + 2).map((p) => {
        const s = Math.min(pw / p.w, 75 / p.h);
        return Object.assign({ dw: p.w * s, dh: p.h * s }, p);
      });
      const rowH = Math.max(...row.map((p) => p.dh)) + 9;
      need(rowH);
      row.forEach((p, col) => {
        const x = M + col * (pw + 6);
        try {
          doc.addImage(p.url, /png/i.test(p.url.slice(5, 20)) ? "PNG" : "JPEG", x, y, p.dw, p.dh);
        } catch (e) {
          /* not a picture jsPDF can read */
        }
        if (p.cap) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(60, 60, 60);
          doc.text(doc.splitTextToSize(clean(p.cap), pw)[0], x, y + p.dh + 4);
        }
      });
      y += rowH;
    }
  }
  lhFinish(doc, LH);
  return doc.output("blob");
}
/* the extra pieces on the PDF: a table, then each drawn on its own, three to a row */
function wtdPdfExtras(doc, D, th, o) {
  const X = D.extras || [];
  if (!X.length) return;
  o.head2("Extra pieces - not part of the template");
  o.table(
    ["Piece", "Size (mm)", "Shape", "Edges", "How many", "Notes"],
    X.map((x) => {
      const t = wtdExtraTxt(x, th);
      return [
        x.name || "Extra piece",
        t.size,
        t.shape,
        x.edge || "",
        String(wtdNum(x.qty, 1) || 1),
        x.notes || "",
      ];
    }),
    [30, 38, 36, 32, 16, 28],
  );
  const cell = o.CW / 3;
  for (let i = 0; i < X.length; i += 3) {
    o.need(54);
    const y = o.getY();
    X.slice(i, i + 3).forEach((x, col) => {
      const pts = wtdExtraPts(x);
      const xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1]);
      const w = Math.max(...xs) - Math.min(...xs) || 1,
        h = Math.max(...ys) - Math.min(...ys) || 1;
      const s = Math.min((cell - 12) / w, 28 / h);
      const bx = o.M + col * cell + 4 + (cell - 12 - w * s) / 2,
        by = y + 2;
      doc.setLineWidth(0.5);
      doc.setDrawColor(...o.ACC);
      doc.setFillColor(238, 234, 228);
      doc.lines(
        pts.slice(1).map((p, k) => [(p[0] - pts[k][0]) * s, (p[1] - pts[k][1]) * s]),
        bx + pts[0][0] * s,
        by + pts[0][1] * s,
        [1, 1],
        "FD",
        true,
      );
      const t = wtdExtraTxt(x, th);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(17, 17, 17);
      doc.text(o.clean(x.name || "Extra piece"), o.M + col * cell + 4, by + 28 + 6);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text(
        o.clean(t.size + (wtdNum(x.qty, 1) > 1 ? ` (${x.qty} off)` : "")),
        o.M + col * cell + 4,
        by + 28 + 10,
      );
      doc.text(o.clean(t.shape), o.M + col * cell + 4, by + 28 + 14);
    });
    o.setY(y + 54);
  }
}
/* ---------- the DXF: every piece, cut-out, hole and splashback at full size, in mm (y up, as CAD expects) ---------- */
function wtdDxf(D) {
  const P = wtdLayout(D);
  const L = [];
  const add = (...a) => L.push(...a.map(String));
  const f = (n) => (+n).toFixed(2);
  add(0, "SECTION", 2, "HEADER", 9, "$INSUNITS", 70, 4, 0, "ENDSEC");
  add(0, "SECTION", 2, "TABLES", 0, "TABLE", 2, "LAYER", 70, 12);
  [
    ["WORKTOP", 7],
    ["WALL", 8],
    ["JOINTS", 1],
    ["CUTOUTS", 5],
    ["UPSTANDS", 4],
    ["SPLASHBACKS", 4],
    ["TEXT", 3],
    ["LED", 2],
    ["WATERFALL", 6],
    ["EXTRAS", 7],
    ["UNDERSIDE", 3],
  ].forEach(([n, c]) => add(0, "LAYER", 2, n, 70, 0, 62, c, 6, "CONTINUOUS"));
  add(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");
  const line = (a, b, lay) =>
    add(0, "LINE", 8, lay, 10, f(a[0]), 20, f(-a[1]), 30, 0, 11, f(b[0]), 21, f(-b[1]), 31, 0);
  const loop = (pts, lay) => pts.forEach((p, j) => line(p, pts[(j + 1) % pts.length], lay));
  const text = (p, h, s) =>
    add(
      0,
      "TEXT",
      8,
      "TEXT",
      10,
      f(p[0]),
      20,
      f(-p[1]),
      30,
      0,
      40,
      h,
      1,
      String(s).replace(/[^\x20-\x7E]/g, ""),
    );
  P.forEach((pc, i) => {
    pc.prevName = i ? D.runs[i - 1].name || "the run before" : "";
    const r = pc.r;
    loop(pc.outline, "WORKTOP");
    const ws = wtdWallSegs(pc);
    ws.W.forEach(([a, b]) => line(a, b, "WALL"));
    ws.F.forEach(([a, b]) => {
      line(a, b, "WATERFALL");
      text(
        wtdAdd(a, wtdMul(pc.d, a === pc.Bs ? -80 : 30)),
        25,
        `Waterfall ${wtdMm(wtdNum(r.wfH, 900))} drop`,
      );
    });
    wtdOvh(pc).forEach((o) => {
      loop(o.pts, "UNDERSIDE");
      text(o.mid, 20, `Underside polished ${wtdMm(o.mm)}`);
    });
    const led = wtdLed(pc);
    if (led) {
      line(pc.at(led.u0, led.v - led.w / 2), pc.at(led.u1, led.v - led.w / 2), "LED");
      line(pc.at(led.u0, led.v + led.w / 2), pc.at(led.u1, led.v + led.w / 2), "LED");
      text(pc.at(led.u0 + 20, led.v - 30), 20, `LED groove underneath ${led.w}w x ${led.dd}d`);
    }
    if (pc.jline) line(pc.jline[0], pc.jline[1], "JOINTS");
    wtdUpSegs(pc).forEach(([a, b]) => line(pc.at(a, -40), pc.at(b, -40), "UPSTANDS"));
    (r.spl || []).forEach((s) => {
      const a = wtdNum(s.at, 0) - wtdNum(s.w, 0) / 2,
        b = wtdNum(s.at, 0) + wtdNum(s.w, 0) / 2;
      loop([pc.at(a, -100), pc.at(b, -100), pc.at(b, -10), pc.at(a, -10)], "SPLASHBACKS");
      text(pc.at(a, -140), 25, `Splashback ${s.w}x${s.h}`);
    });
    (r.cuts || []).forEach((c) => {
      const g = wtdCutGeo(pc, c);
      if (g.hole) {
        const p = pc.at(g.u, g.v);
        add(0, "CIRCLE", 8, "CUTOUTS", 10, f(p[0]), 20, f(-p[1]), 30, 0, 40, f(g.rr));
      } else if (g.notch) {
        text(
          pc.at(g.u0 + 10, (g.v0 + g.v1) / 2),
          25,
          `Belfast sink notch ${c.w}x${c.d}${+c.r ? " R" + c.r : ""}${c.model ? " " + c.model : ""}`,
        );
      } else if (g.round) {
        const p = pc.at((g.u0 + g.u1) / 2, (g.v0 + g.v1) / 2);
        add(0, "CIRCLE", 8, "CUTOUTS", 10, f(p[0]), 20, f(-p[1]), 30, 0, 40, f((g.u1 - g.u0) / 2));
        text(
          pc.at(g.u0, g.v1 + 40),
          25,
          `${WTD_CUTS[c.t]} ${c.w} dia${c.model ? " " + c.model : ""}`,
        );
      } else {
        loop(wtdCutPts(pc, g), "CUTOUTS");
        text(
          pc.at(g.u0 + 10, (g.v0 + g.v1) / 2),
          25,
          `${WTD_CUTS[c.t]} ${c.w}x${c.d}${+c.r ? " R" + c.r : ""}${c.model ? " " + c.model : ""}`,
        );
      }
    });
    text(
      pc.at(pc.uMin + 20, pc.D + 60),
      40,
      `${r.name || "Run"} ${pc.shape === "circle" ? wtdMm(pc.L) + " dia" : wtdMm(pc.cutL) + "x" + wtdMm(pc.D)} ${r.front || ""}`,
    );
  });
  /* the extra pieces, laid out in a row under the plan (layer EXTRAS) */
  if ((D.extras || []).length) {
    const bx = P.length ? wtdBox(P) : [0, 0, 0, 0];
    let xx = bx[0];
    const yy = bx[3] + 1200;
    const th = wtdNum((D.mat || {}).th, 0);
    D.extras.forEach((x) => {
      const pts = wtdExtraPts(x).map((p) => [p[0] + xx, p[1] + yy]);
      loop(pts, "EXTRAS");
      const t = wtdExtraTxt(x, th);
      text(
        [xx, yy - 60],
        30,
        `${x.name || "Extra piece"} ${t.size} ${t.shape}${wtdNum(x.qty, 1) > 1 ? " x" + x.qty : ""}`,
      );
      xx = Math.max(...pts.map((p) => p[0])) + 600;
    });
    text([bx[0], yy - 200], 40, "Extra pieces - not part of the template");
  }
  const m = D.mat || {};
  text(
    [0, -700],
    50,
    [D.name, m.type, m.make, m.colour, m.finish, m.th ? m.th + "mm" : ""]
      .filter(Boolean)
      .join(" - "),
  );
  add(0, "ENDSEC", 0, "EOF");
  return L.join("\r\n") + "\r\n";
}
/* ---------- 📧 Send: to a manufacturer (PDF + DXF) or the client (the PDF), by the iPad's share sheet (Mail) or as
   downloads + an email ---------- */
function wtdClientEmail(D) {
  if (D.cEmail) return D.cEmail;
  const c =
    (D.clientId && (S.clients || []).find((x) => x.id === D.clientId)) ||
    (D.site && siteClient(D.site)) ||
    (S.clients || []).find(
      (x) =>
        x && x.name && D.client && x.name.trim().toLowerCase() === D.client.trim().toLowerCase(),
    );
  return (c && c.email) || "";
}
function wtdSend(D) {
  const sups = (S.suppliers || [])
    .filter((x) => x.email)
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const cEmail = wtdClientEmail(D);
  const d = document.createElement("div");
  d.className = "dimask";
  d.innerHTML = `<div class="dimbox wtd-sendbox" role="dialog" aria-labelledby="wtd-sh"><b id="wtd-sh">📧 Send the worktop drawing</b>
    <div class="seg" id="wtd-who" role="group" aria-label="Who to"><button type="button" data-v="man" aria-pressed="true">🏭 Manufacturer</button><button type="button" data-v="cli" aria-pressed="false">🏠 Client</button></div>
    <div class="who" id="wtd-swhat">They get the drawing (PDF) and the CAD file (DXF), with a note asking for a price.</div>
    <div id="wtd-supw">${sups.length ? `<label for="wtd-sup">From your merchants<select id="wtd-sup"><option value="">Choose…</option>${sups.map((s) => `<option value="${esc(s.email)}">${esc(s.name || s.email)}</option>`).join("")}</select></label>` : ""}</div>
    <label for="wtd-to">Their email address<input id="wtd-to" type="email" maxlength="254" autocomplete="off" placeholder="name@example.com"></label>
    <div class="dimbtns"><button type="button" class="btn wtd-sx">Cancel</button><button type="button" class="btn primary" id="wtd-sgo">Send</button></div></div>`;
  document.body.appendChild(d);
  let who = "man";
  const sel = d.querySelector("#wtd-sup"),
    to = d.querySelector("#wtd-to");
  if (sel) sel.onchange = () => (to.value = sel.value);
  d.querySelectorAll("#wtd-who button").forEach(
    (b) =>
      (b.onclick = () => {
        who = b.dataset.v;
        d.querySelectorAll("#wtd-who button").forEach((x) =>
          x.setAttribute("aria-pressed", String(x === b)),
        );
        d.querySelector("#wtd-supw").hidden = who === "cli";
        d.querySelector("#wtd-swhat").textContent =
          who === "cli"
            ? "They get the drawing (PDF) to check and approve."
            : "They get the drawing (PDF) and the CAD file (DXF), with a note asking for a price.";
        to.value = who === "cli" ? cEmail : sel ? sel.value : "";
      }),
  );
  d.querySelector(".wtd-sx").onclick = () => d.remove();
  d.querySelector("#wtd-sgo").onclick = async () => {
    const email = to.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      to.focus();
      return toast("That email address doesn't look right");
    }
    d.remove();
    const co = coData();
    const m = D.mat || {};
    const spec = [m.type, m.make, m.colour, m.finish, m.th ? m.th + " mm" : ""]
      .filter((x) => x !== "Not chosen yet")
      .filter(Boolean)
      .join(", ");
    const subject =
      (who === "cli" ? "Your worktop drawing" : "Worktop quote request") +
      (D.name ? " – " + D.name : "");
    const body =
      who === "cli"
        ? `Hello${D.client ? " " + String(D.client).split(" ")[0] : ""},\n\nAttached is the drawing of your worktops (${spec}) – the sizes, edges, joints, and where the sink, hob and tap go.\n\nPlease have a look and let us know it's right, or what you'd like changed.\n\nThanks,\n${[co.name, co.phone].filter(Boolean).join("\n")}`
        : `Hello,\n\nPlease could you quote for the worktops on the attached drawing (PDF) and CAD file (DXF):\n${spec}.\n${D.template !== false ? "\nPlease allow to template on site once the base units are fitted.\n" : ""}${D.site ? "\nSite: " + (siteFull(D.site) || D.site) + "\n" : ""}\nThanks,\n${[co.name, co.phone].filter(Boolean).join("\n")}`;
    let files;
    try {
      const pdf = await wtdPdf(D);
      files = [new File([pdf], wtdFile(D) + ".pdf", { type: "application/pdf" })];
      if (who === "man")
        files.push(new File([wtdDxf(D)], wtdFile(D) + ".dxf", { type: "application/dxf" }));
    } catch (e) {
      return toast("Couldn't make the drawing");
    }
    const mark = () => {
      if (who === "cli") {
        D.sentClient = email;
        D.sentClientAt = Date.now();
      } else {
        D.sentTo = email;
        D.sentAt = Date.now();
      }
      wtdSaveSoon();
    };
    try {
      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({ files, title: subject, text: body });
        mark();
        return toast("Sent");
      }
    } catch (e) {
      if (e && e.name === "AbortError") return;
    }
    /* no share sheet: save the files, then open an email to attach them to */
    for (const f of files) {
      try {
        await S.dl.save({ filename: f.name, data: f });
      } catch (e) {}
    }
    mark();
    const a = document.createElement("a");
    a.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + "\n\n(The drawing is attached.)")}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(
      files.length > 1
        ? "The PDF and DXF are saved – attach them to the email"
        : "The PDF is saved – attach it to the email",
    );
  };
}
