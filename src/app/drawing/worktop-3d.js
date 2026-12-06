/* ================= WORKTOP 3D: a 3D picture of a worktop design, to turn round and show the client ================= */
import { $, esc, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import {
  wtdAdd,
  wtdCutGeo,
  wtdCutPts,
  wtdLayout,
  wtdMul,
  wtdNum,
  wtdSaveSoon,
  wtdUpEnds,
  wtdUpSegs,
} from "./worktop-designer.js";
export { WT3 };
/* James, Dec 2026: "worktops need more edge profile and 3d". From a design in 🪨 Worktop designer: every piece is
   drawn as a slab its real shape and thickness, with the sink and hob cut-outs and tap holes on top, the upstands
   along the back and the splashbacks standing up behind – in perspective with light and shade on a canvas, no outside
   library. Drag it (or use the sliders) to turn it round and tilt it; pick a colour for the top; 🖼️ Save picture. An
   illustration only: the real stone and its edges will look different. */
const WT3 = (() => {
  const COLS = [
    ["White quartz", "#eeece6"],
    ["Grey", "#9a9a96"],
    ["Black", "#2b2b2d"],
    ["Concrete", "#b7b2a8"],
    ["Oak", "#c49a64"],
    ["Walnut", "#7a5233"],
    ["Cream", "#e8dcc0"],
    ["Green", "#5d6f5a"],
  ];
  const CUT_COL = { hob: "#1c1c1e", sink: "#a3abb2" };
  let st = null;
  /* everything to draw: prisms (a plan polygon raised from z0 to z1) and flat shapes on the tops */
  function model(D) {
    const P = wtdLayout(D);
    const th = wtdNum((D.mat || {}).th, 30) || 30;
    const upH = wtdNum(D.upH, 100) || 100,
      upTh = wtdNum(D.upTh, 0) || Math.min(th, 20),
      splTh = wtdNum(D.splTh, 0) || 12;
    const prisms = [],
      marks = [];
    P.forEach((pc, i) => {
      prisms.push({ pts: pc.outline, z0: 0, z1: th, top: true, pi: i, kind: "top" });
      (pc.r.cuts || []).forEach((c) => {
        const g = wtdCutGeo(pc, c);
        const col = /hob/i.test(c.t) ? CUT_COL.hob : CUT_COL.sink;
        if (g.hole) {
          const cx = pc.at(g.u, g.v);
          marks.push({
            pi: i,
            pts: [...Array(16).keys()].map((k) => {
              const a = (k / 16) * Math.PI * 2;
              return [cx[0] + g.rr * Math.cos(a), cx[1] + g.rr * Math.sin(a)];
            }),
            col: "#3a3a3c",
          });
        } else if (g.round) {
          const cx = pc.at((g.u0 + g.u1) / 2, (g.v0 + g.v1) / 2),
            rr = (g.u1 - g.u0) / 2;
          marks.push({
            pi: i,
            pts: [...Array(28).keys()].map((k) => {
              const a = (k / 28) * Math.PI * 2;
              return [cx[0] + rr * Math.cos(a), cx[1] + rr * Math.sin(a)];
            }),
            col,
          });
        } else if (!g.notch) marks.push({ pi: i, pts: wtdCutPts(pc, g), col });
      });
      /* upstands and splashbacks stand on the back edge, behind the top */
      const slab = (a, b, t, h, kind) =>
        prisms.push({
          pts: [pc.at(a, -t), pc.at(b, -t), pc.at(b, 0), pc.at(a, 0)],
          z0: 0,
          z1: th + h,
          kind,
        });
      wtdUpSegs(pc).forEach(([a, b]) => slab(a, b, upTh, upH, "up"));
      (pc.r.spl || []).forEach((s) => {
        const a = wtdNum(s.at, 0) - wtdNum(s.w, 0) / 2,
          b = wtdNum(s.at, 0) + wtdNum(s.w, 0) / 2;
        if (b - a > 1) slab(a, b, splTh, wtdNum(s.h, 600) || 600, "spl");
      });
      wtdUpEnds(pc).forEach(([, a, b]) => {
        const off = wtdMul(pc.d, a === pc.Bs ? -upTh : upTh);
        prisms.push({
          pts: [a, b, wtdAdd(b, off), wtdAdd(a, off)],
          z0: 0,
          z1: th + upH,
          kind: "up",
        });
      });
    });
    return { P, prisms, marks, th };
  }
  const hexRgb = (h) => {
    const n = parseInt(String(h).replace("#", ""), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const shade = (h, k) =>
    "rgb(" +
    hexRgb(h)
      .map((c) => Math.max(0, Math.min(255, Math.round(c * k))))
      .join(",") +
    ")";
  function draw(cv, M, col, yaw, tilt) {
    const g = cv.getContext("2d");
    const Wc = cv.width,
      Hc = cv.height;
    g.fillStyle = "#f4f2ee";
    g.fillRect(0, 0, Wc, Hc);
    if (!M.prisms.length) return;
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      zt = 0;
    M.prisms.forEach((p) => {
      zt = Math.max(zt, p.z1);
      p.pts.forEach(([x, y]) => {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      });
    });
    /* world: X along the plan, Z into the plan, Y up */
    const tgt = [(x0 + x1) / 2, zt / 3, (y0 + y1) / 2];
    const span = Math.max(x1 - x0, y1 - y0, 600);
    const R = span * 1.6;
    const cam = [
      tgt[0] + R * Math.sin(yaw) * Math.cos(tilt),
      tgt[1] + R * Math.sin(tilt),
      tgt[2] + R * Math.cos(yaw) * Math.cos(tilt),
    ];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const nrm = (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
    const f = nrm(sub(tgt, cam)),
      r = nrm(cross(f, [0, 1, 0])),
      u = cross(r, f);
    const W3 = ([x, y], z) => [x, z, y];
    const raw = (p) => {
      const v = sub(p, cam);
      const z = dot(v, f);
      return [dot(v, r) / z, -dot(v, u) / z, z];
    };
    /* fit the whole thing in the frame, whichever way it's turned */
    let qx0 = 1e9,
      qy0 = 1e9,
      qx1 = -1e9,
      qy1 = -1e9;
    M.prisms.forEach((p) =>
      p.pts.forEach((a) =>
        [p.z0, p.z1].forEach((z) => {
          const [qx, qy] = raw(W3(a, z));
          qx0 = Math.min(qx0, qx);
          qy0 = Math.min(qy0, qy);
          qx1 = Math.max(qx1, qx);
          qy1 = Math.max(qy1, qy);
        }),
      ),
    );
    const sc = Math.min((Wc * 0.9) / (qx1 - qx0 || 1), (Hc * 0.88) / (qy1 - qy0 || 1));
    const ox = Wc / 2 - ((qx0 + qx1) / 2) * sc,
      oy = Hc / 2 - ((qy0 + qy1) / 2) * sc;
    const proj = (p) => {
      const [qx, qy, z] = raw(p);
      return [ox + qx * sc, oy + qy * sc, z];
    };
    const L = nrm([-0.4, 0.85, 0.5]);
    const faces = [];
    M.prisms.forEach((p) => {
      const n = p.pts.length;
      const base = col,
        bk = p.kind === "spl" || p.kind === "up" ? 0.95 : 1;
      /* sides */
      for (let k = 0; k < n; k++) {
        const a = p.pts[k],
          b = p.pts[(k + 1) % n];
        const q = [W3(a, p.z0), W3(b, p.z0), W3(b, p.z1), W3(a, p.z1)];
        const nn = nrm(cross(sub(q[1], q[0]), sub(q[3], q[0])));
        faces.push({ q, nn, col: base, k: 0.78 * bk });
      }
      const top = p.pts.map((a) => W3(a, p.z1));
      faces.push({ q: top, nn: [0, 1, 0], col: base, k: bk, top: p.top ? p.pi : null, two: true });
    });
    const drawn = faces
      .map((F) => {
        const c = F.q.reduce((s, x) => [s[0] + x[0], s[1] + x[1], s[2] + x[2]], [0, 0, 0]);
        const mid = c.map((v) => v / F.q.length);
        let nn = F.nn;
        /* face the camera, whichever way round the points went */
        if (dot(nn, sub(cam, mid)) < 0) {
          if (!F.two) nn = nn.map((v) => -v);
          else return null;
        }
        return Object.assign({}, F, { nn, d: dot(sub(mid, cam), f) });
      })
      .filter(Boolean)
      .sort((a, b) => b.d - a.d);
    g.lineJoin = "round";
    drawn.forEach((F) => {
      const lit = 0.62 + 0.38 * Math.max(0, dot(F.nn, L));
      const pp = F.q.map(proj);
      g.beginPath();
      pp.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fillStyle = shade(F.col, lit * F.k);
      g.fill();
      g.strokeStyle = "rgba(0,0,0,.28)";
      g.lineWidth = 1;
      g.stroke();
      if (F.top != null)
        M.marks
          .filter((m) => m.pi === F.top)
          .forEach((m) => {
            const mp = m.pts.map((a) => proj(W3(a, M.th + 0.5)));
            g.beginPath();
            mp.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
            g.closePath();
            g.fillStyle = m.col;
            g.fill();
            g.strokeStyle = "rgba(0,0,0,.45)";
            g.stroke();
          });
    });
  }
  function redraw() {
    if (!st || !$("wt3-cv")) return;
    draw($("wt3-cv"), st.M, st.col, st.yaw, st.tilt);
  }
  function open(D) {
    const M = model(D);
    if (!M.prisms.length) return toast("Add a run first");
    st = { D, M, col: (COLS.find((c) => c[0] === D.col3d) || COLS[0])[1], yaw: 0.55, tilt: 0.62 };
    if (/^#[0-9a-f]{6}$/i.test(D.col3d || "")) st.col = D.col3d;
    const box = document.createElement("div");
    box.className = "dimask";
    box.innerHTML = `<div class="dimbox wt3-box" role="dialog" aria-label="3D view"><h3 style="font-family:var(--f-display);margin:0 0 4px">🧊 ${esc(D.name || "Worktop")} in 3D</h3>
      <div class="who">Drag the picture to turn it round. A picture to give the idea – the real stone and its edges will look different.</div>
      <canvas id="wt3-cv" class="wt3-cv" width="1200" height="800" aria-label="3D picture of the worktops"></canvas>
      <div class="grid2"><label for="wt3-yaw">Turn<input id="wt3-yaw" type="range" min="-314" max="314" value="${Math.round(st.yaw * 100)}"></label>
      <label for="wt3-tilt">Tilt<input id="wt3-tilt" type="range" min="8" max="150" value="${Math.round(st.tilt * 100)}"></label></div>
      <div class="flabel">Colour of the top</div><div class="wt3-cols">${COLS.map(
        ([n, h]) =>
          `<button type="button" class="wt3-col" data-h="${h}" aria-pressed="${h === st.col}" aria-label="${esc(n)}"><span style="background:${h}"></span>${esc(n)}</button>`,
      ).join("")}</div>
      <div class="dimbtns"><button type="button" class="btn" id="wt3-png">🖼️ Save picture</button><button type="button" class="btn primary" id="wt3-x">Close</button></div></div>`;
    document.body.appendChild(box);
    const shut = () => {
      document.removeEventListener("keydown", key, true);
      box.remove();
      st = null;
    };
    const key = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        shut();
      }
    };
    document.addEventListener("keydown", key, true);
    $("wt3-x").onclick = shut;
    const cv = $("wt3-cv");
    const fit = () => {
      const w = Math.min(
        1200,
        Math.max(320, Math.round(cv.clientWidth * (window.devicePixelRatio || 1))),
      );
      cv.width = w;
      cv.height = Math.round(w * 0.66);
      redraw();
    };
    fit();
    $("wt3-yaw").oninput = (e) => {
      st.yaw = +e.target.value / 100;
      redraw();
    };
    $("wt3-tilt").oninput = (e) => {
      st.tilt = +e.target.value / 100;
      redraw();
    };
    let drag = null;
    cv.onpointerdown = (e) => {
      drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, tilt: st.tilt };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {}
    };
    cv.onpointermove = (e) => {
      if (!drag) return;
      st.yaw = drag.yaw - (e.clientX - drag.x) / 160;
      st.tilt = Math.max(0.08, Math.min(1.5, drag.tilt + (e.clientY - drag.y) / 200));
      $("wt3-yaw").value = Math.round(
        ((((st.yaw + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 100 - 314,
      );
      $("wt3-tilt").value = Math.round(st.tilt * 100);
      redraw();
    };
    cv.onpointerup = cv.onpointercancel = () => (drag = null);
    box.querySelectorAll(".wt3-col").forEach(
      (b) =>
        (b.onclick = () => {
          st.col = b.dataset.h;
          D.col3d = b.dataset.h;
          wtdSaveSoon();
          box
            .querySelectorAll(".wt3-col")
            .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          redraw();
        }),
    );
    $("wt3-png").onclick = () =>
      cv.toBlob(async (b) => {
        try {
          await S.dl.save({ filename: (D.name || "Worktop") + " 3D.png", data: b });
        } catch (e) {
          toast("Couldn't save the picture");
        }
      }, "image/png");
  }
  return { open, model };
})();
