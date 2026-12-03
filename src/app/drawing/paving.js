/* ===== paving & driveways: an area drawn corner by corner, filled with the material at real size ===== */
import { appPhotoChoices } from "../chat/contacts.js";
import { apField } from "../clients/address-parts.js";
import { clAddr } from "../clients/stages-planner.js";
import { pickField, pickVal, wirePicks } from "../core/fields.js";
import { $, esc, iso, parse, toast } from "../core/helpers.js";
import { S, ownerMode, siteNames } from "../core/state.js";
import {
  NPB_ENDS,
  NPB_FINISH,
  NPB_TICKS,
  npbDims,
  npbFire,
  npbLift,
  npbOrderText,
  npbProps,
  npbStage,
} from "./beam-sheet.js";
import { npBendApex, npBendCp } from "./bend-lines.js";
import { NP_BLD_BOX, NP_LIB } from "./components.js";
import {
  NP_COLS,
  NP_DET_BOX,
  NP_ELEV_BOX,
  NP_LINE,
  NP_MORECOLS,
  NP_SCALES,
  NP_SHAPES,
  NP_SIZES,
  NP_SYM,
  NP_U,
  drawShape,
  npKeyEntries,
  npLbl,
  npStairN,
  npSymLabel,
  npUnit,
} from "./construction-details.js";
import { cb3Draw, cb3LookFor, cb3Open } from "./cupboard-3d.js";
import { cbaDraw, cbaPlan } from "./cupboard-alcove.js";
import { cbDetails, cbDraw, cbMakeDialog, cbPlan } from "./cupboard-maker.js";
import { cbpOpen } from "./cupboard-pack.js";
import { cbsDraw, cbsIs, cbsPlan } from "./cupboard-shapes.js";
import { NP_LAYERS, NP_TYPES, NP_TYPE_GROUPS, npFont, npLayerOf } from "./drawing-layers.js";
import { npDxf } from "./dxf-export.js";
import { npDxfImport } from "./dxf-import.js";
import { npFindRooms } from "./find-rooms.js";
import { npFingerTap } from "./finger-tap.js";
import { NP_HATCH, npHatch, npHatchable } from "./hatch.js";
import { hrView } from "./house-render.js";
import { npJoinAt } from "./join-rooms.js";
import { askLabel, askMeasure, drawDim } from "./notebook.js";
import { NP_PAVE, npPaveDraw, npStripPoly } from "./paving-draw.js";
import { npFmtLen, npInPoly, npPolyArea, npPolyCentroid, npPolyPerim } from "./plan-geometry.js";
import { rwDialog, rwElev, rwNotes, rwSection } from "./retaining-wall.js";
import {
  rsBestScale,
  rsDrawInDrawing,
  rsEditInDrawing,
  rsFromStroke,
  rsHitDrawing,
  rsRoomOf,
  rsStatus,
  rsWallsAsShapes,
  rsWallsFromRoom,
} from "./room-sketch.js";
import {
  NPSU_LIB,
  NPSU_MATS,
  npsuAcross,
  npsuCode,
  npsuIsMem,
  npsuLayers,
  npsuSpec,
  npsuTotal,
} from "./section-buildups.js";
import { NPSS_FIRE, NPSS_SETS, npssExt, npssName } from "./section-steel.js";
import { npSmartShape, npsRectilinear } from "./smart-pen.js";
import { nps3Draw, nps3Model, npsbCutList } from "./stair-3d.js";
import {
  NPSB_BAL,
  NPSB_GLASSFIX,
  NPSB_RAIL,
  NPSB_TREADS,
  NPSB_TYPES,
  NPSB_USE,
  npsbCalc,
  npsbOrderText,
} from "./stair-builder.js";
import { NP_REAL, NP_STD } from "./standard-sizes.js";
import {
  NP_BEAM_TYPES,
  NP_COL_TYPES,
  npBeamLabel,
  npBeamOf,
  npBeamSecs,
  npColMm,
} from "./steel-parts.js";
import { NP_ANNO_BOX, NP_TEXTSYM } from "./symbols-annotation.js";
import { NP_DES_BOX, npScallop } from "./symbols-design.js";
import { NP_BASIC, NP_XLAB, NP_XREAL, NP_XSHAPES } from "./symbols-more.js";
import { NP_TIMB_BOX, NP_TIMB_DEF, NP_TIMB_SIZES, npRunAxis } from "./timber.js";
import { npStepsDlg } from "./undo-list.js";
import { WB, WB_BRICKS, wbHasBrick, wbMaterials, wbName, wbThick } from "./wall-buildups.js";
import { NP_LIN, NP_LINOPTS, NP_OPENK, NP_WALLK, npDrawAll, npIsWall, npWallT } from "./walls.js";
import { blobUrl, uploadErr, uploadFile } from "../files/files.js";
import { loadPdfJs } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { printBlob } from "../files/print.js";
import { coData } from "../owner/company-details.js";
import { brandHex, loadImage } from "../photos/photos.js";
import { poPriceSheet } from "../purchasing/price-order.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { shrinkImage } from "../safety/training.js";
import { lhLogoId } from "../sales/letterhead-setup.js";
import { sdSaveRec, sdSet } from "../sales/sales-calc.js";
import { siteClient } from "../sites/summary.js";
import { DWS, myName, siteFilePicker } from "../survey/door-window-survey.js";
export { NP_SCX, initPaving, npRoomDoc, openNotePage, pdfShow, setNpScx };
/* when a download can't be saved, show the PDF in the app so it can still be viewed, printed or shared */
function pdfShow(blob, fn) {
  const u = URL.createObjectURL(blob);
  const d = document.createElement("div");
  d.className = "dimask";
  d.style.zIndex = "120";
  d.innerHTML = `<div class="dimbox" style="max-width:min(96vw,900px);width:96vw"><b>📄 ${esc(fn)}</b><div class="who">The download didn't go through, so here it is to view. Use the buttons to try saving again.</div><iframe src="${u}" style="width:100%;height:65vh;border:1px solid #ccc;border-radius:8px;background:#fff"></iframe><div class="dimbtns"><button type="button" class="btn pdfs-print">🖨 Print</button><a class="btn" href="${u}" download="${esc(fn)}">⬇ Download</a><button type="button" class="btn pdfs-again">Try saving again</button><button type="button" class="btn primary pdfs-x">Close</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector(".pdfs-x").onclick = () => {
    d.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  };
  d.querySelector(".pdfs-print").onclick = () => printBlob(blob, fn);
  d.querySelector(".pdfs-again").onclick = async () => {
    try {
      await S.dl.save({ filename: fn, data: blob });
      toast("PDF saved");
      d.remove();
    } catch (e) {
      toast("Still couldn't save it here. Use ⬇ Download");
    }
  };
}
/* scaled areas: a frame on the page with its own scale (e.g. a 1:10 detail next to a 1:50 plan). NP_SCX is the scale in use right now */
let NP_SCX = 0;
function setNpScx(v) {
  NP_SCX = v;
}
const npDims = (size, orient) => {
  const [L, Sh] = NP_SIZES[size] || NP_SIZES.A3;
  return orient === "port" ? [Sh * NP_U, L * NP_U] : [L * NP_U, Sh * NP_U];
};
/* 🏠 Room by room › ✏️ Draw this room, with its length and width filled in: a quick floor plan to scale – the walls,
   the room's name and floor area, the length and width written on – ready to add doors, windows and sockets
   (James, Dec 2026). l, w in metres; null without both */
function npRoomDoc(o) {
  const L = +o.l,
    W = +o.w;
  if (!(L > 0 && W > 0)) return null;
  const [pw, ph] = npDims("A3", "land");
  const sc =
    [10, 20, 25, 50, 100, 200].find(
      (s) =>
        ((Math.max(L, W) * 1000) / s) * NP_U <= pw * 0.6 &&
        ((Math.min(L, W) * 1000) / s) * NP_U <= ph * 0.6,
    ) || 200;
  const k = NP_U / sc;
  const a = Math.max(L, W) * 1000 * k,
    b = Math.min(L, W) * 1000 * k;
  const x0 = (pw - a) / 2,
    y0 = (ph - b) / 2 - ph * 0.04;
  const fs = Math.round(ph * 0.02);
  const objs = [
    {
      t: "room",
      p: [
        [x0, y0],
        [x0 + a, y0],
        [x0 + a, y0 + b],
        [x0, y0 + b],
      ],
      name: o.name || "Room",
      c: "#444444",
      w: 1.4,
      size: fs,
    },
    { t: "rect", a: [x0, y0], b: [x0 + a, y0 + b], c: "#111111", w: Math.max(3, 100 * k) },
    {
      t: "dim",
      a: [x0, y0 - fs * 2.4],
      b: [x0 + a, y0 - fs * 2.4],
      c: "#e11d2a",
      s: +Math.max(L, W).toFixed(2) + " m",
      w: 2,
      size: fs,
    },
    {
      t: "dim",
      a: [x0 - fs * 2.4, y0],
      b: [x0 - fs * 2.4, y0 + b],
      c: "#e11d2a",
      s: +Math.min(L, W).toFixed(2) + " m",
      w: 2,
      size: fs,
    },
  ];
  return {
    v: 2,
    size: "A3",
    orient: "land",
    scale: sc,
    w: pw,
    h: ph,
    paper: "plain",
    site: o.site || "",
    pages: [{ name: "Page 1", objs }],
  };
}
const npLineShape = (o) => o && o.t === "shape" && (NP_LINE.has(o.k) || o.k === "door");
const npBoxy = (o) =>
  o && (["rect", "circle", "text", "img"].includes(o.t) || (o.t === "shape" && !npLineShape(o)));
/* real sizes in mm for tap-to-place when a scale is set: [width, height] (line types: [length]) */
/* what was last copied in the drawing tool (📋 Copy), kept between pages and drawings until something else is copied */
const npClipboard = { items: null, page: -1 };
async function openNotePage(opts) {
  opts = opts || {};
  let doc = null;
  if (opts.srcId) {
    try {
      doc = await (await fetch(blobUrl(opts.srcId))).json();
    } catch (e) {
      toast("Couldn't open that page. Check your connection.");
      return;
    }
  }
  if (opts.json) doc = JSON.parse(JSON.stringify(opts.json));
  if (!doc) {
    const sz = opts.size || "A3",
      orn = opts.orient || "land";
    const [w, h] = npDims(sz, orn);
    doc = {
      v: 2,
      size: sz,
      orient: orn,
      scale: 50,
      w,
      h,
      paper: opts.paper || "plain",
      site: opts.site || "",
      pages: [{ name: "Page 1", objs: [] }],
    };
  }
  if (!doc.pages) doc.pages = [{ name: "Page 1", objs: doc.objs || [] }];
  if (!doc.size) doc.size = "custom";
  if (doc.scale == null) doc.scale = 0;
  NP_SCX = 0;
  {
    let _s = doc.scale;
    Object.defineProperty(doc, "scale", {
      get: () => NP_SCX || _s,
      set: (v) => {
        _s = v;
      },
      enumerable: true,
      configurable: true,
    });
    Object.defineProperty(doc, "toJSON", {
      value: function () {
        const o = Object.assign({}, this);
        o.scale = _s;
        return o;
      },
      enumerable: false,
      configurable: true,
    });
    Object.defineProperty(doc, "baseScale", {
      get: () => _s,
      enumerable: false,
      configurable: true,
    });
  }
  const vpOf = (o) => o && o.t === "rect" && o.vp;
  /* the page being drawn when it isn't the one on screen (a PDF, a page picture): its own scaled areas count */
  const vpList = { objs: null };
  const vpBoxAt = (p) => {
    if (!p) return null;
    let best = null,
      ba = Infinity;
    for (const o of vpList.objs || doc.objs) {
      if (!vpOf(o)) continue;
      const x0 = Math.min(o.a[0], o.b[0]),
        x1 = Math.max(o.a[0], o.b[0]),
        y0 = Math.min(o.a[1], o.b[1]),
        y1 = Math.max(o.a[1], o.b[1]);
      if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) {
        const ar = (x1 - x0) * (y1 - y0);
        if (ar < ba) {
          ba = ar;
          best = o;
        }
      }
    }
    return best;
  };
  const vpScaleAt = (p) => {
    if (!p) return 0;
    let best = null,
      ba = Infinity;
    for (const o of doc.objs) {
      if (!vpOf(o)) continue;
      const x0 = Math.min(o.a[0], o.b[0]),
        x1 = Math.max(o.a[0], o.b[0]),
        y0 = Math.min(o.a[1], o.b[1]),
        y1 = Math.max(o.a[1], o.b[1]);
      if (p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) {
        const ar = (x1 - x0) * (y1 - y0);
        if (ar < ba) {
          ba = ar;
          best = o;
        }
      }
    }
    return best ? +best.vp : 0;
  };
  const dzFrame = (k) => (vpList.objs || doc.objs).find((f) => vpOf(f) && f.dzk === k);
  const vpAnchor = (o) =>
    o.dz && dzFrame(o.dz)
      ? ((f) => [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2])(dzFrame(o.dz))
      : o.t === "img" || o.t === "text"
        ? [o.x, o.y]
        : o.a && o.b && o.t !== "dim"
          ? [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2]
          : o.a
            ? o.a
            : o.p
              ? o.p[0]
              : o.v || null;
  const vpScaleFor = (o) => (vpOf(o) ? 0 : vpScaleAt(vpAnchor(o)));
  const vpKids = (v) => {
    const x0 = Math.min(v.a[0], v.b[0]),
      x1 = Math.max(v.a[0], v.b[0]),
      y0 = Math.min(v.a[1], v.b[1]),
      y1 = Math.max(v.a[1], v.b[1]);
    return doc.objs
      .map((o, j) => [o, j])
      .filter(
        ([o]) =>
          o !== v &&
          !vpOf(o) &&
          ((p) => p && p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1)(vpAnchor(o)),
      );
  };
  if (!doc.info)
    doc.info = { date: iso(new Date()), rev: "", by: myName(), show: doc.size !== "custom" };
  if (opts.noTitleBox) doc.info.show = false;
  if (opts.client && doc.info.client == null) doc.info.client = opts.client;
  if (opts.clientAddr && doc.info.clientAddr == null) doc.info.clientAddr = opts.clientAddr;
  if (opts.pageType && doc.pages[0] && !doc.pages[0].type && !doc.pages[0].objs.length) {
    doc.pages[0].type = opts.pageType;
    if (/^Page \d+$/.test(doc.pages[0].name || "")) doc.pages[0].name = opts.pageType;
  }
  if (
    !opts.srcId &&
    !opts.json &&
    Array.isArray(opts.headLines) &&
    opts.headLines.length &&
    doc.pages[0] &&
    !doc.pages[0].objs.length
  ) {
    const U = NP_U;
    let y = 16 * U;
    const sz = 4.2 * U;
    const wrapL = (t, n) => {
      const out = [];
      String(t)
        .split(/\n+/)
        .forEach((par) => {
          let cur = "";
          par.split(/\s+/).forEach((wd) => {
            if ((cur + " " + wd).trim().length > n) {
              if (cur) out.push(cur);
              cur = wd;
            } else cur = (cur + " " + wd).trim();
          });
          if (cur) out.push(cur);
        });
      return out.join("\n");
    };
    opts.headLines
      .filter((l) => l && l[1])
      .forEach(([lab, val], k) => {
        wrapL(val, doc.w / U > 250 ? 110 : 70)
          .split(/\n+/)
          .forEach((ln, j) => {
            doc.pages[0].objs.push({
              t: "text",
              x: 14 * U,
              y,
              s: (j ? "" : lab + ": ") + ln,
              c: k === 0 ? "#111111" : "#333333",
              size: Math.round(k === 0 ? sz * 1.25 : sz),
              ly: "notes",
            });
            y += (k === 0 ? 7.5 : 6) * U;
          });
      });
    doc.pages[0].objs.push({
      t: "line",
      a: [14 * U, y + 1.5 * U],
      b: [doc.w - 14 * U, y + 1.5 * U],
      c: "#999999",
      w: 0.35 * U,
      ly: "notes",
    });
  }
  let pg = 0;
  doc.objs = doc.pages[0].objs;
  const sized = () => doc.size !== "custom";
  const imgs = {},
    locals = {};
  let lc = 0;
  const loadImg = (src) => {
    if (imgs[src]) return imgs[src];
    const im = new Image();
    im.onload = () => draw();
    im.src = src.startsWith("local:") ? locals[src].url : blobUrl(src);
    imgs[src] = im;
    return im;
  };
  const ov = document.createElement("div");
  ov.className = "np";
  if (opts.z) ov.style.zIndex = opts.z;
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Drawing");
  ov.innerHTML = `<div class="np-top"><button type="button" class="btn np-cancel">Cancel</button><input class="np-title" maxlength="80" placeholder="Drawing title, e.g. Ground floor layout" value="${esc(opts.title || doc.title || "")}" aria-label="Drawing title"><button type="button" class="btn np-info" title="Drawing details: what it is, job, date, scale">🏷<span class="npl"> Details</span></button><button type="button" class="btn np-pdf" title="Download as PDF">📄<span class="npl"> PDF</span></button>${opts.pro ? `<button type="button" class="btn np-dxf" title="Download for AutoCAD / CAD (DXF, real sizes in mm)">📐<span class="npl"> DXF</span></button>` : ""}${opts.canSend ? `<button type="button" class="btn np-send" title="Save and send to a trade or client">📤<span class="npl"> Send</span></button>` : ""}<button type="button" class="btn primary np-save">Save</button></div>
    <div class="np-bar" role="toolbar" aria-label="Tools" data-g="${(() => {
      try {
        return localStorage.getItem("np.grp") || "draw";
      } catch (e) {
        return "draw";
      }
    })()}"><div class="np-gtabs" role="tablist">${[
      ["easy", "⭐ Easy"],
      ["draw", "✏️ Draw"],
      ["edit", "✂️ Edit"],
      ["measure", "📏 Measure"],
      ["insert", "📥 Insert"],
      ["style", "🎨 Style"],
      ["page", "📄 Page"],
    ]
      .concat(opts.pro ? [["build", "🏗 Build"]] : [])
      .map(([k, l]) => `<button type="button" class="np-gt" data-gt="${k}">${l}</button>`)
      .join(
        "",
      )}</div><button type="button" class="np-t np-moretools" aria-label="Show all tools" aria-expanded="true" hidden>☰<small>Tools</small></button>
      ${[
        ["smart", "✨", "Smart pen"],
        ["pen", "✎", "Pen"],
        ["hl", "🖍", "Highlighter"],
        ["erase", "⌫", "Rubber"],
        ["line", "／", "Line"],
        ["curve", "◠", "Curve"],
        ["dim", "↔", "Measure line"],
        ["dimc", "⟷", "Chain dimensions"],
        ["dima", "∠", "Angle"],
        ["tape", "📐", "Tape measure"],
        ["room", "⬠", "Room"],
        ["pave", "▦", "Patio / drive"],
        ["pstrip", "⫴", "Path round building"],
        ["pwall", "🧱", "Wall run (tap corners)"],
        ["trim", "✂", "Trim"],
        ["extend", "⟶", "Extend"],
        ["corner", "⌐", "Corner"],
        ["rect", "▭", "Box"],
        ["circle", "◯", "Circle"],
        ["arrow", "➜", "Arrow"],
        ["text", "T", "Text"],
        ["move", "✋", "Select / move"],
        ["box", "⬚", "Pick several"],
      ]
        .map(
          ([k, i, l]) =>
            `<button type="button" class="np-t" data-t="${k}" ${{ smart: "draw easy", pen: "draw", hl: "draw", erase: "draw edit easy", line: "draw easy", curve: "draw", pave: "draw insert", pstrip: "draw insert", dim: "measure easy", dimc: "measure", dima: "measure", tape: "measure", room: "draw measure easy", pwall: "draw easy", trim: "edit", extend: "edit", corner: "edit", rect: "draw easy", circle: "draw", arrow: "draw", text: "draw easy", box: "edit" }[k] ? `data-g="${{ smart: "draw easy", pen: "draw", hl: "draw", erase: "draw edit easy", line: "draw easy", curve: "draw", pave: "draw insert", pstrip: "draw insert", dim: "measure easy", dimc: "measure", dima: "measure", tape: "measure", room: "draw measure easy", pwall: "draw easy", trim: "edit", extend: "edit", corner: "edit", rect: "draw easy", circle: "draw", arrow: "draw", text: "draw easy", box: "edit" }[k]}"` : ""} aria-pressed="${k === "pen"}" title="${l}" aria-label="${l}">${i}<small>${l.split(" ")[0]}</small></button>`,
        )
        .join("")}
      <button type="button" class="np-t np-view" data-g="${opts.pro ? "none" : "draw insert"}" title="Switch symbols between plan (looking down) and elevation (looking at the front)" aria-label="Plan or elevation symbols">🏠<small>Plan</small></button>
      <select class="np-shape" data-g="${opts.pro ? "none" : "draw insert"}" aria-label="More shapes"></select>${opts.pro ? `<button type="button" class="np-libbtn" data-g="draw insert easy" aria-label="Symbols library">📚 <span>Symbols…</span></button>` : ""}
      <button type="button" class="np-t np-snap" data-g="page edit" aria-pressed="true" title="Snap to grid and line ends" aria-label="Snap to grid">🧲<small>Snap</small></button>
      <button type="button" class="np-t np-setup" data-g="page" title="Paper size, scale and background" aria-label="Paper size and scale">📐<small>Paper</small></button>
      <button type="button" class="np-t np-findrooms" data-g="measure easy" title="Find the rooms the walls close off, with their areas" aria-label="Find rooms">⬠<small>Find rooms</small></button>
      <button type="button" class="np-t" data-t="roomsk" data-g="draw measure" title="Room sketch: draw the room in one line, it straightens the walls, then tap each wall to type its length" aria-label="Room sketch">✍️<small>Room sketch</small></button>
      ${opts.pro ? `<button type="button" class="np-t" data-t="vp" data-g="page insert" title="Draw a frame with its own scale, e.g. a 1:10 detail next to a 1:50 plan" aria-label="Scaled area">🔍<small>Scaled area</small></button><button type="button" class="np-t" data-t="zoomd" data-g="page insert" title="Box round part of the drawing and show it bigger somewhere else, e.g. the eaves at 1:10" aria-label="Zoom-in detail">🔎<small>Zoom-in detail</small></button>` : ""}
      <label class="np-t np-photo" data-g="insert" title="Take or upload photos" aria-label="Take or upload photos">📷<small>Add photo</small><input type="file" class="fpick" accept="image/*" multiple></label>
      <button type="button" class="np-t np-apppic" data-g="insert" title="Photos already in the app" aria-label="Photos already in the app">🖼<small>App photos</small></button><button type="button" class="np-t np-mysym" data-g="insert" title="Symbols you have saved from your own drawings" aria-label="My symbols"${opts.pro ? "" : " hidden"}>⭐<small>My symbols</small></button><button type="button" class="np-t np-import" data-g="insert" title="Bring in a drawing or plan at its own scale" aria-label="Import a drawing">📥<small>Import drawing</small></button>${opts.pro ? `<button type="button" class="np-t np-qty" data-g="measure" title="Areas, lengths and materials from this drawing" aria-label="Quantities">🧮<small>Quantities</small></button><button type="button" class="np-t np-layers" data-g="page" title="Show, hide or lock groups of things, and show another floor underneath" aria-label="Layers and floors">🗂<small>Layers</small></button>` : ""}${
        opts.pro
          ? `<span class="np-build" style="display:contents">${[
              ["beam", "🔩", "Steel beam"],
              ["stairb", "🪜", "Stair builder"],
              ["secbu", "🧱", "Build-ups"],
              ["dimall", "📏", "Dimension walls"],
              ["num", "🔢", "Number"],
              ["sched", "📋", "Schedules"],
              ["grid", "#️⃣", "Grid lines"],
              ["elev", "🏠", "Elevation"],
              ["elev3d", "🏘️", "Elevations & 3D"],
              ["cupb", "🗄️", "Cupboards"],
              ["cupb3d", "🎨", "3D view"],
              ["cupbpack", "🪚", "Workshop pack"],
              ["retw", "🧱", "Retaining wall"],
              ["check", "✅", "Check"],
              ["rev", "🔖", "Status & revisions"],
            ]
              .concat(ownerMode() ? [["tpl", "📑", "Templates"]] : [])
              .map(
                ([k, i, l]) =>
                  `<button type="button" class="np-t" data-g="build" data-bt="${k}" aria-label="${l}">${i}<small>${l}</small></button>`,
              )
              .join("")}</span>`
          : ""
      }
      <span class="np-sep"></span>
      ${NP_COLS.map((c, i) => `<button type="button" class="np-c" data-g="style" data-c="${c}" style="background:${c}" aria-label="Colour ${i + 1}" aria-pressed="${i === 0}"></button>`).join("")}<button type="button" class="np-c np-cmore" data-g="style" aria-label="More colours" title="More colours">🎨</button>
      <span class="np-ws" data-g="style" role="group" aria-label="Line thickness">${[
        [2, "Extra fine"],
        [4, "Fine"],
        [6, "Medium"],
        [12, "Thick"],
        [24, "Marker"],
      ]
        .map(
          ([v, l]) =>
            `<button type="button" class="np-wb" data-w="${v}" aria-pressed="${v === 2}" aria-label="${l}" title="${l}"><i style="height:${Math.max(1.5, v / 2.4)}px"></i></button>`,
        )
        .join("")}</span>
      <span class="np-sep"></span>
      <button type="button" class="np-t np-clear" data-g="edit page" title="Clear this page and start again" aria-label="Start again">🗑<small>Start again</small></button><button type="button" class="np-t np-paste" title="Paste what you copied onto this page" aria-label="Paste" hidden>📋<small>Paste</small></button><button type="button" class="np-t np-undo" title="Undo" aria-label="Undo">↶<small>Undo</small></button><button type="button" class="np-t np-redo" title="Redo" aria-label="Redo">↷<small>Redo</small></button><button type="button" class="np-t np-steps" title="See every step and go back to any of them" aria-label="Steps">🕘<small>Steps</small></button>
      <button type="button" class="np-t np-zo" data-g="page" aria-label="Zoom out">−<small>Zoom</small></button><button type="button" class="np-t np-zi" data-g="page" aria-label="Zoom in">+<small>Zoom</small></button><button type="button" class="np-t np-fit" aria-label="Fit page">⤢<small>Fit</small></button>
      <button type="button" class="np-t np-more" data-g="page" title="Make the page longer" aria-label="Make the page longer" hidden>⬇<small>Longer</small></button></div>
    <div class="np-pages" role="tablist" aria-label="Pages"></div>
    <div class="np-stage"><canvas class="np-cv"></canvas><form class="np-opbar" hidden><span class="nob-t">🚪 Width</span><select class="nob-std" aria-label="Standard sizes"></select><span class="nob-wl">Width</span><input class="nob-w" type="number" inputmode="decimal" step="any" aria-label="Width in mm"><span class="nob-dg">×</span><input class="nob-d nob-dg" type="number" inputmode="decimal" step="any" aria-label="Depth in mm"><span class="nob-mm">mm</span><span class="nob-pg">From the wall end</span><input class="nob-p nob-pg" type="number" inputmode="decimal" step="any" aria-label="Distance from the end of the wall in mm"><span class="nob-pg">mm</span><span class="nob-o nob-pg"></span><span class="nob-i"></span><button type="button" class="btn nob-chk">📏 Check the scale</button><button type="button" class="btn nob-fix">↺ Back to scale</button><button type="submit" class="btn primary nob-set">Set</button><button type="button" class="btn nob-min" aria-label="Make it small" title="Make it small">–</button><button type="button" class="btn nob-x" aria-label="Close">✕</button><button type="button" class="nob-sum" hidden title="Show the size"></button></form><form class="np-lenbar" hidden><span class="nlb-ll">Length</span><input class="nlb-l" type="number" inputmode="decimal" step="any"><span class="nlb-u">mm</span><span class="nlb-al">Angle</span><input class="nlb-a" type="number" inputmode="decimal" step="any" style="width:70px"><span class="nlb-au">°</span><button type="submit" class="btn primary">Set</button><button type="button" class="btn nlb-next" title="Set this one, then start the next from its end">Next ➜</button><button type="button" class="btn nlb-morebtn" aria-expanded="false" title="Which way, and a number pad">⋯</button><button type="button" class="btn nlb-min" title="Make it small" aria-label="Make it small">–</button><button type="button" class="btn nlb-x" aria-label="Close">✕</button><span class="nlb-extra" hidden><span class="nlb-dirs" role="group" aria-label="Which way"><button type="button" class="btn nlb-dir" data-a="0" aria-label="Right">→</button><button type="button" class="btn nlb-dir" data-a="90" aria-label="Up">↑</button><button type="button" class="btn nlb-dir" data-a="180" aria-label="Left">←</button><button type="button" class="btn nlb-dir" data-a="270" aria-label="Down">↓</button></span><button type="button" class="btn nlb-padb" aria-pressed="false" title="Number pad">🔢 Number pad</button></span><button type="button" class="nlb-sum" hidden title="Show the length and angle"></button><div class="nlb-pad" hidden>${["7", "8", "9", "4", "5", "6", "1", "2", "3", ".", "0", "⌫"].map((k) => `<button type="button" class="btn nlb-k" data-k="${k}">${k}</button>`).join("")}</div></form><div class="np-chainbar" hidden><span class="np-chaintxt"></span><span class="np-ckbox" hidden><select class="np-ck" aria-label="Kind of corner"><option value="">⌐ Sharp corner</option><option value="r">◜ Rounded corner</option><option value="c">◸ Cut corner (splay)</option></select><input class="np-cks" type="number" inputmode="decimal" step="any" value="300" aria-label="Size of the rounded or cut corner"><span class="np-cku">mm</span></span><select class="np-pwk" hidden><option value="wall">Solid wall</option><option value="cavity">Cavity wall</option><option value="tstud">Timber stud wall</option><option value="stud">Stud wall</option><option value="dline">Wall (double line)</option><option value="line">Plain line</option></select><span class="np-pvbox" hidden><select class="np-pvm" aria-label="Material">${Object.entries(
      NP_PAVE,
    )
      .map(([k, v]) => `<option value="${k}">${v[0]}</option>`)
      .join(
        "",
      )}</select><label class="np-pvwl">Width<input class="np-pvw" inputmode="numeric" value="900" style="width:70px"> mm</label><button type="button" class="btn np-pvside">⇄ Other side</button><button type="button" class="btn np-pvnew">↺ Start somewhere else</button></span><form class="np-pwlen" hidden><input class="np-pwl" inputmode="decimal" placeholder="Length mm" aria-label="Next wall length in mm"><span class="np-pwdirs">${[
      ["r", "→"],
      ["d", "↓"],
      ["l", "←"],
      ["u", "↑"],
    ]
      .map(
        ([k, i]) =>
          `<button type="button" class="btn np-pwd" data-d="${k}" title="Add the wall this way">${i}</button>`,
      )
      .join(
        "",
      )}</span><input class="np-pwa" inputmode="decimal" placeholder="or angle °" aria-label="Angle in degrees" style="width:84px"><button type="submit" class="btn primary">Add</button></form><button type="button" class="btn np-pwclose" hidden>⟲ Close it up</button><button type="button" class="btn primary np-chainok">✓ Finish</button><button type="button" class="btn np-chainx">Cancel</button></div>
      <div class="np-selbar" hidden><button type="button" class="np-sb" data-a="rot">⟳<small>Turn 90°</small></button><button type="button" class="np-sb" data-a="turnby">∠<small>Turn by…</small></button><button type="button" class="np-sb" data-a="moveby">✥<small>Move by…</small></button><button type="button" class="np-sb" data-a="clip">📋<small>Copy</small></button><button type="button" class="np-sb" data-a="smaller" hidden>➖<small>Smaller</small></button><button type="button" class="np-sb" data-a="bigger" hidden>➕<small>Bigger</small></button><button type="button" class="np-sb" data-a="flip">⇋<small>Flip</small></button><button type="button" class="np-sb" data-a="crop" hidden>✂<small>Crop</small></button><button type="button" class="np-sb" data-a="dup">⧉<small>Copy</small></button><button type="button" class="np-sb" data-a="repeat">⋯<small>Copy in a row</small></button>${opts.pro ? `<button type="button" class="np-sb" data-a="mysym">⭐<small>Save as my symbol</small></button>` : ""}<button type="button" class="np-sb" data-a="size" hidden>📏<small>Size</small></button><button type="button" class="np-sb np-fine" data-a="fine">⚙<small>Properties</small></button><button type="button" class="np-sb" data-a="fill">🪣<small>Fill</small></button><button type="button" class="np-sb" data-a="front">⬆<small>To front</small></button><button type="button" class="np-sb" data-a="offset" hidden>⇉<small>Offset</small></button><button type="button" class="np-sb" data-a="autodim" hidden>📏<small>Dimension it</small></button><button type="button" class="np-sb" data-a="dstyle" hidden>⟋<small>Ticks</small></button><button type="button" class="np-sb" data-a="dnum" hidden>✏️<small>Change number</small></button><button type="button" class="np-sb" data-a="dside" hidden>⇅<small>Number other side</small></button><button type="button" class="np-sb" data-a="lock">🔒<small>Lock</small></button><button type="button" class="np-sb np-sbdel" data-a="del">🗑<small>Delete</small></button></div>
      <div class="np-selbar np-mbar" hidden><span class="np-mcount"></span><button type="button" class="np-mb" data-m="copy">⧉<small>Copy</small></button><button type="button" class="np-mb" data-m="rot">⟳<small>Turn 90°</small></button><button type="button" class="np-mb" data-m="mirh">⇋<small>Mirror</small></button><button type="button" class="np-mb" data-m="mirv">⇅<small>Mirror ↕</small></button><button type="button" class="np-mb" data-m="moveby">✥<small>Move by…</small></button><button type="button" class="np-mb" data-m="clip">📋<small>Copy</small></button><button type="button" class="np-mb" data-m="align">⫷<small>Align</small></button><button type="button" class="np-mb" data-m="group">🔗<small>Group</small></button><button type="button" class="np-mb" data-m="lock">🔒<small>Lock</small></button><button type="button" class="np-mb np-sbdel" data-m="del">🗑<small>Delete</small></button><button type="button" class="np-mb" data-m="done">✓<small>Done</small></button></div>
      <div class="np-finebox" hidden><div class="nfrow nfhead" title="Drag here to move it"><b>⚙ <span class="nfwhatis">Properties</span></b><span class="nfhbtns"><button type="button" class="nfmin" aria-label="Make it small" title="Make it small">–</button><button type="button" class="nfx" aria-label="Close">✕</button></span></div>
        <div class="nfprops"><div class="nfrow nfcolrow"><span class="nfl">Colour</span>${NP_COLS.map((c) => `<button type="button" class="np-c nfcol" data-c="${c}" style="background:${c}" aria-label="Colour"></button>`).join("")}</div>
          <div class="nfrow nfwrow"><span class="nfl">Thickness</span><div class="seg nfseg nfw">${[
            [2, "Hairline"],
            [4, "Fine"],
            [6, "Medium"],
            [12, "Thick"],
            [24, "Marker"],
          ]
            .map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`)
            .join("")}</div></div>
          <div class="nfrow nflsrow"><span class="nfl">Line</span><div class="seg nfseg nfls"><button type="button" data-v="">━ Solid</button><button type="button" data-v="dash">╍ Dashed</button><button type="button" data-v="dot">┈ Dotted</button><button type="button" data-v="dashdot">─·─ Centre</button><button type="button" data-v="long">— — Long dash</button><button type="button" data-v="dashdotdot">─··─ Dash dot dot</button><button type="button" data-v="fine">⋯ Fine dots</button><button type="button" data-v="heavy">▬ ▬ Heavy dash</button></div></div>
          <div class="nfrow nfwkrow"><span class="nfl">Wall type</span><select class="nfwk"><option value="wall">Solid wall</option><option value="cavity">Cavity wall</option><option value="tstud">Timber stud wall</option><option value="stud">Stud wall</option><option value="dline">Wall (double line)</option></select><input class="nfwth" inputmode="numeric" style="width:70px" aria-label="Wall thickness mm"><span class="who">mm</span></div>
          <div class="nfrow nfburow" style="flex-wrap:wrap"><span class="nfl">Build-up</span><select class="nfbu" aria-label="Wall build-up" style="flex:1 1 220px"><option value="">Custom (set it below)</option>${Object.entries(
            WB,
          )
            .map(([k, b]) => `<option value="${k}">${b.name}</option>`)
            .join(
              "",
            )}</select><select class="nfbrk" aria-label="Brick size" style="flex:1 1 180px">${Object.entries(
            WB_BRICKS,
          )
            .map(([k, b]) => `<option value="${k}">${b.name}</option>`)
            .join("")}</select></div>
          <div class="nfrow nflinrow" style="flex-wrap:wrap"><span class="nfl">Linings</span><label style="flex:1 1 220px;display:flex;flex-direction:column;gap:3px;font-size:12px">Side 1<select class="nflin" data-s="1" style="min-height:40px;height:auto;font-size:14px;padding:6px 8px;width:100%;line-height:1.3">${NP_LINOPTS()}</select></label><label style="flex:1 1 220px;display:flex;flex-direction:column;gap:3px;font-size:12px">Side 2<select class="nflin" data-s="2" style="min-height:40px;height:auto;font-size:14px;padding:6px 8px;width:100%;line-height:1.3">${NP_LINOPTS()}</select></label><button type="button" class="nfb nflinsw">⇄ Swap sides</button></div>
          <div class="nfrow nfcallrow"><span class="nfl">Pointer</span><select class="nfc-lead"><option value="none">No arrow</option><option value="arrow">➜ Arrow</option><option value="dot">● Dot</option><option value="line">— Line</option></select><select class="nfc-box"><option value="">No box</option><option value="box">▭ Box</option><option value="round">▢ Rounded</option><option value="cloud">☁ Cloud</option><option value="under">_ Underline</option></select></div>
          <div class="nfrow nfbendrow"><span class="nfl">Curve</span><input type="range" class="nfbend" min="-100" max="100" step="1" style="flex:1"><button type="button" class="nfb nfbend0">Straight</button></div>
          <form class="nfrow nftxrow"><span class="nfl">Text</span><textarea class="nftx" rows="3" maxlength="2000" style="flex:1;min-width:160px" aria-label="Text (Enter for a new line)"></textarea><input class="nftxs" inputmode="numeric" style="width:56px" aria-label="Text size"><button type="submit" class="btn primary">Set</button><div class="nftxsty" role="group" aria-label="How the text looks"><button type="button" class="np-tst nftst" data-k="b" title="Bold"><b>B</b></button><button type="button" class="np-tst nftst" data-k="i" title="Italic"><i>I</i></button><button type="button" class="np-tst nftst" data-k="al" data-v="l" title="Line up on the left">⇤</button><button type="button" class="np-tst nftst" data-k="al" data-v="c" title="Centre">↔</button><button type="button" class="np-tst nftst" data-k="al" data-v="r" title="Line up on the right">⇥</button><button type="button" class="np-tst nftst" data-k="sz" data-v="0.8" title="Smaller">A−</button><button type="button" class="np-tst nftst" data-k="sz" data-v="1.25" title="Bigger">A+</button></div></form>
          <div class="nfrow nflyrow"><span class="nfl">Layer</span><select class="nfly">${NP_LAYERS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></div>
          <div class="nfrow nflvrow" style="flex-wrap:wrap"><span class="nfl">Leaves (mm)</span><label class="nflv" data-f="a">Outer leaf<select data-f="a">${[75, 90, 100, 102.5, 140, 150, 190, 215].map((v) => `<option>${v}</option>`).join("")}</select></label><label class="nflv" data-f="cav">Cavity<select data-f="cav">${[0, 25, 50, 75, 100, 125, 150].map((v) => `<option>${v}</option>`).join("")}</select></label><label class="nflv" data-f="ins">Insulation<select data-f="ins">${[0, 50, 75, 90, 100, 125, 150].map((v) => `<option>${v}</option>`).join("")}</select></label><label class="nflv" data-f="b">Inner leaf<select data-f="b">${[75, 90, 100, 140, 150, 190, 215].map((v) => `<option>${v}</option>`).join("")}</select></label></div>
          <div class="nfrow nfunrow" style="flex-wrap:wrap"><span class="nfl">Bricks / blocks</span><label class="nflv">Type<select class="nfun-p"><option value="block">Block 440×215</option><option value="block140">Block 440×140</option><option value="bigblock">Large block 620×215</option><option value="brick">Brick 215×65</option><option value="brickimp">Brick 9″ × 2⅞″ (imperial, 228×73)</option><option value="thinjoint">Block 440×215, thin joint (3 mm)</option></select></label><label class="nflv">Length<input class="nfun-L" inputmode="numeric" style="width:70px"></label><label class="nflv">Height<input class="nfun-H" inputmode="numeric" style="width:70px"></label><label class="nflv">Joint<input class="nfun-J" inputmode="numeric" style="width:56px"></label></div>
          <div class="nfrow nfsvrow"><span class="nfl">From the survey</span><select class="nfsv" style="flex:1;min-height:44px" aria-label="Which opening in the survey this is"></select></div>
          <div class="nfrow nfworow" style="flex-wrap:wrap"><span class="nfl">Opens</span><div class="seg nfseg nfwo"><button type="button" data-v="">Fixed</button><button type="button" data-v="sl">◁ Side hung, hinge left</button><button type="button" data-v="sr">▷ Side hung, hinge right</button><button type="button" data-v="th">△ Top hung</button><button type="button" data-v="tt">⟲ Tilt &amp; turn</button></div></div>
          <div class="nfrow nfstrow"><span class="nfl">Wall is</span><div class="seg nfseg nfst"><button type="button" data-v="">Existing</button><button type="button" data-v="demo">✕ To knock down</button><button type="button" data-v="new">✚ New</button></div></div>
          <div class="nfrow nffdrow" style="flex-wrap:wrap"><span class="nfl">Footing (mm)</span><label class="nflv">Width<input class="nffd-w" inputmode="numeric" style="width:70px"></label><label class="nflv">Thickness<input class="nffd-d" inputmode="numeric" style="width:70px"></label><label class="nflv">Ground to underside<input class="nffd-dep" inputmode="numeric" style="width:80px"></label></div>
          <div class="nfrow nfpvrow"><span class="nfl">Material</span><select class="nfpv">${Object.entries(
            NP_PAVE,
          )
            .map(([k, v]) => `<option value="${k}">${v[0]}</option>`)
            .join("")}</select></div>
          <div class="nfrow nfphrow"><span class="nfl">Supply</span><div class="seg nfseg nfph"><button type="button" data-v="cu">Single phase</button><button type="button" data-v="cu3">Three phase</button></div></div>
          <div class="nfrow nfvprow"><span class="nfl">Scaled area</span><button type="button" class="nfb nfa-vp">🔍 Scale &amp; name</button></div>
          <div class="nfrow nfacts"><button type="button" class="nfb nfa-lock">🔒 Lock</button><button type="button" class="nfb nfa-fix" aria-pressed="false" title="Keep this wall or line at its length when the walls round it are moved">📏 Keep length</button><button type="button" class="nfb nfa-dim">📏 Dimension it</button><button type="button" class="nfb nfa-std">↺ Standard size</button><button type="button" class="nfb nfa-dup">⧉ Copy</button><button type="button" class="nfb nfa-del" style="color:#ff8a8a">🗑 Delete</button></div></div>
        <div class="nfstudw" hidden><div class="nfrow"><span class="nfl">Timber</span><div class="seg nfseg nfsd"><button type="button" data-v="100">100×50</button><button type="button" data-v="150">150×50</button></div></div>
          <div class="nfrow"><span class="nfl">Centres</span><div class="seg nfseg nfcc"><button type="button" data-v="400">400 mm</button><button type="button" data-v="600">600 mm</button></div></div>
          <div class="nfrow nfcorner" hidden><span class="nfl">Corners</span><div class="seg nfseg"><button type="button" data-v="3stud">3-stud</button><button type="button" data-v="cal">California</button><button type="button" data-v="blk">Blocked</button></div></div>
          <div class="nfrow nftee" hidden><span class="nfl">Walls meeting</span><div class="seg nfseg"><button type="button" data-v="3stud">3-stud</button><button type="button" data-v="ladder">Ladder</button><button type="button" data-v="backer">Backer</button></div></div>
          <div class="nfrow nftt" hidden><span class="nfl">Truss</span><div class="seg nfseg"><button type="button" data-v="fink">Fink (W)</button><button type="button" data-v="fan">Fan</button><button type="button" data-v="mono">Mono</button><button type="button" data-v="attic">Attic (room in roof)</button></div></div>
          <div class="nfrow nfdirn" hidden><span class="nfl">Direction</span><button type="button" class="nfb nfturnb">⇄ Turn the timbers</button></div>
          <div class="nfrow"><span class="nfl">Extra</span><button type="button" class="nfb nfaddt">➕ Add timber</button><button type="button" class="nfb nfclrt">Clear extras</button></div><div class="who nftinfo"></div></div>
        <div class="nfsteel" hidden><div class="nfrow"><span class="nfl">Type</span><select class="nfst-t" style="flex:1;min-height:44px" aria-label="Type"></select></div><div class="nfrow"><span class="nfl">Size</span><select class="nfst-s" style="flex:1;min-height:44px" aria-label="Size"></select></div><form class="nfrow nfst-xrow" hidden><span class="nfl">Other size</span><input class="nfst-x" maxlength="60" placeholder="e.g. 254×146×31" style="flex:1" aria-label="Other size"><button type="submit" class="btn primary">Set</button></form><div class="nfrow nfst-padrow"><span class="nfl">Padstones</span><select class="nfst-p" style="flex:1;min-height:44px" aria-label="Padstones"></select></div><div class="who nfst-info"></div><div class="nfrow nfst-sheetrow"><button type="button" class="nfb nfst-sheet">📋 Open the beam sheet: lifting, props, padstones, fire, order, sign-off</button></div></div>
        <div class="nfsecst" hidden><div class="nfrow"><span class="nfl">Type</span><select class="nfss-t" style="flex:1;min-height:44px" aria-label="Steel type"></select></div><div class="nfrow"><span class="nfl">Size</span><select class="nfss-s" style="flex:1;min-height:44px" aria-label="Steel size"></select></div><div class="nfrow nfss-svrow"><span class="nfl">Where</span><select class="nfss-sv" style="flex:1;min-height:44px" aria-label="Where the beam is"></select></div><div class="nfrow"><span class="nfl">Fire</span><select class="nfss-fp" style="flex:1;min-height:44px" aria-label="Fire protection"></select></div><div class="nfrow nfss-padrow"><span class="nfl">Padstone</span><select class="nfss-p" style="flex:1;min-height:44px" aria-label="Padstone"></select></div><form class="nfrow nfss-brf"><span class="nfl">Bearing</span><input class="nfss-br" inputmode="numeric" style="width:80px" aria-label="Bearing length in mm"><span class="nfu2">mm</span><button type="submit" class="btn primary">Set</button></form><div class="nfrow"><button type="button" class="nfb nfss-lab">🏷 Label it</button><button type="button" class="nfb nfss-lr">⇄ Notes to the other side</button></div><div class="who nfss-info"></div></div>
        <div class="nfsecbu" hidden><div class="nfrow"><button type="button" class="nfb nfbu-edit">🧱 Change the layers, thicknesses and tag</button><button type="button" class="nfb nfbu-flip">⇄ Layers to the other side</button><button type="button" class="nfb nfbu-lab">🏷 Label every layer</button><button type="button" class="nfb nfbu-ta">🪵 Timbers cut across</button></div><form class="nfrow nfbu-eof"><span class="nfl">Eaves overhang</span><input class="nfbu-eo" inputmode="numeric" style="width:80px" aria-label="Eaves overhang in mm"><span class="nfu2">mm</span><button type="submit" class="btn primary">Set</button></form><form class="nfrow nfbu-fdf"><span class="nfl">Foundation</span><select class="nfbu-fd" aria-label="Foundation under the wall"><option value="trench">Trench fill</option><option value="strip">Strip</option><option value="none">None – stand on the floor</option></select><span class="nfl">Depth</span><input class="nfbu-fdd" inputmode="numeric" style="width:70px" aria-label="Foundation depth below ground in mm"><span class="nfl">Width</span><input class="nfbu-fdw" inputmode="numeric" style="width:70px" aria-label="Foundation width in mm"><span class="nfl">DPC above ground</span><input class="nfbu-gl" inputmode="numeric" style="width:60px" aria-label="DPC height above ground in mm"><span class="nfu2">mm</span><button type="submit" class="btn primary">Set</button></form><div class="who nfbu-info"></div></div>
        <div class="nfstairs" hidden><div class="nfrow"><span class="nfl">Steps</span><button type="button" class="nfb nfst" data-d="-1" aria-label="One step fewer">−</button><b class="nfstn" style="min-width:34px;text-align:center"></b><button type="button" class="nfb nfst" data-d="1" aria-label="One step more">+</button><button type="button" class="nfb nfsdir">⇅ Up / down</button></div>
          <form class="nfrow nfrise"><span class="nfl">Floor to floor</span><input class="nfrisev" inputmode="numeric" style="width:80px" aria-label="Floor to floor height in mm"><span class="nfu2">mm</span><button type="submit" class="btn primary">Set</button><button type="button" class="btn nfsauto">Best steps</button></form><div class="who nfsinfo"></div><div class="nfrow"><button type="button" class="nfb nfs-build">🪜 Open in the stair builder: type, materials, glass rail, checks, side view</button></div></div>
        <div class="nfrow nfwhat"><span class="nfl">Adjust</span><div class="seg nfseg"><button type="button" data-w="all" aria-pressed="true">Whole item</button><button type="button" data-w="a" aria-pressed="false">● Start</button><button type="button" data-w="b" aria-pressed="false">● End</button></div></div>
        <div class="nfrow"><span class="nfl">Move</span><button type="button" class="nfb" data-m="-1,0" aria-label="Left">◀</button><button type="button" class="nfb" data-m="0,-1" aria-label="Up">▲</button><button type="button" class="nfb" data-m="0,1" aria-label="Down">▼</button><button type="button" class="nfb" data-m="1,0" aria-label="Right">▶</button><select class="nfstep" aria-label="Step"></select></div>
        <div class="nfrow nfturn"><span class="nfl">Turn</span><button type="button" class="nfb" data-r="-15">↺15°</button><button type="button" class="nfb" data-r="-1">↺1°</button><button type="button" class="nfb" data-r="-0.1">↺0.1°</button><button type="button" class="nfb" data-r="0.1">↻0.1°</button><button type="button" class="nfb" data-r="1">↻1°</button><button type="button" class="nfb" data-r="15">↻15°</button></div>
        <form class="nfrow nfang"><span class="nfl">Angle</span><input class="nfangv" inputmode="decimal" aria-label="Angle in degrees" style="width:70px"><span class="nfdeg">°</span><button type="submit" class="btn primary nfaset">Set</button></form>
        <div class="nfrow"><label class="inl nfslow" style="color:#fff;font-size:13px"><input type="checkbox" class="nfslowc"> 🐢 Slow drag: your finger moves things 5× slower and snapping is off, for tiny moves</label></div>
        <form class="nfrow nfsize"><span class="nfl nflab">Length</span><input class="nfa" inputmode="decimal" aria-label="Length"><span class="nfx2">×</span><input class="nfb2" inputmode="decimal" aria-label="Height"><span class="nfu"></span><button type="submit" class="btn primary nfset">Set</button></form>
        <div class="who nfhint"></div></div></div>
    <form class="np-text" hidden><textarea class="np-ttx" maxlength="2000" rows="3" placeholder="Type your text… (Enter for a new line)" aria-label="Text"></textarea><div class="np-tsty" role="group" aria-label="How the text looks"><button type="button" class="np-tst" data-k="b" aria-pressed="false" title="Bold"><b>B</b></button><button type="button" class="np-tst" data-k="i" aria-pressed="false" title="Italic"><i>I</i></button><button type="button" class="np-tst" data-k="al" data-v="l" aria-pressed="true" title="Line up on the left">⇤ Left</button><button type="button" class="np-tst" data-k="al" data-v="c" aria-pressed="false" title="Centre">↔ Centre</button><button type="button" class="np-tst" data-k="al" data-v="r" aria-pressed="false" title="Line up on the right">⇥ Right</button><select class="np-tsz" aria-label="Text size"><option value="0.7">Small</option><option value="1" selected>Medium</option><option value="1.5">Large</option><option value="2.2">Huge</option></select></div><select class="np-tlead" aria-label="Arrow"><option value="none">No arrow</option><option value="arrow">➜ Arrow to where I tapped</option><option value="dot">● Dot pointer</option><option value="line">— Line pointer</option></select><select class="np-tbox" aria-label="Box"><option value="">No box</option><option value="box">▭ Box</option><option value="round">▢ Rounded box</option><option value="cloud">☁ Cloud</option><option value="under">_ Underline</option></select><button class="btn primary" type="submit">Add</button><button class="btn np-tcancel" type="button">✕ Cancel</button></form>
    <div class="np-status"></div>`;
  if (!opts.render) {
    document.body.appendChild(ov);
    document.body.style.overflow = "hidden";
  }
  const q = (sel) => ov.querySelector(sel),
    cv = q(".np-cv"),
    g = cv.getContext("2d"),
    stage = q(".np-stage");
  const lyOff = (o) => {
    const L = doc.layers && doc.layers[npLayerOf(o)];
    return !!(L && (L.hide || L.lock));
  };
  const lyHid = (o) => {
    const L = doc.layers && doc.layers[npLayerOf(o)];
    return !!(L && L.hide);
  };
  const visObjs = (a) => (doc.layers ? a.filter((o) => !lyHid(o)) : a);
  const msel = new Set();
  let chain = [],
    dimTk = (() => {
      try {
        return localStorage.getItem("np.dimtk") === "1";
      } catch (e) {
        return false;
      }
    })();
  const lastSteel = {};
  /* the build-up the 🧱 tool draws next */
  let lastBu = null;
  let lastStud = { sd: 100, cc: 400 },
    addTimber = false;
  let fineNow = false,
    slowDrag = (() => {
      try {
        return localStorage.getItem("np.slow") === "1";
      } catch (e) {
        return false;
      }
    })(),
    fineWhat = "all",
    shapeKind = "tri",
    dimAsk = null,
    /* the last tap on a selected measurement, to spot a double tap */
    dimTap = null,
    tool = "pen",
    col = NP_COLS[0],
    wid = 2,
    s = 1,
    ox = 0,
    oy = 0,
    cur = null,
    sel = null,
    drag = null,
    undo = [],
    redo = [],
    dirty = false,
    textAt = null,
    /* the text being changed in the writing box (its index), or null when adding new text */
    textEd = null,
    snapOn = true,
    live = null;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const snap = () => {
    undo.push(JSON.stringify(doc.objs));
    if (undo.length > 60) undo.shift();
    redo = [];
    dirty = true;
  };
  const setObjs = (a) => {
    doc.objs = a;
    doc.pages[pg].objs = a;
    msel.clear();
  };
  const fit = () => {
    fitMode = 0;
    const r = stage.getBoundingClientRect();
    s = Math.min(r.width / doc.w, sized() ? (r.height - 16) / doc.h : 9, 2);
    ox = (r.width - doc.w * s) / 2;
    oy = sized() ? Math.max(8, (r.height - doc.h * s) / 2) : 8;
    draw();
  };
  let fitMode = 0;
  const fitDrawn = () => {
    const cb = contentBox();
    if (!cb || cb[2] < 4 || cb[3] < 4) {
      fit();
      return;
    }
    fitMode = 1;
    const r = stage.getBoundingClientRect();
    const pad = Math.max(24, Math.min(r.width, r.height) * 0.08);
    s = Math.max(
      0.04,
      Math.min(4, Math.min((r.width - 2 * pad) / cb[2], (r.height - 2 * pad) / cb[3])),
    );
    ox = (r.width - cb[2] * s) / 2 - cb[0] * s;
    oy = (r.height - cb[3] * s) / 2 - cb[1] * s;
    draw();
    toast("Zoomed to what's drawn. Tap Fit again for the whole page.");
  };
  const size = () => {
    const r = stage.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
    cv.style.width = r.width + "px";
    cv.style.height = r.height + "px";
    draw();
  };
  const toPage = (cx, cy) => {
    const r = cv.getBoundingClientRect();
    return [(cx - r.left - ox) / s, (cy - r.top - oy) / s];
  };
  /* real size helpers */
  const realMm = (u) => (u / NP_U) * doc.scale;
  const toUnits = (mm) => (mm / doc.scale) * NP_U;
  const pwFor = (w) =>
    sized() ? { 2: 1.5, 4: 2.5, 6: 4, 12: 7, 24: 14 }[w] || 2 : Math.round((w / 2 / s) * 10) / 10;
  /* snapping */
  const gridStep = () => {
    for (const g of [1, 2, 5, 10, 25, 50]) if (g * s >= 12) return g;
    return 50;
  };
  let snappedObj = false;
  /* CAD-style object snaps: ends, corners, centres, intersections, middles, perpendicular, along a line, then lining up with other points, then the grid */
  let snapMark = null;
  /* the running total shown in the status bar (liveQty) */
  let liveTxt = "",
    liveT = 0;
  /* a measurement just drawn, waiting to be pulled away from the thing it measures (James, Nov 2026) */
  let dimPull = null;
  function snapPt(p, opt) {
    snappedObj = false;
    snapMark = null;
    if (!snapOn || fineNow) return p;
    opt = opt || {};
    const tol = (opt.tolPx || 16) / s;
    const cands = [];
    const add = (pt, k, w, r) => {
      const d = Math.hypot(pt[0] - p[0], pt[1] - p[1]);
      if (d <= (r || tol)) cands.push({ p: [pt[0], pt[1]], k, sc: d * w });
    };
    const segs = [];
    doc.objs.forEach((o, i) => {
      if (i === opt.skip || (opt.skipSet && opt.skipSet.has(i)) || (doc.layers && lyHid(o))) return;
      const b = bbox(o);
      const pad = Math.max(tol * 2, npIsWall(o) ? npWallT(o, o.w || 6) : 0);
      if (
        p[0] < b[0] - pad ||
        p[0] > b[0] + b[2] + pad ||
        p[1] < b[1] - pad ||
        p[1] > b[1] + b[3] + pad
      )
        return;
      const wall = npIsWall(o),
        tw = wall ? Math.max(tol, npWallT(o, o.w || 6) * 0.6) : tol;
      if (o.t === "room") {
        o.p.forEach((q) => add(q, "end", 0.8));
        o.p.forEach((q, k) => segs.push([q, o.p[(k + 1) % o.p.length]]));
        return;
      }
      /* a room sketch: snap to its corners and along its walls as they are drawn now */
      if (o.t === "rsk") {
        (o.__hit || []).forEach(([a, b]) => {
          add(a, "end", 0.8);
          segs.push([a, b]);
        });
        return;
      }
      if (o.a && o.b && !npBoxy(o) && o.t !== "rect" && o.t !== "circle") {
        add(o.a, "end", 0.8, tw);
        add(o.b, "end", 0.8, tw);
        if (o.t !== "ang") add([(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], "mid", 1.1);
        segs.push([o.a, o.b, wall ? o : null]);
        return;
      }
      if (o.t === "rect" || o.t === "circle" || npBoxy(o)) {
        const [x, y, w, h] = baseBox(o),
          c = [x + w / 2, y + h / 2],
          r = o.r || 0;
        add(c, "cen", 0.85);
        if (o.t !== "circle" && o.t !== "text") {
          const cs = [
            [x, y],
            [x + w, y],
            [x + w, y + h],
            [x, y + h],
          ].map((q) => rot(q, c, r));
          cs.forEach((q) => add(q, "end", 0.9));
          cs.forEach((q, k) => {
            const q2 = cs[(k + 1) % 4];
            add([(q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2], "mid", 1.15);
            if (o.t === "rect") segs.push([q, q2]);
          });
        }
      }
    });
    /* intersections of nearby lines and wall centre lines */
    for (let i = 0; i < segs.length; i++)
      for (let j = i + 1; j < segs.length; j++) {
        const [a1, b1] = segs[i],
          [a2, b2] = segs[j];
        const d1 = [b1[0] - a1[0], b1[1] - a1[1]],
          d2 = [b2[0] - a2[0], b2[1] - a2[1]];
        const den = d1[0] * d2[1] - d1[1] * d2[0];
        if (Math.abs(den) < 1e-9) continue;
        const r = [a2[0] - a1[0], a2[1] - a1[1]];
        const t = (r[0] * d2[1] - r[1] * d2[0]) / den,
          u = (r[0] * d1[1] - r[1] * d1[0]) / den;
        if (t < -0.001 || t > 1.001 || u < -0.001 || u > 1.001) continue;
        add([a1[0] + d1[0] * t, a1[1] + d1[1] * t], "int", 0.75);
      }
    /* perpendicular from where this line started, and the nearest point along a line or wall */
    segs.forEach(([a, b, wo]) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        L2 = dx * dx + dy * dy || 1;
      if (opt.from) {
        const t = ((opt.from[0] - a[0]) * dx + (opt.from[1] - a[1]) * dy) / L2;
        if (t > 0 && t < 1) add([a[0] + dx * t, a[1] + dy * t], "perp", 0.95);
      }
      const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
      if (t <= 0 || t >= 1) return;
      const f = [a[0] + dx * t, a[1] + dy * t];
      if (wo) {
        const T = npWallT(wo, wo.w || 6);
        const d = Math.hypot(p[0] - f[0], p[1] - f[1]);
        if (d <= Math.max(T / 2, tol * 0.6)) cands.push({ p: f, k: "on", sc: d * 1.3 });
      } else add(f, "on", 1.5, tol * 0.7);
    });
    if (cands.length) {
      cands.sort((x, y) => x.sc - y.sc);
      const c = cands[0];
      snappedObj = true;
      snapMark = { p: c.p, k: c.k };
      return c.p;
    }
    /* line up with the ends of other things (dotted guides), otherwise the grid */
    const G = gridStep();
    let gx = Math.round(p[0] / G) * G,
      gy = Math.round(p[1] / G) * G;
    let ax = null,
      ay = null,
      bx = tol * 0.6,
      by = tol * 0.6;
    const guidePts = (o) => {
      if (o.t === "room") return o.p;
      if (o.t === "text" || o.t === "img" || o.t === "circle") return [];
      if (o.a && o.b && !npBoxy(o)) return [o.a, o.b];
      if ((o.t === "rect" || npBoxy(o)) && o.a && o.b && !o.r) {
        const [x, y, w, h] = baseBox(o);
        return [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ];
      }
      return [];
    };
    doc.objs
      .filter((o, i) => i !== opt.skip && !(doc.layers && lyHid(o)))
      .map(guidePts)
      .concat(opt.from ? [[opt.from]] : [])
      .forEach((pts) =>
        pts.forEach((q) => {
          const dx = Math.abs(q[0] - p[0]),
            dy = Math.abs(q[1] - p[1]);
          if (dx < bx) {
            bx = dx;
            ax = q;
          }
          if (dy < by) {
            by = dy;
            ay = q;
          }
        }),
      );
    if (opt.noGrid) {
      gx = p[0];
      gy = p[1];
    }
    if (ax || ay) {
      const out = [ax ? ax[0] : gx, ay ? ay[1] : gy];
      snapMark = { p: out, k: "guide", gx: ax, gy: ay };
      return out;
    }
    return [gx, gy];
  }
  /* make wall ends meet exactly: an end close to another wall's end or middle line is moved onto it; cavity walls are turned so the leaves line up */
  function weldWall(o) {
    if (!npIsWall(o)) return;
    const T = npWallT(o, o.w || 6);
    ["a", "b"].forEach((E) => {
      const P = o[E];
      let best = null,
        bd = Infinity,
        pf = null;
      doc.objs.forEach((x) => {
        if (x === o || !npIsWall(x)) return;
        const tol = Math.max(T, npWallT(x, x.w || 6)) * 0.6;
        ["a", "b"].forEach((F) => {
          const d = Math.hypot(x[F][0] - P[0], x[F][1] - P[1]);
          if (d <= tol && d < bd) {
            bd = d;
            best = x[F].slice();
            pf = [x, F];
          }
        });
      });
      if (best) {
        o[E] = best;
        return;
      }
      doc.objs.forEach((x) => {
        if (x === o || !npIsWall(x)) return;
        const dx = x.b[0] - x.a[0],
          dy = x.b[1] - x.a[1],
          L2 = dx * dx + dy * dy || 1;
        const t = ((P[0] - x.a[0]) * dx + (P[1] - x.a[1]) * dy) / L2;
        if (t <= 0.02 || t >= 0.98) return;
        const f = [x.a[0] + dx * t, x.a[1] + dy * t];
        const d = Math.hypot(P[0] - f[0], P[1] - f[1]);
        if (d <= npWallT(x, x.w || 6) / 2 + T * 0.3 && d < bd) {
          bd = d;
          best = f;
        }
      });
      if (best) o[E] = [Math.round(best[0] * 100) / 100, Math.round(best[1] * 100) / 100];
    });
  }
  /* cavity walls that join: turn each one so the outer leaf faces away from the middle of the building */
  function orientCavity(o) {
    if (!o || o.k !== "cavity") return;
    const comp = new Set([o]);
    let grow = true;
    while (grow) {
      grow = false;
      doc.objs.forEach((x) => {
        if (comp.has(x) || !npIsWall(x) || x.k !== "cavity") return;
        if (
          [...comp].some(
            (y) =>
              ["a", "b"].some((E) =>
                ["a", "b"].some((F) => Math.hypot(x[E][0] - y[F][0], x[E][1] - y[F][1]) < 1),
              ) ||
              (() => {
                for (const E of ["a", "b"]) {
                  const P = x[E],
                    dx = y.b[0] - y.a[0],
                    dy = y.b[1] - y.a[1],
                    L2 = dx * dx + dy * dy || 1,
                    t = ((P[0] - y.a[0]) * dx + (P[1] - y.a[1]) * dy) / L2;
                  if (
                    t > 0 &&
                    t < 1 &&
                    Math.hypot(P[0] - y.a[0] - dx * t, P[1] - y.a[1] - dy * t) < 1
                  )
                    return true;
                }
                return false;
              })(),
          )
        ) {
          comp.add(x);
          grow = true;
        }
      });
    }
    if (comp.size < 2) return;
    let cx = 0,
      cy = 0,
      n = 0;
    comp.forEach((x) => {
      cx += x.a[0] + x.b[0];
      cy += x.a[1] + x.b[1];
      n += 2;
    });
    cx /= n;
    cy /= n;
    comp.forEach((x) => {
      const dx = x.b[0] - x.a[0],
        dy = x.b[1] - x.a[1],
        L = Math.hypot(dx, dy) || 1,
        nx = -dy / L,
        ny = dx / L,
        mx = (x.a[0] + x.b[0]) / 2,
        my = (x.a[1] + x.b[1]) / 2;
      x.fl = (cx - mx) * nx + (cy - my) * ny < 0;
    });
  }
  /* doors, openings and windows dropped near a wall sit in it properly */
  const NP_BACKWALL = new Set([
    "units",
    "sink",
    "hob",
    "fridge",
    "wm",
    "wc",
    "basin",
    "bath",
    "shower",
    "towel",
    "socket",
    "fspur",
    "ckr",
    "tvp",
    "cu",
    "rad",
    "boiler",
    "dbed",
    "sbed",
    "sofa",
    "wardrobe",
    "desk",
  ]);
  /* kitchen units, toilets, basins, radiators, sockets, beds… dropped near a wall turn to face the room and sit tight against the wall */
  function seatFitting(o) {
    if (!snapOn || !o || o.t !== "shape" || !NP_BACKWALL.has(o.k) || !o.a || !o.b) return false;
    const w0 = Math.abs(o.b[0] - o.a[0]),
      h0 = Math.abs(o.b[1] - o.a[1]);
    const c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
    let best = null,
      bd = Infinity;
    /* the walls of a room sketch count too, so doors, windows and units sit against them */
    doc.objs.concat(rsWallsAsShapes(doc.objs)).forEach((x) => {
      if (!npIsWall(x)) return;
      const dx = x.b[0] - x.a[0],
        dy = x.b[1] - x.a[1],
        L = Math.hypot(dx, dy) || 1,
        u = [dx / L, dy / L],
        n = [-u[1], u[0]];
      const t = (c[0] - x.a[0]) * u[0] + (c[1] - x.a[1]) * u[1];
      if (t < 0 || t > L) return;
      const dn = (c[0] - x.a[0]) * n[0] + (c[1] - x.a[1]) * n[1];
      const T = npWallT(x, x.w || 6);
      const gap = Math.abs(dn) - T / 2 - Math.min(w0, h0) / 2;
      const lim = Math.max(30 / s, doc.scale ? toUnits(400) : 30);
      if (gap > lim || Math.abs(dn) < T / 2) return;
      if (gap < bd) {
        bd = gap;
        best = { x, u, n, t, dn, T };
      }
    });
    if (!best) return false;
    const { x, u, n, t, dn, T } = best;
    const sg = Math.sign(dn) || 1,
      nIn = [n[0] * sg, n[1] * sg]; /* local "back" (top edge) faces the wall */
    const depth = h0;
    const foot = [x.a[0] + u[0] * t, x.a[1] + u[1] * t];
    const cc = [foot[0] + nIn[0] * (T / 2 + depth / 2), foot[1] + nIn[1] * (T / 2 + depth / 2)];
    let r = Math.atan2(-nIn[0], nIn[1]);
    r = ((r % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    if (Math.abs(r) < 1e-6 || Math.abs(r - 2 * Math.PI) < 1e-6) r = 0;
    o.a = [cc[0] - w0 / 2, cc[1] - h0 / 2];
    o.b = [cc[0] + w0 / 2, cc[1] + h0 / 2];
    o.r = r;
    if (!o.r) delete o.r;
    return true;
  }
  function seatOnWall(o) {
    if (!o || o.t !== "shape") return;
    if (seatFitting(o)) return;
    const isOpen = NP_OPENK.has(o.k),
      isWin = o.k === "window";
    if (!isOpen && !isWin) return;
    let p1,
      p2,
      thick = 0;
    if (isOpen) {
      p1 = o.a;
      p2 = o.b;
    } else {
      const x0 = Math.min(o.a[0], o.b[0]),
        y0 = Math.min(o.a[1], o.b[1]),
        w = Math.abs(o.b[0] - o.a[0]),
        h = Math.abs(o.b[1] - o.a[1]),
        c = [x0 + w / 2, y0 + h / 2],
        r = o.r || 0,
        L = Math.max(w, h) / 2,
        d = w >= h ? [Math.cos(r), Math.sin(r)] : [-Math.sin(r), Math.cos(r)];
      p1 = [c[0] - d[0] * L, c[1] - d[1] * L];
      p2 = [c[0] + d[0] * L, c[1] + d[1] * L];
      thick = Math.min(w, h);
    }
    let best = null,
      bd = Infinity;
    /* the walls of a room sketch count too, so doors, windows and units sit against them */
    doc.objs.concat(rsWallsAsShapes(doc.objs)).forEach((x) => {
      if (!npIsWall(x)) return;
      const dx = x.b[0] - x.a[0],
        dy = x.b[1] - x.a[1],
        L = Math.hypot(dx, dy) || 1,
        u = [dx / L, dy / L],
        n = [-u[1], u[0]];
      const f = (P) => [
        (P[0] - x.a[0]) * u[0] + (P[1] - x.a[1]) * u[1],
        (P[0] - x.a[0]) * n[0] + (P[1] - x.a[1]) * n[1],
      ];
      const A = f(p1),
        B = f(p2);
      const T = npWallT(x, x.w || 6);
      const par =
        Math.abs((p2[0] - p1[0]) * n[0] + (p2[1] - p1[1]) * n[1]) /
        (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1);
      if (par > 0.25) return;
      const off = Math.abs((A[1] + B[1]) / 2);
      if (off > T / 2 + thick / 2 + Math.max(12, T * 0.5)) return;
      const mid = (A[0] + B[0]) / 2;
      if (mid < 0 || mid > L) return;
      if (off < bd) {
        bd = off;
        best = { x, u, A, B, T, L };
      }
    });
    if (!best) return;
    const { x, u, A, B, T, L } = best;
    let t1 = Math.max(0, Math.min(A[0], B[0])),
      t2 = Math.min(L, Math.max(A[0], B[0]));
    const P = (t) => [x.a[0] + u[0] * t, x.a[1] + u[1] * t];
    if (isOpen) {
      const fw = A[0] <= B[0];
      o.a = P(fw ? t1 : t2);
      o.b = P(fw ? t2 : t1);
    } else {
      const c = P((t1 + t2) / 2),
        len = t2 - t1,
        an = Math.atan2(u[1], u[0]);
      o.a = [c[0] - len / 2, c[1] - T / 2];
      o.b = [c[0] + len / 2, c[1] + T / 2];
      o.r = Math.abs(an) < 1e-6 ? 0 : an;
      if (isWin) {
        /* which side of the wall is outside (for the sill): the side away from the middle of all the walls */
        const W = doc.objs.filter(npIsWall);
        const g = W.reduce(
          (s2, y) => [s2[0] + (y.a[0] + y.b[0]) / 2, s2[1] + (y.a[1] + y.b[1]) / 2],
          [0, 0],
        ).map((q) => q / (W.length || 1));
        const dn = [-Math.sin(an), Math.cos(an)],
          k = (c[0] - g[0]) * dn[0] + (c[1] - g[1]) * dn[1];
        if (W.length > 1 && Math.abs(k) > T) o.os = k > 0 ? 1 : -1;
        else delete o.os;
      }
    }
  }
  function orthoB(a, b, raw) {
    if (!snapOn || fineNow) return b;
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const an = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI) % 90;
    if (an < 6 || an > 84) {
      return Math.abs(dx) > Math.abs(dy) ? [b[0], a[1]] : [a[0], b[1]];
    }
    /* close to a 15° step (15, 30, 45, 60, 75…): onto it, same length */
    /* the angle from where the finger really is (the grid may have nudged the point) */
    const ang = raw ? Math.atan2(raw[1] - a[1], raw[0] - a[0]) : Math.atan2(dy, dx),
      st = Math.PI / 12,
      r = Math.round(ang / st) * st;
    if (Math.abs(ang - r) < (4 * Math.PI) / 180) {
      const L = Math.hypot(dx, dy);
      return [a[0] + Math.cos(r) * L, a[1] + Math.sin(r) * L];
    }
    return b;
  }
  function paper(ctx, W, H, x0, y0, x1, y1) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    const p = doc.paper || "plain";
    if (p === "plain") return;
    const st = p === "grid" ? 50 : 60;
    ctx.lineWidth = 1 / (ctx.__s || 1);
    if (p === "grid") {
      for (let x = Math.max(st, Math.floor(x0 / st) * st); x < Math.min(W, x1); x += st) {
        ctx.strokeStyle = x % 250 === 0 ? "#c9d4e0" : "#e3e9f0";
        ctx.beginPath();
        ctx.moveTo(x, Math.max(0, y0));
        ctx.lineTo(x, Math.min(H, y1));
        ctx.stroke();
      }
    }
    for (let y = Math.max(st, Math.floor(y0 / st) * st); y < Math.min(H, y1); y += st) {
      ctx.strokeStyle = p === "grid" && y % 250 === 0 ? "#c9d4e0" : "#e3e9f0";
      ctx.beginPath();
      ctx.moveTo(Math.max(0, x0), y);
      ctx.lineTo(Math.min(W, x1), y);
      ctx.stroke();
    }
    if (p === "lined") {
      ctx.strokeStyle = "#f3b4b4";
      ctx.beginPath();
      ctx.moveTo(140, 0);
      ctx.lineTo(140, H);
      ctx.stroke();
    }
  }
  function baseBox(o) {
    if (o.t === "img") return [o.x, o.y, o.w, o.h];
    if (o.t === "text") {
      g.font = npFont(o);
      const ls = String(o.s).split("\n");
      return [
        o.x,
        o.y,
        Math.max(...ls.map((l) => g.measureText(l).width)),
        ls.length * o.size * 1.25,
      ];
    }
    const pts =
      o.t === "stroke" || o.t === "room"
        ? o.p
        : o.t === "rsk"
          ? o.__hit
            ? o.__hit.map((h) => h[0])
            : o.p
          : o.t === "ang"
            ? [o.a, o.b, o.v]
            : o.t === "dim" && o.off
              ? (() => {
                  const n = dimN(o);
                  return [
                    o.a,
                    o.b,
                    [o.a[0] + n[0] * o.off, o.a[1] + n[1] * o.off],
                    [o.b[0] + n[0] * o.off, o.b[1] + n[1] * o.off],
                  ];
                })()
              : [o.a, o.b];
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    const m = (o.w || 6) / 2;
    return [
      Math.min(...xs) - m,
      Math.min(...ys) - m,
      Math.max(...xs) - Math.min(...xs) + 2 * m,
      Math.max(...ys) - Math.min(...ys) + 2 * m,
    ];
  }
  const ctr = (o) => {
    const [x, y, w, h] = baseBox(o);
    return [x + w / 2, y + h / 2];
  };
  const rot = (p, c, a) => {
    const co = Math.cos(a),
      si = Math.sin(a),
      dx = p[0] - c[0],
      dy = p[1] - c[1];
    return [c[0] + dx * co - dy * si, c[1] + dx * si + dy * co];
  };
  function bbox(o) {
    const b = baseBox(o);
    if (!(npBoxy(o) && o.r)) return b;
    const c = [b[0] + b[2] / 2, b[1] + b[3] / 2];
    const cs = [
      [b[0], b[1]],
      [b[0] + b[2], b[1]],
      [b[0], b[1] + b[3]],
      [b[0] + b[2], b[1] + b[3]],
    ].map((p) => rot(p, c, o.r));
    const xs = cs.map((p) => p[0]),
      ys = cs.map((p) => p[1]);
    return [
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs) - Math.min(...xs),
      Math.max(...ys) - Math.min(...ys),
    ];
  }
  function drawObj(ctx, o) {
    const vb = vpOf(o) ? null : vpBoxAt(vpAnchor(o));
    if (vb && vb.dzk && !ctx.__dzc) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        Math.min(vb.a[0], vb.b[0]),
        Math.min(vb.a[1], vb.b[1]),
        Math.abs(vb.b[0] - vb.a[0]),
        Math.abs(vb.b[1] - vb.a[1]),
      );
      ctx.clip();
      ctx.__dzc = 1;
      try {
        return drawObj(ctx, o);
      } finally {
        ctx.__dzc = 0;
        ctx.restore();
      }
    }
    const vs = vb ? +vb.vp : 0;
    const pv = ctx.__vpo;
    ctx.__vpo = vb ? [Math.min(vb.a[0], vb.b[0]), Math.min(vb.a[1], vb.b[1])] : null;
    if (vs === NP_SCX) {
      try {
        return drawObjM(ctx, o);
      } finally {
        ctx.__vpo = pv;
      }
    }
    const px = NP_SCX,
      pm = ctx.__mm;
    NP_SCX = vs;
    if (pm || vs) ctx.__mm = doc.scale ? NP_U / doc.scale : 0;
    try {
      return drawObjM(ctx, o);
    } finally {
      NP_SCX = px;
      ctx.__mm = pm;
      ctx.__vpo = pv;
    }
  }
  function drawVp(ctx, o) {
    const x0 = Math.min(o.a[0], o.b[0]),
      y0 = Math.min(o.a[1], o.b[1]),
      w = Math.abs(o.b[0] - o.a[0]),
      h = Math.abs(o.b[1] - o.a[1]);
    ctx.save();
    ctx.strokeStyle = o.c || "#2f5fb3";
    ctx.fillStyle = o.c || "#2f5fb3";
    ctx.lineWidth = Math.max(o.w || 1.5, 0.6 / (ctx.__s || 1));
    if (!o.vph) {
      ctx.setLineDash([ctx.lineWidth * 6, ctx.lineWidth * 4]);
      ctx.strokeRect(x0, y0, w, h);
      ctx.setLineDash([]);
    }
    const t = (o.vpn ? o.vpn.toUpperCase() + "  " : "") + "1:" + o.vp,
      f = Math.max(9, Math.min(26, Math.max(w, h) * 0.035));
    ctx.font = `700 ${f}px system-ui,-apple-system,sans-serif`;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    const tw = ctx.measureText(t).width;
    ctx.fillText(t, x0, y0 + h + f * 0.35);
    ctx.lineWidth = Math.max(f * 0.08, 0.6);
    ctx.beginPath();
    ctx.moveTo(x0, y0 + h + f * 1.45);
    ctx.lineTo(x0 + tw, y0 + h + f * 1.45);
    ctx.stroke();
    ctx.restore();
  }
  function drawObj0(ctx, o) {
    if (vpOf(o)) {
      drawVp(ctx, o);
      return;
    }
    if (o.t === "rsk") {
      rsDrawInDrawing(ctx, o, doc);
      return;
    }
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = o.c || "#111";
    ctx.lineWidth = Math.max(o.w || 6, 0.8 / (ctx.__s || 1));
    ctx.lineCap = ctx.lineJoin = "round";
    if (o.ls) {
      const L = ctx.lineWidth;
      ctx.setLineDash(
        o.ls === "dash"
          ? [L * 5, L * 3]
          : o.ls === "dot"
            ? [L * 0.1, L * 2.4]
            : o.ls === "long"
              ? [L * 12, L * 4]
              : o.ls === "dashdotdot"
                ? [L * 9, L * 2.2, L * 1.2, L * 2.2, L * 1.2, L * 2.2]
                : o.ls === "fine"
                  ? [L * 0.1, L * 1.5]
                  : o.ls === "heavy"
                    ? [L * 4, L * 2.5]
                    : [L * 8, L * 2.5, L * 1.5, L * 2.5],
      );
      if (o.ls === "heavy") ctx.lineWidth = L * 1.8;
    }
    if (npBoxy(o) && (o.r || o.fl)) {
      const c = ctr(o);
      ctx.translate(c[0], c[1]);
      if (o.r) ctx.rotate(o.r);
      if (o.fl) ctx.scale(-1, 1);
      ctx.translate(-c[0], -c[1]);
    } else if (npLineShape(o) && o.fl) {
      const an = Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]);
      ctx.translate(o.a[0], o.a[1]);
      ctx.rotate(an);
      ctx.scale(1, -1);
      ctx.rotate(-an);
      ctx.translate(-o.a[0], -o.a[1]);
    }
    /* section hatching (hatch.js), at a fixed size on paper */
    if (o.hatch) npHatch(ctx, o, NP_U);
    if (o.fill && o.t !== "img" && o.t !== "room") {
      ctx.save();
      ctx.fillStyle = o.fill;
      ctx.globalAlpha = o.fa >= 0.99 ? 1 : o.fa || 0.35;
      const x0 = Math.min(o.a ? o.a[0] : o.x, o.b ? o.b[0] : o.x),
        y0 = Math.min(o.a ? o.a[1] : o.y, o.b ? o.b[1] : o.y);
      if (
        o.t === "circle" ||
        (o.t === "shape" &&
          [
            "fillcirc",
            "spiral",
            "cyl",
            "light",
            "smoke",
            "gully",
            "svp",
            "tap",
            "re",
            "rwp",
            "aav",
            "heat",
            "coal",
            "stat",
            "dlight",
            "tagcirc",
          ].includes(o.k))
      ) {
        ctx.beginPath();
        ctx.ellipse(
          (o.a[0] + o.b[0]) / 2,
          (o.a[1] + o.b[1]) / 2,
          Math.abs(o.b[0] - o.a[0]) / 2,
          Math.abs(o.b[1] - o.a[1]) / 2,
          0,
          0,
          7,
        );
        ctx.fill();
      } else if (
        o.t === "shape" &&
        ["tri", "rtri", "diamond", "hex", "star", "eroof", "elean"].includes(o.k)
      ) {
        const X0 = x0,
          Y0 = y0,
          X1 = Math.max(o.a[0], o.b[0]),
          Y1 = Math.max(o.a[1], o.b[1]),
          w = X1 - X0,
          h = Y1 - Y0,
          cx = (X0 + X1) / 2,
          cy = (Y0 + Y1) / 2;
        const P = {
          tri: [
            [cx, Y0],
            [X1, Y1],
            [X0, Y1],
          ],
          eroof: [
            [cx, Y0],
            [X1, Y1],
            [X0, Y1],
          ],
          rtri: [
            [o.a[0], o.a[1]],
            [o.a[0], o.b[1]],
            [o.b[0], o.b[1]],
          ],
          elean: [
            [X0, Y1],
            [X0, Y0],
            [X1, Y1],
          ],
          diamond: [
            [cx, Y0],
            [X1, cy],
            [cx, Y1],
            [X0, cy],
          ],
          hex: Array.from({ length: 6 }, (_, i) => [
            cx + (w / 2) * Math.cos((Math.PI / 3) * i),
            cy + (h / 2) * Math.sin((Math.PI / 3) * i),
          ]),
          star: Array.from({ length: 10 }, (_, i) => {
            const r = i % 2 ? 0.42 : 1,
              an = -Math.PI / 2 + (Math.PI / 5) * i;
            return [cx + (w / 2) * r * Math.cos(an), cy + (h / 2) * r * Math.sin(an)];
          }),
        }[o.k];
        ctx.beginPath();
        P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
      } else if (o.t === "rect" || (npBoxy(o) && o.a)) {
        ctx.fillRect(x0, y0, Math.abs(o.b[0] - o.a[0]), Math.abs(o.b[1] - o.a[1]));
      } else if (o.t === "stroke" && o.p && o.p.length > 2) {
        ctx.beginPath();
        o.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
      } else if (o.t === "text") {
        const lines = String(o.s).split("\n");
        ctx.font = npFont(o);
        const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
        ctx.fillRect(
          o.x - o.size * 0.2,
          o.y - o.size * 0.15,
          tw + o.size * 0.4,
          lines.length * o.size * 1.25 + o.size * 0.1,
        );
      }
      ctx.restore();
    }
    if (o.t === "stroke") {
      if (o.hl) {
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = (o.w || 6) * 3;
        ctx.lineCap = "butt";
      }
      const p = o.p;
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      if (p.length === 1) ctx.lineTo(p[0][0] + 0.1, p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        const mx = (p[i][0] + p[i + 1][0]) / 2,
          my = (p[i][1] + p[i + 1][1]) / 2;
        ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
      }
      if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      ctx.stroke();
    } else if (o.t === "line") {
      ctx.beginPath();
      ctx.moveTo(o.a[0], o.a[1]);
      if (o.bend) {
        const cp = npBendCp(o);
        ctx.quadraticCurveTo(cp[0], cp[1], o.b[0], o.b[1]);
      } else ctx.lineTo(o.b[0], o.b[1]);
      ctx.stroke();
    } else if (o.t === "dim") {
      const lab = o.auto && doc.scale ? dimAutoLab(o) : o.s || "";
      if (o.off) {
        const n = dimN(o),
          A = [o.a[0] + n[0] * o.off, o.a[1] + n[1] * o.off],
          B = [o.b[0] + n[0] * o.off, o.b[1] + n[1] * o.off],
          sg = Math.sign(o.off),
          gp = Math.min(Math.abs(o.off) * 0.25, (o.size || 20) * 0.4),
          ex = (o.size || 20) * 0.5;
        ctx.save();
        ctx.lineWidth = Math.max((o.w || 3) * 0.6, 0.6 / (ctx.__s || 1));
        [
          [o.a, A],
          [o.b, B],
        ].forEach(([p, q2]) => {
          ctx.beginPath();
          ctx.moveTo(p[0] + n[0] * gp * sg, p[1] + n[1] * gp * sg);
          ctx.lineTo(q2[0] + n[0] * ex * sg, q2[1] + n[1] * ex * sg);
          ctx.stroke();
        });
        ctx.restore();
        drawDim(ctx, A, B, o.c || "#111", o.w || 3, lab, o.size, o.tk, o.lb);
      } else drawDim(ctx, o.a, o.b, o.c || "#111", o.w || 3, lab, o.size, o.tk, o.lb);
    } else if (o.t === "room" && o.pave) {
      npPaveDraw(ctx, o, doc.scale ? NP_U / doc.scale : 0);
    } else if (o.t === "room") {
      const p = o.p;
      if (p.length > 2) {
        ctx.save();
        ctx.beginPath();
        p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
        ctx.closePath();
        ctx.fillStyle = o.fill || "#2f5fb3";
        ctx.globalAlpha = o.fill ? o.fa || 0.25 : 0.08;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = o.c || "#2f5fb3";
        ctx.lineWidth = Math.max((o.w || 2) * 0.6, 0.6 / (ctx.__s || 1));
        ctx.setLineDash([(o.size || 20) * 0.4, (o.size || 20) * 0.25]);
        ctx.stroke();
        ctx.restore();
        const c = npPolyCentroid(p),
          fs = o.size || 20,
          mm = doc.scale ? NP_U / doc.scale : 0;
        const lines = [o.name || "Room"];
        if (mm) {
          const A = npPolyArea(p) / (mm * mm) / 1e6,
            P = npPolyPerim(p) / mm / 1000;
          lines.push((Math.round(A * 100) / 100).toFixed(2) + " m²");
          if (o.showP !== false)
            lines.push("Perimeter " + (Math.round(P * 100) / 100).toFixed(2) + " m");
        }
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        lines.forEach((t, i) => {
          const f = i ? fs * 0.75 : fs;
          ctx.font = `${i ? 500 : 700} ${f}px system-ui,-apple-system,sans-serif`;
          ctx.fillStyle = i ? "#334155" : o.c || "#1e3a8a";
          ctx.fillText(t, c[0], c[1] + (i - (lines.length - 1) / 2) * fs * 1.15);
        });
        ctx.restore();
      }
    } else if (o.t === "ang") {
      const a1 = Math.atan2(o.a[1] - o.v[1], o.a[0] - o.v[0]),
        a2 = Math.atan2(o.b[1] - o.v[1], o.b[0] - o.v[0]);
      let d = a2 - a1;
      while (d <= -Math.PI) d += 2 * Math.PI;
      while (d > Math.PI) d -= 2 * Math.PI;
      const R =
        Math.min(
          Math.hypot(o.a[0] - o.v[0], o.a[1] - o.v[1]),
          Math.hypot(o.b[0] - o.v[0], o.b[1] - o.v[1]),
        ) * 0.6;
      ctx.lineWidth = o.w || 3;
      ctx.beginPath();
      ctx.moveTo(o.a[0], o.a[1]);
      ctx.lineTo(o.v[0], o.v[1]);
      ctx.lineTo(o.b[0], o.b[1]);
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(o.v[0], o.v[1], R, a1, a1 + d, d < 0);
      ctx.stroke();
      const am = a1 + d / 2,
        fs = o.size || 22,
        deg = Math.abs((d * 180) / Math.PI);
      const t = Math.round(deg * 10) / 10 + "°";
      ctx.font = `700 ${fs}px system-ui,-apple-system,sans-serif`;
      const tx = o.v[0] + Math.cos(am) * (R + fs * 0.9),
        ty = o.v[1] + Math.sin(am) * (R + fs * 0.9);
      const tw = ctx.measureText(t).width;
      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.fillRect(tx - tw / 2 - 3, ty - fs * 0.6, tw + 6, fs * 1.2);
      ctx.restore();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t, tx, ty);
    } else if (o.t === "shape") {
      drawShape(ctx, o);
    } else if (o.t === "rect") {
      ctx.strokeRect(
        Math.min(o.a[0], o.b[0]),
        Math.min(o.a[1], o.b[1]),
        Math.abs(o.b[0] - o.a[0]),
        Math.abs(o.b[1] - o.a[1]),
      );
    } else if (o.t === "circle") {
      ctx.beginPath();
      ctx.ellipse(
        (o.a[0] + o.b[0]) / 2,
        (o.a[1] + o.b[1]) / 2,
        Math.abs(o.b[0] - o.a[0]) / 2 + 0.5,
        Math.abs(o.b[1] - o.a[1]) / 2 + 0.5,
        0,
        0,
        7,
      );
      ctx.stroke();
    } else if (o.t === "arrow") {
      const ang = Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]),
        h = (o.w || 6) * 4 + 10;
      ctx.beginPath();
      ctx.moveTo(o.a[0], o.a[1]);
      ctx.lineTo(o.b[0], o.b[1]);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(o.b[0], o.b[1]);
      ctx.lineTo(o.b[0] - h * Math.cos(ang - 0.45), o.b[1] - h * Math.sin(ang - 0.45));
      ctx.lineTo(o.b[0] - h * Math.cos(ang + 0.45), o.b[1] - h * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
    } else if (o.t === "text") {
      ctx.font = npFont(o);
      ctx.textBaseline = "top";
      const lines = String(o.s).split("\n");
      if (o.box || o.lead) {
        const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)),
          pd = o.size * 0.35,
          bx = o.x - pd,
          by = o.y - pd,
          bw = tw + pd * 2,
          bh = lines.length * o.size * 1.25 - o.size * 0.25 + pd * 2;
        ctx.save();
        ctx.setLineDash([]);
        ctx.lineWidth = Math.max(o.size * 0.07, 0.6 / (ctx.__s || 1));
        if (o.box === "box" || o.box === "round" || o.box === "cloud") {
          ctx.save();
          ctx.fillStyle = "#fff";
          ctx.globalAlpha = 0.9;
          ctx.fillRect(bx, by, bw, bh);
          ctx.restore();
          ctx.beginPath();
          if (o.box === "round" && ctx.roundRect) ctx.roundRect(bx, by, bw, bh, o.size * 0.45);
          else if (o.box === "cloud") {
            npScallop(
              ctx,
              [
                [bx, by],
                [bx + bw, by],
                [bx + bw, by + bh],
                [bx, by + bh],
              ].flatMap((q, k, A) => {
                const n2 = A[(k + 1) % 4];
                const L2 = Math.hypot(n2[0] - q[0], n2[1] - q[1]),
                  m2 = Math.max(1, Math.round(L2 / (o.size * 0.9)));
                return Array.from({ length: m2 }, (_, j) => [
                  q[0] + ((n2[0] - q[0]) * j) / m2,
                  q[1] + ((n2[1] - q[1]) * j) / m2,
                ]);
              }),
              true,
            );
            ctx.beginPath();
          } else ctx.rect(bx, by, bw, bh);
          ctx.stroke();
        } else if (o.box === "under") {
          ctx.beginPath();
          ctx.moveTo(bx, by + bh);
          ctx.lineTo(bx + bw, by + bh);
          ctx.stroke();
        }
        if (o.lead && o.lead.p && o.lead.k !== "none") {
          const t = o.lead.p;
          const q = [Math.max(bx, Math.min(bx + bw, t[0])), Math.max(by, Math.min(by + bh, t[1]))];
          const e = o.box === "under" ? [t[0] < bx + bw / 2 ? bx : bx + bw, by + bh] : q;
          if (Math.hypot(e[0] - t[0], e[1] - t[1]) > o.size * 0.3) {
            ctx.beginPath();
            ctx.moveTo(e[0], e[1]);
            ctx.lineTo(t[0], t[1]);
            ctx.stroke();
            const an = Math.atan2(t[1] - e[1], t[0] - e[0]),
              hh = o.size * 0.7;
            if (o.lead.k === "arrow") {
              ctx.beginPath();
              ctx.moveTo(t[0], t[1]);
              ctx.lineTo(t[0] - hh * Math.cos(an - 0.4), t[1] - hh * Math.sin(an - 0.4));
              ctx.lineTo(t[0] - hh * Math.cos(an + 0.4), t[1] - hh * Math.sin(an + 0.4));
              ctx.closePath();
              ctx.fill();
            } else if (o.lead.k === "dot") {
              ctx.beginPath();
              ctx.arc(t[0], t[1], o.size * 0.22, 0, 7);
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      {
        /* each line lined up left, centred or right within the widest */
        const tw0 = Math.max(...lines.map((l) => ctx.measureText(l).width));
        lines.forEach((l, i) => {
          const lw = ctx.measureText(l).width;
          const dx = o.al === "c" ? (tw0 - lw) / 2 : o.al === "r" ? tw0 - lw : 0;
          ctx.fillText(l, o.x + dx, o.y + i * o.size * 1.25);
        });
      }
    } else if (o.t === "img") {
      const im = loadImg(o.src);
      if (im.complete && im.naturalWidth) {
        const c = o.crop;
        if (c) {
          const nw = im.naturalWidth,
            nh = im.naturalHeight;
          ctx.drawImage(im, c.x * nw, c.y * nh, c.w * nw, c.h * nh, o.x, o.y, o.w, o.h);
        } else ctx.drawImage(im, o.x, o.y, o.w, o.h);
      } else {
        ctx.fillStyle = "#eee";
        ctx.fillRect(o.x, o.y, o.w, o.h);
      }
    }
    ctx.restore();
  }
  /* handles of the selected object, in page units */
  const HR =
    window.matchMedia && window.matchMedia("(pointer:coarse)").matches
      ? 22
      : 13; /* bigger to grab with a finger */
  function handles(o) {
    const H = [];
    if (!o) return H;
    if (npBoxy(o)) {
      const [bx, by, bw, bh] = baseBox(o),
        c = [bx + bw / 2, by + bh / 2],
        r = o.r || 0;
      if (o.a && o.b) {
        H.push({ k: "a", p: rot(o.a, c, r) }, { k: "b", p: rot(o.b, c, r) });
      } else {
        H.push({ k: "size", p: rot([bx + bw, by + bh], c, r) });
        /* a photo: any corner resizes it, the opposite corner staying put (James, Nov 2026: "I can't make it small by
           moving the corner of the photo") */
        if (o.t === "img" && !r)
          H.push(
            { k: "size", c: "tl", p: [bx, by] },
            { k: "size", c: "tr", p: [bx + bw, by] },
            { k: "size", c: "bl", p: [bx, by + bh] },
          );
      }
      H.push({
        k: "rot",
        p: rot([c[0], by - Math.max(30 / s, 10)], c, r),
        stem: rot([c[0], by], c, r),
      });
    } else if (o.a && o.b) {
      H.push({ k: "a", p: o.a }, { k: "b", p: o.b });
      if (o.t !== "room") {
        const mx = (o.a[0] + o.b[0]) / 2,
          my = (o.a[1] + o.b[1]) / 2,
          L = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) || 1,
          nx = -(o.b[1] - o.a[1]) / L,
          ny = (o.b[0] - o.a[0]) / L,
          d =
            Math.max(40 / s, (o.th || 0) / 2 + 30 / s) *
            (o.t === "dim" ? -1 : 1) *
            (o.bend > 0 ? -1 : 1);
        H.push({ k: "lrot", p: [mx + nx * d, my + ny * d], stem: [mx, my] });
      }
      if (o.t === "dim") {
        const n = dimN(o),
          f = o.off || 0;
        H.push({
          k: "off",
          p: [
            (o.a[0] + o.b[0]) / 2 + n[0] * (f || 0) + n[0] * (o.size || 20) * 1.6,
            (o.a[1] + o.b[1]) / 2 + n[1] * (f || 0) + n[1] * (o.size || 20) * 1.6,
          ],
        });
      }
    }
    if (o.t === "line" && o.bend) H.push({ k: "bend", p: npBendApex(o) });
    if (o.t === "text" && o.lead && o.lead.p) H.push({ k: "tip", p: o.lead.p });
    if (o.t === "stroke" && o.p && o.p.length > 1) {
      const b = baseBox(o);
      H.push({ k: "lrot", p: [b[0] + b[2] / 2, b[1] - 30 / s], stem: [b[0] + b[2] / 2, b[1]] });
    }
    return H;
  }
  function drawLive() {
    if (!live) return;
    g.save();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [x, y] = [live.p[0] * s + ox, live.p[1] * s + oy];
    g.font = "700 14px system-ui,sans-serif";
    const tw = g.measureText(live.t).width;
    g.fillStyle = "rgba(17,17,17,.85)";
    g.beginPath();
    if (g.roundRect) g.roundRect(x + 14, y - 34, tw + 16, 24, 6);
    else g.rect(x + 14, y - 34, tw + 16, 24);
    g.fill();
    g.fillStyle = "#fff";
    g.textBaseline = "middle";
    g.fillText(live.t, x + 22, y - 22);
    g.restore();
  }
  function draw() {
    const k0 = NP_SCX;
    NP_SCX = 0;
    try {
      draw0();
    } finally {
      NP_SCX = k0;
    }
  }
  function draw0() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#6b6363";
    g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    g.__s = s;
    g.save();
    g.shadowColor = "rgba(0,0,0,.35)";
    g.shadowBlur = 14;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, doc.w, doc.h);
    g.restore();
    const [x0, y0] = [-ox / s, -oy / s],
      [x1, y1] = [(cv.width / dpr - ox) / s, (cv.height / dpr - oy) / s];
    g.save();
    g.beginPath();
    g.rect(0, 0, doc.w, doc.h);
    g.clip();
    paper(g, doc.w, doc.h, x0, y0, x1, y1);
    g.__mm = doc.scale ? NP_U / doc.scale : 0;
    {
      const gi = doc.pages[pg] && doc.pages[pg].ghost;
      if (gi != null && gi !== pg && doc.pages[gi]) {
        g.save();
        g.globalAlpha = 0.22;
        vpList.objs = doc.pages[gi].objs;
        try {
          npDrawAll(g, visObjs(doc.pages[gi].objs), drawObj);
        } finally {
          vpList.objs = null;
        }
        g.restore();
      }
    }
    npDrawAll(g, visObjs(doc.objs), drawObj, cur && npIsWall(cur) ? cur : null);
    if (cur && !npIsWall(cur)) drawObj(g, cur);
    tbox(g, pg);
    g.restore();
    const so = sel != null ? doc.objs[sel] : null;
    if (so) {
      g.save();
      const b = baseBox(so);
      if (npBoxy(so)) {
        const c = [b[0] + b[2] / 2, b[1] + b[3] / 2];
        g.translate(c[0], c[1]);
        g.rotate(so.r || 0);
        g.translate(-c[0], -c[1]);
      }
      g.setLineDash([5 / s, 5 / s]);
      g.lineWidth = 1 / s;
      g.strokeStyle = "rgba(47,95,179,.7)";
      g.strokeRect(b[0] - 6 / s, b[1] - 6 / s, b[2] + 12 / s, b[3] + 12 / s);
      g.restore();
      g.save();
      handles(so).forEach((h) => {
        if (h.stem) {
          g.lineWidth = 1 / s;
          g.strokeStyle = "#2f5fb3";
          g.beginPath();
          g.moveTo(h.stem[0], h.stem[1]);
          g.lineTo(h.p[0], h.p[1]);
          g.stroke();
        }
        g.beginPath();
        const turn = h.k === "rot" || h.k === "lrot";
        const dragging =
          drag &&
          (drag.kind === "end" || drag.kind === "resize") &&
          drag.i === sel &&
          (h.k === drag.which || (h.k === "size" && drag.kind === "resize"));
        const len1 =
          so.a && so.b && !npBoxy(so) ? Math.hypot(so.b[0] - so.a[0], so.b[1] - so.a[1]) * s : 999;
        const hr = turn ? HR : Math.max(6, Math.min(HR, len1 * 0.22));
        const cross = (r2) => {
          g.save();
          g.lineWidth = 1.2 / s;
          g.strokeStyle = "#2f5fb3";
          g.beginPath();
          g.moveTo(h.p[0] - r2 / s, h.p[1]);
          g.lineTo(h.p[0] + r2 / s, h.p[1]);
          g.moveTo(h.p[0], h.p[1] - r2 / s);
          g.lineTo(h.p[0], h.p[1] + r2 / s);
          g.stroke();
          g.restore();
        };
        if (dragging) {
          cross(HR * 1.6);
        } else if (h.k === "size") {
          g.lineWidth = 1.3 / s;
          g.strokeStyle = "#2f5fb3";

          g.rect(h.p[0] - 9 / s, h.p[1] - 9 / s, 18 / s, 18 / s);

          g.stroke();
          cross(5);
        } else {
          g.arc(h.p[0], h.p[1], hr / s, 0, 7);
          /* clear: just the ring, nothing filled in */

          g.lineWidth = 1.3 / s;
          g.strokeStyle = "#2f5fb3";
          g.stroke();
          if (!turn) cross(Math.max(3, hr * 0.55));
          if (h.k === "rot" || h.k === "lrot") {
            g.save();
            g.fillStyle = "#2f5fb3";
            g.font = `700 ${16 / s}px system-ui`;
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText("⟳", h.p[0], h.p[1] + 1 / s);
            g.restore();
          }
        }
      });
      g.restore();
    }
    if (msel.size) {
      g.save();
      g.setLineDash([8 / s, 6 / s]);
      g.lineWidth = 2 / s;
      g.strokeStyle = "#16a34a";
      let gx0 = 1e9,
        gy0 = 1e9,
        gx1 = -1e9,
        gy1 = -1e9;
      msel.forEach((j) => {
        const o = doc.objs[j];
        if (!o) return;
        const b = bbox(o);
        g.strokeRect(b[0] - 5 / s, b[1] - 5 / s, b[2] + 10 / s, b[3] + 10 / s);
        gx0 = Math.min(gx0, b[0]);
        gy0 = Math.min(gy0, b[1]);
        gx1 = Math.max(gx1, b[0] + b[2]);
        gy1 = Math.max(gy1, b[1] + b[3]);
      });
      if (msel.size > 1 && gx1 > gx0) {
        g.setLineDash([]);
        g.lineWidth = 1.5 / s;
        g.strokeStyle = "rgba(22,163,74,.6)";
        g.strokeRect(gx0 - 14 / s, gy0 - 14 / s, gx1 - gx0 + 28 / s, gy1 - gy0 + 28 / s);
      }
      g.restore();
    }
    if (snapMark && (cur || drag || chain.length)) {
      const m = snapMark,
        R = 9 / s;
      g.save();
      g.strokeStyle = "#16a34a";
      g.fillStyle = "rgba(22,163,74,.15)";
      g.lineWidth = 2.2 / s;
      if (m.k === "guide") {
        g.setLineDash([5 / s, 4 / s]);
        g.lineWidth = 1.2 / s;
        if (m.gx) {
          g.beginPath();
          g.moveTo(m.gx[0], m.gx[1]);
          g.lineTo(m.p[0], m.p[1]);
          g.stroke();
        }
        if (m.gy) {
          g.beginPath();
          g.moveTo(m.gy[0], m.gy[1]);
          g.lineTo(m.p[0], m.p[1]);
          g.stroke();
        }
        g.setLineDash([]);
        {
          const t = "Lined up";
          g.font = `700 ${12 / s}px system-ui`;
          const tw = g.measureText(t).width;
          g.fillStyle = "rgba(255,255,255,.92)";
          g.fillRect(m.p[0] + R * 1.2, m.p[1] + R * 1.1, tw + 8 / s, 17 / s);
          g.fillStyle = "#15803d";
          g.textBaseline = "middle";
          g.fillText(t, m.p[0] + R * 1.2 + 4 / s, m.p[1] + R * 1.1 + 8.5 / s);
        }
      } else {
        g.beginPath();
        if (m.k === "end") {
          g.rect(m.p[0] - R, m.p[1] - R, 2 * R, 2 * R);
        } else if (m.k === "mid") {
          g.moveTo(m.p[0], m.p[1] - R);
          g.lineTo(m.p[0] + R, m.p[1] + R * 0.8);
          g.lineTo(m.p[0] - R, m.p[1] + R * 0.8);
          g.closePath();
        } else if (m.k === "cen") {
          g.arc(m.p[0], m.p[1], R, 0, 7);
        } else if (m.k === "int") {
          g.moveTo(m.p[0] - R, m.p[1] - R);
          g.lineTo(m.p[0] + R, m.p[1] + R);
          g.moveTo(m.p[0] + R, m.p[1] - R);
          g.lineTo(m.p[0] - R, m.p[1] + R);
        } else if (m.k === "perp") {
          g.moveTo(m.p[0] - R, m.p[1] + R);
          g.lineTo(m.p[0] + R, m.p[1] + R);
          g.moveTo(m.p[0], m.p[1] + R);
          g.lineTo(m.p[0], m.p[1] - R);
        } else {
          g.moveTo(m.p[0], m.p[1] - R);
          g.lineTo(m.p[0] + R, m.p[1]);
          g.lineTo(m.p[0], m.p[1] + R);
          g.lineTo(m.p[0] - R, m.p[1]);
          g.closePath();
        }
        if (m.k !== "int" && m.k !== "perp") g.fill();
        g.stroke();
        const lab = {
          end: "End",
          mid: "Middle",
          cen: "Centre",
          int: "Crossing",
          perp: "Square to",
          on: "On line",
          same: "Same length as the last line",
        }[m.k];
        if (lab) {
          g.font = `700 ${12 / s}px system-ui`;
          const tw = g.measureText(lab).width;
          g.fillStyle = "rgba(255,255,255,.92)";
          g.fillRect(m.p[0] + R * 1.2, m.p[1] + R * 1.1, tw + 8 / s, 17 / s);
          g.lineWidth = 1 / s;
          g.strokeRect(m.p[0] + R * 1.2, m.p[1] + R * 1.1, tw + 8 / s, 17 / s);
          g.fillStyle = "#15803d";
          g.textBaseline = "middle";
          g.fillText(lab, m.p[0] + R * 1.2 + 4 / s, m.p[1] + R * 1.1 + 8.5 / s);
        }
      }
      g.restore();
    }
    /* the magnifier */
    if (
      cv.__ptr &&
      npLoupeOn() &&
      (cur || (drag && !/^(pan|band|erase)$/.test(drag.kind))) &&
      ptrs.size === 1
    ) {
      const D = 132,
        Zm = 2.6,
        [sx, sy] = cv.__ptr,
        CW = cv.width / dpr;
      const lx = sx - 120 < D / 2 + 6 ? Math.min(CW - D / 2 - 6, sx + 120) : sx - 120,
        ly = Math.max(D / 2 + 6, sy - 120);
      const sw = D / Zm;
      g.save();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.beginPath();
      g.arc(lx, ly, D / 2, 0, 7);
      g.save();
      g.clip();
      g.fillStyle = "#fff";
      g.fillRect(lx - D / 2, ly - D / 2, D, D);
      try {
        g.drawImage(
          cv,
          (sx - sw / 2) * dpr,
          (sy - sw / 2) * dpr,
          sw * dpr,
          sw * dpr,
          lx - D / 2,
          ly - D / 2,
          D,
          D,
        );
      } catch (e) {}
      g.restore();
      g.lineWidth = 2;
      g.strokeStyle = "#2f5fb3";
      g.stroke();
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(lx - 12, ly);
      g.lineTo(lx + 12, ly);
      g.moveTo(lx, ly - 12);
      g.lineTo(lx, ly + 12);
      g.stroke();
      g.restore();
    }
    if (drag && drag.kind === "band") {
      g.save();
      g.fillStyle = "rgba(47,95,179,.12)";
      g.strokeStyle = "#2f5fb3";
      g.lineWidth = 1.5 / s;
      g.setLineDash([6 / s, 4 / s]);
      const x = Math.min(drag.a[0], drag.b[0]),
        y = Math.min(drag.a[1], drag.b[1]),
        w = Math.abs(drag.b[0] - drag.a[0]),
        h = Math.abs(drag.b[1] - drag.a[1]);
      g.fillRect(x, y, w, h);
      g.strokeRect(x, y, w, h);
      g.restore();
    }
    if (chain.length && (tool === "pave" || tool === "pstrip")) {
      const pr =
        tool === "pstrip" && doc.scale && chain.length > 1
          ? npStripPoly(chain, toUnits(paveW), paveSide)
          : chain;
      g.save();
      g.fillStyle = "rgba(140,110,60,.18)";
      g.strokeStyle = "#8c6e3c";
      g.lineWidth = 2 / s;
      g.setLineDash([8 / s, 5 / s]);
      g.beginPath();
      pr.forEach((c2, i) => (i ? g.lineTo(c2[0], c2[1]) : g.moveTo(c2[0], c2[1])));
      if (pr.length > 2) g.closePath();
      g.fill();
      g.stroke();
      g.setLineDash([]);
      chain.forEach((c2) => {
        g.beginPath();
        g.arc(c2[0], c2[1], 6 / s, 0, 7);
        g.fillStyle = "#8c6e3c";
        g.fill();
      });
      g.restore();
    }
    if (chain.length && (tool === "dimc" || tool === "dima" || tool === "room")) {
      if (tool === "room" && chain.length > 2) {
        g.save();
        g.fillStyle = "rgba(47,95,179,.12)";
        g.beginPath();
        chain.forEach((c2, i) => (i ? g.lineTo(c2[0], c2[1]) : g.moveTo(c2[0], c2[1])));
        g.closePath();
        g.fill();
        g.restore();
      }
      g.save();
      g.strokeStyle = g.fillStyle = "#e11d2a";
      g.lineWidth = 2 / s;
      g.setLineDash([6 / s, 4 / s]);
      g.beginPath();
      chain.forEach((c2, i) => (i ? g.lineTo(c2[0], c2[1]) : g.moveTo(c2[0], c2[1])));
      g.stroke();
      g.setLineDash([]);
      chain.forEach((c2) => {
        g.beginPath();
        g.arc(c2[0], c2[1], 7 / s, 0, 7);
        g.fill();
      });
      g.restore();
    }
    drawLive();
    {
      const mb = q(".np-mbar");
      mb.hidden = !msel.size;
      if (msel.size) {
        const objs = [...msel].map((j) => doc.objs[j]).filter(Boolean);
        const grouped = objs.length > 1 && objs.every((o) => o.gid && o.gid === objs[0].gid);
        const locked = objs.every((o) => o.lk);
        q(".np-mcount").textContent = msel.size + " picked";
        const gb = mb.querySelector('[data-m="group"]');
        gb.innerHTML = grouped ? "⛓<small>Ungroup</small>" : "🔗<small>Group</small>";
        gb.hidden = objs.length < 2;
        mb.querySelector('[data-m="align"]').hidden = objs.length < 2;
        mb.querySelector('[data-m="lock"]').innerHTML = locked
          ? "🔓<small>Unlock</small>"
          : "🔒<small>Lock</small>";
        mb.querySelectorAll(
          '[data-m="copy"],[data-m="rot"],[data-m="mirh"],[data-m="mirv"],[data-m="align"],[data-m="del"]',
        ).forEach((b) => {
          if (locked) b.hidden = true;
          else if (b.dataset.m !== "align") b.hidden = false;
        });
      }
    }
    q(".np-selbar:not(.np-mbar)").hidden = !so || msel.size > 0 || !q(".np-finebox").hidden;
    opBar(so && msel.size === 0 ? so : null);
    {
      const sz = q('.np-selbar:not(.np-mbar) [data-a="size"]');
      if (sz)
        sz.hidden = !(
          so &&
          !msel.size &&
          doc.scale &&
          (opKind(so) ||
            so.t === "line" ||
            so.t === "arrow" ||
            (so.t === "rect" && !so.r && !vpOf(so)) ||
            (npLineShape(so) && !NP_OPENK.has(so.k)))
        );
    }
    {
      const lbe = q(".np-lenbar");
      const lineLike =
        so &&
        !msel.size &&
        !drag &&
        q(".np-finebox").hidden &&
        doc.scale &&
        (so.t === "line" ||
          so.t === "arrow" ||
          (so.t === "rect" && !so.r && !vpOf(so)) ||
          (npLineShape(so) && !NP_OPENK.has(so.k)));
      if (lineLike) {
        if (!(lbe.__o === so && !lbe.hidden && lbe.contains(document.activeElement))) {
          showLenBar(so);
          lbe.__o = so;
          lbe.__sel = true;
        }
      } else if (lbe.__sel && !lbe.contains(document.activeElement)) {
        lbe.hidden = true;
        lbe.__sel = false;
        lbe.__o = null;
      }
    }
    if (so) {
      const lk = !!so.lk;
      q('.np-sb[data-a="lock"]').innerHTML = lk
        ? "🔓<small>Unlock</small>"
        : "🔒<small>Lock</small>";
      ov.querySelectorAll(".np-selbar:not(.np-mbar) .np-sb").forEach((b) => {
        if (b.dataset.a !== "lock") b.classList.toggle("lkhide", lk);
      });
    }
    if (!so && q(".np-finebox")) q(".np-finebox").hidden = true;
    else if (so && q(".np-finebox") && !q(".np-finebox").hidden && !drag)
      setTimeout(() => {
        try {
          fineFill();
        } catch (e) {}
      }, 0);
    if (so && !so.lk) {
      q('.np-sb[data-a="flip"]').hidden = !(so.t === "shape" || so.t === "img");
      q('.np-sb[data-a="smaller"]').hidden = q('.np-sb[data-a="bigger"]').hidden = so.t !== "img";
      {
        const ad = q('.np-sb[data-a="autodim"]');
        ad.hidden = ["text", "stroke", "dim", "ang", "arrow"].includes(so.t) || vpOf(so);
        ad.innerHTML = hasDims(so)
          ? "📏<small>Take dims off</small>"
          : "📏<small>Dimension it</small>";
      }
      q('.np-sb[data-a="offset"]').hidden = !(
        (so.a && so.b && !npBoxy(so) && so.t !== "dim" && so.t !== "ang") ||
        so.t === "rect" ||
        so.t === "room"
      );
      const ds = q('.np-sb[data-a="dstyle"]');
      ds.hidden = so.t !== "dim";
      if (so.t === "dim") ds.innerHTML = so.tk ? "➤<small>Arrows</small>" : "⟋<small>Ticks</small>";
      q('.np-sb[data-a="dnum"]').hidden = so.t !== "dim" && so.t !== "text";
      q('.np-sb[data-a="dnum"]').innerHTML =
        so.t === "text" ? "✏️<small>Change words</small>" : "✏️<small>Change number</small>";
      q('.np-sb[data-a="dside"]').hidden = so.t !== "dim";
      q('.np-sb[data-a="crop"]').hidden = so.t !== "img";
    }
    status();
  }
  function status() {
    const sc = doc.scale ? `1:${doc.scale}` : "Not to scale";
    const sz = sized()
      ? `${doc.size} ${doc.orient === "port" ? "portrait" : "landscape"}`
      : "Long page";
    q(".np-status").innerHTML =
      `<span>${esc(sz)} · ${esc(sc)}${doc.scale && doc.paper === "grid" ? ` · 1 square = ${esc(npFmtLen(realMm(50)))}` : ""}${snapOn ? " · 🧲 snap on" : ""}</span><button type="button" class="np-livq"${liveTxt ? "" : " hidden"} title="Open 🧮 Quantities">🧮 ${esc(liveTxt)}</button><span class="np-hint2">${tool === "move" ? "Tap something to select it. Drag to move, white dots to resize, ⟳ to turn." : "Two fingers to zoom and move around."}</span>`;
    {
      const lv = q(".np-livq");
      lv.onclick = () => {
        const b = q(".np-qty");
        if (b) b.click();
      };
    }
    liveQty();
  }
  /* what the drawing adds up to so far (floor area, wall length, beams), worked out a moment after each change */
  function liveQty() {
    clearTimeout(liveT);
    liveT = setTimeout(() => {
      let t = "";
      if (opts.pro && doc.scale)
        try {
          const r = qtyCalc(doc.wallH || 2400);
          const fl = r.rooms.reduce((a, x) => a + x.A, 0),
            wl = Object.values(r.walls).reduce((a, w) => a + w.L, 0);
          const bits = [];
          if (fl) bits.push("Floor " + fl.toFixed(1) + " m²");
          if (wl) bits.push("Walls " + wl.toFixed(1) + " m");
          if (r.beams.length)
            bits.push(r.beams.length + (r.beams.length === 1 ? " beam" : " beams"));
          t = bits.join(" · ");
        } catch (e) {}
      if (t === liveTxt) return;
      liveTxt = t;
      const b = q(".np-livq");
      if (!b) return;
      b.hidden = !t;
      b.textContent = "🧮 " + t;
    }, 400);
  }
  function hit(pt) {
    const tol = (HR + 2) / s;
    for (let i = doc.objs.length - 1; i >= 0; i--) {
      const o = doc.objs[i];
      if (doc.layers && lyOff(o)) continue;
      /* a room sketch is picked up (to move it) by a wall or from inside it; its walls are edited with its own tool */
      if (o.t === "rsk") {
        const H = o.__hit || [];
        if (
          H.length > 2 &&
          npInPoly(
            pt,
            H.map((h) => h[0]),
          )
        )
          return i;
        if (H.some(([a, b]) => distSeg(pt, a, b) < tol)) return i;
        continue;
      }
      if (npBoxy(o)) {
        const b = baseBox(o);
        const c = [b[0] + b[2] / 2, b[1] + b[3] / 2];
        const lp = o.r ? rot(pt, c, -o.r) : pt;
        if (
          lp[0] >= b[0] - tol &&
          lp[0] <= b[0] + b[2] + tol &&
          lp[1] >= b[1] - tol &&
          lp[1] <= b[1] + b[3] + tol
        )
          return i;
        continue;
      }
      const [bx, by, bw, bh] = bbox(o);
      if (
        pt[0] < bx - tol * 2 ||
        pt[0] > bx + bw + tol * 2 ||
        pt[1] < by - tol * 2 ||
        pt[1] > by + bh + tol * 2
      )
        continue;
      if (o.t === "room") {
        if (npInPoly(pt, o.p)) return i;
        const pp = o.p.concat([o.p[0]]);
        for (let k = 1; k < pp.length; k++) if (distSeg(pt, pp[k - 1], pp[k]) < tol) return i;
        continue;
      }
      const segs =
        o.t === "stroke"
          ? o.p
          : o.t === "ang"
            ? [o.a, o.v, o.b]
            : o.t === "dim" && o.off
              ? (() => {
                  const n = dimN(o);
                  return [
                    [o.a[0] + n[0] * o.off, o.a[1] + n[1] * o.off],
                    [o.b[0] + n[0] * o.off, o.b[1] + n[1] * o.off],
                  ];
                })()
              : [o.a, o.b];
      if (segs.length === 1) return i;
      const extra = npLineShape(o)
        ? Math.max(
            12,
            (o.th || 0) / 2,
            Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) *
              (o.k === "door" || o.k === "door2" ? 0.5 : 0.08),
          )
        : 0;
      for (let k = 1; k < segs.length; k++) {
        if (distSeg(pt, segs[k - 1], segs[k]) < (o.w || 6) / 2 + tol + extra) return i;
      }
    }
    return null;
  }
  function distSeg(p, a, b) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const l = dx * dx + dy * dy || 1;
    let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  const lenOf = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /* dimensions stay stuck to the thing they measure */
  const attOf = (o) =>
    vpOf(o)
      ? vpKids(o).map(([d, j]) => [j, JSON.parse(JSON.stringify(d))])
      : o && o.dimg
        ? doc.objs
            .map((d, j) => [d, j])
            .filter(([d]) => d !== o && d.of === o.dimg)
            .map(([d, j]) => [j, JSON.parse(JSON.stringify(d))])
        : [];
  function attachDim(d) {
    if (!d || d.t !== "dim") return;
    const tol = 14 / s;
    let best = null;
    doc.objs.forEach((o) => {
      if (o === d || o.t === "dim" || o.t === "ang" || o.t === "text") return;
      let pts = [];
      if (o.t === "room") pts = o.p.slice();
      else if (o.t === "rect" || o.t === "circle" || npBoxy(o)) {
        const [x, y, w, h] = baseBox(o),
          c = [x + w / 2, y + h / 2],
          r = o.r || 0;
        const cs = [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ].map((q) => rot(q, c, r));
        pts = cs.concat(
          cs.map((q, k) => {
            const q2 = cs[(k + 1) % 4];
            return [(q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2];
          }),
        );
      } else if (o.a && o.b) {
        pts = [o.a, o.b, [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2]];
        if (npIsWall(o) && o.th) {
          const n = dimN(o),
            t = o.th / 2;
          [o.a, o.b].forEach((q) => {
            pts.push([q[0] + n[0] * t, q[1] + n[1] * t], [q[0] - n[0] * t, q[1] - n[1] * t]);
          });
        }
      }
      const near = (q) => pts.some((z) => Math.hypot(z[0] - q[0], z[1] - q[1]) <= tol);
      if (near(d.a) && near(d.b)) best = o;
    });
    if (best) {
      best.dimg =
        best.dimg || "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      d.of = best.dimg;
    }
  }
  /* the box to type a measurement's number */
  function dimNumAsk(o) {
    const cur0 = o.auto && doc.scale ? dimAutoLab(o) : o.s || "";
    askMeasure(ov, cur0, (v) => {
      if (v !== null) {
        snap();
        o.s = v;
        if (doc.scale && v === dimAutoLab(o)) o.auto = true;
        else delete o.auto;
        dirty = true;
      }
      draw();
    });
  }
  function dimN(o) {
    const dx = o.b[0] - o.a[0],
      dy = o.b[1] - o.a[1],
      L = Math.hypot(dx, dy) || 1;
    return [-dy / L, dx / L];
  }
  const dimAutoLab = (o) => Math.round(realMm(lenOf(o.a, o.b)) / 5) * 5 + " mm";
  function liveFor(o) {
    if (!doc.scale || !o) return null;
    if (["line", "dim", "arrow"].includes(o.t) || npLineShape(o))
      return { p: o.b, t: npFmtLen(realMm(lenOf(o.a, o.b))) };
    if (o.t === "rect" || o.t === "circle" || o.t === "shape")
      return {
        p: o.b,
        t:
          npFmtLen(realMm(Math.abs(o.b[0] - o.a[0]))) +
          " × " +
          npFmtLen(realMm(Math.abs(o.b[1] - o.a[1]))),
      };
    return null;
  }
  const ptrs = new Map();
  let pinch = null;
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    if (!lb.hidden) {
      lb.hidden = true;
      lenObj = null;
    }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) {
      cur = null;
      drag = null;
      live = null;
      const [a, b] = [...ptrs.values()];
      pinch = {
        d: Math.hypot(a[0] - b[0], a[1] - b[1]),
        mx: (a[0] + b[0]) / 2,
        my: (a[1] + b[1]) / 2,
        s,
        ox,
        oy,
      };
      draw();
      return;
    }
    if (ptrs.size > 2) return;
    downXY = [e.clientX, e.clientY];
    const p = toPage(e.clientX, e.clientY);
    NP_SCX = tool === "vp" ? 0 : vpScaleAt(p);
    /* a measurement just drawn: this press pulls it away from what it measures */
    if (dimPull) {
      if (tool === "dim" && doc.objs.indexOf(dimPull) >= 0) {
        drag = { kind: "dimpull", o: dimPull, pd: p, hp: p };
        dimPullTo(dimPull, p);
        draw();
        return;
      }
      dimPull = null;
      chainUI();
    }
    /* room sketch: with its tool picked, tapping one of its walls opens that wall's measurements
       (other tools work on the drawing as usual, so a door on a room wall can still be picked up and moved) */
    if (tool === "roomsk") {
      const hit = rsHitDrawing(doc.objs, p, 14 / s);
      if (hit) {
        ptrs.delete(e.pointerId);
        snap();
        rsEditInDrawing(
          hit.o,
          hit.i,
          (msg) => {
            draw();
            toast(msg);
          },
          () => {
            const k = doc.objs.indexOf(hit.o);
            if (k >= 0) doc.objs.splice(k, 1);
            draw();
          },
          doc,
          /* 🧱 turn the measured room into the drawing tool's own walls (and dimensions) */
          (thMm, kind) => {
            const r = rsWallsFromRoom(hit.o, doc, thMm);
            if (!r.walls.length) return;
            const k = doc.objs.indexOf(hit.o);
            if (k >= 0) doc.objs.splice(k, 1);
            const th = doc.scale ? toUnits(thMm) : Math.max(12, thMm / 10);
            const ws = r.walls.map((x) => ({
              t: "shape",
              k: kind,
              a: x.a,
              b: x.b,
              c: "#111111",
              w: pwFor(wid),
              th,
            }));
            ws.forEach((x) => doc.objs.push(x));
            r.dims.forEach((x) => doc.objs.push(x));
            ws.forEach((x) => {
              weldWall(x);
              orientCavity(x);
            });
            draw();
            toast("Room turned into " + ws.length + " walls. Tap a wall with Select to change it.");
          },
        );
        return;
      }
    }
    if (tool === "curve") {
      sel = null;
      msel.clear();
      const sp = snapPt(p);
      cur = { t: "line", a: sp, b: sp, c: col, w: pwFor(wid), bend: 0.35 };
      draw();
      return;
    }
    if (tool === "zoomd") {
      sel = null;
      msel.clear();
      if (zoomPlace) {
        const z = zoomPlace;
        zoomPlace = null;
        zoomMake(z, p, false);
        return;
      }
      cur = { t: "rect", a: p, b: p, c: "#dc2626", w: pwFor(1.5), zsel: 1 };
      draw();
      return;
    }
    if (tool === "vp") {
      sel = null;
      msel.clear();
      const sp = snapPt(p);
      cur = { t: "rect", a: sp, b: sp, c: "#2f5fb3", w: pwFor(2), vp: 10, vpn: "" };
      draw();
      return;
    }
    if (tool === "pwall") {
      let sp = snapPt(p, chain.length ? { from: chain[chain.length - 1] } : {});
      if (chain.length && !snappedObj) sp = orthoB(chain[chain.length - 1], sp);
      if (chain.length) {
        if (lenOf(sp, chain[chain.length - 1]) < 4 / s) return;
        addRun(chain[chain.length - 1], sp);
      }
      chain.push(sp);
      chainUI();
      draw();
      return;
    }
    if (tool === "trim" || tool === "extend") {
      const i = hit(p);
      if (i == null || !isSegObj(doc.objs[i])) {
        toast(
          tool === "trim"
            ? "Tap the bit of a line or wall you want to cut away"
            : "Tap near the end of a line or wall you want to stretch",
        );
        return;
      }
      tool === "trim" ? trimAt(i, p) : extendAt(i, p);
      return;
    }
    if (tool === "corner") {
      const i = hit(p);
      if (i == null || !isSegObj(doc.objs[i])) {
        toast("Tap a line or wall");
        return;
      }
      if (chain.cornerI == null) {
        chain.cornerI = i;
        chain.cornerP = p;
        sel = i;
        draw();
        toast("Now tap the other line or wall");
        return;
      }
      const i0 = chain.cornerI,
        p0 = chain.cornerP;
      chain.cornerI = null;
      sel = null;
      if (i0 === i) {
        toast("Pick a different one");
        return;
      }
      cornerJoin(i0, p0, i, p);
      return;
    }
    if (tool === "pave" || tool === "pstrip") {
      let sp = snapPt(p);
      if (chain.length && snapOn && !snappedObj) sp = orthoB(chain[chain.length - 1], sp);
      if (tool === "pave" && chain.length > 2 && lenOf(sp, chain[0]) < 20 / s) {
        finishPave();
        return;
      }
      if (chain.length && lenOf(sp, chain[chain.length - 1]) < 4 / s) return;
      chain.push(sp);
      chainUI();
      draw();
      return;
    }
    if (tool === "room") {
      let sp = snapPt(p);
      if (chain.length && snapOn) sp = orthoB(chain[chain.length - 1], sp);
      if (chain.length > 2 && lenOf(sp, chain[0]) < 20 / s) {
        finishRoom();
        return;
      }
      chain.push(sp);
      chainUI();
      draw();
      return;
    }
    if (tool === "dimc" || tool === "dima") {
      let sp = snapPt(p);
      if (tool === "dimc") {
        if (chain.length === 1) sp = orthoB(chain[0], sp);
        else if (chain.length >= 2) {
          const u0 = [chain[1][0] - chain[0][0], chain[1][1] - chain[0][1]],
            L = Math.hypot(u0[0], u0[1]) || 1,
            u = [u0[0] / L, u0[1] / L];
          const t = (sp[0] - chain[0][0]) * u[0] + (sp[1] - chain[0][1]) * u[1];
          sp = [chain[0][0] + u[0] * t, chain[0][1] + u[1] * t];
        }
        chain.push(sp);
        chainUI();
        draw();
        return;
      }
      chain.push(sp);
      if (chain.length === 3) {
        snap();
        const [v, a1, b1] = chain;
        doc.objs.push({
          t: "ang",
          v,
          a: a1,
          b: b1,
          c: "#e11d2a",
          w: Math.max(pwFor(wid), sized() ? 2 : pwFor(wid)),
          size: sized() ? Math.max(14, Math.round(Math.min(40, 22 / s))) : Math.round(26 / s),
        });
        chain = [];
        toast("Angle added");
      } else
        toast(
          chain.length === 1
            ? "Now tap a point along the first line"
            : "Now tap a point along the second line",
        );
      chainUI();
      draw();
      return;
    }
    if (tool === "text") {
      {
        const ti = hit(p);
        if (ti != null && doc.objs[ti].t === "text" && !doc.objs[ti].lk) {
          textOpen(ti);
          return;
        }
      }
      textAt = snapOn ? snapPt(p) : p;
      const f = q(".np-text");
      f.hidden = false;
      f.querySelector(".np-ttx").value = "";
      f.querySelector(".np-ttx").focus();
      return;
    }
    if (tool === "move" && addTimber && sel != null && isStudW(doc.objs[sel])) {
      const o = doc.objs[sel];
      let t;
      if (o.k === "tstud") {
        const dx = o.b[0] - o.a[0],
          dy = o.b[1] - o.a[1],
          L = Math.hypot(dx, dy) || 1;
        t = ((p[0] - o.a[0]) * dx + (p[1] - o.a[1]) * dy) / L;
        const off = Math.abs(((p[0] - o.a[0]) * -dy + (p[1] - o.a[1]) * dx) / L);
        if (off > npWallT(o, o.w || 6) * 2 + 20 / s) {
          toast("Tap on the stud wall, or tap Done");
        } else {
          snap();
          const sw = doc.scale ? toUnits(50) : npWallT(o, o.w || 6) * 0.4;
          const ex = (o.adds || []).find((a) => Math.abs(a.t - t) < sw * 1.2);
          if (ex) ex.n = (ex.n || 1) + 1;
          else (o.adds = o.adds || []).push({ t, n: 1 });
          dirty = true;
          draw();
          const ex2 = (o.adds || []).reduce((a, x) => a + (x.n || 1), 0);
          toast(ex2 + " extra timber" + (ex2 === 1 ? "" : "s"));
          return;
        }
      } else {
        const x0 = Math.min(o.a[0], o.b[0]),
          y0 = Math.min(o.a[1], o.b[1]),
          bw = Math.abs(o.b[0] - o.a[0]),
          bh = Math.abs(o.b[1] - o.a[1]);
        const c0 = [x0 + bw / 2, y0 + bh / 2];
        const lp = o.r ? rot(p, c0, -o.r) : p;
        t = o.k === "eframe" ? lp[0] - x0 : npRunAxis(o, bw, bh) ? lp[0] - x0 : lp[1] - y0;
        snap();
        const sw = doc.scale ? toUnits(50) : 8;
        const ex = (o.adds || []).find((a) => Math.abs(a.t - t) < sw * 1.2);
        if (ex) ex.n = (ex.n || 1) + 1;
        else (o.adds = o.adds || []).push({ t, n: 1 });
        dirty = true;
        draw();
        fineFill();
        return;
      }
    }
    const inGrp = () => {
      if (!msel.size) return false;
      const js = [...msel].filter((j) => doc.objs[j]);
      if (!js.length || js.every((j) => doc.objs[j].lk)) return false;
      const [x0, y0, x1, y1] = grpBox(js),
        pd2 = 14 / s;
      return p[0] >= x0 - pd2 && p[0] <= x1 + pd2 && p[1] >= y0 - pd2 && p[1] <= y1 + pd2;
    };
    if (
      (tool === "box" || tool === "move") &&
      msel.size &&
      inGrp() &&
      (hit(p) == null || msel.has(hit(p)))
    ) {
      snap();
      drag = {
        kind: "mmove",
        start: p,
        orig: (() => {
          const js = new Set([...msel].filter((j) => !doc.objs[j].lk));
          [...js].forEach((j) => attOf(doc.objs[j]).forEach(([k]) => js.add(k)));
          return [...js].map((j) => [j, JSON.parse(JSON.stringify(doc.objs[j]))]);
        })(),
        pd: p,
        hp: p,
      };
      draw();
      return;
    }
    if (tool === "box") {
      sel = null;
      const i = hit(p);
      if (i != null && msel.has(i) && !doc.objs[i].lk) {
        snap();
        drag = {
          kind: "mmove",
          start: p,
          orig: (() => {
            const js = new Set(msel);
            [...msel].forEach((j) => attOf(doc.objs[j]).forEach(([k]) => js.add(k)));
            return [...js].map((j) => [j, JSON.parse(JSON.stringify(doc.objs[j]))]);
          })(),
          pd: p,
          hp: p,
        };
        draw();
        return;
      }
      if (i != null) {
        const gid = doc.objs[i].gid;
        const js = gid
          ? doc.objs.map((o, j) => (o.gid === gid ? j : -1)).filter((j) => j >= 0)
          : [i];
        const on = msel.has(i);
        js.forEach((j) => (on ? msel.delete(j) : msel.add(j)));
        draw();
        return;
      }
      drag = { kind: "band", a: p, b: p };
      draw();
      return;
    }
    if (tool === "move") {
      const so = sel != null ? doc.objs[sel] : null;
      if (so && !so.lk) {
        const bxy = npBoxy(so) || so.t === "rect" || so.t === "circle";
        const bb0 = bbox(so);
        const len0 = so.a && so.b ? Math.hypot(so.b[0] - so.a[0], so.b[1] - so.a[1]) : 0;
        const R = bxy
          ? Math.max(12 / s, Math.min(30 / s, Math.min(bb0[2], bb0[3]) * 0.3))
          : len0
            ? Math.max(8 / s, Math.min(30 / s, len0 * 0.3))
            : 30 / s;
        const h = handles(so)
          .map((h) => [h, Math.hypot(p[0] - h.p[0], p[1] - h.p[1])])
          .filter((x) => x[1] < (x[0].k === "rot" || x[0].k === "lrot" ? Math.max(R, 18 / s) : R))
          .sort((x, y) => x[1] - y[1])
          .map((x) => x[0])[0];
        if (h) {
          snap();
          const o0 = JSON.parse(JSON.stringify(so));
          if (h.k === "rot") {
            drag = { kind: "rot", i: sel, c: ctr(so), pd: p, hp: p };
            return;
          }
          if (h.k === "lrot") {
            const c0 = so.a && so.b ? [(so.a[0] + so.b[0]) / 2, (so.a[1] + so.b[1]) / 2] : ctr(so);
            drag = {
              kind: "lrot",
              i: sel,
              c: c0,
              o: o0,
              a0: Math.atan2(p[1] - c0[1], p[0] - c0[0]),
              pd: p,
              hp: p,
            };
            return;
          }
          if (h.k === "off") {
            drag = { kind: "off", i: sel, pd: p, hp: p };
            return;
          }
          if (h.k === "bend") {
            drag = { kind: "bend", i: sel, pd: p, hp: p };
            return;
          }
          if (h.k === "tip") {
            drag = { kind: "tip", i: sel, pd: p, hp: p };
            return;
          }
          if (h.k === "size") {
            const b = baseBox(so);
            drag = {
              kind: "resize",
              i: sel,
              start: p,
              o: o0,
              bw: b[2],
              bh: b[3],
              pd: p,
              hp: p,
              c: h.c || "br",
            };
            return;
          }
          drag = {
            kind: "end",
            i: sel,
            which: h.k,
            o: o0,
            c: ctr(so),
            pd: p,
            hp: h.p.slice(),
            jn: e.shiftKey ? [] : joinedEnds(sel).filter((x) => x[2] === h.k),
          };
          return;
        }
      }
      let i = hit(p);
      if (i == null && so && !so.lk) {
        const b = bbox(so),
          pd2 = 10 / s;
        if (
          p[0] >= b[0] - pd2 &&
          p[0] <= b[0] + b[2] + pd2 &&
          p[1] >= b[1] - pd2 &&
          p[1] <= b[1] + b[3] + pd2
        )
          i = sel;
      }
      /* a key, a label or a room opens its box on a quick double tap; one tap or a drag just moves it */
      let dblTap = false;
      if (
        i != null &&
        i === sel &&
        ((doc.objs[i].t === "shape" && (doc.objs[i].k === "legend" || NP_TEXTSYM[doc.objs[i].k])) ||
          (doc.objs[i].t === "room" && !doc.objs[i].pave))
      ) {
        const now = Date.now();
        dblTap = !!(dimTap && dimTap.i === i && now - dimTap.t < 400);
        dimTap = dblTap ? null : { i, t: now };
      }
      if (dblTap && doc.objs[i].t === "shape" && doc.objs[i].k === "legend") {
        editKey(doc.objs[i]);
        return;
      }
      if (dblTap && doc.objs[i].t === "shape" && NP_TEXTSYM[doc.objs[i].k]) {
        const o = doc.objs[i];
        askLabel(ov, NP_TEXTSYM[o.k][0], o.s || NP_TEXTSYM[o.k][1], (v) => {
          if (v !== null) {
            snap();
            o.s = v;
            dirty = true;
          }
          draw();
        });
        return;
      }
      if (dblTap && doc.objs[i].t === "room" && !doc.objs[i].pave) {
        roomDlg(doc.objs[i], false);
        return;
      }
      if (i != null && i === sel && vpOf(doc.objs[i]) && !doc.objs[i].lk && e.detail >= 2) {
        vpDlg(doc.objs[i], false);
        return;
      }
      if (i != null && i === sel && doc.objs[i].t === "text" && !doc.objs[i].lk) {
        const now = Date.now();
        if (dimTap && dimTap.i === i && now - dimTap.t < 400) {
          dimTap = null;
          textOpen(i);
          return;
        }
        dimTap = { i, t: now };
      }
      if (i != null && i === sel && doc.objs[i].t === "dim") {
        const now = Date.now();
        if (dimTap && dimTap.i === i && now - dimTap.t < 400) {
          dimTap = null;
          dimNumAsk(doc.objs[i]);
          return;
        }
        dimTap = { i, t: now };
      }
      if (i != null && doc.objs[i].lk) {
        msel.clear();
        sel = i;
        drag = null;
        draw();
        toast("🔒 Locked. Tap 🔓 Unlock to change it");
        return;
      }
      if (i != null && doc.objs[i].gid) {
        const gid = doc.objs[i].gid;
        msel.clear();
        doc.objs.forEach((o, j) => {
          if (o.gid === gid) msel.add(j);
        });
        sel = null;
        snap();
        drag = {
          kind: "mmove",
          start: p,
          orig: (() => {
            const js = new Set(msel);
            [...msel].forEach((j) => attOf(doc.objs[j]).forEach(([k]) => js.add(k)));
            return [...js].map((j) => [j, JSON.parse(JSON.stringify(doc.objs[j]))]);
          })(),
          pd: p,
          hp: p,
        };
        draw();
        return;
      }
      if (i != null) {
        msel.clear();
        sel = i;
        snap();
        drag = {
          kind: "move",
          i,
          start: p,
          o: JSON.parse(JSON.stringify(doc.objs[i])),
          pd: p,
          hp: p,
          att: attOf(doc.objs[i]),
          jn: e.shiftKey ? [] : joinedEnds(i),
        };
        draw();
        return;
      }
      sel = null;
      msel.clear();
      drag = { kind: "pan", sx: e.clientX, sy: e.clientY, ox, oy };
      draw();
      return;
    }
    if (tool === "erase") {
      snap();
      drag = { kind: "erase" };
      eraseAt(p);
      return;
    }
    sel = null;
    const pw = pwFor(wid);
    const sp =
      tool === "pen" || tool === "hl" || tool === "smart" || tool === "roomsk" ? p : snapPt(p);
    cur =
      tool === "tape"
        ? { t: "dim", a: sp, b: sp, c: "#2563eb", w: Math.max(pw, 2), tape: true }
        : tool === "roomsk"
          ? { t: "stroke", p: [p], c: "#c2410c", w: pw, rsk: true }
          : tool === "pen" || tool === "hl" || tool === "smart"
            ? Object.assign(
                { t: "stroke", p: [p], c: col, w: pw, hl: tool === "hl" },
                tool === "smart" ? { sm: 1 } : {},
              )
            : Object.assign(
                {
                  t: tool,
                  a: sp,
                  b: sp,
                  c: tool === "dim" ? "#e11d2a" : col,
                  /* walls, doors and other symbols keep their own standard line weight: a thick pen
                     picked for sketching made them come out as one solid line (James, Nov 2026) */
                  w:
                    tool === "dim"
                      ? Math.max(pw, sized() ? 2 : pw)
                      : tool === "shape"
                        ? pwFor(2)
                        : pw,
                },
                tool === "shape" ? { k: shapeKind } : {},
              );
    if (
      cur.t === "shape" &&
      doc.scale &&
      ["wall", "dline", "stud", "cavity", "tstud"].includes(shapeKind)
    )
      cur.th = Math.max(
        6,
        toUnits(shapeKind === "cavity" ? 350 : shapeKind === "tstud" ? lastStud.sd || 100 : 100),
      );
    if (cur.t === "shape" && shapeKind === "secbu") {
      if (!lastBu) {
        const bu = npsuLayers("cavbrick");
        lastBu = { bu, bn: NPSU_LIB[0][1], bc: npsuCode(doc.objs, "EW", bu, NPSU_LIB[0][1]) };
      }
      Object.assign(cur, JSON.parse(JSON.stringify(lastBu)));
    }
    if (cur.t === "shape" && shapeKind === "beam" && lastSteel.sec)
      Object.assign(cur, { bt: lastSteel.bt, bz: lastSteel.bz, sec: lastSteel.sec });
    if (
      cur.t === "shape" &&
      npIsWall(Object.assign({ a: [0, 0], b: [1, 0] }, cur)) &&
      doc.pages[pg].wallSt
    )
      cur.st = doc.pages[pg].wallSt;
    if (cur.t === "shape" && shapeKind === "tstud") {
      cur.sd = lastStud.sd || 100;
      cur.cc = lastStud.cc || 400;
      if (lastStud.corner) cur.corner = lastStud.corner;
      if (lastStud.tee) cur.tee = lastStud.tee;
    }
    draw();
  });
  /* after a press: held still for a moment on something being moved → fine moving (🐢); with a drawing tool, held
     still on something already drawn → it is picked up to move, no need to go to Select first (James, Nov 2026:
     "hard to pick up") */
  let holdT = 0,
    drawRaf = 0;
  /* one redraw per screen frame, however many finger movements come in (a Pencil sends 120 a second) */
  const drawSoon = () => {
    if (drawRaf) return;
    drawRaf = requestAnimationFrame(() => {
      drawRaf = 0;
      draw();
    });
  };
  cv.addEventListener("pointerdown", (e) => {
    clearTimeout(holdT);
    if (ptrs.size !== 1) return;
    const p0 = toPage(e.clientX, e.clientY);
    if (drag && NP_MOVEK.has(drag.kind)) {
      const d0 = drag;
      holdT = setTimeout(() => {
        if (drag !== d0 || d0.go || slowDrag) return;
        d0.fine = true;
        toast("🐢 Fine moving: it moves a quarter as far as your finger");
        draw();
      }, 450);
      return;
    }
    if (cur && !["pen", "hl", "smart", "erase", "roomsk"].includes(tool)) {
      const i = hit(p0);
      if (i == null || doc.objs[i].lk) return;
      const c0 = cur;
      holdT = setTimeout(() => {
        if (cur !== c0 || ptrs.size !== 1) return;
        const lp = ptrs.values().next().value;
        if (!lp || Math.hypot(lp[0] - downXY[0], lp[1] - downXY[1]) > 10) return;
        cur = null;
        live = null;
        sel = i;
        msel.clear();
        snap();
        drag = {
          kind: "move",
          i,
          start: p0,
          o: JSON.parse(JSON.stringify(doc.objs[i])),
          pd: p0,
          hp: p0,
          att: attOf(doc.objs[i]),
          jn: joinedEnds(i),
          go: true,
        };
        toast("Picked up – move it where you want it");
        draw();
      }, 600);
    }
  });
  cv.addEventListener("pointerup", () => clearTimeout(holdT));
  cv.addEventListener("pointercancel", () => clearTimeout(holdT));
  /* where the pointer is on the canvas (for the magnifier), and whether it's a finger or pen */
  const npLoupeOn = () => {
    try {
      const v = localStorage.getItem("np.loupe");
      if (v) return v === "1";
    } catch (e) {}
    return !!(window.matchMedia && window.matchMedia("(pointer:coarse)").matches);
  };
  const npPtr = (e) => {
    const r = cv.getBoundingClientRect();
    cv.__ptr = [e.clientX - r.left, e.clientY - r.top];
  };
  cv.addEventListener("pointerdown", npPtr, true);
  cv.addEventListener("pointermove", npPtr, true);
  cv.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2;
      const r = cv.getBoundingClientRect();
      const ns = Math.max(0.04, Math.min(4, (pinch.s * d) / pinch.d));
      const px = (pinch.mx - r.left - pinch.ox) / pinch.s,
        py = (pinch.my - r.top - pinch.oy) / pinch.s;
      s = ns;
      ox = mx - r.left - px * ns;
      oy = my - r.top - py * ns;
      drawSoon();
      return;
    }
    if (drag && NP_MOVEK.has(drag.kind) && !drag.go) {
      if (
        Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) <
        (drag.fine ? 2 : e.pointerType === "touch" ? 12 : 6)
      )
        return;
      drag.go = true;
    }
    let p = toPage(e.clientX, e.clientY);
    /* the thing stays under the finger (James, Nov 2026: it drifted away when speed decided it); held still for a
       moment before moving (drag.fine) – or 🐢 Slow drag – it moves a quarter as far, for exact placing, snapping off */
    fineNow = false;
    if (drag && drag.pd && drag.hp && !["pan", "erase", "band", "dimpull"].includes(drag.kind)) {
      const k = slowDrag || drag.fine ? 0.25 : 1;
      if (!drag.ad) drag.ad = { raw: drag.pd, v: drag.hp };
      const A = drag.ad;
      A.v = [A.v[0] + (p[0] - A.raw[0]) * k, A.v[1] + (p[1] - A.raw[1]) * k];
      A.raw = p;
      fineNow = k < 1;
      p = k < 1 ? A.v : [drag.hp[0] + p[0] - drag.pd[0], drag.hp[1] + p[1] - drag.pd[1]];
      if (k === 1) A.v = p;
    }
    if (drag) {
      if (drag.kind === "pan") {
        ox = drag.ox + (e.clientX - drag.sx);
        oy = drag.oy + (e.clientY - drag.sy);
        drawSoon();
        return;
      }
      if (drag.kind === "erase") {
        eraseAt(p);
        return;
      }
      if (drag.kind === "dimpull") {
        dimPullTo(drag.o, p);
        drawSoon();
        return;
      }
      if (drag.kind === "band") {
        drag.b = p;
        drawSoon();
        return;
      }
      if (drag.kind === "bend") {
        const o = doc.objs[drag.i];
        if (o) {
          const mx = (o.a[0] + o.b[0]) / 2,
            my = (o.a[1] + o.b[1]) / 2,
            dx = o.b[0] - o.a[0],
            dy = o.b[1] - o.a[1],
            L = Math.hypot(dx, dy) || 1;
          const d = (p[0] - mx) * (-dy / L) + (p[1] - my) * (dx / L);
          o.bend = Math.max(-1.5, Math.min(1.5, (d * 2) / L));
          if (Math.abs(o.bend) < 0.01) o.bend = 0.0001;
        }
        drawSoon();
        return;
      }
      if (drag.kind === "tip") {
        const o = doc.objs[drag.i];
        if (o && o.lead) o.lead.p = snapPt(p);
        drawSoon();
        return;
      }
      if (drag.kind === "mmove") {
        let dx = p[0] - drag.start[0],
          dy = p[1] - drag.start[1];
        const f = drag.orig[0][1];
        const anc = f.a || (f.p ? f.p[0] : [f.x, f.y]);
        if (snapOn && anc) {
          const sp = snapPt([anc[0] + dx, anc[1] + dy], {
            skip: drag.orig[0][0],
            skipSet: new Set(drag.orig.map((x) => x[0])),
            noGrid: true,
            tolPx: 7,
          });
          dx = sp[0] - anc[0];
          dy = sp[1] - anc[1];
        }
        drag.orig.forEach(([j, o0]) => {
          const o = JSON.parse(JSON.stringify(o0));
          moveObj(o, dx, dy);
          doc.objs[j] = o;
        });
        doc.pages[pg].objs = doc.objs;
        drawSoon();
        return;
      }
      const o = doc.objs[drag.i];
      if (!o) {
        drag = null;
        return;
      }
      if (drag.kind === "lrot") {
        let a = Math.atan2(p[1] - drag.c[1], p[0] - drag.c[0]) - drag.a0;
        const st = ((snapOn ? 5 : 1) * Math.PI) / 180;
        a = Math.round(a / st) * st;
        const R = (q) => rot(q, drag.c, a);
        if (drag.o.a) o.a = R(drag.o.a);
        if (drag.o.b) o.b = R(drag.o.b);
        if (drag.o.v) o.v = R(drag.o.v);
        if (drag.o.p) o.p = drag.o.p.map(R);
        if (!drag.att) drag.att = attOf(o);
        drag.att.forEach(([j, d0]) => {
          const d = doc.objs[j];
          if (d) {
            d.a = R(d0.a);
            d.b = R(d0.b);
          }
        });
        let deg = Math.round(
          (Math.atan2(
            -((o.b || o.a || [0, 0])[1] - (o.a || [0, 0])[1]),
            (o.b || o.a || [0, 0])[0] - (o.a || [0, 0])[0],
          ) *
            180) /
            Math.PI,
        );
        if (deg < 0) deg += 360;
        live = { p, t: (o.a && o.b ? deg : Math.round((a * 180) / Math.PI)) + "°" };
        drawSoon();
        return;
      }
      if (drag.kind === "off") {
        const n = dimN(o);
        const m = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
        let f = (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1] - (o.size || 20) * 1.6;
        if (Math.abs(f) < (o.size || 20) * 0.6) f = 0;
        if (snapOn && doc.scale) {
          const st = toUnits(100);
          f = Math.round(f / st) * st;
        }
        o.off = f || undefined;
        if (!o.off) delete o.off;
        drawSoon();
        return;
      }
      if (drag.kind === "rot") {
        let a = Math.atan2(p[1] - drag.c[1], p[0] - drag.c[0]) + Math.PI / 2;
        const st = snapOn ? Math.PI / 36 : Math.PI / 180;
        a = Math.round(a / st) * st;
        o.r = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        if (Math.abs(o.r) < 1e-6 || Math.abs(o.r - 2 * Math.PI) < 1e-6) o.r = 0;
        live = { p, t: Math.round((o.r * 180) / Math.PI) + "°" };
        drawSoon();
        return;
      }
      if (drag.kind === "end") {
        if (npBoxy(o) && drag.o.r) {
          const c0 = drag.c,
            r = drag.o.r;
          const other = drag.which === "a" ? "b" : "a";
          const f = drag.o[other];
          const lp = rot(snapOn ? p : p, c0, -r);
          const cm = [(f[0] + lp[0]) / 2, (f[1] + lp[1]) / 2];
          const cw = rot(cm, c0, r);
          o[other] = [cw[0] + (f[0] - cm[0]), cw[1] + (f[1] - cm[1])];
          o[drag.which] = [cw[0] + (lp[0] - cm[0]), cw[1] + (lp[1] - cm[1])];
        } else {
          let np = snapPt(p, { skip: drag.i, skipSet: new Set((drag.jn || []).map((x) => x[0])) });
          if (!npBoxy(o)) {
            const other = drag.which === "a" ? o.b : o.a;
            np = orthoB(other, np);
            if (o.fix) {
              const L0 = lenOf(drag.o.a, drag.o.b),
                L = lenOf(other, np) || 1;
              np = [
                other[0] + ((np[0] - other[0]) * L0) / L,
                other[1] + ((np[1] - other[1]) * L0) / L,
              ];
            }
          }
          o[drag.which] = np;
          (drag.jn || []).forEach(([j, E]) => {
            const x = doc.objs[j];
            if (x && !x.fix) x[E] = np.slice();
          });
        }
        live = liveFor(o) && { p, t: liveFor(o).t };
        drawSoon();
        return;
      }
      const dx0 = p[0] - drag.start[0],
        dy0 = p[1] - drag.start[1];
      if (drag.kind === "move") {
        let dx = dx0,
          dy = dy0;
        const anc = drag.o.a || (drag.o.p ? drag.o.p[0] : [drag.o.x, drag.o.y]);
        if (snapOn) {
          const sp = snapPt([anc[0] + dx0, anc[1] + dy0], {
            skip: drag.i,
            skipSet: new Set(
              (drag.att || []).map((x) => x[0]).concat((drag.jn || []).map((x) => x[0])),
            ),
            noGrid: true,
            tolPx: 7,
          });
          dx = sp[0] - anc[0];
          dy = sp[1] - anc[1];
        }
        if (drag.jn && drag.jn.length && drag.o.a && drag.o.b) {
          /* only straight out or straight in, so the walls joined to it stay square */
          const L = lenOf(drag.o.a, drag.o.b) || 1,
            n = [-(drag.o.b[1] - drag.o.a[1]) / L, (drag.o.b[0] - drag.o.a[0]) / L],
            k = dx * n[0] + dy * n[1];
          dx = n[0] * k;
          dy = n[1] * k;
          const held = drag.jn.some(([j, E, M, p0, far]) => {
            const x = doc.objs[j];
            return (
              x &&
              x.fix &&
              Math.abs(lenOf(far, [drag.o[M][0] + dx, drag.o[M][1] + dy]) - lenOf(far, p0)) > 0.5
            );
          });
          if (held) {
            dx = dy = 0;
            if (!drag.fixSaid) {
              drag.fixSaid = 1;
              toast("A wall joined to it is kept at its length (📏 in Properties)");
            }
          }
        }
        if (o.t === "img" || o.t === "text") {
          o.x = drag.o.x + dx;
          o.y = drag.o.y + dy;
        } else if (o.t === "stroke" || o.t === "rsk" || (o.t === "room" && o.p)) {
          /* (a room, or a room sketch, moves by all its corners) */
          o.p = drag.o.p.map((q) => [q[0] + dx, q[1] + dy]);
        } else {
          o.a = [drag.o.a[0] + dx, drag.o.a[1] + dy];
          o.b = [drag.o.b[0] + dx, drag.o.b[1] + dy];
          if (drag.o.v) o.v = [drag.o.v[0] + dx, drag.o.v[1] + dy];
          (drag.jn || []).forEach(([j, E, M]) => {
            const x = doc.objs[j];
            if (x) x[E] = o[M].slice();
          });
        }
        (drag.att || []).forEach(([j, d0]) => {
          if (!doc.objs[j]) return;
          const d = JSON.parse(JSON.stringify(d0));
          moveObj(d, dx, dy);
          doc.objs[j] = d;
        });
      }
      if (drag.kind === "resize") {
        const r = drag.o.r || 0;
        const ld = rot([dx0, dy0], [0, 0], -r);
        if (o.t === "img") {
          const cl = /l/.test(drag.c || ""),
            ct = /t/.test(drag.c || "");
          /* the bigger of the two moves decides the size, so a diagonal drag from any corner works */
          const ex = cl ? -ld[0] : ld[0],
            ey = ((ct ? -ld[1] : ld[1]) * drag.o.w) / drag.o.h;
          const nw = Math.max(40, drag.o.w + (Math.abs(ex) >= Math.abs(ey) ? ex : ey));
          o.w = nw;
          o.h = (nw * drag.o.h) / drag.o.w;
          if (cl) o.x = drag.o.x + drag.o.w - o.w;
          if (ct) o.y = drag.o.y + drag.o.h - o.h;
        } else if (o.t === "text") {
          o.size = Math.max(8, Math.round((drag.o.size * (drag.bh + ld[1])) / drag.bh));
        }
        if (r) {
          const c0 = [drag.o.x + drag.bw / 2, drag.o.y + drag.bh / 2];
          const nb = baseBox(o);
          const cl = [nb[0] + nb[2] / 2, nb[1] + nb[3] / 2];
          const tl = rot([drag.o.x, drag.o.y], c0, r);
          const tl2 = rot([nb[0], nb[1]], cl, r);
          o.x += tl[0] - tl2[0];
          o.y += tl[1] - tl2[1];
        }
      }
      drawSoon();
      return;
    }
    if (!cur) return;
    if (cur.t === "stroke") {
      const l = cur.p[cur.p.length - 1];
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5 / s) cur.p.push(p);
    } else {
      let b = snapPt(p, { from: cur.a });
      if (!snappedObj && (["line", "dim", "arrow"].includes(cur.t) || npLineShape(cur))) {
        b = orthoB(cur.a, b, p);
        const last = [...doc.objs]
          .reverse()
          .find((o) => o.t === cur.t && o.a && o.b && (o.t !== "shape" || o.k === cur.k));
        if (last) {
          const Lp = lenOf(last.a, last.b),
            L = lenOf(cur.a, b);
          if (L > 0 && Lp > 20 / s && Math.abs(L - Lp) < 10 / s) {
            b = [cur.a[0] + ((b[0] - cur.a[0]) * Lp) / L, cur.a[1] + ((b[1] - cur.a[1]) * Lp) / L];
            snapMark = { p: b, k: "same" };
          }
        }
      }
      cur.b = b;
      live = liveFor(cur);
    }
    drawSoon();
  });
  const end = (e) => {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 0) snapMark = null;
    if (cur && ptrs.size === 0) {
      live = null;
      /* tape measure: the real distance, nothing drawn */
      if (cur.tape) {
        const Lt = lenOf(cur.a, cur.b);
        cur = null;
        draw();
        if (Lt > 2 / s)
          toast(
            doc.scale
              ? "Tape: " +
                  npFmtLen(realMm(Lt)) +
                  " (" +
                  Math.round(realMm(Lt)).toLocaleString("en-GB") +
                  " mm)"
              : "Set a scale in 📐 Paper to measure real distances.",
          );
        return;
      }
      if (cur.zsel) {
        const b = cur;
        if (e && e.clientX != null && e.type === "pointerup") b.b = toPage(e.clientX, e.clientY);
        cur = null;
        draw();
        zoomAsk(b);
        return;
      }
      /* room sketch: the hand-drawn line becomes a room with straight walls, where it was drawn */
      if (cur.rsk) {
        const o = rsFromStroke(cur.p);
        cur = null;
        if (!o) {
          toast("Draw the whole room in one line, ending back where you started.");
          draw();
          return;
        }
        snap();
        doc.objs.push(o);
        draw();
        toast(rsStatus(rsRoomOf(o, doc)));
        return;
      }
      if (cur.t === "dim" && Math.hypot(cur.b[0] - cur.a[0], cur.b[1] - cur.a[1]) < 8 / s) {
        cur = null;
        draw();
        return;
      }
      if (
        ["line", "arrow", "rect", "circle"].includes(cur.t) &&
        Math.hypot(cur.b[0] - cur.a[0], cur.b[1] - cur.a[1]) < 4 / s
      ) {
        cur = null;
        draw();
        return;
      }
      if (cur.t === "shape" && Math.hypot(cur.b[0] - cur.a[0], cur.b[1] - cur.a[1]) < 10 / s) {
        const k = cur.k;
        const R = NP_REAL[k];
        const isL = NP_LINE.has(k) || k === "door";
        if (doc.scale && R) {
          if (isL) {
            cur.b = [cur.a[0] + toUnits(R[0]), cur.a[1]];
          } else {
            const w = Math.max(18, toUnits(R[0])),
              h = Math.max(k === "rad" || k === "window" ? 6 : 18, toUnits(R[1]));
            cur.a = [cur.a[0] - w / 2, cur.a[1] - h / 2];
            cur.b = [cur.a[0] + w, cur.a[1] + h];
          }
        } else if (
          (NP_ELEV_BOX.has(k) ||
            NP_DES_BOX.has(k) ||
            NP_ANNO_BOX.has(k) ||
            NP_BLD_BOX.has(k) ||
            NP_TIMB_BOX.has(k) ||
            NP_DET_BOX.has(k) ||
            k === "legend" ||
            k === "eframe") &&
          R
        ) {
          const D = Math.min(200, Math.max(60, (140 * R[0]) / 1500)) / s;
          let hh = (D * R[1]) / R[0];
          hh = Math.max(10 / s, Math.min(hh, D * 3));
          const ww = hh === D * 3 ? (hh * R[0]) / R[1] : D;
          cur.a = [cur.a[0] - ww / 2, cur.a[1] - hh / 2];
          cur.b = [cur.a[0] + ww, cur.a[1] + hh];
        } else {
          const D =
            (isL || k === "window"
              ? 140
              : k === "units" || k === "rad"
                ? 160
                : k === "bath"
                  ? 150
                  : k === "stairs"
                    ? 200
                    : ["socket", "switch", "light", "smoke", "gully", "svp", "tap"].includes(k)
                      ? 44
                      : 90) / s;
          if (isL) cur.b = [cur.a[0] + D, cur.a[1]];
          else {
            const hh =
              k === "units"
                ? D * 0.38
                : k === "rad"
                  ? D * 0.15
                  : k === "bath"
                    ? D * 0.47
                    : k === "stairs"
                      ? D * 0.45
                      : k === "window"
                        ? D * 0.12
                        : k === "wc"
                          ? D * 1.25
                          : D;
            cur.a = [cur.a[0] - D / 2, cur.a[1] - hh / 2];
            cur.b = [cur.a[0] + D, cur.a[1] + hh];
          }
        }
      }
      snap();
      if (cur.t === "stroke")
        cur.p = cur.p.map((q) => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]);
      if (cur.t === "dim")
        cur.size = sized() ? Math.max(14, Math.round(Math.min(40, 22 / s))) : Math.round(26 / s);
      if (cur.t === "shape" && (cur.k === "ewBlock" || cur.k === "ewBrk")) blockSnap(cur);
      if (cur.t === "shape" && npBoxy(cur)) {
        const now = Date.now(),
          lp = lastPlace;
        if (
          lp &&
          lp.k === cur.k &&
          now - lp.at < 600 &&
          Math.hypot(lp.x - cur.a[0], lp.y - cur.a[1]) < 30 / s
        ) {
          cur = null;
          draw();
          return;
        }
        lastPlace = { k: cur.k, at: now, x: cur.a[0], y: cur.a[1] };
      }
      if (cur.t === "shape" && (cur.k === "secsteel" || cur.k === "secbear")) {
        if (
          lastSteel.bt &&
          ["UB", "UC", "RSJ", "PFC", "2PFC"].includes(lastSteel.bt) &&
          lastSteel.bz
        )
          Object.assign(cur, { bt: lastSteel.bt, bz: lastSteel.bz });
        cur.lab = 1;
        ssToSize(cur);
      }
      if (cur.t === "shape" && cur.k === "column" && lastSteel.ct) {
        Object.assign(cur, { ct: lastSteel.ct, cs: lastSteel.cs });
        colToSize(cur);
      }
      let smartMade = null;
      if (cur.t === "stroke" && cur.sm) {
        delete cur.sm;
        const r = npSmartShape(cur.p, 12 / s, (q) => snapPt(q));
        if (r) {
          smartMade = r.objs.map((o) => Object.assign(o, { c: cur.c, w: cur.w }));
          toast(
            {
              line: "Straightened into a line",
              lines: "Straightened into straight lines",
              box: "Straightened into a box",
              circle: "Made into a circle",
              shape: "Straightened into a shape",
            }[r.what] + " – Undo to keep it as drawn",
          );
        }
      }
      if (smartMade) {
        /* Undo brings back the stroke as drawn */
        doc.objs.push(cur);
        snap();
        doc.objs.pop();
        doc.objs.push(...smartMade);
      } else doc.objs.push(cur);
      if (cur.t === "shape" && (cur.k === "beam" || cur.k === "column")) {
        const ni = doc.objs.length - 1;
        setTimeout(() => {
          if (sel !== ni) {
            sel = ni;
            draw();
          }
          fineOpen();
        }, 30);
      }
      if (cur.t === "shape" && npBoxy(cur) && !isStair(cur) && cur.k !== "legend") {
        const ni = doc.objs.length - 1;
        setTimeout(() => {
          setTool("move");
          sel = ni;
          draw();
        }, 0);
      }
      if (vpOf(cur)) {
        const vo = cur;
        setTimeout(() => vpDlg(vo, true), 80);
      } else if (npIsWall(cur)) {
        weldWall(cur);
        orientCavity(cur);
      } else seatOnWall(cur);
      if (
        cur.t === "line" ||
        cur.t === "arrow" ||
        (cur.t === "rect" && !vpOf(cur)) ||
        (npLineShape(cur) && !NP_OPENK.has(cur.k) && cur.k !== "door")
      )
        showLenBar(cur);
      else if (cur.t === "shape" && NP_OPENK.has(cur.k)) {
        const placed = cur;
        setTimeout(() => opBar(placed, true), 0);
      }
      if (
        cur.t === "shape" &&
        (cur.k === "tstud" || cur.k === "eframe") &&
        opts.pro &&
        !S.tstudTip
      ) {
        S.tstudTip = 1;
        toast(
          "Select the stud wall and tap 🎯 Fine-tune to change timber size, centres or add extra timbers",
        );
      }
      if (isStair(cur) && opts.pro) {
        const ii = doc.objs.length - 1;
        setTimeout(() => {
          tool = "move";
          ov.querySelectorAll(".np-t[data-t]").forEach((x) =>
            x.setAttribute("aria-pressed", String(x.dataset.t === "move")),
          );
          sel = ii;
          fineOpen();
          draw();
          toast("Adjust the steps, direction and floor height here");
        }, 50);
      }
      if (cur.t === "shape" && cur.k === "legend")
        toast("Key added. It lists the symbols you use. Double-tap it to change it.");
      if (cur.t === "shape" && NP_TEXTSYM[cur.k]) {
        const o = cur;
        askLabel(ov, NP_TEXTSYM[o.k][0], o.s || NP_TEXTSYM[o.k][1], (v) => {
          if (v) o.s = v;
          dirty = true;
          draw();
        });
      }
      if (cur.t === "dim") {
        attachDim(cur);
        if (dimTk) cur.tk = 1;
        dimPull = cur;
        chainUI();
      }
      cur = null;
      draw();
    }
    if (ptrs.size === 0 && drag && drag.kind === "dimpull") {
      const o = drag.o;
      drag = null;
      dimDone(o);
      return;
    }
    if (ptrs.size === 0 && drag && drag.kind === "band") {
      const x0 = Math.min(drag.a[0], drag.b[0]),
        y0 = Math.min(drag.a[1], drag.b[1]),
        x1 = Math.max(drag.a[0], drag.b[0]),
        y1 = Math.max(drag.a[1], drag.b[1]);
      if (x1 - x0 > 4 / s || y1 - y0 > 4 / s) {
        let n = 0;
        doc.objs.forEach((o, j) => {
          if (doc.layers && lyOff(o)) return;
          const b = bbox(o);
          const cx = b[0] + b[2] / 2,
            cy = b[1] + b[3] / 2;
          if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) {
            msel.add(j);
            n++;
            if (o.gid)
              doc.objs.forEach((o2, k) => {
                if (o2.gid === o.gid) msel.add(k);
              });
          }
        });
        if (!n) toast("Nothing inside that box. Drag a box round the things you want");
      } else {
        msel.clear();
      }
      drag = null;
      draw();
      return;
    }
    if (ptrs.size === 0) {
      fineNow = false;
      if (drag && NP_MOVEK.has(drag.kind) && !drag.go) {
        if (undo.length) undo.pop();
        drag = null;
      }
      if (drag && drag.kind !== "pan" && drag.kind !== "erase") {
        dirty = true;
        const dobj = doc.objs[drag.i];
        if (
          dobj &&
          (dobj.k === "ewBlock" || dobj.k === "ewBrk") &&
          (drag.kind === "resize" || drag.kind === "end")
        ) {
          blockSnap(dobj);
          draw();
        }
        if (
          dobj &&
          npIsWall(dobj) &&
          (drag.kind === "end" || drag.kind === "move" || drag.kind === "lrot")
        ) {
          weldWall(dobj);
          orientCavity(dobj);
          draw();
        } else if (dobj && drag.kind === "move") {
          seatOnWall(dobj);
          draw();
        }
      }
      drag = null;
      if (live) {
        live = null;
        draw();
      }
      /* the size bars, now the press is over */
      draw();
    }
  };
  cv.addEventListener("pointerup", end);
  cv.addEventListener("pointercancel", end);
  cv.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const ns = Math.max(0.04, Math.min(4, s * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
        const px = (e.clientX - r.left - ox) / s,
          py = (e.clientY - r.top - oy) / s;
        s = ns;
        ox = e.clientX - r.left - px * s;
        oy = e.clientY - r.top - py * s;
      } else {
        ox -= e.deltaX;
        oy -= e.deltaY;
      }
      draw();
    },
    { passive: false },
  );
  function eraseAt(p) {
    /* a line shared by two boxes / rooms: take out just that part, making one room */
    if (drag && drag.joined && Math.hypot(p[0] - drag.joined[0], p[1] - drag.joined[1]) < 30 / s)
      return;
    {
      const j = npJoinAt(doc.objs, p, (HR + 2) / s, doc.layers ? lyOff : null);
      if (j) {
        setObjs(j);
        if (drag) drag.joined = p;
        sel = null;
        draw();
        toast("Line in the middle taken out – one room now");
        return;
      }
    }
    const i = hit(p);
    if (i != null && doc.objs[i].lk) {
      return;
    }
    if (i != null && doc.objs[i].t !== "img") {
      doc.objs.splice(i, 1);
      sel = null;
      draw();
    }
  }
  const contentBox = () => {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      n = 0;
    doc.objs.forEach((o) => {
      try {
        const b = bbox(o);
        if (!isFinite(b[0])) return;
        x0 = Math.min(x0, b[0]);
        y0 = Math.min(y0, b[1]);
        x1 = Math.max(x1, b[0] + b[2]);
        y1 = Math.max(y1, b[1] + b[3]);
        n++;
      } catch (e) {}
    });
    return n ? [x0, y0, x1 - x0, y1 - y0] : null;
  };
  const zoom = (f) => {
    const r = stage.getBoundingClientRect();
    let cx = r.width / 2,
      cy = r.height / 2;
    const so = sel != null ? doc.objs[sel] : null;
    const cb = so ? bbox(so) : contentBox();
    if (cb) {
      const px0 = cb[0] * s + ox + (cb[2] * s) / 2,
        py0 = cb[1] * s + oy + (cb[3] * s) / 2;
      const vis = px0 > 0 && px0 < r.width && py0 > 0 && py0 < r.height;
      if (so || !vis || f > 1) {
        cx = Math.max(0, Math.min(r.width, px0));
        cy = Math.max(0, Math.min(r.height, py0));
      }
    }
    const px = (cx - ox) / s,
      py = (cy - oy) / s;
    s = Math.max(0.04, Math.min(4, s * f));
    ox = cx - px * s;
    oy = cy - py * s;
    draw();
  };
  /* bring whatever is selected into view (used after Check › Show, schedules, numbering) */
  const reveal = () => {
    const so = sel != null ? doc.objs[sel] : null;
    if (!so) return;
    const r = stage.getBoundingClientRect(),
      b = bbox(so);
    const cx = b[0] + b[2] / 2,
      cy = b[1] + b[3] / 2;
    const sx = cx * s + ox,
      sy = cy * s + oy;
    const m = Math.min(r.width, r.height) * 0.3;
    if (sx < m || sx > r.width - m || sy < m || sy > r.height - m) {
      ox = r.width / 2 - cx * s;
      oy = r.height / 2 - cy * s;
      draw();
    }
  };
  const bar = q(".np-bar");
  const collapse = () => {};
  const setGrp = (g) => {
    bar.dataset.g = g;
    bar
      .querySelectorAll(".np-gt")
      .forEach((b) => b.setAttribute("aria-selected", String(b.dataset.gt === g)));
    try {
      localStorage.setItem("np.grp", g);
    } catch (e) {}
    requestAnimationFrame(size);
  };
  bar.querySelectorAll(".np-gt").forEach((b) => npFingerTap(b, () => setGrp(b.dataset.gt)));
  setGrp(bar.dataset.g || "draw");
  q(".np-moretools").onclick = () => {
    const c = bar.classList.toggle("compact");
    q(".np-moretools").setAttribute("aria-expanded", String(!c));
    requestAnimationFrame(size);
  };
  ov.querySelectorAll(".np-c,.np-wb").forEach((b) =>
    b.addEventListener("click", () => setTimeout(collapse, 150)),
  );
  q(".np-shape").addEventListener("change", () => setTimeout(collapse, 150));
  ov.querySelectorAll(".np-t[data-t]").forEach((b) =>
    b.addEventListener("click", () => setTimeout(collapse, 150)),
  );
  /* plan (looking down) or elevation (looking at the face) symbols */
  {
    const vb0 = q(".np-view");
    if (vb0) vb0.hidden = true;
    if (opts.pro) q(".np-shape").hidden = true;
  }
  let viewMode = !opts.pro
    ? "plan"
    : /elevation|section/i.test((doc.pages[pg] || {}).type || opts.pageType || "")
      ? "elev"
      : "plan";
  const fillShapes = () => {
    const sh = q(".np-shape");
    const cur = sh.value;
    const basic = !opts.pro && !ownerMode();
    const list = NP_SHAPES.filter(
      (x) => opts.pro || (basic ? NP_BASIC.has(x[0]) : !x[3] && !/^(Elevation|Section)/.test(x[2])),
    );
    const gs = [...new Set(list.map((x) => x[2]))].filter((g) =>
      viewMode === "elev"
        ? /^(Elevation|Section)/.test(g) || g === "Shapes" || g === "Notes, tags & details"
        : !/^(Elevation|Section)/.test(g),
    );
    sh.innerHTML =
      `<option value="">⬠ ${viewMode === "elev" ? "Elevation &amp; section symbols…" : "More shapes &amp; symbols…"}</option>` +
      gs
        .map(
          (g) =>
            `<optgroup label="${esc(g)}">${list
              .filter((x) => x[2] === g)
              .map(([k, l]) => `<option value="${k}">${l}</option>`)
              .join("")}</optgroup>`,
        )
        .join("");
    if ([...sh.options].some((o) => o.value === cur)) sh.value = cur;
    const vb = q(".np-view");
    vb.innerHTML = viewMode === "elev" ? "🏡<small>Elevation</small>" : "🏠<small>Plan</small>";
    vb.setAttribute("aria-pressed", String(viewMode === "elev"));
  };
  fillShapes();
  q(".np-view").onclick = () => {
    viewMode = viewMode === "elev" ? "plan" : "elev";
    fillShapes();
    toast(
      viewMode === "elev"
        ? "Elevation symbols: windows, doors, roofs, brick, render, levels… (as you look at the front)"
        : "Plan symbols: walls, doors, windows, kitchen, bathroom… (looking down from above)",
    );
  };
  /* 🧱 build-ups: pick a wall, roof or floor build-up, change its layers, then draw it along a face */
  function buDlg(o) {
    let bu = JSON.parse(
      JSON.stringify(o ? o.bu || [] : lastBu ? lastBu.bu : npsuLayers("cavbrick")),
    );
    let bn = o ? o.bn || "" : lastBu ? lastBu.bn : NPSU_LIB[0][1];
    let pre = (NPSU_LIB.find((x) => x[1] === bn) || NPSU_LIB[0])[2];
    let code = o ? o.bc || "" : npsuCode(doc.objs, pre, bu, bn);
    const d = document.createElement("div");
    d.className = "dimask bud";
    const groups = [...new Set(NPSU_LIB.map((x) => x[3]))];
    const matOpts = (m) =>
      Object.entries(NPSU_MATS)
        .map(
          ([k2, v]) => `<option value="${k2}"${k2 === m ? " selected" : ""}>${esc(v[0])}</option>`,
        )
        .join("");
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Build-up"><b>🧱 ${o ? "Change the build-up" : "Draw a build-up"}</b><div class="who">A wall, roof or floor drawn layer by layer at its real thickness, with membranes in their colours, a tag and a written specification. Generic build-ups: check U-values and Building Regulations for the job.</div>
      <label>Start from<select class="bud-pre"><option value="">Keep these layers</option>${groups
        .map(
          (g) =>
            `<optgroup label="${esc(g)}">${NPSU_LIB.filter((x) => x[3] === g)
              .map((x) => `<option value="${x[0]}">${esc(x[1])}</option>`)
              .join("")}</optgroup>`,
        )
        .join("")}</select></label>
      <div class="bud-row2"><label>Name<input class="bud-name" maxlength="60"></label><label>Tag<input class="bud-code" maxlength="8" style="width:90px"></label></div>
      <div class="who">Layers from the line you draw outwards (a wall from the inside face, a floor from the ceiling up).</div>
      <div class="bud-list"></div>
      <div class="bud-row2"><button type="button" class="btn bud-add">➕ Add a layer</button><b class="bud-tot"></b></div>
      <label class="tick"><input type="checkbox" class="bud-lab"${o && o.lab ? " checked" : ""}> <span>Label every layer on the drawing</span></label>
      <div class="dimbtns"><button type="button" class="btn bud-x">Cancel</button><button type="button" class="btn bud-spec">📋 Specification page</button><button type="button" class="btn primary bud-go">${o ? "Save" : "✏️ Draw it"}</button></div></div>`;
    ov.appendChild(d);
    const q2 = (x) => d.querySelector(x);
    q2(".bud-name").value = bn;
    q2(".bud-code").value = code;
    const list = () => {
      q2(".bud-list").innerHTML = bu
        .map(
          (l, i) =>
            `<div class="bud-l" data-i="${i}"><select class="bud-m" aria-label="Material">${matOpts(l.m)}</select><input class="bud-t" inputmode="decimal" aria-label="Thickness in mm" value="${npsuIsMem(l.m) ? "" : esc(String(l.t))}"${npsuIsMem(l.m) ? " disabled placeholder='–'" : ""}><span class="who">mm</span><input class="bud-n" aria-label="Words for the specification" placeholder="${esc((NPSU_MATS[l.m] || [""])[0])}" value="${esc(l.n || "")}"><button type="button" class="btn bud-up" aria-label="Move out">↑</button><button type="button" class="btn bud-dn" aria-label="Move in">↓</button><button type="button" class="btn bud-del" aria-label="Take this layer out">✕</button></div>`,
        )
        .reverse()
        .join("");
      q2(".bud-tot").textContent = Math.round(npsuTotal(bu)) + " mm overall";
      d.querySelectorAll(".bud-l").forEach((row) => {
        const i = +row.dataset.i;
        row.querySelector(".bud-m").onchange = (e) => {
          bu[i].m = e.target.value;
          if (npsuIsMem(bu[i].m)) bu[i].t = 0;
          else if (!+bu[i].t) bu[i].t = 25;
          bu[i].n = "";
          list();
        };
        row.querySelector(".bud-t").oninput = (e) => {
          const old = +row.dataset.was || +bu[i].t || 0;
          bu[i].t = Math.max(0, +e.target.value || 0);
          /* keep the words in step: "140 mm … 47 × 140 studs" becomes "150 mm … 47 × 150 studs" */
          if (bu[i].n && old && bu[i].t && old !== bu[i].t) {
            bu[i].n = bu[i].n.replace(
              new RegExp("(^|× )" + old + "(?=\\b| mm)", "g"),
              "$1" + bu[i].t,
            );
            row.querySelector(".bud-n").value = bu[i].n;
          }
          if (bu[i].t) row.dataset.was = bu[i].t;
          q2(".bud-tot").textContent = Math.round(npsuTotal(bu)) + " mm overall";
        };
        row.querySelector(".bud-n").oninput = (e) => (bu[i].n = e.target.value);
        row.querySelector(".bud-up").onclick = () => {
          if (i < bu.length - 1) [bu[i], bu[i + 1]] = [bu[i + 1], bu[i]];
          list();
        };
        row.querySelector(".bud-dn").onclick = () => {
          if (i > 0) [bu[i], bu[i - 1]] = [bu[i - 1], bu[i]];
          list();
        };
        row.querySelector(".bud-del").onclick = () => {
          bu.splice(i, 1);
          list();
        };
      });
    };
    list();
    q2(".bud-pre").onchange = (e) => {
      const b = NPSU_LIB.find((x) => x[0] === e.target.value);
      if (!b) return;
      bu = npsuLayers(b[0]);
      q2(".bud-name").value = b[1];
      q2(".bud-code").value = npsuCode(
        doc.objs.filter((x) => x !== o),
        b[2],
        bu,
        b[1],
      );
      list();
    };
    q2(".bud-add").onclick = () => {
      bu.push({ m: "timber", t: 25, n: "" });
      list();
    };
    q2(".bud-x").onclick = () => d.remove();
    q2(".bud-spec").onclick = () => {
      d.remove();
      buSpecPage();
    };
    q2(".bud-go").onclick = () => {
      const v = {
        bu: bu.map((l) => (l.n ? l : { m: l.m, t: +l.t || 0 })),
        bn: q2(".bud-name").value.trim() || "Build-up",
        bc: q2(".bud-code").value.trim().toUpperCase(),
      };
      if (q2(".bud-lab").checked) v.lab = 1;
      d.remove();
      if (o) {
        snap();
        Object.assign(o, v);
        if (!v.lab) delete o.lab;
        dirty = true;
        draw();
        fineFill();
        toast("Build-up saved");
        return;
      }
      lastBu = v;
      pickShape("secbu");
      toast(
        "Draw along the face: a wall's inside face, a roof's underside, a floor's ceiling. ⇄ in Properties puts the layers on the other side",
      );
    };
  }
  /* 📋 every build-up on the drawing written out, outside to inside, on a new page */
  function buSpecPage() {
    doc.pages[pg].objs = doc.objs;
    const all = npsuSpec(doc.pages.flatMap((p2) => p2.objs || []));
    if (!all.length) {
      toast("There are no build-ups on this drawing yet");
      return;
    }
    const fs2 = Math.max(12, Math.round(doc.h * 0.014));
    const objs = [
      {
        t: "text",
        x: doc.w * 0.06,
        y: doc.h * 0.07,
        s: "Build-up specification",
        c: "#111111",
        size: Math.round(fs2 * 1.6),
        wt: 800,
        ly: "notes",
      },
    ];
    let x = doc.w * 0.06,
      y = doc.h * 0.07 + fs2 * 3.2;
    all.forEach(([code, name, lines, tot]) => {
      const need = (lines.length + 2.4) * fs2 * 1.5;
      if (y + need > doc.h * 0.8 && y > doc.h * 0.2) {
        x += doc.w * 0.31;
        y = doc.h * 0.07 + fs2 * 3.2;
      }
      objs.push({
        t: "text",
        x,
        y,
        s: `${code}  ${name}`,
        c: "#1f4e8c",
        size: Math.round(fs2 * 1.1),
        wt: 800,
        ly: "notes",
      });
      y += fs2 * 1.6;
      lines.forEach((l) => {
        objs.push({
          t: "text",
          x: x + fs2,
          y,
          s: "• " + String(l).slice(0, 70),
          c: "#111111",
          size: fs2,
          ly: "notes",
        });
        y += fs2 * 1.45;
      });
      if (tot != null)
        objs.push({
          t: "text",
          x: x + fs2,
          y,
          s: `Overall ${Math.round(tot)} mm`,
          c: "#555555",
          size: Math.round(fs2 * 0.9),
          ly: "notes",
        });
      y += fs2 * 2.4;
    });
    objs.push({
      t: "text",
      x: doc.w * 0.06,
      y: doc.h * 0.86,
      s: "Outside to inside / top to bottom. Generic build-ups: check U-values, fire and Building Regulations for the job.",
      c: "#555555",
      size: Math.round(fs2 * 0.9),
      ly: "notes",
    });
    doc.pages.push({ name: "Build-up specification", type: "Construction details", objs });
    dirty = true;
    goPage(doc.pages.length - 1);
    toast("Specification put on a new page");
  }
  /* 🔎 zoom-in detail: a box round part of the drawing is copied bigger into a frame at a larger scale,
     where James taps (or on a page of its own), with a lettered circle round the original */
  let zoomPlace = null;
  function zoomAsk(b) {
    const x0 = Math.min(b.a[0], b.b[0]),
      x1 = Math.max(b.a[0], b.b[0]),
      y0 = Math.min(b.a[1], b.b[1]),
      y1 = Math.max(b.a[1], b.b[1]);
    if (x1 - x0 < 12 / s || y1 - y0 < 12 / s) {
      toast("Drag a bigger box round the part you want to see");
      return;
    }
    const base = vpScaleAt([(x0 + x1) / 2, (y0 + y1) / 2]) || doc.baseScale;
    if (!base) {
      toast("Give the page a scale first in 📐 Paper, then zoom in");
      return;
    }
    const hits = (o) => {
      if (vpOf(o) || o.dzc) return false;
      const bb = bbox(o);
      return bb && bb[0] <= x1 && bb[0] + bb[2] >= x0 && bb[1] <= y1 && bb[1] + bb[3] >= y0;
    };
    const src = doc.objs.filter(hits);
    if (!src.length) {
      toast("There is nothing drawn in that box");
      return;
    }
    const used = new Set(
      doc.pages.flatMap((p2, i) =>
        (i === pg ? doc.objs : p2.objs || []).filter((o) => o.dzk).map((o) => o.dzk),
      ),
    );
    const letter = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find((L) => !used.has(L)) || "Z";
    const scales = [1, 2, 5, 10, 20, 25, 50, 100].filter((v) => v < base);
    if (!scales.length) {
      toast("This is already drawn at 1:" + base + ", so it can't go bigger");
      return;
    }
    const pick = scales.reduce(
      (a, v) => (Math.abs(base / v - 5) < Math.abs(base / a - 5) ? v : a),
      scales[0],
    );
    const d = document.createElement("div");
    d.className = "dimask zd";
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Zoom-in detail"><b>🔎 Zoom-in detail ${letter}</b><div class="who">This part is drawn at 1:${base}. Pick how big to show it. You get a copy you can draw on and label, and a circle marked ${letter} round this part.</div>
      <div class="zd-sc">${scales
        .map(
          (v) =>
            `<button type="button" class="btn zd-n${v === pick ? " primary" : ""}" data-n="${v}">1:${v}<small>${Math.round((base / v) * 10) / 10}× bigger</small></button>`,
        )
        .join("")}</div>
      <label>Name<input class="zd-name" maxlength="40" value="Detail ${letter}"></label>
      <div class="dimbtns"><button type="button" class="btn zd-x">Cancel</button><button type="button" class="btn zd-page">📄 On a new page</button><button type="button" class="btn primary zd-go">👆 Tap where it goes</button></div></div>`;
    ov.appendChild(d);
    let N = pick;
    d.querySelectorAll(".zd-n").forEach(
      (bt) =>
        (bt.onclick = () => {
          N = +bt.dataset.n;
          d.querySelectorAll(".zd-n").forEach((b2) => b2.classList.toggle("primary", b2 === bt));
        }),
    );
    const z = () => ({
      box: [x0, y0, x1, y1],
      base,
      N,
      letter,
      name: d.querySelector(".zd-name").value.trim() || "Detail " + letter,
      src,
    });
    d.querySelector(".zd-x").onclick = () => d.remove();
    d.querySelector(".zd-page").onclick = () => {
      const zz = z();
      d.remove();
      zoomMake(zz, null, true);
    };
    d.querySelector(".zd-go").onclick = () => {
      zoomPlace = z();
      d.remove();
      toast("Now tap where you want detail " + letter + " to go (the middle of it)");
    };
  }
  /* a straight line or wall cut down to the part inside the box */
  function zoomClipSeg(a, b, x0, y0, x1, y1) {
    let t0 = 0,
      t1 = 1;
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const ok = [
      [-dx, a[0] - x0],
      [dx, x1 - a[0]],
      [-dy, a[1] - y0],
      [dy, y1 - a[1]],
    ].every(([p2, q2]) => {
      if (!p2) return q2 >= 0;
      const r = q2 / p2;
      if (p2 < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      return t0 <= t1;
    });
    return ok
      ? [
          [a[0] + t0 * dx, a[1] + t0 * dy],
          [a[0] + t1 * dx, a[1] + t1 * dy],
        ]
      : null;
  }
  function zoomMake(z, at, newPage) {
    const [x0, y0, x1, y1] = z.box,
      k = z.base / z.N,
      W = (x1 - x0) * k,
      H = (y1 - y0) * k;
    snap();
    /* the circle round the original, with its letter */
    const cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      rx = ((x1 - x0) / 2) * 1.42,
      ry = ((y1 - y0) / 2) * 1.42,
      tsz = Math.max(14, Math.round(Math.min(40, 20 / s)));
    doc.objs.push({
      t: "circle",
      a: [cx - rx, cy - ry],
      b: [cx + rx, cy + ry],
      c: "#dc2626",
      w: pwFor(1.5),
      dzc: z.letter,
    });
    doc.objs.push({
      t: "text",
      x: cx + rx * 0.72,
      y: cy - ry * 0.72 - tsz,
      s: z.letter + (newPage ? " – see " + z.name : ""),
      c: "#dc2626",
      size: tsz,
      wt: 800,
      dzc: z.letter,
    });
    if (newPage) {
      doc.pages[pg].objs = doc.objs;
      doc.pages.push({ name: z.name, type: "Construction details", objs: [] });
      goPage(doc.pages.length - 1);
      at = [doc.w / 2, doc.h / 2];
    }
    const f0 = [at[0] - W / 2, at[1] - H / 2];
    const T = (q2) => [f0[0] + (q2[0] - x0) * k, f0[1] + (q2[1] - y0) * k];
    const frame = {
      t: "rect",
      a: f0,
      b: [f0[0] + W, f0[1] + H],
      c: "#2f5fb3",
      w: pwFor(2),
      vp: z.N,
      vpn: z.name,
      dzk: z.letter,
    };
    doc.objs.push(frame);
    z.src.forEach((o0) => {
      const o = JSON.parse(JSON.stringify(o0));
      delete o.lk;
      if (o.a && o.b && !o.bend && (o.t === "line" || npIsWall(o)) && !npBoxy(o)) {
        const cl = zoomClipSeg(o.a, o.b, x0, y0, x1, y1);
        if (!cl) return;
        o.a = cl[0];
        o.b = cl[1];
      }
      if (o.a) o.a = T(o.a);
      if (o.b) o.b = T(o.b);
      if (o.v) o.v = T(o.v);
      if (o.p) o.p = o.p.map(T);
      if (o.x != null && o.y != null) {
        const q3 = T([o.x, o.y]);
        o.x = q3[0];
        o.y = q3[1];
        if (o.t === "img" && o.w) {
          o.w *= k;
          o.h *= k;
        }
      }
      if (o.th) o.th *= k;
      if (o.off) o.off *= k;
      o.dz = z.letter;
      doc.objs.push(o);
    });
    dirty = true;
    setTool("move");
    sel = doc.objs.indexOf(frame);
    draw();
    const big = W > doc.w || H > doc.h;
    toast(
      big
        ? `${z.name} at 1:${z.N} is bigger than the page – Undo and pick a smaller size, or a bigger paper`
        : `${z.name} at 1:${z.N}. Drag the frame to move it; draw and label inside it`,
    );
  }
  function vpDlg(o, isNew) {
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox"><b>🔍 ${isNew ? "New scaled area" : "Scaled area"}</b><div class="who">Everything drawn inside this frame uses its own scale: symbols drop in at real size, and measurements and lengths read at this scale. The rest of the page stays at ${doc.baseScale ? "1:" + doc.baseScale : "no scale"}.</div>
      <label>Scale<select class="vps">${NP_SCALES.filter(Boolean)
        .concat([1, 2])
        .sort((a, b) => a - b)
        .map((v) => `<option value="${v}" ${+o.vp === v ? "selected" : ""}>1:${v}</option>`)
        .join("")}</select></label>
      <label>Name (optional)<input class="vpn" maxlength="40" value="${esc(o.vpn || "")}" placeholder="e.g. Detail A, Site plan, Section B-B"></label>
      <label class="tick"><input type="checkbox" class="vph" ${o.vph ? "checked" : ""}> <span>Hide the frame line (keep just the title)</span></label>
      ${!isNew && vpKids(o).length ? `<label class="tick"><input type="checkbox" class="vpk" checked> <span>Keep real sizes: resize what's inside to suit the new scale</span></label>` : ""}
      <div class="dimbtns">${isNew ? '<button type="button" class="btn sax">Remove it</button>' : '<button type="button" class="btn sax">Cancel</button>'}<button type="button" class="btn primary sago">OK</button></div></div>`;
    ov.appendChild(d);
    d.querySelector(".sax").onclick = () => {
      d.remove();
      if (isNew) {
        const i = doc.objs.indexOf(o);
        if (i >= 0) {
          doc.objs.splice(i, 1);
          sel = null;
          draw();
        }
      }
    };
    d.querySelector(".sago").onclick = () => {
      const nv = +d.querySelector(".vps").value,
        old = +o.vp;
      snap();
      if (!isNew && nv !== old && d.querySelector(".vpk") && d.querySelector(".vpk").checked) {
        const f = old / nv,
          c0 = [Math.min(o.a[0], o.b[0]), Math.min(o.a[1], o.b[1])];
        const sc = (pt) => [c0[0] + (pt[0] - c0[0]) * f, c0[1] + (pt[1] - c0[1]) * f];
        vpKids(o).forEach(([k]) => {
          if (k.a) k.a = sc(k.a);
          if (k.b) k.b = sc(k.b);
          if (k.v) k.v = sc(k.v);
          if (k.p) k.p = k.p.map(sc);
          if (k.x != null) {
            const q2 = sc([k.x, k.y]);
            k.x = q2[0];
            k.y = q2[1];
            if (k.w && k.t === "img") {
              k.w *= f;
              k.h *= f;
            }
          }
          if (k.th) k.th *= f;
          if (k.off) k.off *= f;
          if (k.size && k.t === "text") k.size *= f;
        });
        o.b = [
          c0[0] + (Math.max(o.a[0], o.b[0]) - c0[0]) * f,
          c0[1] + (Math.max(o.a[1], o.b[1]) - c0[1]) * f,
        ];
        o.a = c0;
      }
      o.vp = nv;
      o.vpn = d.querySelector(".vpn").value.trim();
      if (d.querySelector(".vph").checked) o.vph = 1;
      else delete o.vph;
      dirty = true;
      d.remove();
      sel = doc.objs.indexOf(o);
      if (isNew) setTool("move");
      draw();
      toast(isNew ? "Scaled area at 1:" + nv + ". Draw inside it" : "Saved");
    };
  }
  const setTool = (t) => {
    if (dimPull && t !== "dim") dimDone(dimPull);
    tool = t;
    chain = [];
    setTimeout(() => {
      try {
        chainUI();
      } catch (e) {}
    }, 0);
    if (t === "pwall") toast("Tap each corner. Pick the wall type on the bar at the top");
    if (t === "trim")
      toast("Tap the part of a line or wall to cut away, back to where something crosses it");
    if (t === "extend")
      toast("Tap near the end of a line or wall to stretch it to the next thing it meets");
    if (t === "corner") toast("Tap two lines or walls to make them meet in a corner");
    if (t === "pave")
      toast(
        "Tap round the corners of the patio or drive. Choose the material on the bar at the top",
      );
    if (t === "pstrip") {
      toast(
        "Tap along the building corners. The path is drawn to one side at the width you set. ⇄ swaps sides",
      );
      if (lastStripEnd) {
        chain = [lastStripEnd.slice()];
      }
    }
    if (t !== "zoomd") zoomPlace = null;
    if (t === "zoomd") toast("Drag a box round the part you want to see bigger, like the eaves");
    if (t === "vp")
      toast(
        "Drag a frame on the page. Then choose its scale. Anything you draw inside it uses that scale",
      );
    if (t === "roomsk")
      toast(
        "Draw the room in one line, ending back where you started. Then tap each wall to type its length.",
      );
    const sh = q(".np-shape");
    if (t !== "shape") {
      sh.value = "";
      sh.classList.remove("on");
      const lb = q(".np-libbtn");
      if (lb) {
        lb.classList.remove("on");
        lb.querySelector("span").textContent = "Symbols…";
      }
    }
    ov.querySelectorAll(".np-t[data-t]").forEach((x) =>
      x.setAttribute("aria-pressed", String(x.dataset.t === t)),
    );
    if (t !== "move") sel = null;
    draw();
  };
  ov.querySelectorAll(".np-t[data-t]").forEach((b) => npFingerTap(b, () => setTool(b.dataset.t)));
  /* colour picker pop-up: line colour or block fill colour */
  function colourPop(mode, o) {
    const old = ov.querySelector(".np-colpop");
    if (old) old.remove();
    const d = document.createElement("div");
    d.className = "np-colpop";
    const cur = mode === "fill" ? (o && o.fill) || "" : col;
    const recent = doc.cols || [];
    d.innerHTML = `<div class="ncrow"><b>${mode === "fill" ? "🪣 Block colour" : "🎨 Line colour"}</b><button type="button" class="ncx" aria-label="Close">✕</button></div>
      ${mode === "fill" ? `<div class="seg ncop"><button type="button" data-a="0.35" aria-pressed="${!(o && o.fa >= 0.99)}">See-through</button><button type="button" data-a="1" aria-pressed="${!!(o && o.fa >= 0.99)}">Solid</button></div>` : ""}
      <div class="ncgrid">${mode === "fill" ? `<button type="button" class="ncs ncnone" data-c="" aria-label="No fill">✕</button>` : ""}${[...new Set(NP_MOREC_ALL().concat(recent))].map((c) => `<button type="button" class="ncs" data-c="${c}" style="background:${c}" aria-pressed="${String(c).toLowerCase() === String(cur).toLowerCase()}" aria-label="${c}"></button>`).join("")}</div>
      <label class="ncown">Your own colour <input type="color" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : "#7f191d"}"></label>${
        mode === "fill" && npHatchable(o)
          ? `<label class="ncown">Hatch <select class="nc-hatch"><option value="">None</option>${Object.entries(
              NP_HATCH,
            )
              .map(
                ([k, l]) => `<option value="${k}"${o.hatch === k ? " selected" : ""}>${l}</option>`,
              )
              .join("")}</select></label>`
          : ""
      }`;
    ov.appendChild(d);
    if (d.querySelector(".nc-hatch"))
      d.querySelector(".nc-hatch").onchange = (e) => {
        snap();
        if (e.target.value) o.hatch = e.target.value;
        else delete o.hatch;
        dirty = true;
        draw();
      };
    let fa = o && o.fa >= 0.99 ? 1 : 0.35;
    const apply = (c) => {
      if (c && !NP_MOREC_ALL().includes(c)) {
        doc.cols = [c].concat((doc.cols || []).filter((x) => x !== c)).slice(0, 8);
      }
      if (mode === "fill") {
        if (!o) return;
        snap();
        if (c) {
          o.fill = c;
          o.fa = fa;
        } else {
          delete o.fill;
          delete o.fa;
        }
        dirty = true;
        draw();
      } else {
        col = c;
        ov.querySelectorAll(".np-c[data-c]").forEach((x) =>
          x.setAttribute("aria-pressed", String(x.dataset.c === c)),
        );
        if (sel != null && doc.objs[sel] && doc.objs[sel].t !== "img") {
          snap();
          doc.objs[sel].c = c;
          dirty = true;
          draw();
        }
      }
      d.querySelectorAll(".ncs").forEach((x) =>
        x.setAttribute("aria-pressed", String(x.dataset.c === c)),
      );
    };
    d.querySelector(".ncx").onclick = () => d.remove();
    d.querySelectorAll(".ncs").forEach(
      (b) =>
        (b.onclick = () => {
          apply(b.dataset.c);
          if (mode !== "fill") d.remove();
        }),
    );
    d.querySelectorAll(".ncop button").forEach(
      (b) =>
        (b.onclick = () => {
          fa = +b.dataset.a;
          d.querySelectorAll(".ncop button").forEach((x) =>
            x.setAttribute("aria-pressed", String(x === b)),
          );
          if (o && o.fill) {
            snap();
            o.fa = fa;
            dirty = true;
            draw();
          }
        }),
    );
    d.querySelector("input[type=color]").onchange = (e) => apply(e.target.value);
  }
  const NP_MOREC_ALL = () => NP_MORECOLS;
  q(".np-cmore").onclick = () => colourPop("line");
  ov.querySelectorAll(".np-c[data-c]").forEach(
    (b) =>
      (b.onclick = () => {
        col = b.dataset.c;
        ov.querySelectorAll(".np-c").forEach((x) =>
          x.setAttribute("aria-pressed", String(x === b)),
        );
        if (sel != null && doc.objs[sel] && doc.objs[sel].t !== "img") {
          snap();
          doc.objs[sel].c = col;
          draw();
        }
      }),
  );
  /* edit the key: rename, hide or add your own lines */
  function editKey(o) {
    const old = ov.querySelector(".np-keyed");
    if (old) old.remove();
    const d = document.createElement("div");
    d.className = "np-keyed dimask";
    const ents = npKeyEntries(doc.objs, o).filter((e) => !e.custom);
    const extra = JSON.parse(JSON.stringify(o.extra || []));
    const nm = ents.map((e) => e.label),
      onv = ents.map((e) => !(o.hide || []).includes(e.id));
    let title = o.s || "Key";
    const draw2 = () => {
      d.innerHTML = `<form class="dimbox" style="max-height:80vh;overflow:auto;width:min(460px,94vw)"><b>🗂 Key</b><label>Title<input class="kt" maxlength="40" value="${esc(title)}"></label>
      <div class="who">Ticked lines show in the key. Change any wording.</div>${ents.map((e, i) => `<div class="kerow"><input type="checkbox" class="kon" data-i="${i}" ${onv[i] ? "checked" : ""} aria-label="Show"><input class="kname" data-i="${i}" maxlength="120" value="${esc(nm[i])}"></div>`).join("") || '<div class="who">Nothing on the page yet.</div>'}
      <div class="flabel" style="margin-top:6px">Your own lines</div>${extra.map((x, i) => `<div class="kerow"><input type="color" class="xc" data-i="${i}" value="${esc(x.c || "#e11d2a")}"><input class="xl" data-i="${i}" maxlength="60" value="${esc(x.label || "")}" placeholder="e.g. Construction to match existing"><button type="button" class="linkdanger xd" data-i="${i}">✕</button></div>`).join("")}
      <button type="button" class="btn xadd" style="align-self:flex-start">+ Add a colour line</button>
      <div class="dimbtns"><button type="button" class="btn kcancel">Cancel</button><button type="submit" class="btn primary">Save</button></div></form>`;
      const sync = () => {
        d.querySelectorAll(".xc").forEach((x) => (extra[+x.dataset.i].c = x.value));
        d.querySelectorAll(".xl").forEach((x) => (extra[+x.dataset.i].label = x.value));
        d.querySelectorAll(".kname").forEach((x) => (nm[+x.dataset.i] = x.value));
        d.querySelectorAll(".kon").forEach((x) => (onv[+x.dataset.i] = x.checked));
        title = d.querySelector(".kt").value;
      };
      d.querySelector(".xadd").onclick = () => {
        sync();
        extra.push({ c: "#e11d2a", label: "", fa: 0.5 });
        draw2();
      };
      d.querySelectorAll(".xd").forEach(
        (b) =>
          (b.onclick = () => {
            sync();
            extra.splice(+b.dataset.i, 1);
            draw2();
          }),
      );
      d.querySelector(".kcancel").onclick = () => d.remove();
      d.querySelector("form").onsubmit = (e) => {
        e.preventDefault();
        sync();
        snap();
        o.s = d.querySelector(".kt").value.trim() || "Key";
        o.hide = ents
          .filter((x, i) => !d.querySelector(`.kon[data-i="${i}"]`).checked)
          .map((x) => x.id);
        o.names = {};
        ents.forEach((x, i) => {
          const v = d.querySelector(`.kname[data-i="${i}"]`).value.trim();
          if (v && v !== (x.kind ? npSymLabel(x.kind) : "Coloured area")) o.names[x.id] = v;
        });
        o.extra = extra.filter((x) => x.label || x.c);
        dirty = true;
        d.remove();
        draw();
      };
    };
    draw2();
    ov.appendChild(d);
  }
  /* symbols library panel */
  const libLabel = (k) => (NP_SHAPES.find((x) => x[0] === k) || [, k])[1].replace(/^\S+\s/, "");
  const pickShape = (v) => {
    shapeKind = v;
    tool = "shape";
    ov.querySelectorAll(".np-t[data-t]").forEach((x) => x.setAttribute("aria-pressed", "false"));
    const lb = q(".np-libbtn");
    if (lb) {
      lb.classList.add("on");
      lb.querySelector("span").textContent = libLabel(v);
    }
    sel = null;
    draw();
    toast(
      (doc.scale && NP_REAL[v]
        ? "Tap to place at real size, or drag to size the "
        : "Tap to place, or drag to size the ") + libLabel(v).toLowerCase(),
    );
  };
  let libCat = null;
  const prevCache = {};
  const prevOf = (k) => {
    if (prevCache[k]) return prevCache[k];
    const W = 120,
      H = 84,
      cv2 = document.createElement("canvas");
    cv2.width = W * 2;
    cv2.height = H * 2;
    const c2 = cv2.getContext("2d");
    c2.scale(2, 2);
    c2.fillStyle = "#fff";
    c2.fillRect(0, 0, W, H);
    c2.strokeStyle = c2.fillStyle = "#1f1a1a";
    c2.lineWidth = 1.3;
    c2.lineCap = c2.lineJoin = "round";
    c2.__mm = 0;
    c2.__s = 1;
    const isL = NP_LINE.has(k) || k === "door";
    let o;
    if (isL) {
      o = {
        t: "shape",
        k,
        a: k === "door" ? [38, 64] : [10, H / 2],
        b: k === "door" ? [86, 64] : [W - 10, H / 2],
        c: "#1f1a1a",
        w: 1.3,
      };
      if (NP_WALLK.has(k)) o.th = k === "cavity" ? 22 : 12;
    } else {
      const R = NP_REAL[k];
      let bw = W - 20,
        bh = H - 16;
      if (R && R[1]) {
        const r = R[1] / R[0];
        if (r > bh / bw) {
          bw = bh / r;
        } else bh = bw * r;
      }
      bw = Math.max(bw, 14);
      bh = Math.max(bh, 8);
      o = {
        t: "shape",
        k,
        a: [(W - bw) / 2, (H - bh) / 2],
        b: [(W + bw) / 2, (H + bh) / 2],
        c: "#1f1a1a",
        w: 1.3,
      };
    }
    try {
      c2.fillStyle = "#1f1a1a";
      drawShape(c2, o);
    } catch (e) {}
    prevCache[k] = cv2.toDataURL();
    return prevCache[k];
  };
  function openLib() {
    const old = ov.querySelector(".np-lib");
    if (old) {
      old.remove();
      return;
    }
    const d = document.createElement("div");
    d.className = "np-lib";
    ov.appendChild(d);
    let q2 = "";
    const cats = () => NP_LIB.filter((c) => c[0] === "both" || c[0] === viewMode);
    if (!libCat || !cats().some((c) => c[1] === libCat)) libCat = cats()[0][1];
    const render = () => {
      const cs = cats();
      const items = q2
        ? NP_LIB.flatMap((c) => c[2]).filter(
            (k, i, a) => a.indexOf(k) === i && libLabel(k).toLowerCase().includes(q2),
          )
        : (cs.find((c) => c[1] === libCat) || cs[0])[2];
      d.innerHTML = `<div class="nlhead"><b>📚 Symbols</b><div class="seg nlview"><button type="button" data-v="plan" aria-pressed="${viewMode === "plan"}">🏠 Plan</button><button type="button" data-v="elev" aria-pressed="${viewMode === "elev"}">🏡 Elevation &amp; section</button></div><button type="button" class="nlx" aria-label="Close">✕</button></div>
        <input type="search" class="nlq" placeholder="🔍 Search all symbols, e.g. stairs, lintel, socket" value="${esc(q2)}">
        ${q2 ? "" : `<div class="nlcats">${cs.map((c) => `<button type="button" class="nlcat" aria-pressed="${c[1] === libCat}" data-c="${esc(c[1])}">${esc(c[1])}</button>`).join("")}</div>`}
        <div class="nlgrid">${
          items
            .filter((k) => NP_SHAPES.some((x) => x[0] === k))
            .map(
              (k) =>
                `<button type="button" class="nlitem${k === shapeKind && tool === "shape" ? " on" : ""}" data-k="${k}"><img src="${prevOf(k)}" alt=""><span>${esc(libLabel(k))}</span></button>`,
            )
            .join("") ||
          '<div class="who" style="padding:10px;color:#ccc">Nothing matches that.</div>'
        }</div>`;
      d.querySelector(".nlx").onclick = () => d.remove();
      d.querySelectorAll(".nlview button").forEach(
        (b) =>
          (b.onclick = () => {
            viewMode = b.dataset.v;
            libCat = null;
            const cs2 = cats();
            libCat = cs2[0][1];
            render();
          }),
      );
      d.querySelectorAll(".nlcat").forEach(
        (b) =>
          (b.onclick = () => {
            libCat = b.dataset.c;
            render();
          }),
      );
      d.querySelectorAll(".nlitem").forEach(
        (b) =>
          (b.onclick = () => {
            pickShape(b.dataset.k);
            d.remove();
            setTimeout(collapse, 150);
          }),
      );
      const qi = d.querySelector(".nlq");
      qi.oninput = () => {
        q2 = qi.value.trim().toLowerCase();
        const pos = qi.selectionStart;
        render();
        const n = d.querySelector(".nlq");
        n.focus();
        try {
          n.setSelectionRange(pos, pos);
        } catch (e) {}
      };
    };
    render();
  }
  if (q(".np-libbtn")) q(".np-libbtn").onclick = openLib;
  q(".np-shape").onchange = (e) => {
    const v = e.target.value;
    if (!v) return;
    shapeKind = v;
    tool = "shape";
    ov.querySelectorAll(".np-t[data-t]").forEach((x) => x.setAttribute("aria-pressed", "false"));
    e.target.classList.add("on");
    sel = null;
    draw();
    toast(
      (NP_SYM.has(v) || NP_LINE.has(v) || v === "door" || v === "window"
        ? doc.scale && NP_REAL[v]
          ? "Tap to place at real size, or drag to size the "
          : "Tap to place, or drag to size the "
        : "Drag on the page to draw the ") +
        (NP_SHAPES.find((x) => x[0] === v) || [, "shape"])[1].replace(/^\S+\s/, "").toLowerCase(),
    );
  };
  ov.querySelectorAll(".np-wb").forEach(
    (b) =>
      (b.onclick = () => {
        wid = +b.dataset.w;
        ov.querySelectorAll(".np-wb").forEach((x) =>
          x.setAttribute("aria-pressed", String(x === b)),
        );
        if (sel != null && doc.objs[sel] && doc.objs[sel].w && doc.objs[sel].t !== "img") {
          snap();
          doc.objs[sel].w = pwFor(wid);
          draw();
          toast("Thickness changed");
        }
      }),
  );
  q(".np-clear").onclick = () => {
    if (!doc.objs.length) {
      toast("This page is already empty");
      return;
    }
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox"><b>🗑 Start again?</b><div class="who">Clears everything on ${esc(doc.pages[pg].name || "this page")}${doc.pages.length > 1 ? " (other pages are kept)" : ""}. You can tap ↶ Undo straight after if you change your mind.</div><div class="dimbtns"><button type="button" class="btn sax">Cancel</button><button type="button" class="btn danger sago">Clear page</button></div></div>`;
    ov.appendChild(d);
    d.querySelector(".sax").onclick = () => d.remove();
    d.querySelector(".sago").onclick = () => {
      d.remove();
      snap();
      setObjs([]);
      sel = null;
      chain = [];
      dirty = true;
      draw();
      toast("Page cleared. ↶ Undo brings it back");
    };
  };
  q(".np-undo").onclick = () => {
    if (!undo.length) return;
    msel.clear();
    redo.push(JSON.stringify(doc.objs));
    setObjs(JSON.parse(undo.pop()));
    sel = null;
    dirty = true;
    draw();
  };
  q(".np-redo").onclick = () => {
    if (!redo.length) return;
    msel.clear();
    undo.push(JSON.stringify(doc.objs));
    setObjs(JSON.parse(redo.pop()));
    sel = null;
    dirty = true;
    draw();
  };
  q(".np-steps").onclick = () => {
    const states = [...undo, JSON.stringify(doc.objs), ...redo.slice().reverse()];
    const cur = undo.length;
    npStepsDlg(ov, states, cur, (k) => {
      msel.clear();
      undo = states.slice(0, k);
      redo = states.slice(k + 1).reverse();
      setObjs(JSON.parse(states[k]));
      sel = null;
      dirty = true;
      draw();
      const n = Math.abs(k - cur);
      toast(`${k < cur ? "Went back" : "Came forward"} ${n} step${n === 1 ? "" : "s"}`);
    });
  };
  q(".np-zi").onclick = () => zoom(1.25);
  q(".np-zo").onclick = () => zoom(0.8);
  q(".np-fit").onclick = () => {
    if (fitMode === 0 && contentBox()) fitDrawn();
    else fit();
  };
  q(".np-snap").onclick = () => {
    snapOn = !snapOn;
    q(".np-snap").setAttribute("aria-pressed", String(snapOn));
    toast(
      snapOn
        ? "Snap on: lines lock to the grid, line ends and straight angles"
        : "Snap off: draw freely",
    );
    draw();
  };
  q(".np-more").hidden = sized();
  q(".np-more").onclick = () => {
    doc.h += 1400;
    dirty = true;
    const r = stage.getBoundingClientRect();
    oy = Math.min(oy, r.height - doc.h * s + 200);
    draw();
    toast("Page made longer");
  };
  /* selection bar */
  ov.querySelectorAll(".np-sb").forEach(
    (b) =>
      (b.onclick = () => {
        if (sel == null || !doc.objs[sel]) return;
        const o = doc.objs[sel];
        const a = b.dataset.a;
        snap();
        if (a === "del") {
          doc.objs.splice(sel, 1);
          sel = null;
        } else if (a === "rot") {
          if (npBoxy(o)) {
            o.r = ((o.r || 0) + Math.PI / 2) % (2 * Math.PI);
            if (Math.abs(o.r) < 1e-6) o.r = 0;
          } else if (o.a && o.b) {
            const c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
            o.a = rot(o.a, c, Math.PI / 2);
            o.b = rot(o.b, c, Math.PI / 2);
          } else if (o.p) {
            const b2 = baseBox(o),
              c = [b2[0] + b2[2] / 2, b2[1] + b2[3] / 2];
            o.p = o.p.map((pt) => rot(pt, c, Math.PI / 2));
          }
        } else if (a === "flip") {
          o.fl = !o.fl;
        } else if (a === "smaller" || a === "bigger") {
          /* a photo a fifth smaller or a quarter bigger, about its middle */
          const f = a === "smaller" ? 0.8 : 1.25;
          if (o.w * f >= 40) {
            const cx = o.x + o.w / 2,
              cy = o.y + o.h / 2;
            o.w *= f;
            o.h *= f;
            o.x = cx - o.w / 2;
            o.y = cy - o.h / 2;
          }
        } else if (a === "crop") {
          undo.pop();
          recropImg(o);
          return;
        } else if (a === "moveby") {
          undo.pop();
          moveByDlg([o]);
          return;
        } else if (a === "clip") {
          undo.pop();
          npCopy([o]);
          return;
        } else if (a === "turnby") {
          undo.pop();
          askLabel(ov, "Turn it by how many degrees? (minus turns the other way)", "45", (v) => {
            const d = parseFloat(String(v || "").replace(",", "."));
            if (!isFinite(d) || !d) return;
            snap();
            turnObj(o, -d);
            if (npIsWall(o)) {
              weldWall(o);
              orientCavity(o);
            }
            dirty = true;
            draw();
            toast("Turned " + d + "°");
          });
          return;
        } else if (a === "dnum") {
          undo.pop();
          if (o.t === "text") textOpen(sel);
          else dimNumAsk(o);
          return;
        } else if (a === "dside") {
          if (o.lb) delete o.lb;
          else o.lb = 1;
        } else if (a === "dstyle") {
          o.tk = o.tk ? undefined : 1;
          if (!o.tk) delete o.tk;
          dimTk = !!o.tk;
          try {
            localStorage.setItem("np.dimtk", dimTk ? "1" : "0");
          } catch (e) {}
        } else if (a === "autodim") {
          undo.pop();
          autoDim(o);
          return;
        } else if (a === "offset") {
          undo.pop();
          offsetDlg(o);
          return;
        } else if (a === "repeat") {
          undo.pop();
          repeatDlg(o);
          return;
        } else if (a === "mysym") {
          undo.pop();
          mySymSave(msel.size ? [...msel].map((k) => doc.objs[k]).filter(Boolean) : [o]);
          return;
        } else if (a === "lock") {
          o.lk = !o.lk;
          if (!o.lk) delete o.lk;
          toast(
            o.lk
              ? "🔒 Locked: it can't be moved, changed or rubbed out until you unlock it"
              : "🔓 Unlocked",
          );
        } else if (a === "dup") {
          const c = JSON.parse(JSON.stringify(o));
          const d = snapOn ? 50 : 30 / s;
          if (c.a) {
            c.a = [c.a[0] + d, c.a[1] + d];
            c.b = [c.b[0] + d, c.b[1] + d];
          }
          if (c.p) c.p = c.p.map((pt) => [pt[0] + d, pt[1] + d]);
          if (c.x != null) {
            c.x += d;
            c.y += d;
          }
          doc.objs.push(c);
          sel = doc.objs.length - 1;
          toast("Copied. Drag it where you want it.");
        } else if (a === "front") {
          doc.objs.splice(sel, 1);
          doc.objs.push(o);
          sel = doc.objs.length - 1;
        } else if (a === "fine") {
          undo.pop();
          fineOpen();
          return;
        } else if (a === "size") {
          undo.pop();
          if (opKind(o)) opBar(o, true, true);
          else showLenBar(o, true);
          return;
        } else if (a === "fill") {
          undo.pop();
          if (o.t === "img") {
            toast("Photos can't be filled");
            return;
          }
          if (
            npIsWall(o) ||
            npBoxy(o) ||
            o.t === "rect" ||
            o.t === "circle" ||
            o.t === "stroke" ||
            o.t === "text" ||
            o.t === "room"
          )
            colourPop("fill", o);
          else toast("Lines can't be filled. Draw a box or shape to colour an area.");
          return;
        }
        draw();
      }),
  );

  /* ===== fine-tune panel for the selected item: nudge, turn by degrees, exact length/size ===== */
  const fb = q(".np-finebox");
  /* the Properties box (James, Nov 2026: "it should open to the left side but also be able to be moved about and
     minimised"): on the left to start with; drag its top bar to put it anywhere on the drawing (it stays there while
     the drawing is open); – folds it to its title bar, ▢ opens it again */
  let fbPos = null,
    fbSmall = false;
  function fbPlace() {
    fb.style.left = (fbPos ? fbPos[0] : 8) + "px";
    fb.style.top = (fbPos ? fbPos[1] : 8) + "px";
    fb.classList.toggle("nf-small", fbSmall);
    const m = fb.querySelector(".nfmin");
    m.textContent = fbSmall ? "▢" : "–";
    m.setAttribute("aria-label", fbSmall ? "Open it out" : "Make it small");
  }
  fb.querySelector(".nfmin").onclick = () => {
    fbSmall = !fbSmall;
    fbPlace();
  };
  {
    const h = fb.querySelector(".nfhead");
    h.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      try {
        h.setPointerCapture(e.pointerId);
      } catch (err) {}
      const st = stage.getBoundingClientRect(),
        r = fb.getBoundingClientRect();
      const dx = e.clientX - r.left,
        dy = e.clientY - r.top;
      const mv = (ev) => {
        fbPos = [
          Math.max(0, Math.min(st.width - Math.min(r.width, st.width), ev.clientX - st.left - dx)),
          Math.max(0, Math.min(st.height - 48, ev.clientY - st.top - dy)),
        ];
        fbPlace();
      };
      const up = () => {
        h.removeEventListener("pointermove", mv);
        h.removeEventListener("pointerup", up);
        h.removeEventListener("pointercancel", up);
      };
      h.addEventListener("pointermove", mv);
      h.addEventListener("pointerup", up);
      h.addEventListener("pointercancel", up);
    });
  }
  /* copy and paste: what's copied stays until something else is copied, so it can go onto another page */
  function npCopy(list) {
    if (!list.length) return;
    npClipboard.items = JSON.parse(JSON.stringify(list.filter(Boolean)));
    npClipboard.page = pg;
    q(".np-paste").hidden = false;
    toast(
      list.length +
        (list.length === 1 ? " thing" : " things") +
        " copied – open any page and tap 📋 Paste",
    );
  }
  q(".np-paste").onclick = () => {
    const items = npClipboard.items;
    if (!items || !items.length) return;
    snap();
    /* on the same page, a little down and to the right so it doesn't sit on the original */
    const d = npClipboard.page === pg ? (doc.scale ? toUnits(200) : 40) : 0;
    const ng = items.some((o) => o.gid) ? "g" + Date.now().toString(36) : null;
    msel.clear();
    sel = null;
    items.forEach((o) => {
      const c = JSON.parse(JSON.stringify(o));
      if (d) moveObj(c, d, d);
      delete c.lk;
      if (c.gid) c.gid = ng;
      doc.objs.push(c);
      if (items.length > 1) msel.add(doc.objs.length - 1);
      else sel = doc.objs.length - 1;
    });
    setTool("move");
    dirty = true;
    draw();
    toast(
      "Pasted " +
        items.length +
        (items.length === 1 ? " thing" : " things") +
        (d ? "" : " in the same place as on the page it came from"),
    );
  };
  q(".np-paste").hidden = !(npClipboard.items && npClipboard.items.length);
  /* Move by…: type how far across and up, or nudge with arrows; tick to make a copy instead */
  function moveByDlg(list) {
    list = list.filter(Boolean);
    if (!list.length) return;
    if (list.some((o) => o.lk)) {
      toast("Unlock it first (🔓)");
      return;
    }
    const d = document.createElement("div");
    d.className = "dimask";
    ov.appendChild(d);
    const mm = !!doc.scale;
    d.innerHTML = `<form class="dimbox np-mvbox"><b>✥ Move ${list.length > 1 ? list.length + " things" : "it"} by…</b>
      <div class="grid2"><label>Across (${mm ? "mm" : "units"}, minus is left)<input class="mv-x" type="number" inputmode="decimal" step="any" value="0"></label><label>Up (${mm ? "mm" : "units"}, minus is down)<input class="mv-y" type="number" inputmode="decimal" step="any" value="0"></label></div>
      <label class="inl"><input type="checkbox" class="mv-copy"> Make a copy there (leave this one where it is)</label>
      <div class="flabel" style="margin-top:6px">Or nudge it</div>
      <div class="mv-pad"><button type="button" class="btn" data-d="l" aria-label="Nudge left">◀</button><button type="button" class="btn" data-d="u" aria-label="Nudge up">▲</button><button type="button" class="btn" data-d="d" aria-label="Nudge down">▼</button><button type="button" class="btn" data-d="r" aria-label="Nudge right">▶</button>
        <label>by<select class="mv-step">${(mm ? [1, 5, 10, 50, 100, 1000] : [1, 5, 10]).map((v) => `<option value="${v}"${v === 10 ? " selected" : ""}>${v}${mm ? " mm" : ""}</option>`).join("")}</select></label></div>
      <div class="dimbtns"><button type="button" class="btn mv-x2">Done</button><button type="submit" class="btn primary">Move</button></div></form>`;
    const U = (v) => (mm ? toUnits(v) : v / s);
    const go = (dx, dy, copy) => {
      snap();
      const sel0 = [];
      list.forEach((o) => {
        let t = o;
        if (copy) {
          t = JSON.parse(JSON.stringify(o));
          delete t.lk;
          doc.objs.push(t);
          sel0.push(doc.objs.length - 1);
        }
        moveObj(t, U(dx), -U(dy));
        if (npIsWall(t)) {
          weldWall(t);
          orientCavity(t);
        }
      });
      dirty = true;
      draw();
    };
    d.querySelectorAll(".mv-pad [data-d]").forEach(
      (b) =>
        (b.onclick = () => {
          const st = +d.querySelector(".mv-step").value || 10;
          const v = { l: [-st, 0], r: [st, 0], u: [0, st], d: [0, -st] }[b.dataset.d];
          go(v[0], v[1], false);
        }),
    );
    d.querySelector(".mv-x2").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const dx = parseFloat(d.querySelector(".mv-x").value) || 0,
        dy = parseFloat(d.querySelector(".mv-y").value) || 0;
      if (!dx && !dy) {
        d.remove();
        return;
      }
      const copy = d.querySelector(".mv-copy").checked;
      go(dx, dy, copy);
      d.remove();
      toast(
        (copy ? "Copied " : "Moved ") +
          [
            dx ? Math.abs(dx) + (mm ? " mm " : " ") + (dx > 0 ? "right" : "left") : "",
            dy ? Math.abs(dy) + (mm ? " mm " : " ") + (dy > 0 ? "up" : "down") : "",
          ]
            .filter(Boolean)
            .join(" and "),
      );
    };
    setTimeout(() => d.querySelector(".mv-x").select(), 50);
  }
  function moveObj(o, dx, dy) {
    if (o.v) o.v = [o.v[0] + dx, o.v[1] + dy];
    if (o.lead && o.lead.p && !o.__keepTip) o.lead.p = [o.lead.p[0] + dx, o.lead.p[1] + dy];
    if (o.t === "img" || o.t === "text") {
      o.x += dx;
      o.y += dy;
    } else if (o.p) {
      o.p = o.p.map((pt) => [pt[0] + dx, pt[1] + dy]);
    } else if (o.a) {
      o.a = [o.a[0] + dx, o.a[1] + dy];
      o.b = [o.b[0] + dx, o.b[1] + dy];
    }
  }

  /* 🗂 layers: show / hide / lock groups of things, move things between layers, see another floor underneath */
  q(".np-layers") &&
    (q(".np-layers").onclick = () => {
      const d = document.createElement("div");
      d.className = "dimask";
      ov.appendChild(d);
      const render = () => {
        doc.layers = doc.layers || {};
        const cnt = {};
        doc.pages.forEach((p2, pi) =>
          (pi === pg ? doc.objs : p2.objs).forEach((o) => {
            const k = npLayerOf(o);
            cnt[k] = (cnt[k] || 0) + 1;
          }),
        );
        const so = sel != null ? doc.objs[sel] : null;
        const picked = msel.size
          ? [...msel].map((j) => doc.objs[j]).filter(Boolean)
          : so
            ? [so]
            : [];
        d.innerHTML = `<div class="dimbox lybox"><b>🗂 Layers</b><div class="who">Hide a layer to work on the rest; lock it so you can't move it by accident. Hidden layers are left off the PDF.</div>
        <div class="lylist">${
          NP_LAYERS.filter(
            ([k]) => cnt[k] || (doc.layers[k] && (doc.layers[k].hide || doc.layers[k].lock)),
          )
            .map(([k, l]) => {
              const L = doc.layers[k] || {};
              return `<div class="lyrow"><span>${l} <span class="who">${cnt[k] || 0}</span></span><button type="button" class="pillbtn lyh" data-k="${k}" aria-pressed="${!L.hide}">${L.hide ? "🚫 Hidden" : "👁 Showing"}</button><button type="button" class="pillbtn lyl" data-k="${k}" aria-pressed="${!!L.lock}">${L.lock ? "🔒 Locked" : "🔓 Free"}</button></div>`;
            })
            .join("") || '<div class="who">Nothing drawn yet.</div>'
        }</div>
        ${picked.length ? `<label>Move ${picked.length === 1 ? "the selected item" : picked.length + " picked items"} to layer<select class="lymv"><option value="">Choose…</option>${NP_LAYERS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>` : ""}
        <div class="flabel" style="margin-top:6px">🏢 Floors</div><div class="who">Use pages for floors (rename them Ground floor, First floor… from the ⋯ on the page tab). Show another floor faintly underneath to line walls and stairs up. It isn't printed.</div>
        <label>Show underneath this page<select class="lygh"><option value="">Nothing</option>${doc.pages.map((p2, i) => (i === pg ? "" : `<option value="${i}" ${doc.pages[pg].ghost === i ? "selected" : ""}>${esc(p2.name || "Page " + (i + 1))}</option>`)).join("")}</select></label>
        <div class="dimbtns"><button type="button" class="btn lyall">Show & unlock all</button><button type="button" class="btn primary lyx">Done</button></div></div>`;
        d.querySelector(".lyx").onclick = () => {
          d.remove();
          draw();
        };
        d.querySelector(".lyall").onclick = () => {
          doc.layers = {};
          dirty = true;
          render();
          draw();
        };
        d.querySelectorAll(".lyh").forEach(
          (b) =>
            (b.onclick = () => {
              const k = b.dataset.k;
              const L = (doc.layers[k] = doc.layers[k] || {});
              L.hide = !L.hide;
              if (L.hide) {
                sel = null;
                msel.clear();
              }
              dirty = true;
              render();
              draw();
            }),
        );
        d.querySelectorAll(".lyl").forEach(
          (b) =>
            (b.onclick = () => {
              const k = b.dataset.k;
              const L = (doc.layers[k] = doc.layers[k] || {});
              L.lock = !L.lock;
              if (L.lock) {
                sel = null;
                msel.clear();
              }
              dirty = true;
              render();
              draw();
            }),
        );
        const mv = d.querySelector(".lymv");
        if (mv)
          mv.onchange = () => {
            if (!mv.value) return;
            snap();
            picked.forEach((o) => (o.ly = mv.value));
            dirty = true;
            toast("Moved to " + NP_LAYERS.find((x) => x[0] === mv.value)[1]);
            render();
            draw();
          };
        d.querySelector(".lygh").onchange = (e) => {
          const v = e.target.value;
          if (v === "") delete doc.pages[pg].ghost;
          else doc.pages[pg].ghost = +v;
          dirty = true;
          draw();
        };
      };
      render();
    });
  /* rooms: tap the corners, get the floor area and perimeter; 🧮 quantities for the whole drawing */
  function roomDlg(o, isNew) {
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<form class="dimbox"><b>⬠ Room</b><label>Name<input class="rmn" maxlength="40" value="${esc(o.name || "")}" placeholder="e.g. Kitchen, Bed 1"></label><label>Ceiling height (mm)<input class="rmh" type="number" inputmode="numeric" value="${o.ht || doc.wallH || 2400}"></label>
      <label class="inl"><input type="checkbox" class="rmp" ${o.showP !== false ? "checked" : ""}> Show perimeter on the drawing</label><div class="dimbtns">${isNew ? "" : `<button type="button" class="btn rmdel" style="color:#c2410c">Delete</button>`}<button type="submit" class="btn primary">${isNew ? "Add room" : "Save"}</button></div></form>`;
    ov.appendChild(d);
    setTimeout(() => d.querySelector(".rmn").focus(), 30);
    const rd = d.querySelector(".rmdel");
    if (rd)
      rd.onclick = () => {
        d.remove();
        snap();
        const i = doc.objs.indexOf(o);
        if (i >= 0) doc.objs.splice(i, 1);
        sel = null;
        dirty = true;
        draw();
      };
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      if (!isNew) snap();
      o.name = d.querySelector(".rmn").value.trim() || "Room";
      const h = +d.querySelector(".rmh").value;
      if (h > 0) o.ht = h;
      if (d.querySelector(".rmp").checked) delete o.showP;
      else o.showP = false;
      d.remove();
      dirty = true;
      draw();
    };
  }
  let paveMat = (() => {
      try {
        return localStorage.getItem("np.pave") || "slabs";
      } catch (e) {
        return "slabs";
      }
    })(),
    paveW = 900,
    paveSide = 1,
    lastStripEnd = null;
  function finishPave() {
    const isStrip = tool === "pstrip";
    if (chain.length < (isStrip ? 2 : 3)) {
      toast(isStrip ? "Tap at least two points along the building" : "Tap at least three corners");
      return;
    }
    let poly = chain.slice();
    if (isStrip) {
      if (!doc.scale) {
        toast("Set a scale in 📐 Paper first so the path is the right width");
        return;
      }
      poly = npStripPoly(chain, toUnits(paveW), paveSide);
      lastStripEnd = chain[chain.length - 1].slice();
    }
    snap();
    const o = {
      t: "room",
      pave: paveMat,
      p: poly,
      c: "#444444",
      w: 1.4,
      size: sized() ? Math.max(16, Math.round(Math.min(40, 22 / s))) : Math.round(26 / s),
      ly: "land",
    };
    doc.objs.unshift(o);
    const A = doc.scale ? npPolyArea(poly) / (NP_U / doc.scale) ** 2 / 1e6 : 0;
    chain = isStrip && lastStripEnd ? [lastStripEnd.slice()] : [];
    chainUI();
    dirty = true;
    draw();
    toast(
      (NP_PAVE[paveMat] || [""])[0] +
        (A ? " · " + A.toFixed(1) + " m²" : "") +
        (isStrip
          ? ". Keep tapping to carry on from the end of it, or tap ↺ Start somewhere else"
          : ""),
    );
  }
  /* rooms that name themselves (James, Nov 2026): the spaces the walls close off become rooms with their area; the
     first new one asks its name. quiet: after a wall run, say nothing if there's nothing new */
  function findRooms(quiet) {
    if (!doc.scale) {
      if (!quiet) toast("Set a scale in 📐 Paper first, so the rooms get their real areas");
      return 0;
    }
    const walls = doc.objs
      .filter((o) => npIsWall(o) && o.st !== "demo" && !(doc.layers && lyHid(o)))
      .map((o) => ({ a: o.a, b: o.b, T: npWallT(o, o.w || 6) }));
    const found = npFindRooms(walls, toUnits(1000) ** 2);
    const have = doc.objs.filter((o) => o.t === "room" && !o.pave && o.p && o.p.length > 2);
    const add = found
      .map((Q) => {
        /* squared up where it is nearly square, unless that changes its size */
        const R = npsRectilinear(Q, 8);
        return R && Math.abs(npPolyArea(R) - npPolyArea(Q)) < npPolyArea(Q) * 0.1 ? R : Q;
      })
      .filter((Q) => npPolyArea(Q) >= toUnits(1000) ** 2 * 0.5)
      /* already marked: a room over the same space, about the same size (a room split by a new wall isn't) */
      .filter(
        (Q) =>
          !have.some((r) => {
            const A = npPolyArea(Q),
              B = npPolyArea(r.p);
            return npInPoly(npPolyCentroid(Q), r.p) && B > A * 0.75 && B < A * 1.33;
          }),
      );
    if (!add.length) {
      if (!quiet)
        toast(
          found.length
            ? "Those rooms are already marked"
            : "No closed rooms found – the walls need to meet all the way round",
        );
      return 0;
    }
    snap();
    const n0 = have.length;
    const made = add.map((Q, i) => ({
      t: "room",
      p: Q.map((q) => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]),
      c: "#1e3a8a",
      w: 2,
      size: sized() ? Math.max(16, Math.round(Math.min(44, 24 / s))) : Math.round(28 / s),
      name: "Room " + (n0 + i + 1),
    }));
    made.forEach((o) => doc.objs.unshift(o));
    dirty = true;
    draw();
    toast(
      made.length === 1
        ? "Found a room – give it a name"
        : `Found ${made.length} rooms – name this one, then tap the others with Select to name them`,
    );
    roomDlg(made[0], false);
    return made.length;
  }
  function finishRoom() {
    if (chain.length < 3) return;
    snap();
    const o = {
      t: "room",
      p: chain.slice(),
      c: "#1e3a8a",
      w: 2,
      size: sized() ? Math.max(16, Math.round(Math.min(44, 24 / s))) : Math.round(28 / s),
      name: "Room " + (doc.objs.filter((x) => x.t === "room").length + 1),
    };
    doc.objs.unshift(o);
    chain = [];
    chainUI();
    dirty = true;
    draw();
    if (!doc.scale) toast("Set a scale in 📐 Paper to see the area");
    roomDlg(o, true);
  }
  const QTY_WALL = {
    wall: "Solid wall (100 block)",
    dline: "Wall (double line)",
    cavity: "Cavity wall (block / cavity / insulation / block)",
    stud: "Stud wall",
    tstud: "Timber stud wall",
  };
  function qtyCalc(H) {
    const keepSc = NP_SCX;
    const mm = (u) => (doc.scale ? (u / NP_U) * doc.scale : 0);
    const lins = {},
      beams = [],
      rooms = [],
      walls = {},
      open = { door: 0, win: 0 },
      sym = {};
    let openArea = {};
    /* existing and proposed: once any wall is marked new, the materials are for the new walls only */
    const anyNewWall = doc.pages.some((pgx, pi) =>
      (pi === pg ? doc.objs : pgx.objs || []).some((o) => npIsWall(o) && o.st === "new"),
    );
    doc.pages.forEach((pgx, pi) => {
      const objs = pi === pg ? doc.objs : pgx.objs;
      objs.forEach((o) => {
        NP_SCX = pi === pg ? vpScaleFor(o) : 0;
        if (vpOf(o)) return;
        if (o.t === "shape" && o.k === "beam" && o.a && o.b) {
          const span = Math.round(mm(lenOf(o.a, o.b)) / 5) * 5,
            bear = ((+o.bearA || +o.bear || 150) + (+o.bearB || +o.bear || 150)) / 2;
          beams.push({
            mark: o.mark || "",
            sec: o.sec || "section to be confirmed",
            len: span + 2 * bear,
            kg: (secKg(o.sec || "") * (span + 2 * bear)) / 1000,
            pad: o.pad || "Concrete 440×215×100",
          });
        }
        if (o.t === "room" && o.pave && o.p && o.p.length > 2) {
          const A = npPolyArea(o.p.map((q) => [mm(q[0]), mm(q[1])])) / 1e6;
          const lab = (NP_PAVE[o.pave] || [o.pave])[0];
          sym["Paving: " + lab + " (m²)"] =
            Math.round(((sym["Paving: " + lab + " (m²)"] || 0) + A) * 10) / 10;
        } else if (o.t === "room" && o.p && o.p.length > 2) {
          const A = npPolyArea(o.p.map((q) => [mm(q[0]), mm(q[1])])) / 1e6,
            P = npPolyPerim(o.p.map((q) => [mm(q[0]), mm(q[1])])) / 1000,
            h = (o.ht || H) / 1000;
          rooms.push({
            n: o.name || "Room",
            pg: pgx.name || "Page " + (pi + 1),
            A,
            P,
            wall: P * h,
            vol: A * h,
          });
        } else if (o.t === "shape" && QTY_WALL[o.k] && o.st === "demo") {
          const L = mm(lenOf(o.a, o.b)) / 1000;
          sym["Walls to knock down (m)"] =
            Math.round(((sym["Walls to knock down (m)"] || 0) + L) * 100) / 100;
        } else if (o.t === "shape" && QTY_WALL[o.k] && anyNewWall && o.st !== "new") {
          /* existing: already there, nothing to build */
        } else if (o.t === "shape" && QTY_WALL[o.k]) {
          const L = mm(lenOf(o.a, o.b)) / 1000;
          if (o.lin)
            Object.values(o.lin).forEach((k) => {
              const D = NP_LIN[k];
              if (!D) return;
              lins[k] = lins[k] || { A: 0, L: 0 };
              lins[k].A += (L * H) / 1000;
              lins[k].L += L;
            });
          /* walls with a build-up are counted by build-up (and brick size), the rest by kind */
          const wk = WB[o.bu] ? "bu:" + o.bu + ":" + (o.brk || "metric") : o.k;
          walls[wk] = walls[wk] || { L: 0, n: 0, cc: o.cc || 400, sd: o.sd || 100 };
          walls[wk].L += L;
          walls[wk].n++;
        } else if (o.t === "shape") {
          const lab = libLabel(o.k).replace(/^[^A-Za-z0-9]+\s*/, "");
          sym[lab] = (sym[lab] || 0) + 1;
          if (NP_LINE.has(o.k) || o.k === "door") {
            const w = mm(lenOf(o.a, o.b)) / 1000;
            if (/door|bifold|opening/.test(o.k)) {
              openArea[o.k] = (openArea[o.k] || 0) + w * 2.1;
            } else if (o.k === "window") {
              openArea.window = (openArea.window || 0) + w * 1.05;
            }
          }
        }
      });
    });
    NP_SCX = keepSc;
    const opn = Object.values(openArea).reduce((a, b) => a + b, 0);
    return { rooms, walls, sym, opn, beams, lins };
  }
  q(".np-qty") &&
    (q(".np-qty").onclick = () => {
      if (!doc.scale) {
        toast("Set a scale in 📐 Paper first, so it can work out real sizes");
        return;
      }
      let H = doc.wallH || 2400;
      const d = document.createElement("div");
      d.className = "dimask";
      ov.appendChild(d);
      const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2),
        up = (v) => Math.ceil(v);
      const render = () => {
        const r = qtyCalc(H);
        const wl = Object.entries(r.walls);
        const rows = [];
        const totA = r.rooms.reduce((a, x) => a + x.A, 0);
        let mat = [];
        let gross = 0;
        wl.forEach(([k, w]) => {
          const area = (w.L * H) / 1000;
          gross += area;
        });
        const net = Math.max(0, gross - r.opn);
        const share = (k) => {
          const w = r.walls[k];
          const area = (w.L * H) / 1000;
          return gross ? Math.max(0, area - (r.opn * area) / gross) : 0;
        };
        wl.forEach(([k, w]) => {
          const a = share(k);
          const wm = /^bu:/.test(k)
            ? wbMaterials(k.split(":")[1], k.split(":")[2], a, up, f2)
            : null;
          if (wm) {
            mat.push(...wm);
            return;
          }
          if (k === "cavity") {
            mat.push(
              [
                `Blocks for cavity walls (2 leaves, 440×215, +5%)`,
                up(a * 2 * 10 * 1.05) + " blocks",
              ],
              [`Cavity insulation (100 mm)`, f2(a * 1.05) + " m²"],
              [`Wall ties (2.5 per m²)`, up(a * 2.5) + " ties"],
              [`Mortar (approx. 0.03 m³ per m² of block leaf)`, f2(a * 2 * 0.03) + " m³"],
            );
          } else if (k === "wall" || k === "dline") {
            mat.push(
              [
                `Blocks for ${QTY_WALL[k].toLowerCase()} (440×215, +5%)`,
                up(a * 10 * 1.05) + " blocks",
              ],
              [`Mortar (approx.)`, f2(a * 0.03) + " m³"],
            );
          } else {
            const cc = (w.cc || 400) / 1000;
            const studs = up(w.L / cc) + w.n * 2;
            const sheets = up(((a * 2) / 2.88) * 1.1);
            mat.push(
              [
                `Studs ${w.sd || 100}×50 @ ${w.cc || 400} c/c (${(H / 1000).toFixed(1)} m lengths, incl. ends)`,
                studs + " studs",
              ],
              [`Head & sole plates`, f2(w.L * 2 * 1.1) + " m"],
              [`Noggins (one row)`, f2(w.L * 1.1) + " m"],
              [`Plasterboard 2400×1200 (both sides, +10%)`, sheets + " sheets"],
              [`Insulation in stud walls`, f2(a * 1.05) + " m²"],
            );
          }
        });
        {
          const mw = wl
            .filter(([k]) => ["wall", "cavity", "dline"].includes(k))
            .reduce((a, [k, w]) => a + w.L, 0);
          if (mw > 0) {
            const fw = doc.fdnW || 600,
              fd = doc.fdnD || 225;
            mat.push([
              `Strip footing concrete (${f2(mw)} m of masonry wall × ${fw} wide × ${fd} deep, +10%)`,
              f2(((mw * fw * fd) / 1e6) * 1.1) + " m³",
            ]);
          }
          if (r.walls.cavity)
            mat.push([
              `Or facing bricks for the outer leaf instead of blocks (60 per m², +5%)`,
              up(share("cavity") * 60 * 1.05) + " bricks",
            ]);
          Object.entries(r.lins || {}).forEach(([k, v]) => {
            const [lab, bd, gap, sty] = NP_LIN[k];
            const a = v.A;
            if (bd) {
              const isWood = sty === "ply" || sty === "osb";
              mat.push([
                `${sty === "bat" ? lab.replace(/^Battens [^+]+\+ p/, "P") + " on battens" : lab} (${f2(a)} m², ${isWood ? "2440×1220" : "2400×1200"} sheets, +10%)`,
                up((a / (isWood ? 2.977 : 2.88)) * 1.1) + " sheets",
              ]);
            }
            if (sty === "dd")
              mat.push([
                `Dot & dab adhesive for ${f2(a)} m² (roughly one 25 kg bag per 3 m², check the bag)`,
                up(a / 3) + " bags",
              ]);
            if (sty === "bat" || sty === "batonly") {
              const m2 = (v.L / 0.4 + 1) * (H / 1000) + v.L * 2;
              mat.push([
                `${lab.match(/Battens [0-9×]+/)[0]} at 400 centres plus top and bottom (+10%)`,
                f2(m2 * 1.1) + " m",
              ]);
            }
          });
          r.beams.forEach((b) =>
            mat.push([
              `Steel beam ${b.mark ? b.mark + " " : ""}${b.sec}, ${b.len} mm long incl. bearings`,
              b.kg ? Math.round(b.kg) + " kg" : "size TBC",
            ]),
          );
          {
            const pads = r.beams.filter((b) => b.pad !== "None").length * 2;
            if (pads) mat.push(["Padstones (one each end)", pads + " no."]);
          }
        }
        d.innerHTML = `<div class="dimbox qtybox"><b>🧮 Quantities (all pages)</b><div class="who">Worked out from what's drawn at 1:${doc.scale}. They're estimates to check before ordering.</div>
        <label class="inl">Wall height <input type="number" class="qh" value="${H}" style="width:100px"> mm</label><label class="inl">Strip footing <input type="number" class="qfw" value="${doc.fdnW || 600}" style="width:80px"> wide × <input type="number" class="qfd" value="${doc.fdnD || 225}" style="width:80px"> deep (mm)</label>
        <div class="flabel">Rooms</div>${r.rooms.length ? `<div class="tablewrap"><table><thead><tr><th>Room</th><th class="num">Floor m²</th><th class="num">Perimeter m</th><th class="num">Wall m²</th><th class="num">Volume m³</th></tr></thead><tbody>${r.rooms.map((x) => `<tr><td>${esc(x.n)}${doc.pages.length > 1 ? ` <span class="who">${esc(x.pg)}</span>` : ""}</td><td class="num">${f2(x.A)}</td><td class="num">${f2(x.P)}</td><td class="num">${f2(x.wall)}</td><td class="num">${f2(x.vol)}</td></tr>`).join("")}<tr><td><b>Total</b></td><td class="num"><b>${f2(totA)}</b></td><td></td><td class="num"><b>${f2(r.rooms.reduce((a, x) => a + x.wall, 0))}</b></td><td class="num"><b>${f2(r.rooms.reduce((a, x) => a + x.vol, 0))}</b></td></tr></tbody></table></div>` : `<div class="who">No rooms yet. Use the ⬠ Room tool and tap the corners of each room.</div>`}
        <div class="flabel">Walls</div>${wl.length ? `<div class="tablewrap"><table><thead><tr><th>Wall type</th><th class="num">Length m</th><th class="num">Area m²</th></tr></thead><tbody>${wl.map(([k, w]) => `<tr><td>${esc(QTY_WALL[k] || wbName(k.split(":")[1], k.split(":")[2]))}</td><td class="num">${f2(w.L)}</td><td class="num">${f2((w.L * H) / 1000)}</td></tr>`).join("")}<tr><td>Less doors & windows (approx.)</td><td></td><td class="num">−${f2(r.opn)}</td></tr><tr><td><b>Net wall area</b></td><td></td><td class="num"><b>${f2(net)}</b></td></tr></tbody></table></div>` : `<div class="who">No walls drawn.</div>`}
        ${mat.length ? `<div class="flabel">Materials (estimate)</div><div class="tablewrap"><table><tbody>${mat.map(([a, b]) => `<tr><td>${esc(a)}</td><td class="num"><b>${esc(b)}</b></td></tr>`).join("")}</tbody></table></div>` : ""}
        ${
          Object.keys(r.sym).length
            ? `<div class="flabel">Symbols counted</div><div class="tablewrap"><table><tbody>${Object.entries(
                r.sym,
              )
                .sort((a, b) => a[0].localeCompare(b[0]))
                .map(([a, b]) => `<tr><td>${esc(a)}</td><td class="num">${b}</td></tr>`)
                .join("")}</tbody></table></div>`
            : ""
        }
        <div class="dimbtns"><button type="button" class="btn qcopy">📋 Copy as text</button>${mat.length && ownerMode() ? `<button type="button" class="btn qprice">💷 Price it and order</button><button type="button" class="btn qest">📝 Make a draft estimate</button>` : ""}<button type="button" class="btn primary qx">Close</button></div></div>`;
        d.querySelector(".qx").onclick = () => d.remove();
        const qe = d.querySelector(".qest");
        if (qe)
          qe.onclick = async () => {
            qe.disabled = true;
            const vc = sdSet().vatReg === false ? "NV" : sdSet().vc || "S20";
            const title =
              (q(".np-title") && q(".np-title").value.trim()) || doc.title || "the drawing";
            const lines = [{ h: 1, d: "Materials from " + title, vc }].concat(
              mat.map(([a, b]) => {
                const m = String(b).match(/^([\d,.]+)\s*(.*)$/);
                return m
                  ? {
                      d: a,
                      m: "q",
                      q: +m[1].replace(/,/g, ""),
                      u: m[2].slice(0, 12),
                      r: "",
                      vc,
                      k: "mat",
                    }
                  : { d: a + " – " + b, a: "", vc, k: "mat" };
              }),
            );
            try {
              const r = await sdSaveRec({
                type: "estimate",
                status: "draft",
                date: iso(new Date()),
                site: doc.site || opts.site || "",
                lines,
              });
              d.remove();
              toast(
                "Draft estimate " +
                  r.number +
                  " made with " +
                  mat.length +
                  " materials – price it in 💰 Estimates & invoices",
              );
            } catch (e) {
              qe.disabled = false;
              toast("Couldn't make the estimate. Check your connection.");
            }
          };
        const qp = d.querySelector(".qprice");
        if (qp)
          qp.onclick = () => {
            d.remove();
            poPriceSheet(
              mat.map(([a, b]) => ({ label: a, qty: b })),
              doc.site || "",
            );
          };
        d.querySelectorAll(".qfw,.qfd").forEach(
          (i) =>
            (i.onchange = () => {
              doc.fdnW = +d.querySelector(".qfw").value || 600;
              doc.fdnD = +d.querySelector(".qfd").value || 225;
              dirty = true;
              render();
            }),
        );
        const qh = d.querySelector(".qh");
        qh.onchange = () => {
          const v = +qh.value;
          if (v > 0) {
            H = v;
            doc.wallH = v;
            dirty = true;
            render();
          }
        };
        d.querySelector(".qcopy").onclick = () => {
          const t = [...d.querySelectorAll(".flabel, tr")]
            .map((e) =>
              e.tagName === "TR"
                ? [...e.children]
                    .map((c) => c.textContent.trim())
                    .filter(Boolean)
                    .join("\t")
                : "\n" + e.textContent.toUpperCase(),
            )
            .join("\n");
          try {
            navigator.clipboard.writeText(t).then(
              () => toast("Copied"),
              () => toast("Couldn't copy on this phone"),
            );
          } catch (e) {
            toast("Couldn't copy on this phone");
          }
        };
      };
      render();
    });

  /* ===== BUILD TOOLS (ideas from Tekla): steel beams, auto dimensions, numbering, schedules, grids, elevations, checks, templates ===== */
  /* every type's sizes (steel-parts.js), and the words older drawings used */
  const BEAM_SECS = npBeamSecs().concat([
    ["Box beam (2 × PFC, see engineer)", 0],
    ["Flitch beam (see engineer)", 0],
    ["Glulam (see engineer)", 0],
  ]);
  const BEAM_PADS = [
    "None",
    "Concrete 440×215×100",
    "Concrete 440×215×140",
    "Concrete 440×100×100",
    "Engineering brick (3 courses)",
    "Steel bearing plate",
    "To engineer's design",
  ];
  const secKg = (s) => (BEAM_SECS.find((x) => x[0] === s) || [0, 0])[1];
  const isOpening = (o) =>
    o && o.t === "shape" && (o.k === "window" || NP_OPENK.has(o.k)) && o.a && o.b;
  const isDoorK = (o) => o && o.t === "shape" && NP_OPENK.has(o.k) && o.k !== "opening";
  const isBeam = (o) => o && o.t === "shape" && o.k === "beam" && o.a && o.b;
  function openEnds(o) {
    if (NP_OPENK.has(o.k)) return [o.a, o.b];
    const x0 = Math.min(o.a[0], o.b[0]),
      y0 = Math.min(o.a[1], o.b[1]),
      w = Math.abs(o.b[0] - o.a[0]),
      h = Math.abs(o.b[1] - o.a[1]),
      c = [x0 + w / 2, y0 + h / 2],
      r = o.r || 0,
      L = Math.max(w, h) / 2,
      d = w >= h ? [Math.cos(r), Math.sin(r)] : [-Math.sin(r), Math.cos(r)];
    return [
      [c[0] - d[0] * L, c[1] - d[1] * L],
      [c[0] + d[0] * L, c[1] + d[1] * L],
    ];
  }
  const openW = (o) => Math.round(realMm(lenOf(...openEnds(o))));
  function wallOf(o, objs) {
    const [p1, p2] = openEnds(o);
    let best = null,
      bd = Infinity;
    (objs || doc.objs).forEach((x) => {
      if (!npIsWall(x)) return;
      const dx = x.b[0] - x.a[0],
        dy = x.b[1] - x.a[1],
        L = Math.hypot(dx, dy) || 1,
        u = [dx / L, dy / L],
        n = [-u[1], u[0]];
      const f = (P) => [
        (P[0] - x.a[0]) * u[0] + (P[1] - x.a[1]) * u[1],
        (P[0] - x.a[0]) * n[0] + (P[1] - x.a[1]) * n[1],
      ];
      const A = f(p1),
        B = f(p2),
        T = npWallT(x, x.w || 6);
      const off = Math.abs((A[1] + B[1]) / 2);
      if (off > T / 2 + Math.max(12, T * 0.6)) return;
      const mid = (A[0] + B[0]) / 2;
      if (mid < -2 || mid > L + 2) return;
      if (off < bd) {
        bd = off;
        best = { w: x, t1: Math.min(A[0], B[0]), t2: Math.max(A[0], B[0]), L, u, n, T };
      }
    });
    return best;
  }
  /* numbered tags (W1, D1, B1) drawn beside the item */
  function markTag(ctx, o) {
    let c,
      nrm = [0, -1],
      th = 0;
    if (o.a && o.b && (NP_OPENK.has(o.k) || o.k === "beam")) {
      c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
      const L = lenOf(o.a, o.b) || 1;
      nrm = [(o.b[1] - o.a[1]) / L, -(o.b[0] - o.a[0]) / L];
      if (nrm[1] > 0 || (Math.abs(nrm[1]) < 1e-6 && nrm[0] > 0)) nrm = [-nrm[0], -nrm[1]];
    } else {
      const b = baseBox(o);
      c = [b[0] + b[2] / 2, b[1] + b[3] / 2];
      const r = o.r || 0;
      nrm = [Math.sin(r), -Math.cos(r)];
      if (nrm[1] > 0) nrm = [-nrm[0], -nrm[1]];
      th = Math.min(b[2], b[3]) / 2;
    }
    if (o.k !== "beam") {
      try {
        const rw = wallOf(o);
        if (rw) {
          nrm = [-rw.u[1], rw.u[0]];
          th = rw.T / 2;
        }
      } catch (e) {}
    }
    const R = Math.max(7, dimSize() * 0.62),
      d = th + R * 2.2 + (o.k === "beam" ? R * 1.4 : 0),
      x = c[0] + nrm[0] * d,
      y = c[1] + nrm[1] * d;
    ctx.save();
    ctx.setLineDash([]);
    ctx.font = `700 ${R * 1.15}px system-ui,-apple-system,sans-serif`;
    const tw = Math.max(R * 1.6, ctx.measureText(o.mark).width + R * 0.9);
    const colr = o.k === "beam" ? "#b45309" : "#1d4ed8";
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = colr;
    ctx.lineWidth = Math.max(1, R * 0.12);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - tw / 2, y - R * 0.8, tw, R * 1.6, R * 0.8);
    else ctx.rect(x - tw / 2, y - R * 0.8, tw, R * 1.6);
    ctx.fill();
    ctx.stroke();
    npLbl(Object.assign(ctx, { fillStyle: colr }), o.mark, x, y + R * 0.04, R * 1.15);
    ctx.restore();
  }
  drawObj.__lin = (ctx, w) => {
    if (doc.layers && lyHid(w)) return;
    const L = lenOf(w.a, w.b);
    if (!L) return;
    const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L],
      n = [-u[1], u[0]],
      T = npWallT(w, w.w || 6);
    const U = (v) => (doc.scale ? toUnits(v) : v * 0.25);
    const tol = Math.max(3, T * 0.6);
    const linT = (x, side) => {
      const D = NP_LIN[(x.lin || {})[side]];
      return D ? U(D[2]) + Math.max(U(D[1]), D[1] ? 1.2 : 0) : 0;
    };
    /* at a corner, the lining stops at the other wall's face when that wall is on this side, or runs on to close the corner when it isn't */
    const endAdj = (pt, awayDir, sg) => {
      let cut = 0;
      for (const x of doc.objs) {
        if (x === w || !npIsWall(x)) continue;
        const Lx = lenOf(x.a, x.b) || 1,
          ux = [(x.b[0] - x.a[0]) / Lx, (x.b[1] - x.a[1]) / Lx];
        if (Math.abs(ux[0] * u[0] + ux[1] * u[1]) > 0.9) continue;
        let hit = null;
        if (lenOf(x.a, pt) < tol) hit = [ux[0], ux[1]];
        else if (lenOf(x.b, pt) < tol) hit = [-ux[0], -ux[1]];
        else {
          const d = [pt[0] - x.a[0], pt[1] - x.a[1]],
            tt = d[0] * ux[0] + d[1] * ux[1],
            off = Math.abs(d[0] * ux[1] - d[1] * ux[0]);
          if (tt > -tol && tt < Lx + tol && off < npWallT(x, x.w || 6) / 2 + tol) {
            const sideOfX =
              ((w.a[0] + w.b[0]) / 2 - x.a[0]) * -ux[1] + ((w.a[1] + w.b[1]) / 2 - x.a[1]) * ux[0];
            return { cut: npWallT(x, x.w || 6) / 2 + linT(x, sideOfX > 0 ? 1 : 2) };
          }
        }
        if (!hit) continue;
        const Tx = npWallT(x, x.w || 6);
        const onSide = (hit[0] * n[0] + hit[1] * n[1]) * sg > 0;
        const xn = [-ux[0], -ux[1]];
        const sideOfX =
          ((w.a[0] + w.b[0]) / 2 - x.a[0]) * -ux[1] + ((w.a[1] + w.b[1]) / 2 - x.a[1]) * ux[0];
        const xs = sideOfX > 0 ? 1 : 2;
        if (onSide) cut = Math.max(cut, Tx / 2 + linT(x, xs));
        else cut = Math.min(cut, -(Tx / 2 + linT(x, xs === 1 ? 2 : 1)));
      }
      return { cut };
    };
    const wL = L;
    [
      [1, 1],
      [2, -1],
    ].forEach(([k, sg]) => {
      const D = NP_LIN[w.lin[k]];
      if (!D) return;
      const [, bd, gap, sty] = D;
      const o0 = T / 2 + U(gap),
        o1 = o0 + Math.max(U(bd), bd ? 1.2 : 0);
      const ea = endAdj(w.a, [-u[0], -u[1]], sg),
        eb = endAdj(w.b, u, sg);
      const t0 = ea.cut,
        t1 = wL - eb.cut;
      if (t1 - t0 < 2) return;
      const P = (t, off) => [
        w.a[0] + u[0] * (t0 + t) + n[0] * off * sg,
        w.a[1] + u[1] * (t0 + t) + n[1] * off * sg,
      ];
      {
        const Lq = t1 - t0;
        Object.defineProperty(P, "L", { value: Lq });
      }
      const L = P.L;
      ctx.save();
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(0.6, (w.w || 2) * 0.35);
      ctx.strokeStyle = "#444";
      const quad = (t0, t1, a, b, fill) => {
        ctx.beginPath();
        const p1 = P(t0, a),
          p2 = P(t1, a),
          p3 = P(t1, b),
          p4 = P(t0, b);
        ctx.moveTo(...p1);
        ctx.lineTo(...p2);
        ctx.lineTo(...p3);
        ctx.lineTo(...p4);
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.stroke();
      };
      if (sty === "bat" || sty === "batonly") {
        const step = U(400),
          bw = U(38);
        for (let t = 0; t <= L - bw; t += step)
          quad(t, Math.min(L, t + bw), T / 2, T / 2 + U(gap), "#c8a06a");
        if (L % step > bw) quad(L - bw, L, T / 2, T / 2 + U(gap), "#c8a06a");
      }
      if (sty === "dd") {
        ctx.fillStyle = "#888";
        const r = Math.max(0.8, U(gap) * 0.35),
          step = Math.max(r * 6, U(300));
        for (let t = step / 2; t < L; t += step) {
          const c = P(t, T / 2 + U(gap) / 2);
          ctx.beginPath();
          ctx.arc(c[0], c[1], r, 0, 7);
          ctx.fill();
        }
      }
      if (bd) {
        const col =
          { pb: "#f3f1ec", dd: "#f3f1ec", bat: "#f3f1ec", ply: "#e8cc95", osb: "#d8b26e" }[sty] ||
          "#eee";
        quad(0, L, o0, o1, col);
        if (sty === "ply" || sty === "osb") {
          ctx.save();
          ctx.beginPath();
          const p1 = P(0, o0),
            p2 = P(L, o0),
            p3 = P(L, o1),
            p4 = P(0, o1);
          ctx.moveTo(...p1);
          ctx.lineTo(...p2);
          ctx.lineTo(...p3);
          ctx.lineTo(...p4);
          ctx.closePath();
          ctx.clip();
          ctx.lineWidth *= 0.6;
          ctx.strokeStyle = sty === "ply" ? "#9a7438" : "#8a6a30";
          const hgt = o1 - o0,
            step = Math.max(hgt * 1.6, 2);
          if (sty === "ply")
            for (let t = 0; t < L + hgt; t += step) {
              ctx.beginPath();
              ctx.moveTo(...P(t, o0));
              ctx.lineTo(...P(t - hgt, o1));
              ctx.stroke();
            }
          else {
            ctx.fillStyle = "#8a6a30";
            for (let t = step / 2; t < L; t += step / 1.3) {
              const c = P(t, o0 + hgt * (0.3 + 0.4 * ((t * 7) % 1)));
              ctx.beginPath();
              ctx.arc(c[0], c[1], Math.max(0.4, hgt * 0.12), 0, 7);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }
      ctx.restore();
    });
  };
  drawObj.__mark = (ctx, o) => {
    if (doc.layers && lyHid(o)) return;
    try {
      markTag(ctx, o);
    } catch (e) {}
  };
  function drawObjM(ctx, o) {
    const r = drawObj0(ctx, o);
    if (o && o.mark && o.t === "shape" && !(doc.layers && lyHid(o)))
      try {
        markTag(ctx, o);
      } catch (e) {}
    return r;
  }
  function numberAll(renum) {
    snap();
    const objs = doc.objs;
    const groups = {
      W: objs.filter((o) => isOpening(o) && o.k === "window"),
      D: objs.filter((o) => isDoorK(o)),
      B: objs.filter(isBeam),
    };
    let n = 0;
    Object.entries(groups).forEach(([P, list]) => {
      const used = new Set(renum ? [] : list.map((o) => o.mark).filter(Boolean));
      const cx = (o) => {
        const b = bbox(o);
        return [b[0] + b[2] / 2, b[1] + b[3] / 2];
      };
      const todo = list
        .filter((o) => renum || !o.mark)
        .sort((a, b) => {
          const A = cx(a),
            B = cx(b);
          return Math.abs(A[1] - B[1]) > 40 ? A[1] - B[1] : A[0] - B[0];
        });
      let k = 1;
      todo.forEach((o) => {
        while (used.has(P + k)) k++;
        o.mark = P + k;
        used.add(P + k);
        n++;
      });
    });
    dirty = true;
    draw();
    toast(n ? `Numbered ${n} item${n === 1 ? "" : "s"}` : "Everything already has a number");
  }
  /* dimension every wall: running dimensions to each door and window, then the overall length */
  function dimAllWalls(remove) {
    if (remove) {
      snap();
      const n0 = doc.objs.length;
      doc.objs.forEach((o) => {
        if (npIsWall(o) && o.dimg && o.dimAll) delete o.dimg;
      });
      setObjs(doc.objs.filter((d) => !(d.t === "dim" && d.allW)));
      dirty = true;
      draw();
      toast(n0 - doc.objs.length + " wall dimensions taken off");
      return;
    }
    if (!doc.scale) {
      toast("Set a scale in 📐 Paper first, so it knows the real sizes");
      return;
    }
    snap();
    const sz = dimSize();
    let made = 0,
      walls = 0;
    const WL = doc.objs.filter(npIsWall);
    let bx0 = 1e9,
      by0 = 1e9,
      bx1 = -1e9,
      by1 = -1e9;
    WL.forEach((w) =>
      [w.a, w.b].forEach((p) => {
        bx0 = Math.min(bx0, p[0]);
        by0 = Math.min(by0, p[1]);
        bx1 = Math.max(bx1, p[0]);
        by1 = Math.max(by1, p[1]);
      }),
    );
    const edge = (p) => {
      const t = toUnits(60);
      return (
        Math.abs(p[0] - bx0) < t ||
        Math.abs(p[0] - bx1) < t ||
        Math.abs(p[1] - by0) < t ||
        Math.abs(p[1] - by1) < t
      );
    };
    WL.forEach((w) => {
      if (hasDims(w)) return;
      const L = lenOf(w.a, w.b);
      if (realMm(L) < 200) return;
      const ext =
        edge(w.a) &&
        edge(w.b) &&
        (Math.abs(w.a[0] - w.b[0]) < toUnits(60) || Math.abs(w.a[1] - w.b[1]) < toUnits(60)) &&
        (Math.abs(w.a[0] - w.b[0]) < toUnits(60)
          ? Math.abs(w.a[0] - bx0) < toUnits(60) || Math.abs(w.a[0] - bx1) < toUnits(60)
          : Math.abs(w.a[1] - by0) < toUnits(60) || Math.abs(w.a[1] - by1) < toUnits(60));
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
      const P = (t) => [w.a[0] + u[0] * t, w.a[1] + u[1] * t];
      const ts = [0, L];
      doc.objs.forEach((o) => {
        if (!isOpening(o)) return;
        const r = wallOf(o);
        if (r && r.w === w) {
          ts.push(Math.max(0, r.t1), Math.min(L, r.t2));
        }
      });
      const T = [...new Set(ts.map((t) => Math.round(t * 100) / 100))]
        .sort((a, b) => a - b)
        .filter((t, i, a) => i === 0 || t - a[i - 1] > 0.5);
      w.dimg = w.dimg || "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      w.dimAll = 1;
      const base = -((w.th || npWallT(w, w.w || 6)) / 2 + sz * 1.8);
      if (!ext && T.length <= 2) {
        delete w.dimg;
        delete w.dimAll;
        return;
      }
      /* exterior walls: dimensions go outside the building; interior walls: along the wall, chain only */
      let sgn = 1;
      if (ext) {
        const n = dimN(w),
          mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2],
          c = [(bx0 + bx1) / 2, (by0 + by1) / 2];
        sgn = (mid[0] - c[0]) * n[0] + (mid[1] - c[1]) * n[1] > 0 ? -1 : 1;
      }
      const b2 = ext ? base * sgn : base - sz * 2.6;
      if (T.length > 2)
        for (let i = 0; i < T.length - 1; i++) {
          const d = mkDim(P(T[i]), P(T[i + 1]), b2, {
            size: Math.round(sz * 0.72),
            auto: undefined,
            s: String(Math.round(realMm(T[i + 1] - T[i]) / 5) * 5),
          });
          d.of = w.dimg;
          d.allW = 1;
          doc.objs.push(d);
          made++;
        }
      if (ext) {
        const d = mkDim(w.a.slice(), w.b.slice(), T.length > 2 ? b2 - sz * 2.4 * sgn : b2);
        d.of = w.dimg;
        d.allW = 1;
        doc.objs.push(d);
        made++;
      }
      walls++;
    });
    dirty = true;
    draw();
    toast(
      walls
        ? `Dimensioned ${walls} wall${walls === 1 ? "" : "s"} (${made} dimensions). Drag a dimension's round handle to move it to the other side.`
        : "No walls without dimensions on this page",
    );
  }
  /* steel beams */
  const beamRows = () =>
    doc.objs.filter(isBeam).map((o) => {
      const span = Math.round(realMm(lenOf(o.a, o.b)) / 5) * 5,
        bear = +o.bear || 150,
        bearA = +o.bearA || bear,
        bearB = +o.bearB || bear,
        len = span + bearA + bearB,
        kg = (secKg(o.sec || "") * len) / 1000;
      return {
        o,
        mark: o.mark || "",
        sec: o.sec || "",
        span,
        bear,
        bearA,
        bearB,
        len,
        kg,
        pad: o.pad || "Concrete 440×215×100",
      };
    });
  /* ===== a steel beam's sheet (beam-sheet.js does the working out): size and length, lifting, props, padstones,
     fire protection, the order for the supplier, building control ticks, and the beam's detail drawn on a new page ===== */
  function beamSheet(o) {
    const r = beamRows().find((x) => x.o === o);
    if (!r) return;
    const [bt] = o.bt ? [o.bt] : npBeamOf(o.sec || "");
    const dm = npbDims(o.sec, bt) || { d: 0, b: 0 };
    const ord = Object.assign(
      { grade: "S275", ends: "plain", finish: "primer", qty: 1, need: "", hiab: false },
      o.ord || {},
    );
    const bc = Object.assign({}, o.bc || {});
    const opt = (list, v) =>
      list
        .map(
          ([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`,
        )
        .join("");
    const d = document.createElement("div");
    d.className = "dimask bmsheet";
    d.innerHTML = `<form class="dimbox" role="dialog" aria-label="Steel beam sheet"><b>🔩 Steel beam ${esc(r.mark || "")}${r.sec ? " · " + esc(r.sec) : ""}</b>
      <div class="who">A guide to get the beam ordered, in and signed off. <b>The engineer's calcs and building control always win</b> – check every figure against them.</div>
      <section class="bm-sec"><b>📏 Size and length</b>
        <div class="bm-row"><label>Mark<input class="bm-mark" maxlength="8" value="${esc(o.mark || "")}" placeholder="e.g. B1"></label><label>Section (from the calcs)<select class="bm-sec-s"><option value="">Choose…</option>${BEAM_SECS.map(([x]) => `<option${x === o.sec ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label><label>Grade<select class="bm-grade">${opt(
          [
            ["S275", "S275"],
            ["S355", "S355"],
          ],
          ord.grade,
        )}</select></label><label>How many<input class="bm-qty" type="number" inputmode="numeric" min="1" value="${esc(ord.qty)}" style="width:80px"></label></div>
        <div class="bm-row"><label>Clear span (from the drawing)<input value="${r.span} mm" readonly></label><label>Bearing, start end (mm)<input class="bm-ba" type="number" inputmode="numeric" value="${r.bearA}"></label><label>Bearing, far end (mm)<input class="bm-bb" type="number" inputmode="numeric" value="${r.bearB}"></label></div>
        <div class="bm-fig bm-len"></div>
      </section>
      <section class="bm-sec"><b>🏋️ Lifting it</b><div class="bm-lift"></div></section>
      <section class="bm-sec"><b>🪜 Temporary works</b>
        <div class="bm-row"><label>Floor to ceiling (mm)<input class="bm-ht" type="number" inputmode="numeric" value="${esc(o.ht || 2400)}"></label><label>Holding the wall up with<select class="bm-tw">${opt(
          [
            ["strongboys", "Strongboys on props"],
            ["needles", "Needles through the wall, a prop each side"],
          ],
          o.tw || "strongboys",
        )}</select></label></div>
        <div class="bm-props"></div>
      </section>
      <section class="bm-sec"><b>🧱 Padstones</b>
        <div class="bm-row"><label>Padstones<select class="bm-pad">${BEAM_PADS.map((p) => `<option${p === r.pad ? " selected" : ""}>${esc(p)}</option>`).join("")}</select></label></div>
        <div class="bm-padinfo"></div>
      </section>
      <section class="bm-sec"><b>🔥 Fire protection</b>
        <div class="bm-row"><label>As specified<select class="bm-fire">${opt(
          [
            ["", "Not chosen yet"],
            ["board", "2 layers of 12.5 mm fire board"],
            ["paint", "Intumescent paint"],
            ["none", "None needed"],
          ],
          o.fire || "",
        )}</select></label></div>
        <div class="bm-fireinfo who"></div>
      </section>
      <section class="bm-sec"><b>📦 Order from the steel supplier</b>
        <div class="bm-row"><label>Ends<select class="bm-ends">${opt(NPB_ENDS, ord.ends)}</select></label><label>Finish<select class="bm-fin">${opt(NPB_FINISH, ord.finish)}</select></label><label>Needed by<input class="bm-need" type="date" value="${esc(ord.need || "")}"></label><label class="inl"><input type="checkbox" class="bm-hiab"${ord.hiab ? " checked" : ""}> Hiab / crane offload</label></div>
        <div class="bm-order"></div>
        <div class="bm-row"><button type="button" class="btn bm-copy">📋 Copy the order</button><a class="btn bm-mail" href="#" target="_blank" rel="noopener">✉️ Email the order</a></div>
      </section>
      <section class="bm-sec"><b>✅ Building control and site</b><div class="bm-stage who"></div><div class="bm-ticks">${NPB_TICKS.map(([k, l]) => `<label><input type="checkbox" class="bm-tick" data-k="${k}"${bc[k] ? " checked" : ""}> ${esc(l)}<small>${bc[k] ? esc(new Date(bc[k]).toLocaleDateString("en-GB")) : ""}</small></label>`).join("")}</div></section>
      <div class="dimbtns"><button type="button" class="btn bm-detail">📐 Draw the beam detail</button><button type="button" class="btn bm-x">Cancel</button><button type="submit" class="btn primary">Save</button></div></form>`;
    ov.appendChild(d);
    const q2 = (c) => d.querySelector(c);
    /* everything on the sheet worked out again from what's typed */
    const read = () => {
      const sec = q2(".bm-sec-s").value || o.sec || "";
      const [bt2] = npBeamOf(sec);
      const bA = Math.max(0, +q2(".bm-ba").value || 0),
        bB = Math.max(0, +q2(".bm-bb").value || 0);
      const len = r.span + bA + bB,
        kgm = secKg(sec),
        qty = Math.max(1, +q2(".bm-qty").value || 1);
      return {
        sec,
        bt: bt2 || bt,
        bA,
        bB,
        len,
        kgm,
        kg: (kgm * len) / 1000,
        qty,
        dm: npbDims(sec, bt2 || bt) || dm,
      };
    };
    const show = () => {
      const x = read();
      q2(".bm-len").innerHTML =
        `<span>Cut length <b>${x.len} mm</b></span><span>${x.kgm ? x.kgm + " kg a metre" : "weight: pick a steel size"}</span><span>${x.kg ? "<b>about " + Math.round(x.kg) + " kg</b> each" : ""}</span>${x.dm.d ? `<span>${x.dm.d} deep · ${x.dm.b} flange</span>` : ""}`;
      const L = npbLift(x.kg);
      q2(".bm-lift").innerHTML =
        `<div class="${L.kit ? "bm-warn" : ""}">${L.kit ? "🏗️ " : L.people ? "👷 " : ""}${esc(L.note)}</div><div class="who">Rule of thumb from the manual handling guidance – plan the lift for the real route and the people you have.</div>`;
      const P = npbProps(
        r.span,
        (x.bA + x.bB) / 2,
        +q2(".bm-ht").value || 2400,
        q2(".bm-tw").value,
      );
      q2(".bm-props").innerHTML =
        `<div>${P.n} ${P.kind === "needles" ? "needles" : "strongboys"} at about 900 mm apart, <b>${P.props} props (${esc(P.size)})</b>, spreaders / timber lintels at the top, on a solid base.</div><div class="who">Check the engineer's temporary works notes. Props in before any brickwork comes out.</div>`;
      const pm = String(q2(".bm-pad").value).match(/(\d+)\s*×\s*(\d+)/);
      const warns = [];
      if (pm && x.dm.b && x.dm.b > +pm[1])
        warns.push(`the beam's flange (${x.dm.b}) is wider than the padstone (${pm[1]})`);
      if (pm && Math.max(x.bA, x.bB) > +pm[2])
        warns.push(
          `the bearing (${Math.max(x.bA, x.bB)}) is longer than the padstone is deep (${pm[2]})`,
        );
      if (Math.min(x.bA, x.bB) < 100)
        warns.push("a bearing under 100 mm is short – check the calcs");
      q2(".bm-padinfo").innerHTML =
        (warns.length
          ? `<div class="bm-warn">⚠ ${esc(warns.join("; "))}.</div>`
          : `<div>✓ Padstone wide enough for the flange, bearing within it.</div>`) +
        `<div class="who">One each end, bedded in mortar and left to cure before the beam goes on. Size and type as the calcs.</div>`;
      q2(".bm-fireinfo").textContent = npbFire(
        x.dm.d || 200,
        x.dm.b || 100,
        x.len,
        q2(".bm-fire").value,
      ).text;
      const ordNow = {
        grade: q2(".bm-grade").value,
        ends: q2(".bm-ends").value,
        finish: q2(".bm-fin").value,
        qty: x.qty,
        need: q2(".bm-need").value,
        hiab: q2(".bm-hiab").checked,
      };
      const txt = npbOrderText(
        [
          {
            o: { ord: ordNow },
            mark: q2(".bm-mark").value.trim(),
            sec: x.sec,
            len: x.len,
            span: r.span,
            bearA: x.bA,
            bearB: x.bB,
            kg: x.kg * x.qty,
          },
        ],
        { site: doc.site || opts.site || "", who: coData().name || "" },
      );
      q2(".bm-order").textContent = txt;
      q2(".bm-mail").href =
        "mailto:?subject=" +
        encodeURIComponent("Steel order" + (doc.site ? " – " + doc.site : "")) +
        "&body=" +
        encodeURIComponent(txt);
      const bcNow = {};
      d.querySelectorAll(".bm-tick").forEach((c) => {
        if (c.checked) bcNow[c.dataset.k] = bc[c.dataset.k] || Date.now();
      });
      q2(".bm-stage").textContent = "Where it's got to: " + npbStage(bcNow);
      return { x, ordNow, bcNow };
    };
    d.querySelectorAll("input,select").forEach((el) => el.addEventListener("input", show));
    d.querySelectorAll("select,input[type=checkbox],input[type=date]").forEach((el) =>
      el.addEventListener("change", show),
    );
    d.querySelectorAll(".bm-tick").forEach((c) =>
      c.addEventListener("change", () => {
        if (c.checked && !bc[c.dataset.k]) bc[c.dataset.k] = Date.now();
        if (!c.checked) delete bc[c.dataset.k];
        c.parentElement.querySelector("small").textContent = bc[c.dataset.k]
          ? new Date(bc[c.dataset.k]).toLocaleDateString("en-GB")
          : "";
        show();
      }),
    );
    show();
    q2(".bm-copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(q2(".bm-order").textContent);
        toast("Order copied");
      } catch (e) {
        toast("Couldn't copy here");
      }
    };
    const save = () => {
      const { x, ordNow, bcNow } = show();
      snap();
      o.mark = q2(".bm-mark").value.trim() || o.mark;
      if (!o.mark) delete o.mark;
      if (x.sec && x.sec !== o.sec) {
        o.sec = x.sec;
        [o.bt, o.bz] = npBeamOf(x.sec);
        if (!o.bt) delete o.bt;
      }
      o.bearA = x.bA;
      o.bearB = x.bB;
      o.ht = +q2(".bm-ht").value || 2400;
      o.tw = q2(".bm-tw").value;
      o.pad = q2(".bm-pad").value;
      o.fire = q2(".bm-fire").value;
      if (!o.fire) delete o.fire;
      o.ord = ordNow;
      o.bc = bcNow;
      dirty = true;
      draw();
    };
    q2(".bm-x").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      save();
      d.remove();
      toast("Beam saved");
    };
    q2(".bm-detail").onclick = () => {
      save();
      d.remove();
      beamDetail(o);
    };
  }
  /* 📦 one order for all the beams on the page */
  function beamOrder(rows) {
    const txt = npbOrderText(
      rows.map((r) => Object.assign({}, r, { kg: r.kg * ((r.o.ord && r.o.ord.qty) || 1) })),
      { site: doc.site || opts.site || "", who: coData().name || "" },
    );
    const d = document.createElement("div");
    d.className = "dimask bmsheet";
    d.innerHTML = `<div class="dimbox"><b>📦 Steel order – ${rows.length} beam${rows.length === 1 ? "" : "s"}</b><div class="who">Grade, ends, finish and delivery come from each beam's sheet. Check it against the calcs before it goes.</div><div class="bm-order"></div><div class="dimbtns"><button type="button" class="btn bm-copy">📋 Copy</button><a class="btn bm-mail" href="#" target="_blank" rel="noopener">✉️ Email</a><button type="button" class="btn primary bm-x">Close</button></div></div>`;
    ov.appendChild(d);
    d.querySelector(".bm-order").textContent = txt;
    d.querySelector(".bm-mail").href =
      "mailto:?subject=" +
      encodeURIComponent("Steel order" + (doc.site ? " – " + doc.site : "")) +
      "&body=" +
      encodeURIComponent(txt);
    d.querySelector(".bm-copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(txt);
        toast("Order copied");
      } catch (e) {
        toast("Couldn't copy here");
      }
    };
    d.querySelector(".bm-x").onclick = () => d.remove();
  }
  /* 📐 the beam's detail on a new page: the wall either side, the opening, the beam with its bearings, the padstones,
     and the sizes – drawn to fit the page, not to scale (the figures are written on) */
  function beamDetail(o) {
    const r = beamRows().find((x) => x.o === o);
    if (!r) return;
    const [bt] = o.bt ? [o.bt] : npBeamOf(o.sec || "");
    const dm = npbDims(o.sec, bt) || { d: 200, b: 100 };
    doc.pages[pg].objs = doc.objs;
    const W = doc.w,
      H = doc.h;
    const k = (W * 0.62) / Math.max(1000, r.len + 1200);
    const x0 = W * 0.16,
      yb = H * 0.37;
    const pier = 600 * k;
    const dpt = Math.max(dm.d * k, H * 0.035),
      padH = Math.max(100 * k, H * 0.02);
    const xa = x0 + pier,
      xb = xa + r.span * k;
    const col = "#111111",
      lw = pwFor(4),
      fs = Math.max(14, Math.round(H * 0.018));
    const objs = [];
    const box = (ax, ay, bx, by, extra) =>
      objs.push(Object.assign({ t: "rect", a: [ax, ay], b: [bx, by], c: col, w: lw }, extra || {}));
    const txt = (x, y, s2, size) =>
      objs.push({ t: "text", x, y, s: s2, c: "#222222", size: size || fs, ly: "notes" });
    /* the wall either side, the opening */
    box(x0, yb - H * 0.05, xa, yb + H * 0.1, { fill: "#d9c3a5", fa: 0.6 });
    box(xb, yb - H * 0.05, xb + pier, yb + H * 0.1, { fill: "#d9c3a5", fa: 0.6 });
    /* the padstones and the beam on them */
    box(xa - r.bearA * k - 40 * k, yb, xa, yb + padH, { fill: "#9ca3af", fa: 0.7 });
    box(xb, yb, xb + r.bearB * k + 40 * k, yb + padH, { fill: "#9ca3af", fa: 0.7 });
    box(xa - r.bearA * k, yb - dpt, xb + r.bearB * k, yb, { fill: "#6b7280", fa: 0.55 });
    /* the sizes */
    const dim = (ax, bx, y, s2) =>
      objs.push({ t: "dim", a: [ax, y], b: [bx, y], s: s2, c: "#e11d2a", w: pwFor(2), size: fs });
    dim(xa, xb, yb + H * 0.07, "Clear span " + r.span + " mm");
    dim(xa - r.bearA * k, xa, yb - dpt - H * 0.05, r.bearA + " bearing");
    dim(xb, xb + r.bearB * k, yb - dpt - H * 0.05, r.bearB + " bearing");
    dim(xa - r.bearA * k, xb + r.bearB * k, yb - dpt - H * 0.11, "Cut length " + r.len + " mm");
    txt(
      x0,
      H * 0.08,
      `${o.mark || "Beam"} – ${o.sec || "section to confirm"}${o.ord && o.ord.grade ? ", " + o.ord.grade : ""}`,
      Math.round(fs * 1.5),
    );
    txt(x0, H * 0.08 + fs * 2.2, `Padstones: ${r.pad}, one each end, bedded in mortar.`);
    txt(x0, H * 0.08 + fs * 3.6, npbFire(dm.d, dm.b, r.len, o.fire || "").text + ".");
    /* the bearing on its padstone and a cut through the beam, drawn in full (section-steel.js) */
    const [bt2, bz2] = o.bt ? [o.bt, o.bz] : npBeamOf(o.sec || "");
    if (["UB", "UC", "RSJ", "PFC", "2PFC"].includes(bt2) && bz2) {
      const st = { t: "shape", c: col, w: lw, bt: bt2, bz: bz2, lab: 1, ly: "elev" };
      const bh = H * 0.23,
        y2 = H * 0.54;
      objs.push(
        Object.assign({}, st, {
          k: "secbear",
          a: [W * 0.05, y2],
          b: [W * 0.05 + bh * 1.47, y2 + bh],
          pad: o.pad || "Concrete 440×215×100",
          br: r.bearA,
        }),
        Object.assign({}, st, {
          k: "secsteel",
          a: [W * 0.62, y2],
          b: [W * 0.62 + bh * 0.58, y2 + bh],
          sv: "plate",
        }),
      );
    }
    txt(
      x0,
      H * 0.5,
      "Not to scale. Check all sizes against the engineer's calculations before ordering or building.",
      Math.round(fs * 0.85),
    );
    objs.forEach((ob) => (ob.ly = ob.ly || "elev"));
    doc.pages.push({ name: (o.mark || "Beam") + " detail", type: "Steel beam detail", objs });
    dirty = true;
    goPage(doc.pages.length - 1);
    toast("Beam detail drawn on a new page");
  }
  /* ===== 🪜 the stair builder (stair-builder.js does the working out): pick the type and use, the floor-to-floor
     height and width, the steps, materials and balustrade; Part K checks as you go; Save puts it on the plan (the
     plan symbol sized to its footprint); 📐 draws the side view on a new page; the order to copy or email ===== */
  function stairBuilder(o0) {
    const c = Object.assign(
      {
        type: "straight",
        use: "private",
        ftf: (o0 && o0.rise) || 2600,
        width: 860,
        open: 1,
        tread: "pine",
        risers: "closed",
        bal: "spindles",
        rail: "pine",
        glassFix: "channel",
        head: "",
        dia: 1600,
        turn: 360,
        n: "",
        going: "",
      },
      (o0 && o0.sb) || {},
    );
    if (o0 && !o0.sb)
      c.type =
        o0.k === "stairsl"
          ? "quarter"
          : o0.k === "stairsu"
            ? "half"
            : o0.k === "spiral"
              ? "spiral"
              : "straight";
    const opt = (list, v) =>
      list
        .map(
          ([k, l]) =>
            `<option value="${esc(k)}"${String(k) === String(v) ? " selected" : ""}>${esc(l)}</option>`,
        )
        .join("");
    const d = document.createElement("div");
    d.className = "dimask sbuild";
    d.innerHTML = `<form class="dimbox" role="dialog" aria-label="Stair builder"><b>🪜 Stair builder</b>
      <div class="who">Design it step by step – it checks it against Approved Document K as you go. A guide: the stair maker (and the engineer for steel) confirm the design.</div>
      <section class="sb-sec"><b>1 · What kind of stair</b><div class="sb-types">${NPSB_TYPES.map(([k, l, i]) => `<button type="button" class="sb-type" data-k="${k}" aria-pressed="${k === c.type}"><span aria-hidden="true">${i}</span>${esc(l)}</button>`).join("")}</div>
        <div class="sb-row"><label>Used as<select class="sb-use">${opt(
          Object.entries(NPSB_USE).map(([k, v]) => [k, v.name]),
          c.use,
        )}</select></label></div></section>
      <section class="sb-sec"><b>2 · Sizes</b><div class="sb-row"><label>Floor to floor (mm)<input class="sb-ftf" type="number" inputmode="numeric" value="${esc(c.ftf)}"></label><label>Width (mm)<input class="sb-w" type="number" inputmode="numeric" value="${esc(c.width)}"></label><label>Sides open (no wall)<select class="sb-open">${opt(
        [
          [0, "None – walls both sides"],
          [1, "One side"],
          [2, "Both sides"],
        ],
        c.open,
      )}</select></label><label>Headroom you have (mm)<input class="sb-head" type="number" inputmode="numeric" value="${esc(c.head)}" placeholder="measure it"></label></div>
        <div class="sb-row sb-spiral"><label>Diameter (mm)<select class="sb-dia">${opt(
          [1200, 1400, 1600, 1800, 2000, 2200].map((v) => [v, v + " mm"]),
          c.dia,
        )}</select></label><label>Turns round<select class="sb-turn">${opt(
          [
            [180, "Half turn (180°)"],
            [270, "Three-quarters (270°)"],
            [360, "Full turn (360°)"],
            [450, "1¼ turns (450°)"],
          ],
          c.turn,
        )}</select></label></div></section>
      <section class="sb-sec"><b>3 · Steps</b><div class="sb-row"><label>Risers<span class="sb-nrow"><button type="button" class="btn sb-n" data-d="-1" aria-label="One fewer">−</button><b class="sb-nv"></b><button type="button" class="btn sb-n" data-d="1" aria-label="One more">+</button><button type="button" class="btn sb-best">Best</button></span></label><label class="sb-goingl">Going (mm, blank = best)<input class="sb-going" type="number" inputmode="numeric" value="${esc(c.going)}"></label></div><div class="sb-fig"></div></section>
      <section class="sb-sec"><b>4 · Materials</b><div class="sb-row"><label>Treads<select class="sb-tread">${opt(NPSB_TREADS, c.tread)}</select></label><label class="sb-risl">Risers<select class="sb-ris">${opt(
        [
          ["closed", "Closed"],
          ["open", "Open"],
        ],
        c.risers,
      )}</select></label></div></section>
      <section class="sb-sec"><b>5 · Balustrade and handrail</b><div class="sb-row"><label>Balustrade<select class="sb-bal">${opt(NPSB_BAL, c.bal)}</select></label><label class="sb-gfl">Glass fixed by<select class="sb-gfix">${opt(NPSB_GLASSFIX, c.glassFix)}</select></label><label>Handrail<select class="sb-rail">${opt(NPSB_RAIL, c.rail)}</select></label></div><div class="sb-gnote who"></div></section>
      <section class="sb-sec"><b>✅ Checks (Approved Document K)</b><div class="sb-checks"></div></section>
      <section class="sb-sec"><b>🧾 What it needs</b><div class="sb-q"></div></section>
      <section class="sb-sec"><b>🪚 Cutting list</b><div class="sb-cut"></div><div class="sb-row"><button type="button" class="btn primary sb-3d">🧊 See it in 3D</button><button type="button" class="btn sb-cutpage">🪚 Put the cutting list on the drawing</button><button type="button" class="btn sb-cutcopy">📋 Copy the cutting list</button></div></section>
      <section class="sb-sec"><b>📦 Order for the joiner / fabricator</b><div class="sb-order"></div><div class="sb-row"><button type="button" class="btn sb-copy">📋 Copy</button><a class="btn sb-mail" href="#" target="_blank" rel="noopener">✉️ Email</a></div></section>
      <div class="dimbtns"><button type="button" class="btn sb-side">📐 Draw the side view</button><button type="button" class="btn sb-x">Cancel</button><button type="submit" class="btn primary">${o0 ? "Save" : "Put it on the plan"}</button></div></form>`;
    ov.appendChild(d);
    const q2 = (x) => d.querySelector(x);
    let k;
    const read = () => {
      c.use = q2(".sb-use").value;
      c.ftf = Math.max(300, +q2(".sb-ftf").value || 2600);
      c.width = Math.max(400, +q2(".sb-w").value || 860);
      c.open = +q2(".sb-open").value;
      c.head = q2(".sb-head").value;
      c.dia = +q2(".sb-dia").value;
      c.turn = +q2(".sb-turn").value;
      c.going = q2(".sb-going").value;
      c.tread = q2(".sb-tread").value;
      c.risers = q2(".sb-ris").value;
      c.bal = q2(".sb-bal").value;
      c.glassFix = q2(".sb-gfix").value;
      c.rail = q2(".sb-rail").value;
    };
    const show = () => {
      read();
      k = npsbCalc(c);
      const steel = k.steel,
        sp = k.spiral;
      q2(".sb-spiral").hidden = !sp;
      q2(".sb-goingl").hidden = sp;
      q2(".sb-risl").hidden = steel || sp;
      q2(".sb-gfl").hidden = c.bal !== "glass";
      q2(".sb-nv").textContent = k.n + (c.n ? "" : " (best)");
      q2(".sb-fig").innerHTML =
        `<span><b>${k.n}</b> risers of <b>${Math.round(k.rise)} mm</b></span>${sp ? "" : `<span>going <b>${Math.round(k.going)} mm</b></span><span><b>${Math.round(k.pitch)}°</b></span><span>2R+G ${Math.round(k.two)}</span>`}<span>takes up about <b>${Math.round(k.foot[0])} × ${Math.round(k.foot[1])} mm</b></span>`;
      q2(".sb-checks").innerHTML = k.ck
        .map(
          (x) =>
            `<div class="sb-ck ${x.ok === false ? "sb-bad" : x.ok ? "sb-ok" : ""}">${x.ok === false ? "⚠" : x.ok ? "✓" : "•"} ${esc(x.t)}</div>`,
        )
        .join("");
      q2(".sb-q").innerHTML = k.q
        .map(([a, b]) => `<div class="drow"><span>${esc(a)}</span><b>${esc(String(b))}</b></div>`)
        .join("");
      q2(".sb-gnote").textContent = k.glassNote;
      q2(".sb-cut").innerHTML =
        `<div class="tablewrap"><table class="sb-tbl"><thead><tr><th>Part</th><th class="num">No.</th><th>Size (mm)</th><th>Note</th></tr></thead><tbody>${npsbCutList(
          k,
        )
          .map(
            ([a, n, z, nt]) =>
              `<tr><td>${esc(a)}</td><td class="num">${esc(String(n))}</td><td>${esc(z)}</td><td class="who">${esc(nt || "")}</td></tr>`,
          )
          .join("")}</tbody></table></div>`;
      const txt = npsbOrderText(k, { site: doc.site || opts.site || "", who: coData().name || "" });
      q2(".sb-order").textContent = txt;
      q2(".sb-mail").href =
        "mailto:?subject=" +
        encodeURIComponent("Stair" + (doc.site ? " – " + doc.site : "")) +
        "&body=" +
        encodeURIComponent(txt);
    };
    d.querySelectorAll(".sb-type").forEach(
      (b) =>
        (b.onclick = () => {
          c.type = b.dataset.k;
          d.querySelectorAll(".sb-type").forEach((x) =>
            x.setAttribute("aria-pressed", String(x === b)),
          );
          if (c.type === "ext" || c.type === "extDog") {
            q2(".sb-tread").value = "grating";
            q2(".sb-rail").value = "steel";
            q2(".sb-bal").value = "metal";
            if (q2(".sb-use").value === "private") q2(".sb-use").value = "utility";
          }
          show();
        }),
    );
    d.querySelectorAll(".sb-n").forEach(
      (b) =>
        (b.onclick = () => {
          c.n = Math.max(2, (k ? k.n : 13) + +b.dataset.d);
          show();
        }),
    );
    q2(".sb-best").onclick = () => {
      c.n = "";
      q2(".sb-going").value = "";
      show();
    };
    d.querySelectorAll("input,select").forEach((el) => el.addEventListener("input", show));
    d.querySelectorAll("select").forEach((el) => el.addEventListener("change", show));
    show();
    q2(".sb-copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(q2(".sb-order").textContent);
        toast("Copied");
      } catch (e) {
        toast("Couldn't copy here");
      }
    };
    q2(".sb-x").onclick = () => d.remove();
    q2(".sb-3d").onclick = () => {
      show();
      stair3d(k);
    };
    q2(".sb-cutcopy").onclick = async () => {
      show();
      const t = npsbCutList(k)
        .map(([a, n, z, nt]) => `${a}: ${n}${z ? " × " + z : ""}${nt ? " (" + nt + ")" : ""}`)
        .join("\n");
      try {
        await navigator.clipboard.writeText("Stair cutting list\n\n" + t);
        toast("Cutting list copied");
      } catch (e) {
        toast("Couldn't copy here");
      }
    };
    q2(".sb-cutpage").onclick = () => {
      const o = save();
      d.remove();
      stairCutPage(o);
    };
    /* onto the plan: the stair symbol for the type, sized to its footprint */
    const save = () => {
      show();
      const kind = k.spiral
        ? "spiral"
        : ["quarter", "quarterW"].includes(c.type)
          ? "stairsl"
          : ["half", "halfW", "extDog"].includes(c.type)
            ? "stairsu"
            : "stairs";
      snap();
      let o = o0;
      if (!o) {
        const r = stage.getBoundingClientRect();
        const m = toPage(r.left + r.width / 2, r.top + r.height / 2);
        o = {
          t: "shape",
          k: kind,
          a: m.slice(),
          b: [m[0] + 40, m[1] + 40],
          c: "#111111",
          w: pwFor(3),
        };
        doc.objs.push(o);
      }
      o.k = kind;
      o.n = k.n;
      o.rise = c.ftf;
      o.sb = JSON.parse(JSON.stringify(c));
      if (doc.scale) {
        const cx = (o.a[0] + o.b[0]) / 2,
          cy = (o.a[1] + o.b[1]) / 2,
          W = toUnits(c.width);
        let w, h;
        if (kind === "stairs") {
          w = toUnits(k.foot[0]);
          h = toUnits(k.foot[1]);
        } else if (kind === "stairsl") {
          const mn = W / 0.38;
          h = mn;
          w = Math.max(mn, toUnits(k.run) + 2 * W - mn);
        } else if (kind === "stairsu") {
          w = W / 0.48;
          h = toUnits(k.run) / 2 + W;
          if (W > 0.3 * h) h = W / 0.3;
        } else w = h = toUnits(c.dia);
        o.a = [cx - w / 2, cy - h / 2];
        o.b = [cx + w / 2, cy + h / 2];
        delete o.r;
      }
      sel = doc.objs.indexOf(o);
      dirty = true;
      draw();
      return o;
    };
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      save();
      d.remove();
      toast(
        doc.scale
          ? "Stair on the plan, sized to its footprint"
          : "Stair on the plan – set a scale in 📐 Paper to size it",
      );
    };
    q2(".sb-side").onclick = () => {
      const o = save();
      d.remove();
      stairSide(o);
    };
  }
  /* 🧊 the stair in 3D: turn it with the slider or the arrows */
  function stair3d(k) {
    const M = nps3Model(k);
    const d = document.createElement("div");
    d.className = "dimask sbuild s3d";
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Stair in 3D"><b>🧊 The stair in 3D</b><div class="who">Turn it round. An illustration: the stair maker sets out the real one.</div><canvas class="s3d-cv" width="1000" height="680"></canvas><div class="sb-row"><button type="button" class="btn s3d-l" aria-label="Turn left">⟲</button><input type="range" class="s3d-yaw" min="0" max="360" value="35" aria-label="Turn it round" style="flex:1"><button type="button" class="btn s3d-r" aria-label="Turn right">⟳</button></div><div class="dimbtns"><button type="button" class="btn s3d-save">⬇ Save the picture</button><button type="button" class="btn primary s3d-x">Close</button></div></div>`;
    ov.appendChild(d);
    const cv = d.querySelector(".s3d-cv"),
      yw = d.querySelector(".s3d-yaw");
    const paint = () => nps3Draw(cv, M, (+yw.value * Math.PI) / 180);
    yw.oninput = paint;
    d.querySelector(".s3d-l").onclick = () => {
      yw.value = (+yw.value + 345) % 360;
      paint();
    };
    d.querySelector(".s3d-r").onclick = () => {
      yw.value = (+yw.value + 15) % 360;
      paint();
    };
    d.querySelector(".s3d-x").onclick = () => d.remove();
    d.querySelector(".s3d-save").onclick = () =>
      cv.toBlob(async (b) => {
        try {
          if (S.dl) await S.dl.save({ filename: "Stair 3D.png", data: b });
          else toast("Downloads only work when the page is opened in claude.ai");
        } catch (e) {
          toast("Couldn't save the picture");
        }
      }, "image/png");
    paint();
  }
  /* 🪚 the cutting list on a new page, as a table */
  function stairCutPage(o) {
    const k = npsbCalc(o.sb || {});
    const rows = [["Part", "No.", "Size (mm)", "Note"]].concat(
      npsbCutList(k).map(([a, n, z, nt]) => [a, String(n), z, nt || ""]),
    );
    doc.pages[pg].objs = doc.objs;
    const fs2 = Math.max(13, Math.round(doc.h * 0.016));
    const objs = [
      {
        t: "text",
        x: doc.w * 0.08,
        y: doc.h * 0.08,
        s: "Stair cutting list",
        c: "#111111",
        size: Math.round(fs2 * 1.5),
        ly: "notes",
      },
    ];
    const T2 = (NPSB_TYPES.find((t) => t[0] === k.c.type) || [])[1] || "Stair";
    objs.push({
      t: "text",
      x: doc.w * 0.08,
      y: doc.h * 0.08 + fs2 * 2.2,
      s: `${T2} – ${k.n} risers of ${Math.round(k.rise)}${k.spiral ? "" : ", going " + Math.round(k.going)}, width ${k.c.width}. Check against the stair maker's setting out.`,
      c: "#333333",
      size: fs2,
      ly: "notes",
    });
    const cols = [0.08, 0.36, 0.43, 0.66];
    rows.forEach((r, i) =>
      r.forEach((v, j) =>
        objs.push({
          t: "text",
          x: doc.w * cols[j],
          y: doc.h * 0.16 + i * fs2 * 1.6,
          s: String(v).slice(0, j === 3 ? 60 : 40),
          c: i ? "#111111" : "#7c2d12",
          size: i ? fs2 : Math.round(fs2 * 1.05),
          wt: i ? undefined : 800,
          ly: "notes",
        }),
      ),
    );
    objs.forEach((ob) => Object.keys(ob).forEach((x) => ob[x] === undefined && delete ob[x]));
    doc.pages.push({ name: "Stair cutting list", type: "Staircase design", objs });
    dirty = true;
    goPage(doc.pages.length - 1);
    toast("Cutting list put on a new page");
  }
  /* 📐 the stair's side view on a new page, unfolded into one run: the steps, both floors, the pitch line, handrail
     and headroom lines, the balustrade, and the sizes – drawn to fit, not to scale (the figures are written on) */
  function stairSide(o) {
    const k = npsbCalc(o.sb || {});
    const c = k.c;
    doc.pages[pg].objs = doc.objs;
    const Wp = doc.w,
      Hp = doc.h;
    const going = k.spiral
      ? (Math.PI * c.dia * 0.6 * (c.turn / 360)) / Math.max(1, k.treads)
      : k.going;
    const runAll = k.treads * going + (k.landing ? c.width : 0);
    const sc = Math.min((Wp * 0.62) / (runAll + 600), (Hp * 0.5) / (c.ftf + 2200));
    const x0 = Wp * 0.16,
      y0 = Hp * 0.8;
    const col = "#111111",
      lw = pwFor(4),
      thin = pwFor(1.5),
      fs = Math.max(14, Math.round(Hp * 0.018));
    const objs = [];
    const L = (a, b, extra) =>
      objs.push(Object.assign({ t: "line", a, b, c: col, w: lw }, extra || {}));
    const T = (x, y, s2, size) =>
      objs.push({ t: "text", x, y, s: s2, c: "#222222", size: size || fs, ly: "notes" });
    const P = (xm, ym) => [x0 + xm * sc, y0 - ym * sc];
    /* the floors */
    L(P(-500, 0), P(0, 0));
    L(P(runAll, c.ftf), P(runAll + 500, c.ftf));
    /* the steps (a landing halfway for L / U types) */
    let x = 0,
      y = 0;
    const half = k.landing ? Math.ceil(k.n / 2) : -1;
    const nosings = [];
    for (let i = 1; i <= k.n; i++) {
      L(P(x, y), P(x, y + k.rise));
      y += k.rise;
      nosings.push([x, y]);
      if (i < k.n) {
        const g = i === half ? c.width : going;
        L(P(x, y), P(x + g, y));
        x += g;
      }
    }
    /* the pitch line, the handrail above it and the headroom line */
    const a0 = [0, k.rise],
      a1 = nosings[nosings.length - 1];
    L(P(...a0), P(...a1), { c: "#2563eb", w: thin, ls: "dash" });
    L(P(a0[0], a0[1] + 900), P(a1[0], a1[1] + 900), { c: "#7c2d12", w: lw });
    L(P(a0[0], a0[1] + 2000), P(a1[0], a1[1] + 2000), { c: "#16a34a", w: thin, ls: "dash" });
    T(...P(a1[0] * 0.55, a1[1] * 0.55 + 2050), "2000 headroom", Math.round(fs * 0.8));
    T(...P(a1[0] * 0.55, a1[1] * 0.55 + 950), "Handrail 900–1000", Math.round(fs * 0.8));
    /* the balustrade between the treads and the handrail */
    if (c.bal === "glass") {
      const panels = Math.max(1, Math.ceil(Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) / 1000));
      for (let p2 = 0; p2 < panels; p2++) {
        const f0 = p2 / panels + 0.01,
          f1 = (p2 + 1) / panels - 0.01;
        const s0 = [a0[0] + (a1[0] - a0[0]) * f0, a0[1] + (a1[1] - a0[1]) * f0 + 50],
          s1 = [a0[0] + (a1[0] - a0[0]) * f1, a0[1] + (a1[1] - a0[1]) * f1 + 50];
        const t0 = [s0[0], s0[1] + 800],
          t1 = [s1[0], s1[1] + 800];
        [
          [s0, s1],
          [s1, t1],
          [t1, t0],
          [t0, s0],
        ].forEach(([u, v]) => L(P(...u), P(...v), { c: "#0ea5e9", w: thin }));
      }
    } else if (c.bal === "spindles" || c.bal === "metal") {
      nosings.forEach(([nx, ny], i) => {
        if (i === nosings.length - 1) return;
        [0.25, 0.75].forEach((f) => {
          const sx = nx + going * f,
            top = a0[1] + ((sx - a0[0]) / Math.max(1, a1[0] - a0[0])) * (a1[1] - a0[1]) + 900;
          L(P(sx, ny), P(sx, top), { w: thin });
        });
      });
    } else if (c.bal === "cable") {
      for (let h = 150; h < 900; h += 100)
        L(P(a0[0], a0[1] + h), P(a1[0], a1[1] + h), { w: thin, c: "#64748b" });
    }
    if (k.steel) L(P(-100, 0), P(a1[0] + 100, c.ftf), { w: lw * 2.2, c: "#374151" });
    else if (!k.spiral) {
      /* the outer string: 275 deep, its top 50 above the nosings */
      const sl = (a1[1] - a0[1]) / Math.max(1, a1[0] - a0[0]),
        dropS = 275 / Math.cos(Math.atan(sl));
      const at = (xx, up) => [xx, a0[1] + (xx - a0[0]) * sl + up];
      L(P(...at(-150, 50)), P(...at(a1[0] + 150, 50)), { c: "#92400e", w: thin });
      L(P(...at(-150, 50 - dropS)), P(...at(a1[0] + 150, 50 - dropS)), { c: "#92400e", w: thin });
      T(...P(...at(a1[0] * 0.3, 50 - dropS - 120)), "String 275 × 32", Math.round(fs * 0.8));
      /* the newels: at the bottom, at the top, and at a landing */
      const newel = (xx, yBot, yTop) =>
        objs.push({
          t: "rect",
          a: P(xx, yTop),
          b: P(xx + 90, yBot),
          c: col,
          w: lw,
          fill: "#c19a6b",
          fa: 0.9,
        });
      newel(-120, 0, a0[1] + 900 + 150);
      newel(a1[0] - 30, c.ftf - 300, a1[1] + 900 + 150);
      if (k.landing) {
        const lx = nosings[Math.ceil(k.n / 2) - 1];
        if (lx) newel(lx[0] + c.width - 90, 0, lx[1] + 900 + 150);
      }
      T(...P(-120, a0[1] + 900 + 250), "Newel", Math.round(fs * 0.8));
    }
    /* the sizes */
    objs.push({
      t: "dim",
      a: P(-350, 0),
      b: P(-350, c.ftf),
      s: "Floor to floor " + c.ftf,
      c: "#e11d2a",
      w: pwFor(2),
      size: fs,
    });
    objs.push({
      t: "dim",
      a: P(0, -250),
      b: P(runAll, -250),
      s: (k.spiral ? "Unfolded " : "Going ") + Math.round(runAll) + " mm",
      c: "#e11d2a",
      w: pwFor(2),
      size: fs,
    });
    const T2 = (NPSB_TYPES.find((t) => t[0] === c.type) || [])[1] || "Stair";
    T(
      x0,
      Hp * 0.08,
      `${T2} – ${k.n} risers of ${Math.round(k.rise)}${k.spiral ? "" : `, going ${Math.round(k.going)}, ${Math.round(k.pitch)}°`}`,
      Math.round(fs * 1.4),
    );
    T(
      x0,
      Hp * 0.08 + fs * 2,
      `Treads: ${(NPSB_TREADS.find((t) => t[0] === c.tread) || [])[1]}. Balustrade: ${(NPSB_BAL.find((t) => t[0] === c.bal) || [])[1]}. Handrail: ${(NPSB_RAIL.find((t) => t[0] === c.rail) || [])[1]}.`,
    );
    T(
      x0,
      Hp * 0.08 + fs * 3.4,
      k.ck.filter((x2) => x2.ok === false).length
        ? "⚠ " +
            k.ck
              .filter((x2) => x2.ok === false)
              .map((x2) => x2.t)
              .join("; ")
        : "✓ Within Approved Document K for the use picked (check with building control).",
    );
    T(
      x0,
      Hp * 0.93,
      (k.landing || k.spiral ? "Shown unfolded into one run. " : "") +
        "Not to scale – sizes written on. The stair maker confirms the design.",
      Math.round(fs * 0.8),
    );
    objs.forEach((ob) => (ob.ly = ob.ly || "elev"));
    doc.pages.push({ name: "Stair side view", type: "Stair side view / section", objs });
    dirty = true;
    goPage(doc.pages.length - 1);
    toast("Stair side view drawn on a new page");
  }
  /* door & window survey items for this job, to check sizes against */
  const jobClient = () => {
    const s = doc.site || opts.site;
    return s && ownerMode() ? siteClient(s) : null;
  };
  const surveyItems = () => {
    try {
      const c = jobClient();
      return c ? DWS.itemsFor(c.id) : [];
    } catch (e) {
      return [];
    }
  };
  function schedDlg(tab) {
    const d = document.createElement("div");
    d.className = "dimask";
    ov.appendChild(d);
    let t = tab || "dw";
    const render = () => {
      const ops = doc.objs.filter(isOpening),
        bms = beamRows(),
        sv = surveyItems();
      const svOf = (m) => sv.find((x) => x.ref === m);
      const dw = ops
        .map((o) => {
          const w = openW(o),
            r = wallOf(o),
            s = o.mark && svOf(o.mark),
            sz = s ? DWS.sizeOf(s) : null;
          return {
            o,
            mark: o.mark || "–",
            what: o.k === "window" ? "Window" : libLabel(o.k).replace(/^[^A-Za-z]+/, ""),
            w,
            wall: r ? Math.round(realMm(r.T)) : 0,
            sv: sz ? sz.W : null,
          };
        })
        .sort((a, b) => a.mark.localeCompare(b.mark, undefined, { numeric: true }));
      d.innerHTML = `<div class="dimbox qtybox" style="max-width:720px"><b>📋 Schedules</b><div class="seg" style="margin:8px 0"><button type="button" data-t="dw" aria-pressed="${t === "dw"}">🪟 Doors &amp; windows (${ops.length})</button><button type="button" data-t="bm" aria-pressed="${t === "bm"}">🔩 Steel beams (${bms.length})</button></div>
       ${
         t === "dw"
           ? ops.length
             ? `<div class="who">Widths are as drawn at 1:${doc.scale || "?"}${sv.length ? ". The survey column is the frame width from this client's door &amp; window survey." : ""}</div><div class="tablewrap"><table><thead><tr><th>No.</th><th>Item</th><th class="num">Drawn width</th><th class="num">Wall</th>${sv.length ? '<th class="num">Survey</th>' : ""}</tr></thead><tbody>${dw.map((r) => `<tr><td><b>${esc(r.mark)}</b></td><td>${esc(r.what)}</td><td class="num">${r.w}</td><td class="num">${r.wall || "–"}</td>${sv.length ? `<td class="num">${r.sv == null ? "–" : r.sv + (Math.abs(r.sv - r.w) > 25 ? ' <span style="color:#c2410c">⚠</span>' : " ✓")}</td>` : ""}</tr>`).join("")}</tbody></table></div>
        <div class="dimbtns" style="flex-wrap:wrap"><button type="button" class="btn sc-num">🔢 Number them</button><button type="button" class="btn sc-put">📝 Put on drawing</button>${ownerMode() ? `<button type="button" class="btn primary sc-dws">🪟 Start a door &amp; window survey from these</button>` : ""}</div>`
             : `<div class="nothing">No doors or windows on this page yet.</div>`
           : bms.length
             ? `<div class="who">Pick the section from the engineer's calcs. Overall length = clear span + bearing at each end.</div><div class="tablewrap"><table><thead><tr><th>No.</th><th>Section</th><th class="num">Span</th><th class="num">Bearing</th><th class="num">Length</th><th>Padstones</th><th class="num">kg</th><th>Where it's got to</th><th></th></tr></thead><tbody>${bms.map((r, i) => `<tr><td><b>${esc(r.mark || "–")}</b></td><td><select class="sc-sec" data-i="${i}" style="min-width:150px"><option value="">Choose…</option>${BEAM_SECS.map(([s]) => `<option${s === r.sec ? " selected" : ""}>${esc(s)}</option>`).join("")}</select></td><td class="num">${r.span}</td><td class="num"><input class="sc-bear" data-i="${i}" inputmode="numeric" value="${r.bear}" style="width:64px"></td><td class="num"><b>${r.len}</b></td><td><select class="sc-pad" data-i="${i}">${BEAM_PADS.map((p) => `<option${p === r.pad ? " selected" : ""}>${esc(p)}</option>`).join("")}</select></td><td class="num">${r.kg ? Math.round(r.kg) : "–"}</td><td>${esc(npbStage(r.o.bc))}</td><td><button type="button" class="btn sc-sheet" data-i="${i}">📋 Sheet</button></td></tr>`).join("")}<tr><td colspan="6"><b>Total steel</b></td><td class="num"><b>${Math.round(bms.reduce((a, r) => a + r.kg, 0))}</b></td><td colspan="2"></td></tr></tbody></table></div>
        <div class="dimbtns" style="flex-wrap:wrap"><button type="button" class="btn sc-num">🔢 Number them</button><button type="button" class="btn sc-put">📝 Put on drawing</button><button type="button" class="btn sc-copy">📋 Copy</button><button type="button" class="btn primary sc-order">📦 Order all the steel</button></div>`
             : `<div class="nothing">No steel beams yet. Use 🔩 Steel beam in 🏗 Build, then draw it from bearing to bearing.</div>`
       }
       <div class="dimbtns"><button type="button" class="btn primary sc-x">Close</button></div></div>`;
      d.querySelectorAll(".seg button").forEach(
        (b) =>
          (b.onclick = () => {
            t = b.dataset.t;
            render();
          }),
      );
      d.querySelector(".sc-x").onclick = () => d.remove();
      const num = d.querySelector(".sc-num");
      if (num)
        num.onclick = () => {
          numberAll(false);
          render();
        };
      d.querySelectorAll(".sc-sec,.sc-pad").forEach(
        (s) =>
          (s.onchange = () => {
            const o = bms[+s.dataset.i].o;
            snap();
            if (s.classList.contains("sc-sec")) {
              o.sec = s.value;
              [o.bt, o.bz] = npBeamOf(s.value);
              if (!o.bt) delete o.bt;
            } else o.pad = s.value;
            dirty = true;
            draw();
            render();
          }),
      );
      d.querySelectorAll(".sc-sheet").forEach(
        (b) =>
          (b.onclick = () => {
            d.remove();
            beamSheet(bms[+b.dataset.i].o);
          }),
      );
      {
        const ob = d.querySelector(".sc-order");
        if (ob) ob.onclick = () => beamOrder(bms);
      }
      d.querySelectorAll(".sc-bear").forEach(
        (s) =>
          (s.onchange = () => {
            const o = bms[+s.dataset.i].o;
            snap();
            o.bear = Math.max(0, +s.value || 0);
            delete o.bearA;
            delete o.bearB;
            dirty = true;
            render();
          }),
      );
      const lines = () =>
        t === "dw"
          ? [
              "DOOR & WINDOW SCHEDULE",
              "No.   Item             Width   Wall",
              ...dw.map(
                (r) =>
                  `${r.mark.padEnd(5)} ${r.what.slice(0, 16).padEnd(16)} ${String(r.w).padStart(6)}  ${String(r.wall || "-").padStart(5)}`,
              ),
            ]
          : [
              "STEEL BEAM SCHEDULE",
              "No.  Section              Length  Bearing  Padstones",
              ...bms.map(
                (r) =>
                  `${(r.mark || "-").padEnd(4)} ${(r.sec || "TBC").slice(0, 20).padEnd(20)} ${String(r.len).padStart(6)}  ${String(r.bear).padStart(5)}    ${r.pad}`,
              ),
              `Total steel approx. ${Math.round(bms.reduce((a, r) => a + r.kg, 0))} kg`,
            ];
      const put = d.querySelector(".sc-put");
      if (put)
        put.onclick = () => {
          const sz = Math.round(Math.max(10, dimSize() * 0.9));
          const rows =
            t === "dw"
              ? [
                  ["No.", "Item", "Width", "Wall"],
                  ...dw.map((r) => [r.mark, r.what, String(r.w), String(r.wall || "–")]),
                ]
              : [
                  ["No.", "Section", "Length", "Bearing", "Padstones", "kg"],
                  ...bms.map((r) => [
                    r.mark || "–",
                    r.sec || "TBC",
                    String(r.len),
                    String(r.bear),
                    r.pad,
                    r.kg ? String(Math.round(r.kg)) : "–",
                  ]),
                  [
                    "",
                    "Total steel",
                    "",
                    "",
                    "",
                    String(Math.round(bms.reduce((a2, r) => a2 + r.kg, 0))),
                  ],
                ];
          snap();
          g.font = `600 ${sz}px system-ui`;
          const x0 = doc.w * 0.05,
            y0 = doc.h * 0.66;
          const title = t === "dw" ? "DOOR & WINDOW SCHEDULE" : "STEEL BEAM SCHEDULE";
          const gid = "sch" + Date.now().toString(36);
          const add = [
            {
              t: "text",
              x: x0,
              y: y0,
              s: title,
              c: "#111111",
              size: Math.round(sz * 1.2),
              ly: "notes",
              gid: gid,
            },
          ];
          let x = x0;
          rows[0].forEach((_, ci) => {
            const col2 = rows.map((r) => r[ci]);
            const w = Math.max(...col2.map((v) => g.measureText(v).width));
            add.push({
              t: "text",
              x,
              y: y0 + sz * 1.9,
              s: col2.join("\n"),
              c: "#111111",
              size: sz,
              ly: "notes",
              gid: gid,
            });
            x += w + sz * 1.6;
          });
          doc.objs.push(...add);
          dirty = true;
          draw();
          d.remove();
          toast("Schedule added at the top left. Drag it where you want it.");
        };
      const cp = d.querySelector(".sc-copy");
      if (cp)
        cp.onclick = () => {
          try {
            navigator.clipboard.writeText(lines().join("\n")).then(
              () => toast("Copied"),
              () => toast("Couldn't copy on this phone"),
            );
          } catch (e) {
            toast("Couldn't copy on this phone");
          }
        };
      const dws = d.querySelector(".sc-dws");
      if (dws)
        dws.onclick = () => {
          if (!dw.length) return;
          const c = jobClient();
          const list = dw.map((r) => ({
            ref: r.mark === "–" ? "" : r.mark,
            kind: r.o.k === "window" ? "window" : "door",
            k: r.o.k,
            width: r.w,
            rev: r.wall,
            loc: (doc.pages[pg] || {}).name || "",
          }));
          d.remove();
          ov.style.visibility = "hidden";
          DWS.open(null, {
            client: c || null,
            items: list,
            back: () => {
              ov.style.visibility = "";
              document.body.style.overflow = "hidden";
            },
          });
        };
    };
    render();
  }
  /* grid lines */
  function gridDlg() {
    const d = document.createElement("div");
    d.className = "dimask";
    ov.appendChild(d);
    d.innerHTML = `<form class="dimbox npsetup"><b>#️⃣ Grid lines</b><div class="who">Lettered lines across, numbered lines down, with the spacings dimensioned. Type the spacings in mm with a comma between them.</div>
      <label>Spacings left to right (A, B, C…)<input class="gd-x" value="3600, 3600" inputmode="decimal"></label><label>Spacings top to bottom (1, 2, 3…)<input class="gd-y" value="4200" inputmode="decimal"></label>
      <div class="dimbtns"><button type="button" class="btn gdx">Cancel</button><button type="submit" class="btn primary">Add grid</button></div></form>`;
    d.querySelector(".gdx").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      if (!doc.scale) {
        toast("Set a scale in 📐 Paper first");
        return;
      }
      const nums = (s) =>
        s
          .split(/[,\s]+/)
          .map(Number)
          .filter((v) => v > 0);
      const xs = nums(d.querySelector(".gd-x").value),
        ys = nums(d.querySelector(".gd-y").value);
      const W = toUnits(xs.reduce((a, b) => a + b, 0)),
        H = toUnits(ys.reduce((a, b) => a + b, 0));
      const m = Math.max(14, dimSize() * 1.6),
        ext = toUnits(900) + m;
      const wls = doc.objs.filter(npIsWall);
      let x0 = Math.max(m * 2, (doc.w - W) / 2),
        y0 = Math.max(m * 2, (doc.h - H) / 2);
      if (wls.length) {
        x0 = Math.min(...wls.flatMap((w) => [w.a[0], w.b[0]]));
        y0 = Math.min(...wls.flatMap((w) => [w.a[1], w.b[1]]));
      }
      snap();
      const add = [];
      let x = x0;
      const L = "ABCDEFGHJKLMNPQRSTUVWXYZ";
      [0, ...xs].forEach((v, i) => {
        x += i ? toUnits(v) : 0;
        add.push({
          t: "shape",
          k: "grid",
          a: [x - m / 2, y0 - ext],
          b: [x + m / 2, y0 + H + ext - m],
          lab: L[i] || "A" + i,
          c: "#475569",
          w: pwFor(2),
          ly: "general",
        });
      });
      let y = y0;
      [0, ...ys].forEach((v, i) => {
        y += i ? toUnits(v) : 0;
        const len = W + ext * 2 - m,
          cx = x0 + W / 2,
          yy = y;
        add.push({
          t: "shape",
          k: "grid",
          a: [cx - m / 2, yy - len / 2],
          b: [cx + m / 2, yy + len / 2],
          r: -Math.PI / 2,
          lab: String(i + 1),
          c: "#475569",
          w: pwFor(2),
          ly: "general",
        });
      });
      let px = x0;
      xs.forEach((v) => {
        const nx = px + toUnits(v);
        add.push(mkDim([px, y0 - ext - m * 1.2], [nx, y0 - ext - m * 1.2], 0));
        px = nx;
      });
      let py = y0;
      ys.forEach((v) => {
        const ny = py + toUnits(v);
        add.push(mkDim([x0 - ext - m * 1.2, py], [x0 - ext - m * 1.2, ny], 0));
        py = ny;
      });
      add.forEach((o) => {
        Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]);
        doc.objs.unshift(o);
      });
      dirty = true;
      d.remove();
      draw();
      toast("Grid added. Walls and beams snap to the grid lines' ends.");
    };
  }
  /* elevation from a wall on the plan */
  function elevFromWall() {
    const w = sel != null ? doc.objs[sel] : null;
    if (!npIsWall(w)) {
      toast("First tap ✋ Select, tap the wall you want, then tap 🏠 Elevation");
      return;
    }
    if (!doc.scale) {
      toast("Set a scale in 📐 Paper first");
      return;
    }
    const Lu = lenOf(w.a, w.b),
      Lmm = realMm(Lu),
      Hmm = doc.wallH || 2400,
      sv = surveyItems();
    const ops = doc.objs
      .filter(isOpening)
      .map((o) => ({ o, r: wallOf(o) }))
      .filter((x) => x.r && x.r.w === w);
    const objs = [],
      U = toUnits,
      x0 = Math.max(U(600), (doc.w - U(Lmm)) / 2),
      gy = doc.h * 0.72,
      col = "#111111",
      lw = pwFor(6);
    objs.push(
      { t: "rect", a: [x0, gy - U(Hmm)], b: [x0 + U(Lmm), gy], c: col, w: lw },
      { t: "line", a: [x0 - U(800), gy], b: [x0 + U(Lmm) + U(800), gy], c: col, w: pwFor(12) },
    );
    ops.forEach(({ o, r }) => {
      const t1 = realMm(r.t1),
        t2 = realMm(r.t2),
        win = o.k === "window",
        it = o.mark && sv.find((x) => x.ref === o.mark),
        sz = it ? DWS.sizeOf(it) : null;
      const h = sz ? sz.H : win ? 1050 : 2100,
        sill = win ? Math.max(0, it && it.kind === "door" ? 0 : 2100 - h) : 0;
      const a = [x0 + U(t1), gy - U(sill + h)],
        b = [x0 + U(t2), gy - U(sill)];
      objs.push({ t: "rect", a, b, c: col, w: lw });
      if (win) {
        objs.push({
          t: "line",
          a: [(a[0] + b[0]) / 2, a[1]],
          b: [(a[0] + b[0]) / 2, b[1]],
          c: col,
          w: pwFor(2),
        });
        if (sill > 0)
          objs.push({
            t: "rect",
            a: [a[0] - U(40), b[1]],
            b: [b[0] + U(40), b[1] + U(60)],
            c: col,
            w: pwFor(2),
          });
      } else
        objs.push({
          t: "line",
          a: [b[0] - U(120), (a[1] + b[1]) / 2],
          b: [b[0] - U(60), (a[1] + b[1]) / 2],
          c: col,
          w: pwFor(6),
        });
      if (o.mark)
        objs.push({
          t: "text",
          x: a[0] + U(60),
          y: a[1] + U(60),
          s: o.mark,
          c: "#1d4ed8",
          size: Math.round(dimSize() * 0.9),
          ly: "notes",
        });
      objs.push(mkDim([a[0], a[1]], [b[0], a[1]], -dimSize() * 1.4));
    });
    objs.push(
      mkDim([x0, gy], [x0 + U(Lmm), gy], dimSize() * 2.6),
      mkDim([x0, gy - U(Hmm)], [x0, gy], dimSize() * 2.6),
    );
    objs.push({
      t: "text",
      x: x0,
      y: gy + dimSize() * 5,
      s: `Elevation of ${Math.round(Lmm)} mm wall, viewed from outside. Wall height ${Hmm} mm${ops.length ? ", openings from the plan" : ""}${sv.length ? " and heights from the door & window survey" : ""}.`,
      c: "#333333",
      size: Math.round(dimSize() * 0.8),
      ly: "notes",
    });
    objs.forEach((o) => Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]));
    doc.pages[pg].objs = doc.objs;
    doc.pages.push({
      name: "Elevation " + (doc.pages.filter((p) => /^Elevation/.test(p.name || "")).length + 1),
      type: "Elevation",
      objs,
    });
    dirty = true;
    goPage(doc.pages.length - 1);
    toast(
      "Elevation drawn on a new page. Change the wall height in 🧮 Quantities if it isn't 2400.",
    );
  }
  /* the whole plan: an elevation of each side on its own page, and a 3D view, from the walls, doors and windows –
     with the roof (gable, hipped, lean-to or flat), more than one storey, the finish and the window styles chosen in
     🏘️'s settings (kept on the drawing as doc.elevSet) */
  const ELEV_DEF = {
    roof: "gable",
    pitch: 35,
    over: 300,
    ridge: "auto",
    storeys: 1,
    upper: "same",
    finish: "brick",
    win: "casement",
    cover: "slate",
    frames: "white",
    doorCol: "grey",
  };
  const elevSet = () => Object.assign({}, ELEV_DEF, doc.elevSet || {});
  function elevModel(objs) {
    const walls = (objs || doc.objs).filter(npIsWall);
    if (!walls.length) return null;
    const Hmm = doc.wallH || 2400;
    const sv = surveyItems();
    const W = walls.map((w) => {
      const L = lenOf(w.a, w.b) || 1;
      const u = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L];
      return {
        w,
        a: [realMm(w.a[0]), realMm(w.a[1])],
        b: [realMm(w.b[0]), realMm(w.b[1])],
        u,
        n: [-u[1], u[0]],
        L: realMm(L),
        T: realMm(npWallT(w, w.w || 6)),
        H: Hmm,
        cuts: [],
      };
    });
    (objs || doc.objs).filter(isOpening).forEach((o) => {
      const r = wallOf(o, objs || doc.objs);
      const m = r && W.find((x) => x.w === r.w);
      if (!m) return;
      const win = o.k === "window",
        it = o.mark && sv.find((x) => x.ref === o.mark),
        sz = it ? DWS.sizeOf(it) : null;
      const h = sz ? sz.H : win ? 1050 : 2100,
        sill = win ? Math.max(0, it && it.kind === "door" ? 0 : 2100 - h) : 0;
      m.cuts.push({ t1: realMm(r.t1), t2: realMm(r.t2), sill, h, win, mark: o.mark || "" });
    });
    const cx = W.reduce((s, x) => s + x.a[0] + x.b[0], 0) / (2 * W.length),
      cy = W.reduce((s, x) => s + x.a[1] + x.b[1], 0) / (2 * W.length);
    /* each wall's outside: the side of it away from the middle of the building */
    W.forEach((x) => {
      const m = [(x.a[0] + x.b[0]) / 2, (x.a[1] + x.b[1]) / 2];
      if ((m[0] - cx) * x.n[0] + (m[1] - cy) * x.n[1] < 0) x.n = [-x.n[0], -x.n[1]];
    });
    return { W, H: Hmm };
  }
  /* the plan's footprint as rectangles: an L, T or U shape becomes two or three, each with its own roof. The square
     walls make a grid; a grid square is inside the building if there's a wall on all four sides of it; then the
     biggest rectangles of inside squares are taken, largest first (they may overlap where the wings meet, so the roofs
     cross there like a valley). */
  function elevRects(W, box) {
    const ax = W.filter((x) => Math.abs(x.u[0]) > 0.99 || Math.abs(x.u[1]) > 0.99);
    if (ax.length < 4) return [box];
    const rnd = (v) => Math.round(v / 10) * 10;
    const xs = [...new Set(ax.flatMap((x) => [rnd(x.a[0]), rnd(x.b[0])]))].sort((a, b) => a - b);
    const ys = [...new Set(ax.flatMap((x) => [rnd(x.a[1]), rnd(x.b[1])]))].sort((a, b) => a - b);
    if (xs.length < 2 || ys.length < 2 || xs.length > 16 || ys.length > 16) return [box];
    const V = ax.filter((x) => Math.abs(x.u[1]) > 0.99),
      Hz = ax.filter((x) => Math.abs(x.u[0]) > 0.99);
    const tol = 30;
    const cov = (w, k, v) =>
      Math.min(w.a[k], w.b[k]) - tol <= v && Math.max(w.a[k], w.b[k]) + tol >= v;
    const hit = (cx, cy) =>
      V.some((w) => w.a[0] < cx && cov(w, 1, cy)) &&
      V.some((w) => w.a[0] > cx && cov(w, 1, cy)) &&
      Hz.some((w) => w.a[1] < cy && cov(w, 0, cx)) &&
      Hz.some((w) => w.a[1] > cy && cov(w, 0, cx));
    const nx = xs.length - 1,
      ny = ys.length - 1;
    const inside = [],
      done = [];
    for (let i = 0; i < nx; i++) {
      inside.push([]);
      done.push([]);
      for (let j = 0; j < ny; j++) {
        inside[i].push(hit((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2));
        done[i].push(false);
      }
    }
    const cellA = (i, j) => (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
    let total = 0;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) if (inside[i][j]) total += cellA(i, j);
    if (!total) return [box];
    const out = [];
    for (let k = 0; k < 4; k++) {
      let best = null;
      for (let i0 = 0; i0 < nx; i0++)
        for (let i1 = i0; i1 < nx; i1++)
          for (let j0 = 0; j0 < ny; j0++)
            for (let j1 = j0; j1 < ny; j1++) {
              let ok = true,
                fresh = 0;
              for (let i = i0; i <= i1 && ok; i++)
                for (let j = j0; j <= j1; j++) {
                  if (!inside[i][j]) {
                    ok = false;
                    break;
                  }
                  if (!done[i][j]) fresh += cellA(i, j);
                }
              if (!ok) break;
              const area = (xs[i1 + 1] - xs[i0]) * (ys[j1 + 1] - ys[j0]);
              if (!best || fresh > best.fresh || (fresh === best.fresh && area > best.area))
                best = { i0, i1, j0, j1, fresh, area };
            }
      if (!best || best.fresh < total * 0.04) break;
      for (let i = best.i0; i <= best.i1; i++)
        for (let j = best.j0; j <= best.j1; j++) done[i][j] = true;
      out.push({ x0: xs[best.i0], x1: xs[best.i1 + 1], y0: ys[best.j0], y1: ys[best.j1 + 1] });
    }
    return out.length ? out : [box];
  }
  /* every storey (the plan here at the bottom), the box round the building and the roof */
  function elevBuild() {
    const g = elevModel(doc.objs.filter((o) => o.st !== "demo"));
    if (!g) return null;
    const st = elevSet();
    const FL = 300; /* the floor zone between storeys */
    const storeys = [{ W: g.W, z: 0, objs: doc.objs }];
    for (let s = 1; s < Math.max(1, Math.min(3, +st.storeys || 1)); s++) {
      const up =
        st.upper !== "same" && doc.pages[+st.upper] ? elevModel(doc.pages[+st.upper].objs) : null;
      let W;
      if (up) W = up.W;
      else
        /* the same walls; doors upstairs become windows (wide ones stay wide) */
        W = g.W.map((x) =>
          Object.assign({}, x, {
            cuts: x.cuts.map((k) =>
              k.win
                ? Object.assign({}, k)
                : { t1: k.t1, t2: k.t2, sill: 1050, h: 1050, win: true, mark: "" },
            ),
          }),
        );
      storeys.push({ W, z: s * (g.H + FL), objs: up ? doc.pages[+st.upper].objs : [] });
    }
    const pts = g.W.flatMap((x) => [x.a, x.b]);
    const box = {
      x0: Math.min(...pts.map((p) => p[0])),
      x1: Math.max(...pts.map((p) => p[0])),
      y0: Math.min(...pts.map((p) => p[1])),
      y1: Math.max(...pts.map((p) => p[1])),
    };
    /* each storey's walls run up through the floor zone to the one above */
    storeys.forEach((s, i) => (s.h = i < storeys.length - 1 ? g.H + FL : g.H));
    const E = storeys[storeys.length - 1].z + g.H;
    const ax =
      st.ridge === "x" || st.ridge === "y"
        ? st.ridge
        : box.x1 - box.x0 >= box.y1 - box.y0
          ? "x"
          : "y";
    const span =
      st.roof === "lean" ? box.y1 - box.y0 : ax === "x" ? box.y1 - box.y0 : box.x1 - box.x0;
    const tn = Math.tan((Math.max(0, Math.min(70, +st.pitch || 0)) * Math.PI) / 180);
    const rise =
      st.roof === "flat" || st.roof === "none"
        ? 0
        : st.roof === "lean"
          ? span * tn
          : (span / 2) * tn;
    /* a roof over each part of the plan; the biggest part takes the ridge direction chosen */
    const roofs = elevRects(g.W, box).map((bb, i) => {
      const axx =
        i === 0 && (st.ridge === "x" || st.ridge === "y")
          ? st.ridge
          : bb.x1 - bb.x0 >= bb.y1 - bb.y0
            ? "x"
            : "y";
      const sp = st.roof === "lean" ? bb.y1 - bb.y0 : axx === "x" ? bb.y1 - bb.y0 : bb.x1 - bb.x0;
      const rs =
        st.roof === "flat" || st.roof === "none" ? 0 : st.roof === "lean" ? sp * tn : (sp / 2) * tn;
      return {
        box: bb,
        type: st.roof,
        ax: st.roof === "lean" ? "x" : axx,
        rise: rs,
        over: Math.max(0, +st.over || 0),
      };
    });
    return {
      st,
      storeys,
      H: g.H,
      box,
      E,
      roofs,
      roof: {
        type: st.roof,
        ax: st.roof === "lean" ? "x" : ax,
        rise,
        over: Math.max(0, +st.over || 0),
      },
      W: g.W,
      /* mm for one unit on the page, for rooms and furniture in the cutaway */
      mmU: realMm(1),
    };
  }
  const ELEV_SIDES = [
    ["Front", [0, 1]],
    ["Back", [0, -1]],
    ["Left side", [-1, 0]],
    ["Right side", [1, 0]],
  ];
  /* elevations stay in step with their plan: each elevation page remembers the plan page it came from (auto.from)
     and what that plan looked like (auto.sig); opening it, or making a PDF, after the plan has changed draws it again
     from the plan – anything added on the elevation by hand (not marked au) is kept */
  const elevSig = (i) => {
    const P = doc.pages[i];
    if (!P) return "";
    const st = doc.elevSet || {};
    const up =
      st.upper && st.upper !== "same" && doc.pages[+st.upper] ? doc.pages[+st.upper].objs : null;
    const t = JSON.stringify([i === pg ? doc.objs : P.objs, st, up, doc.scale]);
    let h = 5381;
    for (let k = 0; k < t.length; k++) h = ((h << 5) + h + t.charCodeAt(k)) | 0;
    return h.toString(36) + ":" + t.length;
  };
  function elevRefresh(i) {
    const P = doc.pages[i];
    if (!P || !P.auto) return false;
    const j = doc.pages.findIndex((x) => x.pid && x.pid === P.auto.from);
    if (j < 0 || elevSig(j) === P.auto.sig) return false;
    doc.pages[pg].objs = doc.objs;
    const back = pg;
    pg = j;
    doc.objs = doc.pages[j].objs;
    try {
      elevAll(true);
    } finally {
      pg = back;
      doc.objs = doc.pages[pg].objs;
    }
    return true;
  }
  function elevAll(silent) {
    const say = silent ? () => {} : toast;
    if (!doc.scale) {
      say("Set a scale in 📐 Paper first");
      return;
    }
    const B = elevBuild();
    if (!B) {
      say("Draw the walls first (Walls & structure), with the doors and windows in them");
      return;
    }
    const pid = doc.pages[pg].pid || (doc.pages[pg].pid = "p" + Date.now().toString(36));
    const sig = elevSig(pg);
    let firstDone = -1;
    const st = B.st;
    const U = toUnits,
      col = "#111111",
      lw = pwFor(6),
      thin = pwFor(1),
      grey = "#9ca3af";
    doc.pages[pg].objs = doc.objs;
    const first = doc.pages.length;
    let made = 0;
    const R = B.roof;
    ELEV_SIDES.forEach(([name, out]) => {
      const d = [-out[0], -out[1]],
        r = [-d[1], d[0]];
      const X = (p) => p[0] * r[0] + p[1] * r[1],
        Z = (p) => p[0] * d[0] + p[1] * d[1];
      const all = B.storeys.flatMap((s) => s.W.map((x) => ({ x, z: s.z, h: s.h })));
      const side = all.filter((o) => Math.abs(o.x.u[0] * r[0] + o.x.u[1] * r[1]) > 0.5);
      if (!side.length) return;
      const bx = [
        [B.box.x0, B.box.y0],
        [B.box.x1, B.box.y1],
      ];
      const lo = Math.min(X(bx[0]), X(bx[1])),
        hi = Math.max(X(bx[0]), X(bx[1]));
      const x0 = Math.max(U(600) + U(R.over), (doc.w - U(hi - lo)) / 2),
        gy = doc.h * 0.78;
      const P = (x, z) => [x0 + U(x - lo), gy - U(z)];
      const L = (a, b, w, c, dash) => {
        const o = { t: "line", a, b, c: c || col, w: w || lw };
        if (dash) o.dash = 1;
        objs.push(o);
      };
      const objs = [];
      /* walls: furthest first, filled white, so the nearer walls cover the ones behind; the finish on each */
      side
        .slice()
        .sort(
          (p, q) =>
            Z([(q.x.a[0] + q.x.b[0]) / 2, (q.x.a[1] + q.x.b[1]) / 2]) -
              Z([(p.x.a[0] + p.x.b[0]) / 2, (p.x.a[1] + p.x.b[1]) / 2]) || p.z - q.z,
        )
        .forEach(({ x, z, h }) => {
          const xa = X(x.a),
            xb = X(x.b);
          const l = Math.min(xa, xb),
            rr = Math.max(xa, xb);
          const rect = {
            t: "rect",
            a: P(l, z + h),
            b: P(rr, z),
            c: col,
            w: lw,
            fill: "#ffffff",
            fa: 1,
          };
          if (st.finish === "render") rect.hatch = "sand";
          objs.push(rect);
          if (st.finish === "brick" || st.finish === "clad") {
            const step = st.finish === "brick" ? 75 : 150;
            for (let hh = step; hh < h; hh += step) L(P(l, z + hh), P(rr, z + hh), thin, grey);
          }
          /* openings only show on walls whose outside faces this way */
          if (x.n[0] * out[0] + x.n[1] * out[1] < 0.5) return;
          x.cuts.forEach((k) => {
            const p1 = [x.a[0] + x.u[0] * k.t1, x.a[1] + x.u[1] * k.t1],
              p2 = [x.a[0] + x.u[0] * k.t2, x.a[1] + x.u[1] * k.t2];
            const c1 = Math.min(X(p1), X(p2)),
              c2 = Math.max(X(p1), X(p2));
            const a = P(c1, z + k.sill + k.h),
              b = P(c2, z + k.sill);
            const wmm = c2 - c1;
            objs.push({
              t: "rect",
              a,
              b,
              c: col,
              w: lw,
              fill: k.win ? "#dbeafe" : "#f3f4f6",
              fa: 1,
            });
            const mx = (a[0] + b[0]) / 2,
              my = (a[1] + b[1]) / 2;
            if (k.win) {
              if (st.win === "sash") L([a[0], my], [b[0], my], pwFor(3));
              else if (st.win === "casement") {
                if (wmm > 700) L([mx, a[1]], [mx, b[1]], pwFor(3));
                /* the opening light: lines to the hinge side, as drawn on elevations */
                const r0 = wmm > 700 ? mx : b[0];
                L([a[0], a[1]], [r0, my], thin, col, true);
                L([a[0], b[1]], [r0, my], thin, col, true);
              }
              if (k.sill > 0)
                objs.push({
                  t: "rect",
                  a: [a[0] - U(40), b[1]],
                  b: [b[0] + U(40), b[1] + U(60)],
                  c: col,
                  w: pwFor(2),
                });
            } else if (wmm >= 1500) {
              /* bi-fold or patio doors: a leaf every 700 or so */
              const n = Math.max(2, Math.round(wmm / 750));
              for (let i = 1; i < n; i++)
                L(
                  [a[0] + ((b[0] - a[0]) * i) / n, a[1]],
                  [a[0] + ((b[0] - a[0]) * i) / n, b[1]],
                  pwFor(3),
                );
            } else if (wmm >= 1100) {
              L([mx, a[1]], [mx, b[1]], pwFor(3));
              L([mx - U(80), my], [mx - U(40), my], pwFor(6));
              L([mx + U(40), my], [mx + U(80), my], pwFor(6));
            } else L([b[0] - U(120), my], [b[0] - U(60), my], pwFor(6));
            if (k.mark)
              objs.push({
                t: "text",
                x: a[0] + U(60),
                y: a[1] + U(60),
                s: k.mark,
                c: "#1d4ed8",
                size: Math.round(dimSize() * 0.9),
                ly: "notes",
              });
          });
        });
      /* floor lines between storeys */
      B.storeys.slice(1).forEach((s) => L(P(lo, s.z - 150), P(hi, s.z - 150), thin, grey, true));
      /* the roofs – one over each part of the plan (an L, T or U shape has more than one) – furthest first, each
         filled white so the nearer ones cover the ones behind */
      const E = B.E,
        o = R.over;
      const poly = (pts, tiles) => {
        const pp = pts.map(([x, z]) => P(x, z));
        objs.push({ t: "stroke", p: pp, c: "#ffffff", w: 0.1, fill: "#ffffff", fa: 1 });
        pp.forEach((q, i) => L(q, pp[(i + 1) % pp.length]));
        if (!tiles) return;
        const zs = pts.map((q) => q[1]);
        const zmin = Math.min(...zs),
          zmax = Math.max(...zs);
        for (let z = zmin + 110; z < zmax - 20; z += 110) {
          const xsx = [];
          pts.forEach((q, i) => {
            const q2 = pts[(i + 1) % pts.length];
            if ((q[1] - z) * (q2[1] - z) < 0)
              xsx.push(q[0] + ((z - q[1]) * (q2[0] - q[0])) / (q2[1] - q[1]));
          });
          if (xsx.length >= 2) L(P(Math.min(...xsx), z), P(Math.max(...xsx), z), thin, grey);
        }
      };
      const mid = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      const roofs = (B.roofs || [Object.assign({ box: B.box }, R)])
        .slice()
        .sort((a, b) => Z(mid(b.box)) - Z(mid(a.box)));
      let topZ = E;
      roofs.forEach((rf) => {
        const bb = rf.box,
          rise = rf.rise;
        const rl = Math.min(X([bb.x0, bb.y0]), X([bb.x1, bb.y1])),
          rh = Math.max(X([bb.x0, bb.y0]), X([bb.x1, bb.y1]));
        const along =
          (rf.ax === "x" && Math.abs(r[0]) > 0.5) || (rf.ax === "y" && Math.abs(r[1]) > 0.5);
        topZ = Math.max(topZ, E + (rf.type === "flat" ? 250 : rise));
        if (rf.type === "flat")
          poly(
            [
              [rl - 50, E],
              [rh + 50, E],
              [rh + 50, E + 250],
              [rl - 50, E + 250],
            ],
            false,
          );
        else if (rf.type === "lean") {
          if (along) {
            if (out[1] > 0)
              poly(
                [
                  [rl - o, E],
                  [rh + o, E],
                  [rh + o, E + rise],
                  [rl - o, E + rise],
                ],
                true,
              );
            else {
              /* the high back wall, and the roof's edge on top of it */
              poly(
                [
                  [rl, E],
                  [rh, E],
                  [rh, E + rise],
                  [rl, E + rise],
                ],
                false,
              );
              poly(
                [
                  [rl - o, E + rise],
                  [rh + o, E + rise],
                  [rh + o, E + rise + 120],
                  [rl - o, E + rise + 120],
                ],
                false,
              );
            }
          } else {
            const hiAtLo = bb.y0 * r[1] < bb.y1 * r[1];
            poly(
              hiAtLo
                ? [
                    [rl, E],
                    [rl, E + rise],
                    [rh, E],
                  ]
                : [
                    [rl, E],
                    [rh, E + rise],
                    [rh, E],
                  ],
              false,
            );
            L(P(hiAtLo ? rl - o : rh + o, E + rise + 60), P(hiAtLo ? rh + o : rl - o, E - 60));
          }
        } else if (rf.type === "gable" || rf.type === "hip") {
          const m = (rl + rh) / 2;
          if (along) {
            const h =
              rf.type === "hip"
                ? Math.min((rh - rl) / 2, (rf.ax === "x" ? bb.y1 - bb.y0 : bb.x1 - bb.x0) / 2)
                : 0;
            poly(
              [
                [rl - o, E],
                [rh + o, E],
                [h ? rh - h : rh + o, E + rise],
                [h ? rl + h : rl - o, E + rise],
              ],
              true,
            );
          } else if (rf.type === "hip")
            poly(
              [
                [rl - o, E],
                [m, E + rise],
                [rh + o, E],
              ],
              true,
            );
          else {
            /* a gable end: the wall up to the apex, with the verges over it */
            poly(
              [
                [rl, E],
                [m, E + rise],
                [rh, E],
              ],
              false,
            );
            const up = (o * rise) / ((rh - rl) / 2 || 1);
            L(P(rl - o, E - up * 0.2), P(m, E + rise + 80));
            L(P(m, E + rise + 80), P(rh + o, E - up * 0.2));
          }
        }
      });
      L([x0 - U(800) - U(o), gy], [x0 + U(hi - lo) + U(800) + U(o), gy], pwFor(12));
      const top = topZ;
      objs.push(
        mkDim(P(lo, 0), P(hi, 0), dimSize() * 2.6),
        mkDim(P(lo, top), P(lo, 0), dimSize() * 2.6),
      );
      if (B.storeys.length > 1 || R.type !== "none")
        objs.push(mkDim(P(hi, E), P(hi, 0), -dimSize() * 2.6));
      const roofName =
        {
          gable: "gable roof",
          hip: "hipped roof",
          lean: "lean-to roof",
          flat: "flat roof",
          none: "no roof",
        }[R.type] || "";
      objs.push({
        t: "text",
        x: x0,
        y: gy + dimSize() * 5,
        s: `${name} elevation, from the plan: ${B.storeys.length} storey${B.storeys.length === 1 ? "" : "s"}, walls ${B.H} mm a storey, ${roofName}${R.type !== "flat" && R.type !== "none" ? ` at ${st.pitch}°` : ""}, ${{ brick: "brickwork", render: "render", clad: "cladding", none: "no finish shown" }[st.finish] || ""}. Check the levels and details before it's used.`,
        c: "#333333",
        size: Math.round(dimSize() * 0.8),
        ly: "notes",
      });
      objs.forEach((ob) => Object.keys(ob).forEach((k) => ob[k] === undefined && delete ob[k]));
      objs.forEach((ob) => (ob.au = 1));
      const ex = doc.pages.findIndex((x) => x.auto && x.auto.from === pid && x.auto.side === name);
      if (ex >= 0) {
        /* drawn again in its own page, keeping what was added by hand */
        doc.pages[ex].objs = objs.concat((doc.pages[ex].objs || []).filter((o) => !o.au));
        doc.pages[ex].auto.sig = sig;
        if (firstDone < 0) firstDone = ex;
      } else {
        doc.pages.push({
          name: name + " elevation",
          type: "Elevation",
          objs,
          auto: { from: pid, side: name, sig },
        });
        if (firstDone < 0) firstDone = doc.pages.length - 1;
      }
      made++;
    });
    if (!made) {
      say("Couldn't find walls to draw elevations from");
      return;
    }
    dirty = true;
    if (silent) return;
    goPage(firstDone >= 0 ? firstDone : first);
    toast(
      `${made} elevations drawn, one a page. They keep up with the plan: change the plan and they redraw when you open them.`,
    );
  }
  function elevMenu() {
    const B = doc.scale ? elevBuild() : null;
    const st = elevSet();
    const pages = doc.pages
      .map((p, i) => [i, p.name || "Page " + (i + 1)])
      .filter(([i]) => i !== pg && (doc.pages[i].objs || []).some(npIsWall));
    const sel = (id, opts, v) =>
      `<select id="${id}">${opts.map(([k, l]) => `<option value="${k}"${String(k) === String(v) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox el-box" role="dialog" aria-label="Elevations and 3D"><b>🏘️ From this plan</b><div class="who">${B ? `${B.W.length} walls, ${B.W.reduce((a, x) => a + x.cuts.length, 0)} doors and windows, walls ${B.H} mm a storey${B.roofs && B.roofs.length > 1 ? `, ${B.roofs.length} roofs where the plan turns` : ""}.` : doc.scale ? "Draw the walls first." : "Set a scale in 📐 Paper first."}</div>
      <div class="grid2"><label>Roof${sel(
        "el-roof",
        [
          ["gable", "Pitched – gable ends"],
          ["hip", "Pitched – hipped"],
          ["lean", "Lean-to"],
          ["flat", "Flat"],
          ["none", "No roof"],
        ],
        st.roof,
      )}</label><label>Pitch (degrees)<input id="el-pitch" type="number" inputmode="numeric" min="5" max="60" value="${esc(st.pitch)}"></label></div>
      <div class="grid2"><label>Ridge runs${sel(
        "el-ridge",
        [
          ["auto", "Along the longer side"],
          ["x", "Side to side"],
          ["y", "Front to back"],
        ],
        st.ridge,
      )}</label><label>Overhang at the eaves (mm)<input id="el-over" type="number" inputmode="numeric" min="0" max="1000" value="${esc(st.over)}"></label></div>
      <div class="grid2"><label>Storeys${sel(
        "el-st",
        [
          [1, "1"],
          [2, "2"],
          [3, "3"],
        ],
        st.storeys,
      )}</label><label>Upstairs${sel("el-up", [["same", "Same walls, windows over the openings"]].concat(pages.map(([i, n]) => [i, "From the page: " + n])), st.upper)}</label></div>
      <div class="grid2"><label>Walls finished in${sel(
        "el-fin",
        [
          ["brick", "Brick"],
          ["render", "Render"],
          ["clad", "Cladding"],
          ["none", "Plain"],
        ],
        st.finish,
      )}</label><label>Windows${sel(
        "el-win",
        [
          ["casement", "Casement"],
          ["sash", "Sash"],
          ["fixed", "Plain"],
        ],
        st.win,
      )}</label></div>
      <div class="grid2"><label>Roof covering${sel(
        "el-cover",
        [
          ["slate", "Natural slate"],
          ["red", "Red clay tiles"],
          ["brown", "Brown concrete tiles"],
        ],
        st.cover,
      )}</label><label>Window and fascia colour${sel(
        "el-frames",
        [
          ["white", "White"],
          ["anthracite", "Anthracite grey"],
        ],
        st.frames,
      )}</label></div>
      <label>Front door${sel(
        "el-door",
        [
          ["grey", "Grey"],
          ["oak", "Oak"],
          ["red", "Red"],
        ],
        st.doorCol,
      )}</label>
      <div class="dimbtns"><button type="button" class="btn el-3d"${B ? "" : " disabled"}>🧊 3D view</button><button type="button" class="btn primary el-all"${B ? "" : " disabled"}>📐 Draw the elevations</button><button type="button" class="btn el-x">Close</button></div></div>`;
    document.body.appendChild(d);
    const save = () => {
      doc.elevSet = {
        roof: $("el-roof").value,
        pitch: Math.max(5, Math.min(60, +$("el-pitch").value || 35)),
        ridge: $("el-ridge").value,
        over: Math.max(0, Math.min(1000, +$("el-over").value || 0)),
        storeys: +$("el-st").value || 1,
        upper: $("el-up").value,
        finish: $("el-fin").value,
        win: $("el-win").value,
        cover: $("el-cover").value,
        frames: $("el-frames").value,
        doorCol: $("el-door").value,
      };
      dirty = true;
    };
    d.querySelector(".el-x").onclick = () => {
      save();
      d.remove();
    };
    d.querySelector(".el-all").onclick = () => {
      save();
      d.remove();
      elevAll();
    };
    d.querySelector(".el-3d").onclick = () => {
      save();
      d.remove();
      hrView(elevBuild());
    };
  }
  /* fitted cupboards and wardrobes: a new page with the views and the cutting list */
  let cupbLast = null;
  function cupbDlg() {
    cbMakeDialog({
      last: cupbLast,
      async make(sp) {
        cupbLast = sp;
        /* the page gets its own scale that fits it (a scaled area over the page), whatever the plan is drawn at */
        const alc = sp.kind && sp.kind !== "full";
        const shp = cbsIs(sp);
        const P0 = shp ? cbsPlan(sp) : alc ? cbaPlan(sp) : cbPlan(sp);
        const pw = doc.w / NP_U - 40,
          ph = doc.h / NP_U - 60;
        /* paper taken by the gaps and the writing (text size); the views must fit in what's left */
        const zmm = 18 / NP_U;
        const rows = (P0.cut.length > 9 ? Math.ceil(P0.cut.length / 2) : P0.cut.length) + 4;
        const freeW = pw - zmm * 17,
          freeH = ph - zmm * (4 + 10 + 4 + rows * 1.25 + 2);
        const k =
          [10, 15, 20, 25, 30, 40, 50, 75, 100].find((x) =>
            alc
              ? (sp.W + (+sp.wB || 0) + 800 + Math.max(+sp.D || 0, +sp.shelfD || 0)) / x <= freeW &&
                (sp.H + Math.max(+sp.D || 0, +sp.shelfD || 0) + (+sp.wB || 0) + 400) / x <= freeH
              : (2 * sp.W + P0.ws.length * sp.D) / x +
                  (P0.ws.length + 1) * Math.max(500 / x, (18 * 6 + 14 * 3) / NP_U) +
                  20 <=
                  pw && (sp.H + sp.D + Math.max(...P0.ws)) / x + 110 <= doc.h / NP_U - 20,
          ) || 100;
        if (!doc.scale) doc.scale = k;
        setNpScx(k);
        let r;
        try {
          /* sizes on cupboard sheets: a set, smaller size, so they don't run into each other */
          r = (shp ? cbsDraw : alc ? cbaDraw : cbDraw)(sp, {
            doc,
            U: toUnits,
            mkDim: (a, b, off, extra) => mkDim(a, b, off, Object.assign({ size: 14 }, extra || {})),
            dimSize: () => 14,
            pwFor,
            k,
          });
        } finally {
          setNpScx(0);
        }
        const m = 3 * NP_U;
        r.objs.unshift({
          t: "rect",
          a: [m, m],
          b: [doc.w - m, doc.h - m],
          c: "#2f5fb3",
          w: pwFor(2),
          vp: k,
          vpn: sp.name || "Cupboard",
        });
        /* a wardrobe's sheet, like a drawing set: the 3D picture, then four details at 1:5, in the strip under the
           views; if there's no room there they go on the cutting list page */
        let extra = null;
        if (r.cutObjs) {
          const pick = { objs: [], frames: [] };
          let sx = r.strip.x,
            sy = r.strip.y + 8 * NP_U;
          const room = (h) => sy + h <= doc.h - 14 * NP_U;
          const img3 = await cupb3dImg(sp);
          const iw = 64 * NP_U,
            ih = img3 ? (iw * img3.h) / img3.w : 0;
          setNpScx(5);
          let det;
          try {
            det = cbDetails(sp, { U: toUnits, pwFor }, 0, 0, r.vn);
          } finally {
            setNpScx(0);
          }
          const dW = det.objs.reduce((a, o) => Math.max(a, o.b ? o.b[0] : o.x || 0), 0);
          const dH = 2 * det.R + 7 * NP_U;
          const place = (x0, y0, list) => {
            if (img3) {
              list.push({ t: "img", x: x0, y: y0, w: iw, h: ih, src: img3.key });
              list.push({
                t: "text",
                x: x0,
                y: y0 + ih + 4 * NP_U,
                s: String(r.vn + 1).padStart(2, "0") + "  3D VIEW",
                c: "#111111",
                size: 18,
                ly: "notes",
              });
            }
            const dx = x0 + (img3 ? iw + 8 * NP_U : 0);
            const shift = (o) => {
              const q = JSON.parse(JSON.stringify(o));
              if (q.a) q.a = [q.a[0] + dx, q.a[1] + y0];
              if (q.b) q.b = [q.b[0] + dx, q.b[1] + y0];
              if (q.x != null) {
                q.x += dx;
                q.y += y0;
              }
              return q;
            };
            /* the details' own scaled area, 1:5 */
            list.push({
              t: "rect",
              a: [dx - 3 * NP_U, y0 - 3 * NP_U],
              b: [dx + dW + 3 * NP_U, y0 + dH + 3 * NP_U],
              c: "#2f5fb3",
              w: pwFor(2),
              vp: 5,
              vpn: "Details",
            });
            det.objs.forEach((o) => list.push(shift(o)));
            det.titles.forEach(([tx, ty, name], i) => {
              const n = r.vn + (img3 ? 2 : 1) + i;
              list.push({
                t: "text",
                x: tx + dx,
                y: ty + y0,
                s: String(n).padStart(2, "0") + "  " + name.toUpperCase(),
                c: "#111111",
                size: 16,
                ly: "notes",
              });
              list.push({
                t: "text",
                x: tx + dx,
                y: ty + y0 + 4 * NP_U,
                s: "1:5",
                c: "#666666",
                size: 13,
                ly: "notes",
              });
            });
          };
          if (
            room(Math.max(ih + 8 * NP_U, dH + 10 * NP_U)) &&
            sx + (img3 ? iw + 8 * NP_U : 0) + dW <= doc.w - 14 * NP_U
          )
            place(sx, sy, r.objs);
          else extra = place;
        }
        doc.pages[pg].objs = doc.objs;
        doc.pages.push({
          name: sp.name || "Cupboard " + (doc.pages.filter((p) => p.type === "Joinery").length + 1),
          type: "Joinery",
          objs: r.objs,
          cupb: sp,
        });
        /* the cutting list on its own page, straight after */
        if (r.cutObjs) {
          const cobjs = r.cutObjs.slice();
          if (extra) {
            /* the 3D picture and details at the top of this page, the list moved down under them */
            const top = 22 * NP_U;
            const low = cobjs.map((o) => Object.assign({}, o, { y: o.y + 80 * NP_U }));
            const ex = [];
            extra(14 * NP_U, top, ex);
            cobjs.length = 0;
            cobjs.push(...ex, ...low);
          }
          doc.pages.push({
            name: (sp.name || "Cupboard") + " – cutting list",
            type: "Joinery",
            objs: cobjs,
          });
        }
        dirty = true;
        goPage(doc.pages.length - (r.cutObjs ? 2 : 1));
        const nWalls = doc.pages.filter((x) => x.cupb).length;
        toast(
          (nWalls > 1
            ? nWalls + " cupboards in this job – 🪚 Workshop pack can do them all at once. "
            : "") +
            "Drawn on a new page with the cutting list" +
            (r.cutObjs ? " on the page after" : "") +
            " (" +
            r.cut.length +
            " parts). Tap 🎨 3D view for a picture for the client",
        );
      },
    });
  }
  /* 🧱 Retaining wall (retaining-wall.js): a new page with two scaled areas – the section at a big scale on the
     left, the elevation and plan on the right – at the biggest scales that fit, and the notes and materials under */
  let retwLast = null;
  function retwDlg() {
    const p = doc.pages[pg];
    rwDialog({
      last: (p && p.retw) || retwLast,
      make(sp) {
        retwLast = sp;
        const mm = NP_U,
          left = 14 * mm,
          topY = 14 * mm,
          gap = 10 * mm,
          right = doc.w - 14 * mm,
          bottom = doc.h - 12 * mm,
          tbH = 30 * mm; /* the title box in the bottom right corner */
        const bbox = (objs) => {
          let x0 = Infinity,
            y0 = Infinity,
            x1 = -Infinity,
            y1 = -Infinity;
          objs.forEach((o) =>
            [o.a, o.b, o.x != null ? [o.x, o.y] : null].forEach((q) => {
              if (!q) return;
              x0 = Math.min(x0, q[0]);
              y0 = Math.min(y0, q[1]);
              x1 = Math.max(x1, q[0]);
              y1 = Math.max(y1, q[1]);
            }),
          );
          return [x0, y0, x1, y1];
        };
        const part = (k, fn, ox, oy) => {
          setNpScx(k);
          try {
            return fn(
              sp,
              {
                U: toUnits,
                pwFor,
                dim: (a, b, off) => mkDim(a, b, off, { size: 14 }),
              },
              ox,
              oy,
            );
          } finally {
            setNpScx(0);
          }
        };
        let best = null;
        for (const ke of [20, 25, 50, 75, 100, 200]) {
          for (const ks of [10, 15, 20, 25, 50, 75, 100]) {
            if (ks > ke) break;
            const S1 = part(ks, rwSection, left, topY);
            const b1 = bbox(S1.objs);
            const ox2 = b1[2] + gap + 18 * 6;
            const S2 = part(ke, rwElev, ox2, topY);
            const b2 = bbox(S2.objs);
            const ny = Math.max(b1[3], b2[3]) + gap;
            const N = rwNotes(sp, { pwFor }, left, ny, right - left - 20 * mm);
            /* the plan's labels run on past the wall by about 60 mm on paper */
            if (b2[2] + 28 * mm <= right && N.bottom <= bottom - tbH) {
              best = { ks, ke, S1, S2, N, b1, b2 };
              break;
            }
          }
          if (best) break;
        }
        if (!best) {
          toast(
            "That wall is too big for this paper – choose a bigger paper size in 📐 Paper, then try again",
          );
          return;
        }
        if (!doc.scale) doc.scale = best.ke;
        const pad = 5 * mm;
        const frame = (b, k, name) => ({
          t: "rect",
          a: [b[0] - pad, b[1] - pad],
          b: [b[2] + pad, b[3] + pad],
          c: "#2f5fb3",
          w: pwFor(2),
          vp: k,
          vpn: name,
        });
        const objs = [
          frame(best.b1, best.ks, "Section"),
          frame(
            [best.b2[0], best.b2[1], best.b2[2] + 26 * mm, best.b2[3]],
            best.ke,
            "Elevation and plan",
          ),
          ...best.S1.objs,
          ...best.S2.objs,
          ...best.N.objs,
        ];
        objs.forEach((o) => Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]));
        doc.pages[pg].objs = doc.objs;
        doc.pages.push({
          name: sp.name || "Retaining wall",
          type: "External works",
          objs,
          retw: sp,
        });
        dirty = true;
        goPage(doc.pages.length - 1);
        const P = best.S1.P;
        toast(
          `Drawn on a new page: section at 1:${best.ks}, elevation and plan at 1:${best.ke}, with the materials` +
            (P.warn.length ? ". ⚠ " + P.warn[0] : ""),
        );
      },
    });
  }
  async function cupb3dImg(sp) {
    try {
      const cv = document.createElement("canvas");
      cv.width = 1400;
      cv.height = 1000;
      cb3Draw(cv, sp, cb3LookFor(sp), false, -0.45);
      const b = await new Promise((res) => cv.toBlob(res, "image/png"));
      if (!b) return null;
      const key = "local:" + ++lc;
      locals[key] = { blob: b, url: URL.createObjectURL(b) };
      imgs[key] = await loadImage(b);
      return { key, w: cv.width, h: cv.height };
    } catch (e) {
      return null;
    }
  }
  /* the 3D view of the cupboard on this page, for the client */
  function cupb3d() {
    const p = doc.pages[pg];
    const cp = p && p.cupb ? p : doc.pages.find((x) => x.cupb);
    if (!cp) {
      toast("Draw a cupboard first with 🗄️ Cupboards, then tap 🎨 3D view");
      return;
    }
    const inf = doc.info || {};
    const cl = doc.site && ownerMode() ? siteClient(doc.site) : null;
    cb3Open(
      cp.cupb,
      cp.cupbLook,
      (look) => {
        cp.cupbLook = look;
        dirty = true;
      },
      {
        client: inf.client != null ? inf.client : cl ? cl.name : "",
        clientAddr: inf.clientAddr != null ? inf.clientAddr : cl ? clAddr(cl) : "",
        clientId: cl ? cl.id : "",
        date: inf.date || "",
        rev: inf.rev || "",
        by: inf.by || myName(),
        status: inf.status || "",
        sheet: (doc.title ? doc.title + " · " : "") + (cp.name || "3D view"),
      },
    );
  }
  /* check the drawing for common mistakes */
  function checkDlg() {
    const iss = [],
      objs = doc.objs,
      add = (lvl, txt, o) => iss.push({ lvl, txt, i: o ? objs.indexOf(o) : -1 });
    if (!doc.scale)
      add("⚠", "No scale is set, so sizes and dimensions can't be checked. Set one in 📐 Paper.");
    else {
      const walls = objs.filter(npIsWall);
      for (let i = 0; i < walls.length; i++)
        for (let j = i + 1; j < walls.length; j++) {
          const A = walls[i],
            B = walls[j];
          const L = lenOf(A.a, A.b) || 1,
            u = [(A.b[0] - A.a[0]) / L, (A.b[1] - A.a[1]) / L],
            n = [-u[1], u[0]];
          const pr = (p) => [
            (p[0] - A.a[0]) * u[0] + (p[1] - A.a[1]) * u[1],
            (p[0] - A.a[0]) * n[0] + (p[1] - A.a[1]) * n[1],
          ];
          const p1 = pr(B.a),
            p2 = pr(B.b);
          if (
            Math.abs(p1[1]) < npWallT(A, A.w || 6) / 2 &&
            Math.abs(p2[1]) < npWallT(A, A.w || 6) / 2
          ) {
            const ov2 = Math.min(L, Math.max(p1[0], p2[0])) - Math.max(0, Math.min(p1[0], p2[0]));
            if (realMm(ov2) > 50)
              add(
                "⚠",
                `Two walls overlap for ${Math.round(realMm(ov2))} mm. One may be drawn twice.`,
                B,
              );
          }
        }
      const ops = objs.filter(isOpening);
      ops.forEach((o) => {
        const r = wallOf(o),
          nm = o.mark || (o.k === "window" ? "A window" : "A door");
        if (!r) add("⚠", `${nm} isn't sitting on a wall.`, o);
        else if (r.t1 < -2 || r.t2 > r.L + 2) add("⚠", `${nm} runs past the end of its wall.`, o);
      });
      const drs = objs.filter((o) => isDoorK(o) && (o.k === "door" || o.k === "door2"));
      for (let i = 0; i < drs.length; i++)
        for (let j = i + 1; j < drs.length; j++) {
          const a = bbox(drs[i]),
            b = bbox(drs[j]);
          const ix = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]),
            iy = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
          if (ix > 2 && iy > 2)
            add(
              "⚠",
              `Doors ${drs[i].mark || ""} and ${drs[j].mark || ""} may swing into each other.`.replace(
                /\s+/g,
                " ",
              ),
              drs[j],
            );
        }
      const marks = {};
      objs.forEach((o) => {
        if (o.mark) {
          (marks[o.mark] = marks[o.mark] || []).push(o);
        }
      });
      Object.entries(marks).forEach(([m, l]) => {
        if (l.length > 1) add("⚠", `${m} is used ${l.length} times.`, l[1]);
      });
      const un =
        ops.filter((o) => !o.mark).length + objs.filter((o) => isBeam(o) && !o.mark).length;
      if (un)
        add(
          "ℹ",
          `${un} door${un === 1 ? "" : "s"}, window${un === 1 ? "" : "s"} or beam${un === 1 ? "" : "s"} not numbered yet. Use 🔢 Number.`,
        );
      beamRows().forEach((r) => {
        const nm = r.mark || "A steel beam";
        if (!r.sec) add("⚠", `${nm} has no section size yet.`, r.o);
        if (r.bear < 100)
          add(
            "⚠",
            `${nm} has only ${r.bear} mm bearing. Check the engineer's calcs (usually 100–150 mm minimum).`,
            r.o,
          );
        if (r.pad === "None") add("ℹ", `${nm} has no padstones.`, r.o);
      });
      const sv = surveyItems();
      if (sv.length)
        ops.forEach((o) => {
          if (!o.mark) return;
          const it = sv.find((x) => x.ref === o.mark);
          if (!it) return;
          const W = DWS.sizeOf(it).W,
            w = openW(o);
          if (Math.abs(W - w) > 25)
            add("⚠", `${o.mark} is drawn ${w} mm wide but the survey says ${W} mm.`, o);
        });
    }
    const d = document.createElement("div");
    d.className = "dimask";
    ov.appendChild(d);
    d.innerHTML = `<div class="dimbox qtybox"><b>✅ Drawing check · ${esc((doc.pages[pg] || {}).name || "this page")}</b>${iss.length ? `<div class="who">${iss.filter((x) => x.lvl === "⚠").length} to look at. Tap Show to pick the item.</div><div class="tablewrap"><table><tbody>${iss.map((x, k) => `<tr><td>${x.lvl}</td><td>${esc(x.txt)}</td><td>${x.i >= 0 ? `<button type="button" class="btn ck-go" data-k="${k}">Show</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<div class="nothing">✓ Nothing found. Walls, openings, numbers and beams all look right.</div>`}<div class="dimbtns"><button type="button" class="btn primary ck-x">Close</button></div></div>`;
    d.querySelector(".ck-x").onclick = () => d.remove();
    d.querySelectorAll(".ck-go").forEach(
      (b) =>
        (b.onclick = () => {
          const x = iss[+b.dataset.k];
          d.remove();
          tool = "move";
          ov.querySelectorAll(".np-t[data-t]").forEach((t) =>
            t.setAttribute("aria-pressed", String(t.dataset.t === "move")),
          );
          sel = x.i;
          draw();
          reveal();
        }),
    );
  }
  /* templates: reuse paper, scale, title box and layers (and the drawing if you want) from an earlier job */
  function tplDlg() {
    const d = document.createElement("div");
    d.className = "dimask";
    ov.appendChild(d);
    const render = () => {
      const L = (S.npTpls || []).slice().sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      d.innerHTML = `<div class="dimbox"><b>📑 Templates</b><div class="who">Save this drawing's paper, scale, title box and layers to reuse on the next job. You can include what's drawn too, e.g. a standard extension layout.</div>
       ${L.length ? `<div class="flabel">Use a template</div>${L.map((t) => `<div class="attrow"><button type="button" class="incrow tp-use" data-id="${esc(t.id)}"><span><b>${esc(t.name)}</b><br><span class="who">${esc(t.d.size || "")} · ${t.d.scale ? "1:" + t.d.scale : "no scale"}${t.withObjs ? " · includes the drawing" : ""}</span></span></button><button type="button" class="iconbtn tp-del" data-id="${esc(t.id)}" aria-label="Delete template" style="color:var(--danger)">🗑</button></div>`).join("")}` : '<div class="nothing">No templates yet.</div>'}
       <div class="flabel">Save this drawing as a template</div><label>Template name<input class="tp-n" maxlength="60" placeholder="e.g. Single storey extension A3 1:50" value="${esc(q(".np-title").value.trim())}"></label><label class="inl" style="margin-top:6px"><input type="checkbox" class="tp-o"> Include what's drawn (photos and imports are left out)</label>
       <div class="dimbtns"><button type="button" class="btn tp-x">Close</button><button type="button" class="btn primary tp-save">Save template</button></div></div>`;
      d.querySelector(".tp-x").onclick = () => d.remove();
      d.querySelector(".tp-save").onclick = async () => {
        const name = d.querySelector(".tp-n").value.trim();
        if (!name) {
          toast("Give the template a name");
          return;
        }
        const wo = d.querySelector(".tp-o").checked;
        doc.pages[pg].objs = doc.objs;
        const keep = (o) => o.t !== "img";
        const tp = {
          kind: "nptpl",
          name,
          created: Date.now(),
          withObjs: wo,
          d: {
            size: doc.size,
            orient: doc.orient,
            scale: doc.scale,
            paper: doc.paper,
            w: doc.w,
            h: doc.h,
            wallH: doc.wallH || 0,
            layers: doc.layers || null,
            info: { show: !!(doc.info && doc.info.show), by: (doc.info || {}).by || "" },
            pages: doc.pages.map((p) => ({
              name: p.name,
              type: p.type || "",
              objs: wo ? JSON.parse(JSON.stringify(p.objs.filter(keep))) : [],
            })),
          },
        };
        const js = JSON.stringify(tp);
        if (js.length > 700000) {
          toast("That drawing is too big to save as a template. Try without the drawing.");
          return;
        }
        try {
          const id = "tpl-" + newId();
          await S.db.doc("todos/" + id).set(JSON.parse(js));
          S.npTpls = (S.npTpls || []).concat([Object.assign({ id }, tp)]);
          toast("Template saved");
          render();
        } catch (e) {
          toast("Couldn't save the template");
        }
      };
      d.querySelectorAll(".tp-del").forEach(
        (b) =>
          (b.onclick = async () => {
            if (b.dataset.armed !== "1") {
              b.dataset.armed = "1";
              b.textContent = "Sure?";
              b.style.width = "auto";
              return;
            }
            try {
              await S.db.doc("todos/" + b.dataset.id).delete();
              S.npTpls = (S.npTpls || []).filter((x) => x.id !== b.dataset.id);
              render();
            } catch (e) {
              toast("Couldn't delete");
            }
          }),
      );
      d.querySelectorAll(".tp-use").forEach(
        (b) =>
          (b.onclick = () => {
            const t = (S.npTpls || []).find((x) => x.id === b.dataset.id);
            if (!t) return;
            const empty = doc.pages.every(
              (p) => (p === doc.pages[pg] ? doc.objs : p.objs).length === 0,
            );
            const apply = (replace) => {
              snap();
              const D = t.d;
              Object.assign(doc, {
                size: D.size,
                orient: D.orient,
                scale: D.scale,
                paper: D.paper,
                w: D.w,
                h: D.h,
              });
              if (D.wallH) doc.wallH = D.wallH;
              if (D.layers) doc.layers = JSON.parse(JSON.stringify(D.layers));
              doc.info = Object.assign(doc.info || {}, D.info);
              if (t.withObjs) {
                const pages = D.pages.map((p) => ({
                  name: p.name,
                  type: p.type,
                  objs: JSON.parse(JSON.stringify(p.objs)),
                }));
                if (replace) {
                  doc.pages = pages;
                  pg = 0;
                  doc.objs = doc.pages[0].objs;
                } else {
                  doc.pages[pg].objs = doc.objs;
                  doc.pages.push(...pages);
                }
              }
              dirty = true;
              d.remove();
              size();
              fit();
              drawPages();
              draw();
              toast("Template applied: " + t.name);
            };
            if (empty || !t.withObjs) {
              apply(true);
              return;
            }
            d.innerHTML = `<div class="dimbox"><b>Use “${esc(t.name)}”</b><div class="who">This drawing already has things on it.</div><div class="dimbtns" style="flex-direction:column;align-items:stretch"><button type="button" class="btn primary tp-add">Add the template's pages after mine</button><button type="button" class="btn tp-rep" style="color:var(--danger)">Replace my drawing with the template</button><button type="button" class="btn tp-c">Cancel</button></div></div>`;
            d.querySelector(".tp-add").onclick = () => apply(false);
            d.querySelector(".tp-rep").onclick = () => apply(true);
            d.querySelector(".tp-c").onclick = () => render();
          }),
      );
    };
    render();
  }
  {
    const bb = q(".np-build");
    if (bb)
      bb.addEventListener("click", (e) => {
        const b = e.target.closest("[data-bt]");
        if (!b) return;
        const a = b.dataset.bt;
        if (a === "beam") {
          pickShape("beam");
          toast(
            "Draw the beam from one bearing to the other. Then 📋 Schedules to pick its size and padstones.",
          );
        } else if (a === "dimall") {
          const any = doc.objs.some((x) => x.t === "dim" && x.allW);
          if (!any) dimAllWalls(false);
          else {
            const d = document.createElement("div");
            d.className = "dimask";
            ov.appendChild(d);
            d.innerHTML = `<div class="dimbox"><b>📏 Wall dimensions</b><div class="dimbtns" style="flex-direction:column;align-items:stretch"><button type="button" class="btn primary da-add">Add to walls that haven't got any</button><button type="button" class="btn da-rem">Take all automatic wall dimensions off</button><button type="button" class="btn da-x">Cancel</button></div></div>`;
            d.querySelector(".da-add").onclick = () => {
              d.remove();
              dimAllWalls(false);
            };
            d.querySelector(".da-rem").onclick = () => {
              d.remove();
              dimAllWalls(true);
            };
            d.querySelector(".da-x").onclick = () => d.remove();
          }
        } else if (a === "num") {
          const any = doc.objs.some((x) => x.mark);
          if (!any) numberAll(false);
          else {
            const d = document.createElement("div");
            d.className = "dimask";
            ov.appendChild(d);
            d.innerHTML = `<div class="dimbox"><b>🔢 Numbers</b><div class="who">Windows W1, W2… doors D1, D2… steel beams B1, B2…, top to bottom, left to right.</div><div class="dimbtns" style="flex-direction:column;align-items:stretch"><button type="button" class="btn primary nm-new">Number the new ones only</button><button type="button" class="btn nm-all">Renumber everything</button><button type="button" class="btn nm-off">Take the numbers off</button><button type="button" class="btn nm-x">Cancel</button></div></div>`;
            d.querySelector(".nm-new").onclick = () => {
              d.remove();
              numberAll(false);
            };
            d.querySelector(".nm-all").onclick = () => {
              d.remove();
              numberAll(true);
            };
            d.querySelector(".nm-off").onclick = () => {
              d.remove();
              snap();
              doc.objs.forEach((o) => delete o.mark);
              dirty = true;
              draw();
            };
            d.querySelector(".nm-x").onclick = () => d.remove();
          }
        } else if (a === "sched") schedDlg();
        else if (a === "stairb") stairBuilder(null);
        else if (a === "secbu") buDlg(null);
        else if (a === "grid") gridDlg();
        else if (a === "elev") elevFromWall();
        else if (a === "elev3d") elevMenu();
        else if (a === "cupb") cupbDlg();
        else if (a === "cupb3d") cupb3d();
        else if (a === "retw") retwDlg();
        else if (a === "cupbpack") {
          const cp =
            doc.pages[pg] && doc.pages[pg].cupb ? doc.pages[pg] : doc.pages.find((x) => x.cupb);
          if (!cp) toast("Draw a cupboard first with 🗄️ Cupboards, then tap 🪚 Workshop pack");
          else
            cbpOpen(cp.cupb, {
              client: (doc.info || {}).client || "",
              walls: doc.pages.filter((x) => x.cupb).map((x) => x.cupb),
              /* each cupboard's drawing page as drawn, for the pack */
              drawings: async (list) => {
                doc.pages[pg].objs = doc.objs;
                const k = Math.min(150 / 25.4 / NP_U, 3200 / Math.max(doc.w, doc.h));
                const out = [];
                for (const one of list) {
                  const i = doc.pages.findIndex((x) => x.cupb === one);
                  if (i < 0) continue;
                  const oc = await renderPage(i, k);
                  out.push({
                    sp: one,
                    name: doc.pages[i].name,
                    url: oc.toDataURL("image/jpeg", 0.88),
                    w: doc.w / NP_U,
                    h: doc.h / NP_U,
                  });
                }
                return out;
              },
              /* a 3D view, in the look chosen for it */
              img3d: (one, open) => {
                const p0 = doc.pages.find((x) => x.cupb === one);
                const cv = document.createElement("canvas");
                cv.width = 1400;
                cv.height = 1000;
                cb3Draw(cv, one, (p0 && p0.cupbLook) || cb3LookFor(one), open, -0.45);
                return cv.toDataURL("image/jpeg", 0.88);
              },
            });
        } else if (a === "check") checkDlg();
        else if (a === "tpl") tplDlg();
        else if (a === "rev") q(".np-info").click();
      });
  }

  /* type an exact length and angle straight after drawing a line or wall */
  let lenObj = null,
    lbField = null,
    lbFresh = false;
  /* the length bar small (just a tag) and its extras (which way, number pad) shown – remembered when the browser can */
  const lbPref = (k) => {
    try {
      return localStorage.getItem(k) === "1";
    } catch (e) {
      return false;
    }
  };
  let lbSmall = true,
    lbBigFor = null,
    lbMore = lbPref("np.lbmore");
  function lbApply() {
    lb.classList.toggle("nlb-small", lbSmall);
    lb.querySelector(".nlb-extra").hidden = !lbMore;
    lb.querySelector(".nlb-morebtn").setAttribute("aria-expanded", String(lbMore));
    const box = lb.classList.contains("nlb-box"),
      L = lb.querySelector(".nlb-l").value,
      A = lb.querySelector(".nlb-a").value;
    const sum = lb.querySelector(".nlb-sum");
    sum.hidden = !lbSmall;
    sum.textContent = box ? `📏 ${L} × ${A} mm` : `📏 ${L} mm · ${A}°`;
  }
  const lbKeep = (k, v) => {
    try {
      localStorage.setItem(k, v ? "1" : "0");
    } catch (e) {}
  };
  const lb = q(".np-lenbar");
  function showLenBar(o, open) {
    if (!doc.scale || !o || !o.a || !o.b) {
      lb.hidden = true;
      return;
    }
    if (open) lbBigFor = o;
    lbSmall = lbBigFor !== o;
    lenObj = o;
    const box = o.t === "rect";
    lb.classList.toggle("nlb-box", box);
    lb.querySelector(".nlb-ll").textContent = box ? "Width" : "Length";
    lb.querySelector(".nlb-al").textContent = box ? "× Depth" : "Angle";
    lb.querySelector(".nlb-au").textContent = box ? "mm" : "°";
    lb.querySelector(".nlb-dirs").hidden = box;
    lb.querySelector(".nlb-next").hidden = box;
    lbField = lb.querySelector(".nlb-l");
    lbFresh = true;
    if (box) {
      lb.querySelector(".nlb-l").value = Math.round(realMm(Math.abs(o.b[0] - o.a[0])));
      lb.querySelector(".nlb-a").value = Math.round(realMm(Math.abs(o.b[1] - o.a[1])));
      lbApply();
      lb.hidden = false;
      return;
    }
    const L = realMm(lenOf(o.a, o.b));
    let an = (Math.atan2(-(o.b[1] - o.a[1]), o.b[0] - o.a[0]) * 180) / Math.PI;
    if (an < 0) an += 360;
    lb.querySelector(".nlb-l").value = Math.round(L);
    lb.querySelector(".nlb-a").value = Math.round(an * 10) / 10;
    lbApply();
    lb.hidden = false;
  }
  lb.querySelector(".nlb-x").onclick = () => {
    /* a "Next" one that never got a length is taken away again */
    if (lenObj && lenOf(lenObj.a, lenObj.b) < 1e-6) {
      const k = doc.objs.indexOf(lenObj);
      if (k >= 0) doc.objs.splice(k, 1);
      draw();
    }
    lb.hidden = true;
    lenObj = null;
  };
  /* the size bar: anything with a real size – doors and openings (width, and where along the wall), windows (width and
     where along the wall), everything else boxy (width × depth) – typed, or picked from the sizes it usually comes in */
  function opbEl() {
    return q(".np-opbar");
  }
  function opSt() {
    const e = opbEl();
    if (!e.__st) e.__st = { o: null, pin: false };
    return e.__st;
  }
  function opKind(o) {
    if (o && o.t === "img" && doc.scale) return "img";
    if (!o || o.t !== "shape" || !o.a || !o.b) return "";
    if (NP_OPENK.has(o.k)) return "open";
    if (o.k === "window") return "win";
    if (NP_REAL[o.k] && npBoxy(o) && NP_REAL[o.k].length > 1) return "box";
    return "";
  }
  /* a window's ends along its long side (it's a box, maybe turned) */
  function winEnds(o) {
    const x0 = Math.min(o.a[0], o.b[0]),
      y0 = Math.min(o.a[1], o.b[1]),
      w = Math.abs(o.b[0] - o.a[0]),
      h = Math.abs(o.b[1] - o.a[1]),
      c = [x0 + w / 2, y0 + h / 2],
      r = o.r || 0,
      L = Math.max(w, h) / 2,
      d = w >= h ? [Math.cos(r), Math.sin(r)] : [-Math.sin(r), Math.cos(r)];
    return {
      a: [c[0] - d[0] * L, c[1] - d[1] * L],
      b: [c[0] + d[0] * L, c[1] + d[1] * L],
      c,
      w,
      h,
    };
  }
  function opWall(o) {
    let best = null,
      bd = Infinity;
    const m = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
    doc.objs.concat(rsWallsAsShapes(doc.objs)).forEach((x) => {
      if (!npIsWall(x) || !x.a || !x.b) return;
      const dx = x.b[0] - x.a[0],
        dy = x.b[1] - x.a[1],
        L = Math.hypot(dx, dy) || 1,
        u = [dx / L, dy / L],
        n = [-u[1], u[0]];
      const par =
        Math.abs((o.b[0] - o.a[0]) * n[0] + (o.b[1] - o.a[1]) * n[1]) / (lenOf(o.a, o.b) || 1);
      if (par > 0.25) return;
      const t = (m[0] - x.a[0]) * u[0] + (m[1] - x.a[1]) * u[1],
        d = (m[0] - x.a[0]) * n[0] + (m[1] - x.a[1]) * n[1];
      const T = npWallT(x, x.w || 6);
      if (t < -1 || t > L + 1 || Math.abs(d) > T / 2 + 4 / s) return;
      if (Math.abs(d) < bd) {
        bd = Math.abs(d);
        best = { x, u, n, L, d };
      }
    });
    return best;
  }
  /* along-the-wall numbers for a door or window: where its near edge is, and what's left to the other end */
  const opAlong = (w, e) => {
    const ta = (e.a[0] - w.x.a[0]) * w.u[0] + (e.a[1] - w.x.a[1]) * w.u[1],
      tb = (e.b[0] - w.x.a[0]) * w.u[0] + (e.b[1] - w.x.a[1]) * w.u[1];
    return { ta, tb, t0: Math.min(ta, tb), t1: Math.max(ta, tb) };
  };
  function opBar(o, force, open) {
    if (drag) return;
    const bar = opbEl(),
      st = opSt(),
      kind = opKind(o);
    if (!kind || !doc.scale) {
      if (!force && !(st.pin && !o)) {
        bar.hidden = true;
        st.o = null;
      }
      return;
    }
    st.pin = !!force;
    /* don't overwrite what's being typed */
    if (st.o === o && !bar.hidden && bar.contains(document.activeElement)) return;
    st.o = o;
    const isImg = kind === "img";
    bar
      .querySelectorAll(".nob-std,.nob-wl,.nob-w,.nob-dg,.nob-set")
      .forEach((e) => (e.hidden = isImg));
    bar.querySelectorAll(".nob-mm").forEach((e) => (e.hidden = isImg));
    bar.querySelector(".nob-chk").hidden = !isImg;
    bar.querySelector(".nob-i").hidden = !isImg;
    if (isImg) {
      bar.querySelectorAll(".nob-pg").forEach((e) => (e.hidden = true));
      bar.querySelector(".nob-t").textContent = "🖼 Imported drawing";
      const im = loadImg(o.src);
      const nw = (im && im.naturalWidth) || 0,
        cw = (o.crop && o.crop.w) || 1;
      const actual = nw ? o.w / (cw * nw) : 0,
        want = o.mmpp ? (o.mmpp * NP_U) / doc.scale : 0;
      const off = want && actual ? actual / want - 1 : 0;
      bar.querySelector(".nob-i").textContent = o.mmpp
        ? (o.srcSc ? "Drawn at 1:" + o.srcSc + " · " : "Scale measured · ") +
          "on this page at 1:" +
          doc.scale +
          (Math.abs(off) < 0.01
            ? " · ✓ to scale"
            : " · ⚠ " +
              Math.round(Math.abs(off) * 100) +
              "% " +
              (off > 0 ? "too big" : "too small"))
        : "Not to scale – measure something you know to set it";
      bar.querySelector(".nob-fix").hidden = !(o.mmpp && Math.abs(off) >= 0.01);
      lb.hidden = true;
      nobApply(
        o,
        open,
        "🖼 Imported drawing" +
          (o.mmpp ? (Math.abs(off) < 0.01 ? " · to scale" : " · ⚠ not to scale") : ""),
      );
      bar.hidden = false;
      return;
    }
    bar.querySelector(".nob-fix").hidden = true;
    const name = npSymLabel(o.k) || "Size";
    bar.querySelector(".nob-t").textContent =
      (kind === "open" ? "🚪 " : kind === "win" ? "🪟 " : "📐 ") + name;
    /* the standard sizes it comes in */
    const std = NP_STD[o.k] || [];
    const sel = bar.querySelector(".nob-std");
    sel.hidden = !std.length;
    sel.innerHTML =
      `<option value="">Standard sizes…</option>` +
      std
        .map(
          ([l, w, d], i) =>
            `<option value="${i}">${esc(l || (d ? w + " × " + d : w + " mm"))}</option>`,
        )
        .join("");
    let W, D, w2;
    if (kind === "open") W = realMm(lenOf(o.a, o.b));
    else if (kind === "win") {
      const e = winEnds(o);
      W = realMm(Math.max(e.w, e.h));
    } else {
      W = realMm(Math.abs(o.b[0] - o.a[0]));
      D = realMm(Math.abs(o.b[1] - o.a[1]));
    }
    bar.querySelector(".nob-wl").textContent = kind === "box" ? "Width" : "Width";
    bar.querySelector(".nob-w").value = Math.round(W);
    bar.querySelectorAll(".nob-dg").forEach((e) => (e.hidden = kind !== "box"));
    if (kind === "box") bar.querySelector(".nob-d").value = Math.round(D);
    /* where along its wall, for doors and windows */
    if (kind !== "box") {
      const e = kind === "win" ? winEnds(o) : o;
      w2 = opWall(e);
    }
    bar.querySelectorAll(".nob-pg").forEach((e) => (e.hidden = !w2));
    if (w2) {
      const A = opAlong(w2, kind === "win" ? winEnds(o) : o);
      bar.querySelector(".nob-p").value = Math.round(realMm(A.t0));
      bar.querySelector(".nob-o").textContent =
        "· " + npFmtLen(Math.round(realMm(w2.L - A.t1))) + " to the other end";
    }
    lb.hidden = true;
    nobApply(
      o,
      open,
      (kind === "open" ? "🚪 " : kind === "win" ? "🪟 " : "📐 ") +
        Math.round(W) +
        (kind === "box" ? " × " + Math.round(D) : "") +
        " mm",
    );
    bar.hidden = false;
  }
  /* the size bar small (just its size, tap to open) unless it has been opened for this thing */
  function nobApply(o, open, txt) {
    const st = opSt(),
      bar = opbEl();
    if (open) st.bigFor = o;
    const small = st.bigFor !== o;
    bar.classList.toggle("nob-small", small);
    const sb = bar.querySelector(".nob-sum");
    sb.hidden = !small;
    sb.textContent = txt;
  }
  opbEl().querySelector(".nob-sum").onclick = () => {
    const st = opSt();
    if (st.o) opBar(st.o, true, true);
  };
  opbEl().querySelector(".nob-min").onclick = () => {
    const st = opSt();
    st.bigFor = null;
    if (st.o) nobApply(st.o, false, opbEl().querySelector(".nob-sum").textContent);
  };
  opbEl().querySelector(".nob-x").onclick = () => {
    opbEl().hidden = true;
    opSt().o = null;
    opSt().pin = false;
  };
  /* an imported drawing: resize it by f about its middle, so the rest stays where it was */
  const imgScaleBy = (o, f) => {
    snap();
    const cx = o.x + o.w / 2,
      cy = o.y + o.h / 2;
    o.w *= f;
    o.h *= f;
    o.x = cx - o.w / 2;
    o.y = cy - o.h / 2;
    dirty = true;
    opSt().o = null;
    draw();
    opBar(o, true);
  };
  opbEl().querySelector(".nob-fix").onclick = () => {
    const o = opSt().o;
    if (!o || o.t !== "img" || !o.mmpp) return;
    const im = loadImg(o.src);
    const nw = im && im.naturalWidth;
    if (!nw) return;
    const actual = o.w / (((o.crop && o.crop.w) || 1) * nw);
    imgScaleBy(o, (o.mmpp * NP_U) / doc.scale / actual);
    toast("Back to scale: 1:" + doc.scale + " on this page");
  };
  opbEl().querySelector(".nob-chk").onclick = () => {
    const o = opSt().o;
    if (!o || o.t !== "img") return;
    const im = loadImg(o.src);
    if (!(im.complete && im.naturalWidth)) {
      toast("Still loading, try again in a moment");
      return;
    }
    cropDlg(im, { check: true, crop: o.crop }, (res) => {
      if (!res.mmpp) return;
      const nw = im.naturalWidth;
      const actual = o.w / (((o.crop && o.crop.w) || 1) * nw);
      const was = o.mmpp;
      o.mmpp = res.mmpp;
      imgScaleBy(o, (res.mmpp * NP_U) / doc.scale / actual);
      toast(
        was && Math.abs(res.mmpp / was - 1) < 0.01
          ? "✓ The scale was right – it measures true at 1:" + doc.scale
          : "Scale set from your measurement – now true at 1:" + doc.scale + " on this page",
      );
    });
  };
  /* a standard size picked: fill it in and set it */
  opbEl().querySelector(".nob-std").onchange = (e) => {
    const o = opSt().o;
    const it = o && (NP_STD[o.k] || [])[+e.target.value];
    if (!it) return;
    opbEl().querySelector(".nob-w").value = it[1];
    if (it[2]) opbEl().querySelector(".nob-d").value = it[2];
    opbEl().requestSubmit ? opbEl().requestSubmit() : opbEl().onsubmit(new Event("submit"));
  };
  opbEl().onsubmit = (e) => {
    e.preventDefault();
    const bar = opbEl(),
      o = opSt().o,
      kind = opKind(o);
    if (!o || doc.objs.indexOf(o) < 0 || !kind) {
      bar.hidden = true;
      return;
    }
    const W = parseFloat(bar.querySelector(".nob-w").value),
      D = parseFloat(bar.querySelector(".nob-d").value);
    if (!(W > 0) || (kind === "box" && !(D > 0))) {
      toast("Type the size in mm");
      return;
    }
    snap();
    const Wu = toUnits(W);
    const P = parseFloat(bar.querySelector(".nob-p").value);
    let msg = npSymLabel(o.k) + " " + npFmtLen(W) + (kind === "box" ? " × " + npFmtLen(D) : "");
    if (kind === "open") {
      const w = opWall(o);
      if (w) {
        const A = opAlong(w, o);
        let t0 = P >= 0 && !bar.querySelector(".nob-p").hidden ? toUnits(P) : A.t0;
        if (t0 + Wu > w.L) {
          toast("That runs past the end of the wall – moved to fit");
          t0 = Math.max(0, w.L - Wu);
        }
        const at = (t) => [
          w.x.a[0] + w.u[0] * t + w.n[0] * w.d,
          w.x.a[1] + w.u[1] * t + w.n[1] * w.d,
        ];
        /* the same way round as before, so the door still opens the same way */
        if (A.ta <= A.tb) {
          o.a = at(t0);
          o.b = at(t0 + Wu);
        } else {
          o.a = at(t0 + Wu);
          o.b = at(t0);
        }
        msg += ", " + npFmtLen(Math.round(realMm(t0))) + " from the wall end";
      } else {
        const L0 = lenOf(o.a, o.b) || 1;
        o.b = [o.a[0] + ((o.b[0] - o.a[0]) / L0) * Wu, o.a[1] + ((o.b[1] - o.a[1]) / L0) * Wu];
      }
    } else if (kind === "win") {
      /* the long side becomes W, about the middle; then slid along the wall to its place */
      const e0 = winEnds(o);
      const sx = Math.sign(o.b[0] - o.a[0]) || 1,
        sy = Math.sign(o.b[1] - o.a[1]) || 1;
      if (e0.w >= e0.h) {
        o.a = [e0.c[0] - (sx * Wu) / 2, o.a[1]];
        o.b = [e0.c[0] + (sx * Wu) / 2, o.b[1]];
      } else {
        o.a = [o.a[0], e0.c[1] - (sy * Wu) / 2];
        o.b = [o.b[0], e0.c[1] + (sy * Wu) / 2];
      }
      const e1 = winEnds(o),
        w = opWall(e1);
      if (w && P >= 0 && !bar.querySelector(".nob-p").hidden) {
        const A = opAlong(w, e1);
        let t0 = toUnits(P);
        if (t0 + Wu > w.L) {
          toast("That runs past the end of the wall – moved to fit");
          t0 = Math.max(0, w.L - Wu);
        }
        const dt = t0 - A.t0;
        o.a = [o.a[0] + w.u[0] * dt, o.a[1] + w.u[1] * dt];
        o.b = [o.b[0] + w.u[0] * dt, o.b[1] + w.u[1] * dt];
        msg += ", " + npFmtLen(Math.round(realMm(t0))) + " from the wall end";
      }
    } else {
      /* a box: W across, D the other way, about its middle (it keeps any turn) */
      const cx = (o.a[0] + o.b[0]) / 2,
        cy = (o.a[1] + o.b[1]) / 2,
        sx = Math.sign(o.b[0] - o.a[0]) || 1,
        sy = Math.sign(o.b[1] - o.a[1]) || 1,
        Du = toUnits(D);
      o.a = [cx - (sx * Wu) / 2, cy - (sy * Du) / 2];
      o.b = [cx + (sx * Wu) / 2, cy + (sy * Du) / 2];
    }
    dirty = true;
    opSt().o = null;
    draw();
    opBar(o, true);
    toast(msg);
  };
  /* set the line / wall being typed to length L mm at angle A° (anticlockwise from pointing right) */
  const setLen = (o, L, A) => {
    snap();
    const r = ((A || 0) * Math.PI) / 180;
    const U = toUnits(L);
    o.b = [o.a[0] + Math.cos(r) * U, o.a[1] - Math.sin(r) * U];
    if (npIsWall(o)) {
      weldWall(o);
      orientCavity(o);
    }
    dirty = true;
  };
  lb.onsubmit = (e) => {
    e.preventDefault();
    const o = lenObj;
    if (!o || doc.objs.indexOf(o) < 0) {
      lb.hidden = true;
      return;
    }
    const L = parseFloat(lb.querySelector(".nlb-l").value),
      A = parseFloat(lb.querySelector(".nlb-a").value);
    if (!(L > 0)) return;
    if (o.t === "rect") {
      if (!(A > 0)) return;
      snap();
      const sx = o.b[0] < o.a[0] ? -1 : 1,
        sy = o.b[1] < o.a[1] ? -1 : 1;
      o.b = [o.a[0] + sx * toUnits(L), o.a[1] + sy * toUnits(A)];
      dirty = true;
      draw();
      lb.hidden = true;
      toast("Box set to " + npFmtLen(L) + " × " + npFmtLen(A));
      return;
    }
    setLen(o, L, A);
    draw();
    lb.hidden = true;
    toast("Set to " + npFmtLen(L));
  };
  /* which way: right, up, left, down */
  lb.querySelectorAll(".nlb-dir").forEach(
    (b) =>
      (b.onclick = () => {
        lb.querySelector(".nlb-a").value = b.dataset.a;
        const o = lenObj;
        const L = parseFloat(lb.querySelector(".nlb-l").value);
        if (o && doc.objs.indexOf(o) >= 0 && L > 0) {
          setLen(o, L, +b.dataset.a);
          draw();
        }
      }),
  );
  /* the number pad: big keys for a finger, typing into the box last tapped (the length to start with) */
  lb.querySelectorAll(".nlb-l,.nlb-a").forEach((x) =>
    x.addEventListener("focus", () => {
      lbField = x;
      lbFresh = false;
    }),
  );
  lb.querySelector(".nlb-min").onclick = () => {
    lbSmall = true;
    lbBigFor = null;
    lbApply();
  };
  lb.querySelector(".nlb-sum").onclick = () => {
    lbSmall = false;
    lbBigFor = lenObj;
    lbApply();
  };
  lb.querySelector(".nlb-morebtn").onclick = () => {
    lbMore = !lbMore;
    lbKeep("np.lbmore", lbMore);
    lbApply();
  };
  lb.querySelectorAll(".nlb-l,.nlb-a").forEach((x) => x.addEventListener("input", lbApply));
  lb.querySelector(".nlb-padb").onclick = () => {
    const pad = lb.querySelector(".nlb-pad");
    pad.hidden = !pad.hidden;
    lb.querySelector(".nlb-padb").setAttribute("aria-pressed", String(!pad.hidden));
    try {
      localStorage.setItem("np.pad", pad.hidden ? "0" : "1");
    } catch (e) {}
  };
  {
    /* shut to start with (James, Nov 2026: "I don't always need that"), unless it was left open last time */
    let on = false;
    try {
      on = localStorage.getItem("np.pad") === "1";
    } catch (e) {}
    if (on) {
      lb.querySelector(".nlb-pad").hidden = false;
      lb.querySelector(".nlb-padb").setAttribute("aria-pressed", "true");
    }
  }
  const lbKey = (k) => {
    const f = lbField || lb.querySelector(".nlb-l");
    if (lbFresh) {
      f.value = "";
      lbFresh = false;
    }
    if (k === "⌫") f.value = f.value.slice(0, -1);
    else if (k !== "." || !f.value.includes(".")) f.value += k;
  };
  lb.querySelectorAll(".nlb-k").forEach((b) => (b.onclick = () => lbKey(b.dataset.k)));
  /* on a keyboard: just type the number after drawing, Enter to set */
  ov.addEventListener(
    "keydown",
    (e) => {
      if (lb.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT"))
        return;
      if (/^[0-9.]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        if (lbSmall) {
          lbSmall = false;
          lbBigFor = lenObj;
          lbApply();
        }
        const f = lb.querySelector(".nlb-l");
        f.value = e.key;
        lbFresh = false;
        f.focus();
      }
    },
    true,
  );
  /* Next ➜: set this one, then start another of the same kind from its end (type a whole room from a laser measure) */
  lb.querySelector(".nlb-next").onclick = () => {
    const o = lenObj;
    if (!o || doc.objs.indexOf(o) < 0) return;
    const L = parseFloat(lb.querySelector(".nlb-l").value),
      A = parseFloat(lb.querySelector(".nlb-a").value);
    if (!(L > 0)) {
      toast("Type the length first");
      return;
    }
    setLen(o, L, A);
    const n = JSON.parse(JSON.stringify(o));
    n.a = o.b.slice();
    n.b = o.b.slice();
    delete n.lab;
    doc.objs.push(n);
    lenObj = n;
    lb.querySelector(".nlb-l").value = "";
    draw();
    lb.querySelector(".nlb-l").focus();
    toast(npFmtLen(L) + " set. Type the next length and angle.");
  };
  /* CAD drafting: wall runs, trim, extend, corner and offset */
  let pwk = "wall";
  q(".np-pwk").onchange = (e) => {
    pwk = e.target.value;
  };
  function addRun(a, b) {
    snap();
    let o;
    if (pwk === "line") o = { t: "line", a: a.slice(), b: b.slice(), c: col, w: pwFor(wid) };
    else {
      o = { t: "shape", k: pwk, a: a.slice(), b: b.slice(), c: col, w: pwFor(2) };
      if (doc.scale)
        o.th = Math.max(
          6,
          toUnits(pwk === "cavity" ? 350 : pwk === "tstud" ? lastStud.sd || 100 : 100),
        );
      if (pwk === "tstud") {
        o.sd = lastStud.sd || 100;
        o.cc = lastStud.cc || 400;
      }
    }
    if (npIsWall(o) && doc.pages[pg].wallSt) o.st = doc.pages[pg].wallSt;
    doc.objs.push(o);
    if (npIsWall(o)) {
      weldWall(o);
      orientCavity(o);
    }
    dirty = true;
  }
  q(".np-pwclose").onclick = () => {
    if (chain.length < 3) return;
    addRun(chain[chain.length - 1], chain[0]);
    chain = [];
    chainUI();
    draw();
    toast("Closed up");
    setTimeout(() => findRooms(true), 60);
  };
  const isSegObj = (o) =>
    o &&
    o.a &&
    o.b &&
    !npBoxy(o) &&
    o.t !== "dim" &&
    o.t !== "ang" &&
    o.t !== "rect" &&
    o.t !== "circle" &&
    !(o.t === "shape" && (NP_OPENK.has(o.k) || o.k === "door"));
  function allSegs(skip) {
    const out = [];
    doc.objs.forEach((o, i) => {
      if (i === skip || (doc.layers && lyHid(o))) return;
      if (o.t === "room") {
        o.p.forEach((q2, k) => out.push([q2, o.p[(k + 1) % o.p.length]]));
        return;
      }
      if (o.t === "rect" || (npBoxy(o) && o.t === "shape" && !NP_OPENK.has(o.k))) {
        if (o.t !== "rect") return;
        const [x, y, w, h] = baseBox(o),
          c = [x + w / 2, y + h / 2],
          r = o.r || 0;
        const cs = [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ].map((q2) => rot(q2, c, r));
        cs.forEach((q2, k) => out.push([q2, cs[(k + 1) % 4]]));
        return;
      }
      if (isSegObj(o)) out.push([o.a, o.b]);
    });
    return out;
  }
  const segX = (a, b, c, d) => {
    const d1 = [b[0] - a[0], b[1] - a[1]],
      d2 = [d[0] - c[0], d[1] - c[1]];
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) return null;
    const r = [c[0] - a[0], c[1] - a[1]];
    return { t: (r[0] * d2[1] - r[1] * d2[0]) / den, u: (r[0] * d1[1] - r[1] * d1[0]) / den };
  };
  function trimAt(i, p) {
    const o = doc.objs[i];
    const d = [o.b[0] - o.a[0], o.b[1] - o.a[1]],
      L2 = d[0] * d[0] + d[1] * d[1] || 1;
    const tp = ((p[0] - o.a[0]) * d[0] + (p[1] - o.a[1]) * d[1]) / L2;
    const ts = allSegs(i)
      .map(([c, e]) => segX(o.a, o.b, c, e))
      .filter((x) => x && x.t > 0.001 && x.t < 0.999 && x.u >= -0.001 && x.u <= 1.001)
      .map((x) => x.t)
      .sort((x, y) => x - y);
    if (!ts.length) {
      toast("Nothing crosses it there. Use 🗑 Delete to remove the whole line");
      return;
    }
    let lo = 0,
      hi = 1;
    ts.forEach((t) => {
      if (t < tp) lo = t;
      else if (t > tp && hi === 1) hi = t;
    });
    const P = (t) => [o.a[0] + d[0] * t, o.a[1] + d[1] * t];
    snap();
    if (lo === 0 && hi === 1) {
      toast("Nothing crosses it");
      undo.pop();
      return;
    }
    if (lo === 0) o.a = P(hi);
    else if (hi === 1) o.b = P(lo);
    else {
      const c2 = JSON.parse(JSON.stringify(o));
      o.b = P(lo);
      c2.a = P(hi);
      delete c2.gid;
      doc.objs.push(c2);
    }
    dirty = true;
    draw();
    toast("Trimmed");
  }
  function extendAt(i, p) {
    const o = doc.objs[i];
    const endA = lenOf(p, o.a) < lenOf(p, o.b);
    const from = endA ? o.a : o.b,
      other = endA ? o.b : o.a;
    const d = [from[0] - other[0], from[1] - other[1]];
    const L = Math.hypot(d[0], d[1]) || 1;
    const u = [d[0] / L, d[1] / L];
    let best = Infinity,
      bp = null;
    allSegs(i).forEach(([c, e]) => {
      const x = segX(from, [from[0] + u[0], from[1] + u[1]], c, e);
      if (!x || x.u < -0.001 || x.u > 1.001 || x.t <= 1e-6) return;
      const wallX = npIsWall(o) ? 0 : 0;
      if (x.t < best) {
        best = x.t;
        bp = [from[0] + u[0] * x.t, from[1] + u[1] * x.t];
      }
    });
    if (!bp) {
      toast("Nothing to stretch to in that direction");
      return;
    }
    snap();
    if (endA) o.a = bp;
    else o.b = bp;
    if (npIsWall(o)) {
      weldWall(o);
      orientCavity(o);
    }
    dirty = true;
    draw();
    toast("Extended " + (doc.scale ? npFmtLen(realMm(best)) : ""));
  }
  /* walls joined end to end with this wall (or lines with this line): [index, its end, this one's end, where its
     end was, where its far end is] – they stretch with it when it is pushed or pulled, so the corners stay joined */
  function joinedEnds(i) {
    const o = doc.objs[i];
    if (!isSegObj(o) || o.bend) return [];
    const out = [];
    doc.objs.forEach((x, j) => {
      if (j === i || !isSegObj(x) || x.bend || x.lk || (doc.layers && lyOff(x))) return;
      if (!!npIsWall(o) !== !!npIsWall(x)) return;
      ["a", "b"].forEach((E) =>
        ["a", "b"].forEach((M) => {
          if (lenOf(x[E], o[M]) < 0.75)
            out.push([j, E, M, x[E].slice(), x[E === "a" ? "b" : "a"].slice()]);
        }),
      );
    });
    return out;
  }
  function cornerJoin(i, p, j, q2) {
    const A = doc.objs[i],
      B = doc.objs[j];
    const x = segX(A.a, A.b, B.a, B.b);
    if (!x) {
      toast("Those two are parallel, so they can't meet");
      return;
    }
    const P = [A.a[0] + (A.b[0] - A.a[0]) * x.t, A.a[1] + (A.b[1] - A.a[1]) * x.t];
    snap();
    const keep = (o, tap) => {
      const da = lenOf(tap, o.a),
        db = lenOf(tap, o.b);
      /* keep the end the user tapped near, move the other to the corner */ const sa =
        (P[0] - o.a[0]) * (o.b[0] - o.a[0]) + (P[1] - o.a[1]) * (o.b[1] - o.a[1]);
      const tParam = sa / ((o.b[0] - o.a[0]) ** 2 + (o.b[1] - o.a[1]) ** 2 || 1);
      if (tParam <= 0) o.a = P.slice();
      else if (tParam >= 1) o.b = P.slice();
      else {
        const tTap =
          ((tap[0] - o.a[0]) * (o.b[0] - o.a[0]) + (tap[1] - o.a[1]) * (o.b[1] - o.a[1])) /
          ((o.b[0] - o.a[0]) ** 2 + (o.b[1] - o.a[1]) ** 2 || 1);
        if (tTap < tParam) o.b = P.slice();
        else o.a = P.slice();
      }
    };
    keep(A, p);
    keep(B, q2);
    [A, B].forEach((o) => {
      if (npIsWall(o)) {
        weldWall(o);
        orientCavity(o);
      }
    });
    const ck = q(".np-ck").value;
    if (ck && A.t === "line" && B.t === "line" && !A.bend && !B.bend) {
      const v = parseFloat(q(".np-cks").value) || 0;
      const d0 = doc.scale ? toUnits(v) : v;
      const endAt = (o) => (lenOf(o.a, P) < lenOf(o.b, P) ? "a" : "b");
      const eA = endAt(A),
        eB = endAt(B);
      const far = (o, e) => o[e === "a" ? "b" : "a"];
      const LA = lenOf(P, far(A, eA)),
        LB = lenOf(P, far(B, eB));
      const uA = [(far(A, eA)[0] - P[0]) / (LA || 1), (far(A, eA)[1] - P[1]) / (LA || 1)],
        uB = [(far(B, eB)[0] - P[0]) / (LB || 1), (far(B, eB)[1] - P[1]) / (LB || 1)];
      const th = Math.acos(Math.max(-1, Math.min(1, uA[0] * uB[0] + uA[1] * uB[1])));
      /* how far back along each line the round / cut starts */
      const t = ck === "r" ? d0 / Math.tan(th / 2) : d0;
      if (!(d0 > 0) || !(th > 0.05) || th > Math.PI - 0.05 || t >= LA * 0.98 || t >= LB * 0.98) {
        dirty = true;
        draw();
        toast(d0 > 0 ? "Corner made – too small to round or cut that much" : "Corner made");
        return;
      }
      const PA = [P[0] + uA[0] * t, P[1] + uA[1] * t],
        PB = [P[0] + uB[0] * t, P[1] + uB[1] * t];
      A[eA] = PA;
      B[eB] = PB;
      const j = { t: "line", a: PA.slice(), b: PB.slice(), c: A.c, w: A.w };
      ["ls", "ly"].forEach((k) => A[k] != null && (j[k] = A[k]));
      if (ck === "r") {
        /* a curve tangent to both lines, bowing out to the old corner */
        const dx = PB[0] - PA[0],
          dy = PB[1] - PA[1],
          L = Math.hypot(dx, dy) || 1,
          m = [(PA[0] + PB[0]) / 2, (PA[1] + PB[1]) / 2];
        j.bend = ((P[0] - m[0]) * (-dy / L) + (P[1] - m[1]) * (dx / L)) / L || 0.0001;
      }
      doc.objs.splice(Math.max(doc.objs.indexOf(A), doc.objs.indexOf(B)) + 1, 0, j);
      dirty = true;
      draw();
      toast(ck === "r" ? "Corner rounded" : "Corner cut across");
      return;
    }
    dirty = true;
    draw();
    toast("Corner made");
  }
  /* ⭐ my symbols: something drawn, saved by name (owner-private, todos kind "npsym") to drop into any drawing */
  function mySymSave(list) {
    if (!list.length) return;
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<form class="dimbox"><b>⭐ Save as my symbol</b><div class="who">Saves ${list.length === 1 ? "this" : "these " + list.length + " things"} so you can drop ${list.length === 1 ? "it" : "them"} into any drawing from ⭐ My symbols (Insert).</div>
      <label>Name<input class="msn" maxlength="60" placeholder="e.g. Standard kitchen run, 100 mm wall detail"></label>
      <div class="dimbtns"><button type="button" class="btn msx">Cancel</button><button type="submit" class="btn primary">Save</button></div></form>`;
    ov.appendChild(d);
    d.querySelector(".msx").onclick = () => d.remove();
    setTimeout(() => d.querySelector(".msn").focus(), 60);
    d.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      const name = d.querySelector(".msn").value.trim();
      if (!name) return toast("Give it a name");
      /* stored around its own middle, with the scale it was drawn at */
      const B = list.map((x) => bbox(x));
      const x0 = Math.min(...B.map((b) => b[0])),
        y0 = Math.min(...B.map((b) => b[1])),
        x1 = Math.max(...B.map((b) => b[0] + b[2])),
        y1 = Math.max(...B.map((b) => b[1] + b[3])),
        c = [(x0 + x1) / 2, (y0 + y1) / 2];
      const objs = list.map((x) => {
        const k = JSON.parse(JSON.stringify(x));
        delete k.lk;
        moveObj(k, -c[0], -c[1]);
        return k;
      });
      const rec = { kind: "npsym", name, objs, scale: doc.scale || 0, created: Date.now() };
      const js = JSON.stringify(rec);
      if (js.length > 300000)
        return toast("That's too much to save as one symbol. Try fewer things.");
      try {
        const id = "sym-" + newId();
        await S.db.doc("todos/" + id).set(JSON.parse(js));
        toast("Saved to ⭐ My symbols: " + name);
        d.remove();
      } catch (er) {
        toast("Couldn't save the symbol");
      }
    };
  }
  /* scale a copied object by f about the origin (a symbol drawn at another scale) */
  const scaleObj = (o2, f) => {
    if (f === 1) return;
    ["a", "b", "v"].forEach((k) => {
      if (Array.isArray(o2[k])) o2[k] = [o2[k][0] * f, o2[k][1] * f];
    });
    if (Array.isArray(o2.p)) o2.p = o2.p.map((q) => [q[0] * f, q[1] * f]);
    if (o2.x != null) {
      o2.x *= f;
      o2.y *= f;
    }
    if (o2.th) o2.th *= f;
    if (o2.off) o2.off *= f;
  };
  if (q(".np-mysym"))
    q(".np-mysym").onclick = () => {
      const syms = (S.npSyms || [])
        .slice()
        .sort((x, y) => (x.name || "").localeCompare(y.name || ""));
      const d = document.createElement("div");
      d.className = "dimask";
      d.innerHTML = `<div class="dimbox"><b>⭐ My symbols</b>${
        syms.length
          ? `<div class="who">Tap one to drop it in the middle of the page, then drag it where you want it.</div>${syms.map((m, k) => `<div class="msrow"><button type="button" class="btn msi" data-k="${k}" style="flex:1;text-align:left">${esc(m.name || "Symbol")}</button><button type="button" class="btn msd" data-k="${k}" aria-label="Remove ${esc(m.name || "symbol")}">✕</button></div>`).join("")}`
          : `<div class="who">None yet. Pick something you've drawn (or several things with ⬚ Pick several) and tap ⭐ Save as my symbol.</div>`
      }<div class="dimbtns"><button type="button" class="btn msx">Close</button></div></div>`;
      ov.appendChild(d);
      d.querySelector(".msx").onclick = () => d.remove();
      d.querySelectorAll(".msi").forEach(
        (b) =>
          (b.onclick = () => {
            const m = syms[+b.dataset.k];
            const f = m.scale && doc.scale ? m.scale / doc.scale : 1,
              c = [doc.w / 2, doc.h / 2];
            snap();
            msel.clear();
            (m.objs || []).forEach((x) => {
              const k = JSON.parse(JSON.stringify(x));
              scaleObj(k, f);
              moveObj(k, c[0], c[1]);
              doc.objs.push(k);
              msel.add(doc.objs.length - 1);
            });
            dirty = true;
            d.remove();
            setTool("box");
            draw();
            toast(
              m.name +
                " added" +
                (f !== 1 ? " (resized from 1:" + m.scale + " to 1:" + doc.scale + ")" : ""),
            );
          }),
      );
      d.querySelectorAll(".msd").forEach(
        (b) =>
          (b.onclick = async () => {
            const m = syms[+b.dataset.k];
            try {
              await S.db.doc("todos/" + m.id).delete();
              toast("Removed " + (m.name || "symbol") + " (it's in Deleted items for 30 days)");
              b.closest(".msrow").remove();
            } catch (er) {
              toast("Couldn't remove it");
            }
          }),
      );
    };
  /* ⋯ copy in a row: n copies at a set spacing (e.g. joists at 400 centres, posts every 1.8 m) */
  function repeatDlg(o) {
    const d = document.createElement("div");
    d.className = "dimask";
    const unit = doc.scale ? "mm, real" : "mm on paper";
    d.innerHTML = `<form class="dimbox"><b>⋯ Copy in a row</b><div class="who">Makes copies one after another at the same spacing, measured from one to the next (centres).</div>
      <label>How many copies<input class="rpn" type="number" inputmode="numeric" min="1" max="200" value="5"></label>
      <label>Spacing (${unit})<input class="rps" type="number" inputmode="decimal" value="${doc.scale ? 400 : 10}"></label>
      <div class="seg rpd"><button type="button" data-d="0" aria-pressed="true">→ Right</button><button type="button" data-d="270" aria-pressed="false">↓ Down</button><button type="button" data-d="180" aria-pressed="false">← Left</button><button type="button" data-d="90" aria-pressed="false">↑ Up</button></div>
      <label>Or an angle (°)<input class="rpa" type="number" inputmode="decimal" placeholder="e.g. 45"></label>
      <div class="dimbtns"><button type="button" class="btn rpx">Cancel</button><button type="submit" class="btn primary">Make copies</button></div></form>`;
    ov.appendChild(d);
    let dir = 0;
    d.querySelectorAll(".rpd button").forEach(
      (b) =>
        (b.onclick = () => {
          dir = +b.dataset.d;
          d.querySelectorAll(".rpd button").forEach((x) =>
            x.setAttribute("aria-pressed", String(x === b)),
          );
        }),
    );
    d.querySelector(".rpx").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const n = Math.min(200, Math.round(+d.querySelector(".rpn").value)),
        sp = +d.querySelector(".rps").value,
        an = d.querySelector(".rpa").value !== "" ? +d.querySelector(".rpa").value : dir;
      if (!(n >= 1) || !(sp > 0)) return;
      const U = doc.scale ? toUnits(sp) : sp * NP_U,
        r = (an * Math.PI) / 180,
        dx = Math.cos(r) * U,
        dy = -Math.sin(r) * U;
      snap();
      for (let i = 1; i <= n; i++) {
        const c = JSON.parse(JSON.stringify(o));
        delete c.lk;
        moveObj(c, dx * i, dy * i);
        doc.objs.push(c);
      }
      dirty = true;
      d.remove();
      draw();
      toast(n + " copies made, " + (doc.scale ? npFmtLen(sp) : sp + " mm") + " apart");
    };
  }
  function offsetDlg(o) {
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<form class="dimbox"><b>⇉ Offset</b><div class="who">Makes a copy a set distance away, parallel to it.</div><label>Distance (${doc.scale ? "mm, real" : "mm on paper"})<input class="ofd" type="number" inputmode="decimal" value="${doc.scale ? 600 : 10}"></label>
      <div class="seg ofs"><button type="button" data-s="1" aria-pressed="true">${o.t === "rect" || o.t === "room" ? "Outside" : "Side A ↑"}</button><button type="button" data-s="-1" aria-pressed="false">${o.t === "rect" || o.t === "room" ? "Inside" : "Side B ↓"}</button></div>
      <div class="dimbtns"><button type="button" class="btn ofx">Cancel</button><button type="submit" class="btn primary">Make copy</button></div></form>`;
    ov.appendChild(d);
    let side = 1;
    d.querySelectorAll(".ofs button").forEach(
      (b) =>
        (b.onclick = () => {
          side = +b.dataset.s;
          d.querySelectorAll(".ofs button").forEach((x) =>
            x.setAttribute("aria-pressed", String(x === b)),
          );
        }),
    );
    d.querySelector(".ofx").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const v = parseFloat(d.querySelector(".ofd").value);
      if (!(v > 0)) return;
      d.remove();
      const D = doc.scale ? toUnits(v) : v * NP_U;
      snap();
      const c = JSON.parse(JSON.stringify(o));
      delete c.gid;
      delete c.lk;
      if (c.a && c.b && !npBoxy(c) && c.t !== "rect") {
        const n = dimN(c);
        c.a = [c.a[0] + n[0] * D * side, c.a[1] + n[1] * D * side];
        c.b = [c.b[0] + n[0] * D * side, c.b[1] + n[1] * D * side];
      } else if (c.t === "rect") {
        const k = D * side;
        c.a = [Math.min(o.a[0], o.b[0]) - k, Math.min(o.a[1], o.b[1]) - k];
        c.b = [Math.max(o.a[0], o.b[0]) + k, Math.max(o.a[1], o.b[1]) + k];
      } else if (c.t === "room") {
        const P = o.p,
          n = P.length;
        let ar = 0;
        for (let k = 0; k < n; k++) {
          const q2 = P[k],
            r = P[(k + 1) % n];
          ar += q2[0] * r[1] - r[0] * q2[1];
        }
        const cw = ar > 0 ? 1 : -1;
        const k = D * side * cw;
        const lines = P.map((q2, m) => {
          const r = P[(m + 1) % n];
          const dx = r[0] - q2[0],
            dy = r[1] - q2[1],
            L = Math.hypot(dx, dy) || 1;
          const nn = [dy / L, -dx / L];
          return [
            [q2[0] + nn[0] * k, q2[1] + nn[1] * k],
            [r[0] + nn[0] * k, r[1] + nn[1] * k],
          ];
        });
        c.p = lines.map((ln, m) => {
          const pv = lines[(m - 1 + n) % n];
          const x = segX(pv[0], pv[1], ln[0], ln[1]);
          return x
            ? [pv[0][0] + (pv[1][0] - pv[0][0]) * x.t, pv[0][1] + (pv[1][1] - pv[0][1]) * x.t]
            : ln[0];
        });
        c.name = (o.name || "Room") + " (offset)";
      }
      if (c.t === "room") doc.objs.unshift(c);
      else doc.objs.push(c);
      if (npIsWall(c)) {
        weldWall(c);
        orientCavity(c);
      }
      dirty = true;
      draw();
      toast("Offset copy made");
    };
  }
  /* chain dimensions, angle dimensions and "dimension it" */
  const dimSize = () =>
    sized() ? Math.max(14, Math.round(Math.min(40, 22 / s))) : Math.round(26 / s);
  const mkDim = (a, b, off, extra) =>
    Object.assign(
      {
        t: "dim",
        a,
        b,
        c: "#e11d2a",
        w: Math.max(pwFor(wid), sized() ? 2 : pwFor(wid)),
        size: dimSize(),
        s: doc.scale ? Math.round(realMm(lenOf(a, b)) / 5) * 5 + " mm" : "",
      },
      doc.scale ? { auto: true } : {},
      off ? { off } : {},
      dimTk ? { tk: 1 } : {},
      extra || {},
    );
  /* pull a measurement out to where the finger is, square to what it measures (in 50 mm steps with snap on) */
  function dimPullTo(o, p) {
    const n = dimN(o),
      m = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
    let f = (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1];
    if (snapOn && doc.scale) {
      const st = toUnits(50);
      f = Math.round(f / st) * st;
    }
    if (Math.abs(f) < 3 / s) delete o.off;
    else o.off = f;
    dirty = true;
  }
  /* where it is now is where it stays; then its size */
  function dimDone(o) {
    dimPull = null;
    chainUI();
    draw();
    if (doc.objs.indexOf(o) < 0) return;
    const pre = doc.scale ? String(Math.round(realMm(lenOf(o.a, o.b)) / 5) * 5) : "";
    askMeasure(ov, pre, (v) => {
      if (v) o.s = v;
      if (doc.scale && v === pre + " mm") o.auto = true;
      else delete o.auto;
      dirty = true;
      draw();
    });
  }
  function chainUI() {
    const cb = q(".np-chainbar");
    q(".np-ckbox").hidden = tool !== "corner";
    if (dimPull && tool === "dim") {
      q(".np-pvbox").hidden = true;
      q(".np-pwk").hidden = true;
      q(".np-pwclose").hidden = true;
      q(".np-pwlen").hidden = true;
      cb.hidden = false;
      q(".np-chaintxt").textContent =
        "Now pull the measurement away from what it measures, then let go";
      q(".np-chainok").hidden = false;
      q(".np-chainok").textContent = "✓ Leave it on the line";
      return;
    }
    if (tool === "corner") {
      q(".np-pvbox").hidden = true;
      q(".np-pwk").hidden = true;
      q(".np-pwclose").hidden = true;
      q(".np-pwlen").hidden = true;
      q(".np-chainok").hidden = true;
      q(".np-cks").hidden = q(".np-cku").hidden = !q(".np-ck").value;
      q(".np-cku").textContent = doc.scale ? "mm" : "on paper";
      cb.hidden = false;
      q(".np-chaintxt").textContent = "Tap one line or wall, then the other";
      return;
    }
    {
      const pv = tool === "pave" || tool === "pstrip";
      q(".np-pvbox").hidden = !pv;
      if (pv) {
        q(".np-pvm").value = paveMat;
        q(".np-pvwl").hidden = tool !== "pstrip";
        q(".np-pvside").hidden = tool !== "pstrip";
        q(".np-pvnew").hidden = !(tool === "pstrip" && chain.length === 1 && lastStripEnd);
        q(".np-pwk").hidden = true;
        q(".np-pwclose").hidden = true;
        q(".np-pwlen").hidden = true;
        cb.hidden = false;
        q(".np-chaintxt").textContent =
          tool === "pave"
            ? chain.length < 3
              ? `Tap each corner of the patio / drive (${chain.length})`
              : `${chain.length} corners · tap the first corner or Finish`
            : !chain.length
              ? "Tap along the building edge where the path starts"
              : `Tap the next corner along the building (${chain.length} points) · then Finish`;
        q(".np-chainok").hidden = chain.length < (tool === "pave" ? 3 : 2);
        q(".np-chainok").textContent = "✓ Finish";
        return;
      }
    }
    q(".np-pwk").hidden = tool !== "pwall";
    q(".np-pwclose").hidden = !(tool === "pwall" && chain.length > 2);
    if (tool === "pwall") {
      cb.hidden = false;
      q(".np-pwlen").hidden = !(chain.length && doc.scale);
      q(".np-chaintxt").textContent = chain.length
        ? doc.scale
          ? `Tap the next corner, or type the length and tap a direction (${Math.max(0, chain.length - 1)} drawn)`
          : `Tap the next corner (${Math.max(0, chain.length - 1)} drawn)`
        : "Tap where the wall starts";
      q(".np-chainok").hidden = !chain.length;
      q(".np-chainok").textContent = "✓ Done";
      return;
    }
    q(".np-chainok").textContent = "✓ Finish";
    if (tool === "room" && chain.length) {
      cb.hidden = false;
      q(".np-chaintxt").textContent =
        chain.length < 3
          ? "Tap each corner of the room"
          : `${chain.length} corners · tap the first corner or Finish`;
      q(".np-chainok").hidden = chain.length < 3;
      return;
    }
    if (tool === "dimc" && chain.length) {
      cb.hidden = false;
      q(".np-chaintxt").textContent =
        chain.length < 2
          ? "Tap the next point along"
          : `${chain.length} points · tap more, then Finish`;
      q(".np-chainok").hidden = chain.length < 2;
    } else if (tool === "dima" && chain.length) {
      cb.hidden = false;
      q(".np-chaintxt").textContent =
        chain.length === 1 ? "Tap a point on the first line" : "Tap a point on the second line";
      q(".np-chainok").hidden = true;
    } else cb.hidden = true;
  }
  q(".np-ck").onchange = () => chainUI();
  q(".np-findrooms").onclick = () => findRooms(false);
  q(".np-chainx").onclick = () => {
    if (dimPull) {
      dimDone(dimPull);
      return;
    }
    chain = [];
    chainUI();
    draw();
  };
  /* type the next wall's length: a direction button, or an angle (0 = right, 90 = up) */
  {
    let lastDir = 0;
    const addTyped = (an) => {
      const L = parseFloat(String(q(".np-pwl").value).replace(",", "."));
      if (!(L > 0)) {
        toast("Type the length in mm first");
        q(".np-pwl").focus();
        return;
      }
      if (!chain.length) return;
      const a = chain[chain.length - 1];
      const r = (an * Math.PI) / 180;
      const b = [a[0] + Math.cos(r) * toUnits(L), a[1] - Math.sin(r) * toUnits(L)];
      addRun(a, b);
      chain.push(b);
      lastDir = an;
      q(".np-pwl").value = "";
      q(".np-pwa").value = "";
      chainUI();
      draw();
      q(".np-pwl").focus();
      toast(L + " mm wall added");
    };
    ov.querySelectorAll(".np-pwd").forEach(
      (b) => (b.onclick = () => addTyped({ r: 0, u: 90, l: 180, d: 270 }[b.dataset.d])),
    );
    q(".np-pwlen").onsubmit = (e) => {
      e.preventDefault();
      const av = q(".np-pwa").value.trim();
      addTyped(av !== "" && isFinite(+av) ? +av : lastDir);
    };
  }
  q(".np-pvm").onchange = (e) => {
    paveMat = e.target.value;
    try {
      localStorage.setItem("np.pave", paveMat);
    } catch (x) {}
  };
  q(".np-pvw").onchange = (e) => {
    const v = +e.target.value;
    if (v > 0) {
      paveW = v;
      draw();
    }
  };
  q(".np-pvside").onclick = () => {
    paveSide = -paveSide;
    draw();
  };
  q(".np-pvnew").onclick = () => {
    chain = [];
    lastStripEnd = null;
    chainUI();
    draw();
  };
  q(".np-chainok").onclick = () => {
    if (dimPull) {
      const o = dimPull;
      delete o.off;
      dimDone(o);
      return;
    }
    if (tool === "pave" || tool === "pstrip") {
      finishPave();
      return;
    }
    if (tool === "pwall") {
      chain = [];
      chainUI();
      draw();
      setTimeout(() => findRooms(true), 60);
      return;
    }
    if (tool === "room") {
      finishRoom();
      return;
    }
    if (chain.length < 2) return;
    if (!doc.scale) toast("Tip: set a scale in 📐 Paper and dimensions measure themselves");
    snap();
    let pts = chain.slice();
    const d0 = [pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]];
    if (d0[0] < -1e-6 || (Math.abs(d0[0]) < 1e-6 && d0[1] < 0)) pts.reverse();
    const gid = "g" + Date.now().toString(36);
    for (let i = 1; i < pts.length; i++) {
      if (lenOf(pts[i - 1], pts[i]) > 1) doc.objs.push(mkDim(pts[i - 1], pts[i], 0, { gid }));
    }
    if (pts.length > 2)
      doc.objs.push(mkDim(pts[0], pts[pts.length - 1], -dimSize() * 2.6, { gid }));
    chain = [];
    chainUI();
    dirty = true;
    draw();
    toast(pts.length > 2 ? "Chain and overall dimensions added (grouped)" : "Dimension added");
  };
  /* blockwork wall: height snaps to whole 225 mm courses above a 300 mm footing, length to whole half blocks */
  function blockSnap(o) {
    if (!doc.scale || !o.a || !o.b) return;
    const yb = Math.max(o.a[1], o.b[1]),
      xl = Math.min(o.a[0], o.b[0]);
    const Hm = realMm(Math.abs(o.b[1] - o.a[1])),
      Wm = realMm(Math.abs(o.b[0] - o.a[0]));
    const U2 = npUnit(o),
      CP = U2.H + U2.J,
      HB = (U2.L + U2.J) / 2;
    const F = Math.min(300, Hm * 0.25);
    const n = Math.max(1, Math.round((Hm - F) / CP));
    const H2 = F + n * CP;
    const W2 = Math.max(HB * 2, Math.round(Wm / HB) * HB);
    o.a = [xl, yb - toUnits(H2)];
    o.b = [xl + toUnits(W2), yb];
    if (!o._tip && typeof toast === "function") {
      toast(
        `${n} courses = ${Math.round(n * CP).toLocaleString("en-GB")} mm. Drag the white dot to make it taller or shorter`,
      );
    }
  }
  let lastPlace = null,
    downXY = [0, 0];
  const NP_MOVEK = new Set(["move", "mmove", "resize", "end", "rot", "lrot", "off", "bend", "tip"]);
  const hasDims = (o) => !!(o && o.dimg && doc.objs.some((d) => d.t === "dim" && d.of === o.dimg));
  function autoDim(o) {
    if (hasDims(o)) {
      snap();
      const n0 = doc.objs.length;
      setObjs(doc.objs.filter((d) => !(d.t === "dim" && d.of === o.dimg)));
      const n = n0 - doc.objs.length;
      delete o.dimg;
      sel = doc.objs.indexOf(o);
      if (sel < 0) sel = null;
      dirty = true;
      draw();
      toast(n + " dimension" + (n === 1 ? "" : "s") + " taken off");
      return;
    }
    if (!doc.scale) {
      toast("Set a scale in 📐 Paper first, so it knows the real sizes");
      return;
    }
    snap();
    const sz = dimSize(),
      add = [];
    o.dimg = o.dimg || "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    if (o.t === "circle") {
      const c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2],
        r = Math.abs(o.b[0] - o.a[0]) / 2;
      const a = [c[0] - r, c[1]],
        b = [c[0] + r, c[1]];
      add.push(
        mkDim(a, b, 0, { auto: undefined, s: "Ø " + Math.round(realMm(2 * r) / 5) * 5 + " mm" }),
      );
    } else if (npBoxy(o)) {
      const [x, y, w, h] = baseBox(o),
        c = [x + w / 2, y + h / 2],
        r = o.r || 0;
      const TL = rot([x, y], c, r),
        TR = rot([x + w, y], c, r),
        BR = rot([x + w, y + h], c, r);
      add.push(mkDim(TL, TR, -sz * 2.2), mkDim(TR, BR, -sz * 2.2));
    } else if (o.a && o.b) {
      const off = -((o.th || o.w || 6) / 2 + sz * 2);
      add.push(mkDim(o.a.slice(), o.b.slice(), off));
      if (o.th && npIsWall(o)) {
        const n = dimN(o),
          m = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
        const p1 = [m[0] - (n[0] * o.th) / 2, m[1] - (n[1] * o.th) / 2],
          p2 = [m[0] + (n[0] * o.th) / 2, m[1] + (n[1] * o.th) / 2];
        add.push(mkDim(p1, p2, 0, { size: Math.round(sz * 0.8) }));
      }
    }
    add.forEach((d) => {
      Object.keys(d).forEach((k) => d[k] === undefined && delete d[k]);
      d.of = o.dimg;
      doc.objs.push(d);
    });
    dirty = true;
    draw();
    toast(
      add.length
        ? "Dimensions added. Drag the round handle on a dimension to move it out"
        : "Nothing to dimension",
    );
  }
  /* several things at once: turn, mirror, align, group, lock, copy */
  const cOf = (o) => {
    const b = baseBox(o);
    return [b[0] + b[2] / 2, b[1] + b[3] / 2];
  };
  function grpBox(js) {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    js.forEach((j) => {
      const b = bbox(doc.objs[j]);
      x0 = Math.min(x0, b[0]);
      y0 = Math.min(y0, b[1]);
      x1 = Math.max(x1, b[0] + b[2]);
      y1 = Math.max(y1, b[1] + b[3]);
    });
    return [x0, y0, x1, y1];
  }
  function turnAbout(o, gc, th) {
    if (npBoxy(o)) {
      const c = cOf(o),
        c2 = rot(c, gc, th);
      moveObj(o, c2[0] - c[0], c2[1] - c[1]);
      o.r = ((((o.r || 0) + th) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (Math.abs(o.r) < 1e-6 || Math.abs(o.r - 2 * Math.PI) < 1e-6) o.r = 0;
    } else if (o.p) o.p = o.p.map((q) => rot(q, gc, th));
    else if (o.a && o.b) {
      o.a = rot(o.a, gc, th);
      o.b = rot(o.b, gc, th);
      if (o.v) o.v = rot(o.v, gc, th);
    }
  }
  function mirAbout(o, gc, vert) {
    const m = (q) => (vert ? [q[0], 2 * gc[1] - q[1]] : [2 * gc[0] - q[0], q[1]]);
    if (npBoxy(o)) {
      const c = cOf(o),
        c2 = m(c);
      moveObj(o, c2[0] - c[0], c2[1] - c[1]);
      if (o.t !== "text") {
        o.fl = !o.fl;
        if (!o.fl) delete o.fl;
        let r = o.r || 0;
        r = vert ? Math.PI - r : -r;
        o.r = ((r % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        if (Math.abs(o.r) < 1e-6 || Math.abs(o.r - 2 * Math.PI) < 1e-6) o.r = 0;
        if (vert && !o.r && false) o.r = 0;
      }
    } else if (o.p) o.p = o.p.map(m);
    else if (o.a && o.b) {
      o.a = m(o.a);
      o.b = m(o.b);
      if (o.v) o.v = m(o.v);
      if (o.t === "dim" && o.off) o.off = -o.off;
      if (npLineShape(o)) {
        o.fl = !o.fl;
        if (!o.fl) delete o.fl;
      }
    }
  }
  function alignPick() {
    const d = document.createElement("div");
    d.className = "dimask";
    const opts2 = [
      ["l", "⇤ Left edges"],
      ["cx", "↔ Centres (side to side)"],
      ["r", "⇥ Right edges"],
      ["t", "⤒ Tops"],
      ["cy", "↕ Middles (up and down)"],
      ["b", "⤓ Bottoms"],
      ["dh", "⋯ Space evenly across"],
      ["dv", "⋮ Space evenly down"],
    ];
    d.innerHTML = `<div class="dimbox"><b>⫷ Line them up</b><div class="seg" style="flex-direction:column">${opts2.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join("")}</div><div class="dimbtns"><button type="button" class="btn apx2">Cancel</button></div></div>`;
    ov.appendChild(d);
    d.querySelector(".apx2").onclick = () => d.remove();
    d.querySelectorAll("[data-k]").forEach(
      (b) =>
        (b.onclick = () => {
          d.remove();
          const k = b.dataset.k;
          const js = [...msel];
          if (js.length < 2) return;
          snap();
          const [x0, y0, x1, y1] = grpBox(js);
          if (k === "dh" || k === "dv") {
            const ax = k === "dh" ? 0 : 1;
            const arr = js
              .map((j) => {
                const bb = bbox(doc.objs[j]);
                return { j, c: bb[ax] + bb[ax + 2] / 2 };
              })
              .sort((a, b2) => a.c - b2.c);
            const lo = arr[0].c,
              hi = arr[arr.length - 1].c;
            arr.forEach((it, n) => {
              const t = lo + ((hi - lo) * n) / (arr.length - 1);
              moveObj(doc.objs[it.j], ax ? 0 : t - it.c, ax ? t - it.c : 0);
            });
          } else
            js.forEach((j) => {
              const o = doc.objs[j];
              const bb = bbox(o);
              let dx = 0,
                dy = 0;
              if (k === "l") dx = x0 - bb[0];
              if (k === "r") dx = x1 - (bb[0] + bb[2]);
              if (k === "cx") dx = (x0 + x1) / 2 - (bb[0] + bb[2] / 2);
              if (k === "t") dy = y0 - bb[1];
              if (k === "b") dy = y1 - (bb[1] + bb[3]);
              if (k === "cy") dy = (y0 + y1) / 2 - (bb[1] + bb[3] / 2);
              moveObj(o, dx, dy);
            });
          dirty = true;
          draw();
          toast("Lined up");
        }),
    );
  }
  ov.querySelectorAll(".np-mb").forEach(
    (b) =>
      (b.onclick = () => {
        const js = [...msel].filter((j) => doc.objs[j]);
        if (!js.length) return;
        const m = b.dataset.m;
        const objs = js.map((j) => doc.objs[j]);
        if (m === "done") {
          msel.clear();
          draw();
          return;
        }
        if (m === "align") {
          alignPick();
          return;
        }
        snap();
        const [x0, y0, x1, y1] = grpBox(js),
          gc = [(x0 + x1) / 2, (y0 + y1) / 2];
        if (m === "del") {
          const keep = doc.objs.filter((o, j) => !msel.has(j));
          setObjs(keep);
          toast(js.length + " deleted");
        } else if (m === "rot") objs.forEach((o) => turnAbout(o, gc, Math.PI / 2));
        else if (m === "mirh" || m === "mirv") objs.forEach((o) => mirAbout(o, gc, m === "mirv"));
        else if (m === "moveby") {
          undo.pop();
          moveByDlg(objs);
          return;
        } else if (m === "clip") {
          undo.pop();
          npCopy(objs);
          return;
        } else if (m === "copy") {
          const d = snapOn ? 50 : 30 / s;
          const ng =
            js.length > 1 && objs.every((o) => o.gid && o.gid === objs[0].gid)
              ? "g" + Date.now().toString(36)
              : null;
          msel.clear();
          objs.forEach((o) => {
            const c = JSON.parse(JSON.stringify(o));
            moveObj(c, d, d);
            if (c.gid) c.gid = ng || undefined;
            if (!c.gid) delete c.gid;
            delete c.lk;
            doc.objs.push(c);
            msel.add(doc.objs.length - 1);
          });
          toast("Copied. Drag one of them to move them all");
        } else if (m === "group") {
          const grouped = objs.every((o) => o.gid && o.gid === objs[0].gid);
          if (grouped) {
            objs.forEach((o) => delete o.gid);
            toast("Ungrouped");
          } else {
            const gid = "g" + Date.now().toString(36);
            objs.forEach((o) => (o.gid = gid));
            toast("Grouped: tap any of them to move them together");
          }
        } else if (m === "lock") {
          const all = objs.every((o) => o.lk);
          objs.forEach((o) => {
            if (all) delete o.lk;
            else o.lk = true;
          });
          toast(all ? "🔓 Unlocked" : "🔒 Locked");
        }
        dirty = true;
        draw();
      }),
  );
  function turnObj(o, deg) {
    const r = (deg * Math.PI) / 180;
    if (npBoxy(o)) {
      o.r = ((((o.r || 0) + r) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (Math.abs(o.r) < 1e-6 || Math.abs(o.r - 2 * Math.PI) < 1e-6) o.r = 0;
    } else if (o.a && o.b) {
      const c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
      o.a = rot(o.a, c, r);
      o.b = rot(o.b, c, r);
    } else if (o.p) {
      const b2 = baseBox(o),
        c = [b2[0] + b2[2] / 2, b2[1] + b2[3] / 2];
      o.p = o.p.map((pt) => rot(pt, c, r));
    }
  }
  const toReal = (u) => (doc.scale ? realMm(u) : u / NP_U);
  const fromReal = (v) => (doc.scale ? toUnits(v) : v * NP_U);
  const unitLab = () => (doc.scale ? "mm (real)" : "mm on paper");
  const isStair = (o) => o && o.t === "shape" && ["stairs", "stairsl", "stairsu"].includes(o.k);
  function stairCalc(o) {
    const b = baseBox(o),
      w = b[2],
      h = b[3];
    let run, wid;
    if (o.k === "stairs") {
      run = Math.max(w, h);
      wid = Math.min(w, h);
    } else if (o.k === "stairsl") {
      const fw = Math.min(w, h) * 0.38;
      run = w - fw + h - fw;
      wid = fw;
    } else {
      const fw = Math.min(w, h) * 0.48,
        lh = Math.min(fw, h * 0.3);
      run = (h - lh) * 2;
      wid = fw;
    }
    const n = npStairN(o, run, wid, doc.scale ? NP_U / doc.scale : 0);
    const out = { n };
    if (doc.scale) {
      const runMm = realMm(run),
        tr = o.k === "stairs" ? n - 1 : n - 2;
      out.going = runMm / Math.max(1, tr);
      out.rise = (o.rise || 2600) / n;
      out.width = realMm(wid);
    }
    return out;
  }
  const isStudW = (o) =>
    o &&
    o.t === "shape" &&
    ["tstud", "eframe", "jlay", "rlay", "tlay", "truss", "cutroof", "bblay"].includes(o.k);
  const hasCC = (o) => ["tstud", "eframe", "jlay", "rlay", "tlay", "bblay"].includes(o.k),
    hasAdds = hasCC;
  function fineFill() {
    const o = sel != null ? doc.objs[sel] : null;
    if (!o) {
      fb.hidden = true;
      return;
    }
    {
      const nm =
        o.t === "shape"
          ? libLabel(o.k)
          : {
              line: "Line",
              arrow: "Arrow",
              rect: "Box",
              circle: "Circle",
              text: "Text",
              stroke: "Pen drawing",
              dim: "Measurement",
              ang: "Angle",
              room: "Room",
              img: "Photo / drawing",
            }[o.t] || "Item";
      fb.querySelector(".nfwhatis").textContent = nm;
      const colorable = o.t !== "img";
      fb.querySelector(".nfcolrow").hidden = !colorable;
      fb.querySelectorAll(".nfcol").forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String((o.c || "#111111").toLowerCase() === b.dataset.c.toLowerCase()),
        ),
      );
      const wable = !["img", "text", "room"].includes(o.t) && !(npIsWall(o) && doc.scale);
      fb.querySelector(".nfwrow").hidden = !wable;
      const wv = [2, 4, 6, 12, 24].reduce(
        (a, v) => (Math.abs(pwFor(v) - (o.w || 0)) < Math.abs(pwFor(a) - (o.w || 0)) ? v : a),
        2,
      );
      fb.querySelectorAll(".nfw button").forEach((b) =>
        b.setAttribute("aria-pressed", String(+b.dataset.v === wv)),
      );
      const lsable =
        ["line", "arrow", "rect", "circle", "stroke"].includes(o.t) ||
        (o.t === "shape" && !npIsWall(o));
      fb.querySelector(".nflsrow").hidden = !lsable;
      fb.querySelectorAll(".nfls button").forEach((b) =>
        b.setAttribute("aria-pressed", String((o.ls || "") === b.dataset.v)),
      );
      const wall = npIsWall(o);
      fb.querySelector(".nfwkrow").hidden = !wall;
      fb.querySelector(".nfburow").hidden = !wall || !doc.scale;
      if (wall) {
        fb.querySelector(".nfbu").value = WB[o.bu] ? o.bu : "";
        fb.querySelector(".nfbrk").value = o.brk || "metric";
        fb.querySelector(".nfbrk").hidden = !wbHasBrick(WB[o.bu]);
      }
      fb.querySelector(".nflinrow").hidden = !wall;
      if (wall)
        fb.querySelectorAll(".nflin").forEach((sl) => {
          sl.value = (o.lin && o.lin[sl.dataset.s]) || "";
        });
      if (wall) {
        fb.querySelector(".nfwk").value = o.k;
        const th = fb.querySelector(".nfwth");
        th.hidden = !doc.scale;
        if (doc.scale && document.activeElement !== th)
          th.value = Math.round(realMm(npWallT(o, o.w || 6)));
      }
      const labk = o.t === "shape" && NP_XLAB.has(o.k);
      fb.querySelector(".nftxrow").hidden = o.t !== "text" && !labk;
      fb.querySelector(".nftxs").hidden = labk;
      if (o.t === "text" || labk) {
        const tx = fb.querySelector(".nftx");
        if (document.activeElement !== tx) tx.value = labk ? o.lab || "" : o.s || "";
        fb.querySelector(".nftxs").value = Math.round(o.size || 20);
        fb.querySelector(".nftxsty").hidden = o.t !== "text";
        if (o.t === "text")
          fb.querySelectorAll(".nftst").forEach((b) => {
            const k = b.dataset.k;
            if (k === "sz") return;
            b.setAttribute(
              "aria-pressed",
              String(
                k === "b"
                  ? (o.wt || 600) >= 700
                  : k === "i"
                    ? !!o.it
                    : (o.al || "l") === b.dataset.v,
              ),
            );
          });
      }
      fb.querySelector(".nfly").value = npLayerOf(o);
      fb.querySelector(".nfa-lock").textContent = o.lk ? "🔓 Unlock" : "🔒 Lock";
      fb.querySelector(".nfa-fix").hidden = !isSegObj(o) || !!o.bend;
      fb.querySelector(".nfa-fix").setAttribute("aria-pressed", String(!!o.fix));
      fb.querySelector(".nfa-fix").textContent = o.fix ? "📏 Length kept ✓" : "📏 Keep length";
      {
        const nd = fb.querySelector(".nfa-dim");
        nd.hidden = ["text", "stroke", "dim", "ang", "arrow"].includes(o.t) || vpOf(o);
        nd.textContent = hasDims(o) ? "📏 Take dimensions off" : "📏 Dimension it";
      }
      fb.querySelector(".nfvprow").hidden = !vpOf(o);
      {
        const cuk = o.t === "shape" && (o.k === "cu" || o.k === "cu3");
        fb.querySelector(".nfphrow").hidden = !cuk;
        if (cuk)
          fb.querySelectorAll(".nfph button").forEach((b) =>
            b.setAttribute("aria-pressed", String(b.dataset.v === o.k)),
          );
      }
      fb.querySelector(".nfpvrow").hidden = !(o.t === "room" && o.pave);
      if (o.pave) fb.querySelector(".nfpv").value = o.pave;
      fb.querySelector(".nfcallrow").hidden = o.t !== "text";
      if (o.t === "text") {
        fb.querySelector(".nfc-lead").value = (o.lead && o.lead.k) || "none";
        fb.querySelector(".nfc-box").value = o.box || "";
      }
      fb.querySelector(".nfbendrow").hidden = o.t !== "line";
      if (o.t === "line") {
        const bi = fb.querySelector(".nfbend");
        if (document.activeElement !== bi) bi.value = Math.round((o.bend || 0) * 100);
      }
      fb.querySelector(".nfa-std").hidden = !(
        o.t === "shape" &&
        npBoxy(o) &&
        NP_REAL[o.k] &&
        NP_REAL[o.k][1] &&
        doc.scale
      );
      {
        const uk = o.t === "shape" && ["ewBlock", "ewBrk", "fdnsec"].includes(o.k);
        fb.querySelector(".nfunrow").hidden = !uk;
        if (uk) {
          const U2 = npUnit(o);
          fb.querySelector(".nfun-p").value = U2.p;
          [
            ["L", U2.L],
            ["H", U2.H],
            ["J", U2.J],
          ].forEach(([k2, v]) => {
            const el = fb.querySelector(".nfun-" + k2);
            if (document.activeElement !== el) el.value = v;
          });
        }
        fb.querySelector(".nfstrow").hidden = !npIsWall(o);
        fb.querySelector(".nfworow").hidden = !(o.t === "shape" && o.k === "window");
        {
          /* windows and doors: pick which opening in the client's survey this is */
          const sv = isOpening(o) ? surveyItems() : [];
          fb.querySelector(".nfsvrow").hidden = !sv.length;
          /* only rebuilt when the list changes: rebuilding it on every redraw lost a choice being made (and on an
             iPad closes the list while it is open) – app audit, Nov 2026 */
          const svEl = fb.querySelector(".nfsv");
          const svHtml = !sv.length
            ? ""
            : `<option value="">Choose W1, D1… from the survey</option>` +
              sv
                .map((x) => {
                  let z = "";
                  try {
                    const q = DWS.sizeOf(x);
                    z = q.W + " × " + q.H;
                  } catch (e) {}
                  return `<option value="${esc(x.ref)}"${x.ref === o.mark ? " selected" : ""}>${esc([x.ref, x.name, z, x.loc].filter(Boolean).join(" · "))}</option>`;
                })
                .join("");
          if (svHtml && svEl.dataset.h !== svHtml && document.activeElement !== svEl) {
            svEl.innerHTML = svHtml;
            svEl.dataset.h = svHtml;
          }
        }
        if (o.t === "shape" && o.k === "window")
          fb.querySelectorAll(".nfwo button").forEach((b) =>
            b.setAttribute("aria-pressed", String((o.wo || "") === b.dataset.v)),
          );
        if (npIsWall(o))
          fb.querySelectorAll(".nfst button").forEach((b) =>
            b.setAttribute("aria-pressed", String((o.st || "") === b.dataset.v)),
          );
        const fk = o.t === "shape" && o.k === "fdnsec";
        fb.querySelector(".nffdrow").hidden = !fk;
        if (fk) {
          const fd = Object.assign({ w: 600, d: 225, dep: 1000 }, o.fd || {});
          [
            ["w", fd.w],
            ["d", fd.d],
            ["dep", fd.dep],
          ].forEach(([k2, v]) => {
            const el = fb.querySelector(".nffd-" + k2);
            if (document.activeElement !== el) el.value = v;
          });
        }
      }
      {
        const LVK = {
          cavity: ["a", "cav", "ins", "b"],
          ewCav: ["a", "cav", "ins", "b"],
          ewBrick: ["cav", "ins", "b"],
          ewSolid: ["a"],
          ewBlock: ["a"],
        };
        const ks = o.t === "shape" && LVK[o.k];
        const row = fb.querySelector(".nflvrow");
        row.hidden = !ks;
        if (ks) {
          const lv = Object.assign(
            { a: o.k === "ewSolid" ? 215 : 100, cav: 50, ins: 100, b: 100 },
            o.lv || {},
          );
          row.querySelectorAll(".nflv").forEach((l) => {
            l.hidden = !ks.includes(l.dataset.f);
            const sl = l.querySelector("select");
            sl.value = String(lv[l.dataset.f]);
            l.firstChild.textContent =
              o.k === "ewSolid" || o.k === "ewBlock"
                ? l.dataset.f === "a"
                  ? "Block"
                  : l.firstChild.textContent
                : { a: "Outer leaf", cav: "Cavity", ins: "Insulation", b: "Inner leaf" }[
                    l.dataset.f
                  ];
          });
        }
      }
    }
    steelFill(o);
    ssFill(o);
    {
      const sw = fb.querySelector(".nfstudw");
      sw.hidden = !isStudW(o);
      if (isStudW(o)) {
        const sizes = NP_TIMB_SIZES[o.k];
        const sdBox = fb.querySelector(".nfsd");
        sdBox.parentElement.hidden = !sizes;
        if (sizes) {
          const cur = o.k === "tstud" ? String(o.sd || 100) : o.sz || NP_TIMB_DEF[o.k];
          sdBox.innerHTML = sizes
            .map(
              ([v, l]) =>
                `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`,
            )
            .join("");
          sdBox.querySelectorAll("button").forEach(
            (b) =>
              (b.onclick = () => {
                const ob = doc.objs[sel];
                if (!ob) return;
                snap();
                if (ob.k === "tstud") {
                  ob.sd = +b.dataset.v;
                  lastStud.sd = ob.sd;
                  if (doc.scale) ob.th = toUnits(ob.sd);
                } else ob.sz = b.dataset.v;
                dirty = true;
                draw();
                fineFill();
              }),
          );
        }
        fb.querySelector(".nfcc").parentElement.hidden = !hasCC(o);
        const dcc = o.k === "tlay" || o.k === "bblay" ? 600 : 400;
        fb.querySelectorAll(".nfcc button").forEach((b) =>
          b.setAttribute("aria-pressed", String(+b.dataset.v === (o.cc || dcc))),
        );
        fb.querySelector(".nftt").hidden = o.k !== "truss";
        fb.querySelector(".nfcorner").hidden = fb.querySelector(".nftee").hidden = o.k !== "tstud";
        fb.querySelectorAll(".nfcorner button").forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.v === (o.corner || "3stud"))),
        );
        fb.querySelectorAll(".nftee button").forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.v === (o.tee || "3stud"))),
        );
        fb.querySelectorAll(".nftt button").forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.v === (o.tt || "fink"))),
        );
        fb.querySelector(".nfdirn").hidden = !["jlay", "rlay", "tlay", "bblay"].includes(o.k);
        fb.querySelector(".nfaddt").parentElement.hidden = !hasAdds(o);
        fb.querySelector(".nfaddt").setAttribute("aria-pressed", String(addTimber));
        fb.querySelector(".nfaddt").textContent = addTimber
          ? "✓ Tap a stud to add one"
          : "➕ Add timber";
        const ex = (o.adds || []).reduce((a, x) => a + (x.n || 1), 0);
        fb.querySelector(".nftinfo").textContent =
          (ex ? ex + " extra timber" + (ex === 1 ? "" : "s") + ". " : "") +
          (o.k === "tstud"
            ? "Corners, door/window sides and joining walls get extra studs automatically."
            : o.k === "jlay"
              ? "Edge joists are doubled automatically."
              : o.k === "bblay"
                ? "Add an extra beam beside one to double up under a wall."
                : o.k === "truss"
                  ? "Pick the truss type. Drag the box to set span and height (pitch)."
                  : "") +
          (doc.scale ? "" : " Set a scale in 📐 Paper for real timber sizes.");
      }
    }
    {
      const bx = fb.querySelector(".nfsecbu");
      const isBu = o.t === "shape" && o.k === "secbu";
      bx.hidden = !isBu;
      if (isBu) {
        fb.querySelector(".nfbu-info").textContent =
          `${o.bc ? o.bc + " – " : ""}${o.bn || "Build-up"}: ${(o.bu || []).length} layers, ${Math.round(npsuTotal(o.bu))} mm overall`;
        fb.querySelector(".nfbu-lab").setAttribute("aria-pressed", o.lab ? "true" : "false");
        fb.querySelector(".nfbu-ta").textContent = npsuAcross(o)
          ? "🪵 Timbers cut across (tap for running along)"
          : "🪵 Timbers running along (tap for cut across)";
        const eo = fb.querySelector(".nfbu-eo");
        if (document.activeElement !== eo) eo.value = o.eo == null ? 300 : o.eo;
        const wallish = /^EW/.test(o.bc || "") || /wall/i.test(o.bn || "");
        fb.querySelector(".nfbu-fdf").hidden = !wallish;
        if (wallish) {
          fb.querySelector(".nfbu-fd").value = o.fd || "trench";
          [
            ["fdd", 1000],
            ["fdw", 600],
            ["gl", 150],
          ].forEach(([f2, d2]) => {
            const el = fb.querySelector(".nfbu-" + f2);
            if (document.activeElement !== el) el.value = o[f2] == null ? d2 : o[f2];
          });
        }
      }
    }
    {
      const st = fb.querySelector(".nfstairs");
      st.hidden = !isStair(o);
      if (isStair(o)) {
        const sc = stairCalc(o);
        fb.querySelector(".nfstn").textContent = sc.n;
        const ri = fb.querySelector(".nfrisev");
        if (document.activeElement !== ri) ri.value = o.rise || 2600;
        fb.querySelector(".nfrise").hidden = !doc.scale;
        const inf = fb.querySelector(".nfsinfo");
        if (doc.scale && sc.going) {
          const R = sc.rise,
            G = sc.going,
            p = (Math.atan(R / G) * 180) / Math.PI,
            two = 2 * R + G;
          const bad = [];
          if (R > 220) bad.push("rise over 220");
          if (G < 220) bad.push("going under 220");
          if (two < 550 || two > 700) bad.push("2R+G not 550–700");
          if (p > 42) bad.push("steeper than 42°");
          inf.innerHTML = `${sc.n} risers of <b>${Math.round(R)} mm</b> · going <b>${Math.round(G)} mm</b> · ${Math.round(p)}° · width ${Math.round(sc.width)} mm<br>${bad.length ? "⚠ Check: " + bad.join(", ") + " (Part K, private stair)" : "✓ Within Part K limits for a private stair"}`;
        } else
          inf.textContent = `${sc.n} steps. Set a scale in 📐 Paper to check the rise and going.`;
      }
    }
    const st = fb.querySelector(".nfstep");
    const sk = String(doc.scale || 0);
    if (st.dataset.sk !== sk) {
      st.dataset.sk = sk;
      const real = doc.scale ? [1, 5, 10, 25, 50, 100, 500] : [0.1, 0.5, 1, 5, 20];
      st.innerHTML = real
        .map(
          (mm) =>
            `<option value="${fromReal(mm)}">${doc.scale ? npFmtLen(mm) : mm + " mm"} step</option>`,
        )
        .join("");
      st.selectedIndex = doc.scale ? 2 : 2;
    }
    const ends = !!(o.a && o.b) && !npBoxy(o);
    fb.querySelector(".nfwhat").hidden = !ends;
    if (!ends) fineWhat = "all";
    fb.querySelectorAll(".nfwhat .nfseg button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.w === fineWhat)),
    );
    fb.querySelector(".nfslowc").checked = slowDrag;
    const line = o.a && o.b && !npBoxy(o),
      box = o.a && o.b && npBoxy(o);
    const f = fb.querySelector(".nfsize");
    f.hidden = !(line || box || o.t === "img");
    const A = fb.querySelector(".nfa"),
      B = fb.querySelector(".nfb2");
    fb.querySelector(".nfu").textContent = unitLab();
    if (line) {
      fb.querySelector(".nflab").textContent = "Length";
      A.value = Math.round(toReal(lenOf(o.a, o.b)));
      B.hidden = true;
      fb.querySelector(".nfx2").hidden = true;
    } else if (box || o.t === "img") {
      const b = baseBox(o);
      fb.querySelector(".nflab").textContent = "Size";
      A.value = Math.round(toReal(o.t === "img" ? o.w : Math.abs(o.b[0] - o.a[0])));
      B.value = Math.round(toReal(o.t === "img" ? o.h : Math.abs(o.b[1] - o.a[1])));
      B.hidden = false;
      fb.querySelector(".nfx2").hidden = false;
    }
    const ang = npBoxy(o)
      ? Math.round(((o.r || 0) * 180) / Math.PI)
      : o.a && o.b
        ? Math.round((Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]) * 180) / Math.PI)
        : null;
    const angF = npBoxy(o)
      ? ((o.r || 0) * 180) / Math.PI
      : o.a && o.b
        ? (Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]) * 180) / Math.PI
        : null;
    fb.querySelector(".nfang").hidden = angF == null;
    fb.querySelector(".nfturn").hidden = angF == null && !o.p;
    if (angF != null && document.activeElement !== fb.querySelector(".nfangv"))
      fb.querySelector(".nfangv").value = String(
        Math.round((((angF % 360) + 360) % 360) * 10) / 10,
      );
    fb.querySelector(".nfhint").textContent =
      (fineWhat !== "all"
        ? "The arrows move only the " + (fineWhat === "a" ? "start" : "end") + " point. "
        : "") + "Hold an arrow to keep moving. Pinch to zoom in for finer work.";
  }
  /* 🔩 a steel beam detail's Properties: type and size, where it is, fire protection, padstone and bearing */
  const NPSS_TYPES = ["UB", "UC", "RSJ", "PFC", "2PFC"];
  function ssFill(o) {
    const w = fb.querySelector(".nfsecst");
    const on = o.t === "shape" && (o.k === "secsteel" || o.k === "secbear");
    w.hidden = !on;
    if (!on) return;
    const opt = (list, v) =>
      list
        .map(
          ([k2, l]) =>
            `<option value="${esc(k2)}"${k2 === v ? " selected" : ""}>${esc(l)}</option>`,
        )
        .join("");
    const bt = o.bt || "UB",
      T = NP_BEAM_TYPES.find((x) => x[0] === bt) || NP_BEAM_TYPES[0];
    fb.querySelector(".nfss-t").innerHTML = opt(
      NP_BEAM_TYPES.filter((x) => NPSS_TYPES.includes(x[0])).map((x) => [x[0], x[1]]),
      bt,
    );
    fb.querySelector(".nfss-s").innerHTML = opt(
      T[2].map((x) => [x[0], x[0]]),
      o.bz || "203×133×25",
    );
    const bear = o.k === "secbear";
    fb.querySelector(".nfss-svrow").hidden = bear;
    fb.querySelector(".nfss-padrow").hidden = !bear;
    fb.querySelector(".nfss-brf").hidden = !bear;
    fb.querySelector(".nfss-sv").innerHTML = opt(NPSS_SETS, o.sv || "plate");
    fb.querySelector(".nfss-fp").innerHTML = opt(NPSS_FIRE, o.fp || "board");
    fb.querySelector(".nfss-p").innerHTML = opt(
      BEAM_PADS.map((x) => [x, x]),
      o.pad || "Concrete 440×215×100",
    );
    const br = fb.querySelector(".nfss-br");
    if (document.activeElement !== br) br.value = o.br == null ? 150 : o.br;
    fb.querySelector(".nfss-lab").setAttribute("aria-pressed", o.lab ? "true" : "false");
    fb.querySelector(".nfss-info").textContent =
      npssName(o) +
      (doc.scale ? " · drawn at real size" : " · set a scale in 📐 Paper to draw it at real size") +
      ". Sizes from the engineer's calcs.";
  }
  /* a steel detail's box made its real size (when the page has a scale), about its centre */
  const ssToSize = (o) => {
    if (!doc.scale || !o.a || !o.b) return;
    const E = npssExt(o),
      c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2],
      hw = toUnits(E[2] - E[0]) / 2,
      hh = toUnits(E[3] - E[1]) / 2;
    o.a = [c[0] - hw, c[1] - hh];
    o.b = [c[0] + hw, c[1] + hh];
  };
  /* a beam's type and size, a post's type and size (steel-parts.js) */
  function steelFill(o) {
    const w = fb.querySelector(".nfsteel");
    const beam = isBeam(o),
      col = o.t === "shape" && o.k === "column";
    w.hidden = !(beam || col);
    if (w.hidden) return;
    const ts = fb.querySelector(".nfst-t"),
      ss = fb.querySelector(".nfst-s");
    fb.querySelector(".nfst-padrow").hidden = !beam;
    fb.querySelector(".nfst-sheetrow").hidden = !beam;
    fb.querySelector(".nfst-xrow").hidden = true;
    const info = fb.querySelector(".nfst-info");
    if (beam) {
      const [t, z] = o.bt ? [o.bt, o.bz || ""] : npBeamOf(o.sec || "");
      ts.innerHTML =
        `<option value="">Choose the type…</option>` +
        NP_BEAM_TYPES.map(
          ([k, l]) => `<option value="${k}"${k === t ? " selected" : ""}>${esc(l)}</option>`,
        ).join("");
      const T = NP_BEAM_TYPES.find((x) => x[0] === t);
      ss.innerHTML = T
        ? (z && !T[2].some((x) => x[0] === z)
            ? `<option selected>${esc(z)}</option>`
            : `<option value="">Choose the size…</option>`) +
          T[2].map(([v]) => `<option${v === z ? " selected" : ""}>${esc(v)}</option>`).join("") +
          `<option value="__other">Other size…</option>`
        : `<option value="">Pick the type first</option>`;
      fb.querySelector(".nfst-p").innerHTML = BEAM_PADS.map(
        (p) =>
          `<option${p === (o.pad || "Concrete 440×215×100") ? " selected" : ""}>${esc(p)}</option>`,
      ).join("");
      const kg = secKg(o.sec || "");
      info.textContent = o.sec
        ? `Shows on the drawing and in the beam schedule as "${o.sec}"${kg ? ` · about ${kg} kg a metre` : ""}.`
        : "Pick the type and size from the engineer's calcs.";
    } else {
      const t = o.ct || "",
        z = o.cs || "";
      ts.innerHTML =
        `<option value="">Plain (filled square)</option>` +
        NP_COL_TYPES.map(
          ([k, l]) => `<option value="${k}"${k === t ? " selected" : ""}>${esc(l)}</option>`,
        ).join("");
      const T = NP_COL_TYPES.find((x) => x[0] === t);
      ss.innerHTML = T
        ? (z && !T[2].includes(z) ? `<option selected>${esc(z)}</option>` : "") +
          T[2].map((v) => `<option${v === z ? " selected" : ""}>${esc(v)}</option>`).join("") +
          (t === "prop" ? "" : `<option value="__other">Other size…</option>`)
        : `<option value="">Pick the type first</option>`;
      info.textContent = !t
        ? "Pick what it is: steel, timber, brick pier, concrete or a prop."
        : doc.scale
          ? "It is drawn at its real size, with its size written under it."
          : "Its size is written under it. Set the drawing's scale to draw it at its real size.";
    }
  }
  /* a post drawn at the size picked (when the drawing has a scale) */
  const colToSize = (o) => {
    const mm = doc.scale && npColMm(o.ct, o.cs);
    if (!mm || !o.a || !o.b) return;
    const c = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2],
      hw = toUnits(mm[0]) / 2,
      hh = toUnits(mm[1]) / 2;
    o.a = [c[0] - hw, c[1] - hh];
    o.b = [c[0] + hw, c[1] + hh];
  };
  function fineOpen() {
    fb.hidden = false;
    fbPlace();
    fineFill();
    /* the bars underneath step out of the way while it is open */
    draw();
  }
  fb.querySelector(".nfx").onclick = () => {
    fb.hidden = true;
    addTimber = false;
    draw();
  };
  {
    const cur = () => (sel != null ? doc.objs[sel] : null);
    const upd = (fn) => {
      const o = cur();
      if (!o) return;
      snap();
      fn(o);
      dirty = true;
      draw();
      fineFill();
    };
    fb.querySelectorAll(".nfcol").forEach(
      (b) =>
        (b.onclick = () =>
          upd((o) => {
            o.c = b.dataset.c;
          })),
    );
    fb.querySelectorAll(".nfw button").forEach(
      (b) =>
        (b.onclick = () =>
          upd((o) => {
            o.w = pwFor(+b.dataset.v);
          })),
    );
    fb.querySelectorAll(".nfls button").forEach(
      (b) =>
        (b.onclick = () =>
          upd((o) => {
            if (b.dataset.v) o.ls = b.dataset.v;
            else delete o.ls;
          })),
    );
    fb.querySelectorAll(".nflin").forEach(
      (sl) =>
        (sl.onchange = () =>
          upd((o) => {
            o.lin = Object.assign({}, o.lin || {});
            if (sl.value) o.lin[sl.dataset.s] = sl.value;
            else delete o.lin[sl.dataset.s];
            if (!Object.keys(o.lin).length) delete o.lin;
          })),
    );
    fb.querySelector(".nflinsw").onclick = () =>
      upd((o) => {
        if (!o.lin) return;
        o.lin = { 1: o.lin[2], 2: o.lin[1] };
        Object.keys(o.lin).forEach((k) => {
          if (!o.lin[k]) delete o.lin[k];
        });
      });
    fb.querySelector(".nfwk").onchange = (e) =>
      upd((o) => {
        o.k = e.target.value;
        delete o.bu;
        if (doc.scale)
          o.th = Math.max(
            6,
            toUnits(
              o.k === "cavity"
                ? o.lv
                  ? o.lv.a + o.lv.cav + o.lv.ins + o.lv.b
                  : 350
                : o.k === "tstud"
                  ? o.sd || 100
                  : 100,
            ),
          );
        if (o.k === "tstud") {
          o.sd = o.sd || 100;
          o.cc = o.cc || 400;
        }
        weldWall(o);
        orientCavity(o);
      });
    fb.querySelector(".nfwth").onchange = (e) => {
      const v = +e.target.value;
      if (v > 0 && doc.scale)
        upd((o) => {
          o.th = toUnits(v);
          delete o.bu;
          if (o.k === "tstud") o.sd = v;
        });
    };
    /* a build-up sets the wall kind, thickness and cavity leaves together (wall-buildups.js) */
    fb.querySelector(".nfbu").onchange = (e) =>
      upd((o) => {
        const b = WB[e.target.value];
        if (!b) {
          delete o.bu;
          return;
        }
        o.bu = e.target.value;
        o.k = b.k;
        if (b.lv) o.lv = Object.assign({}, b.lv);
        if (b.k === "tstud") {
          o.sd = b.sd || 100;
          o.cc = o.cc || 400;
        }
        if (doc.scale) o.th = Math.max(6, toUnits(wbThick(b)));
        weldWall(o);
        orientCavity(o);
      });
    fb.querySelector(".nfbrk").onchange = (e) =>
      upd((o) => {
        o.brk = e.target.value;
      });
    fb.querySelectorAll(".nftst").forEach(
      (b) =>
        (b.onclick = () =>
          upd((o) => {
            if (o.t !== "text") return;
            const k = b.dataset.k;
            if (k === "b") o.wt = (o.wt || 600) >= 700 ? 600 : 800;
            else if (k === "i") o.it = !o.it;
            else if (k === "al") o.al = b.dataset.v === "l" ? undefined : b.dataset.v;
            else if (k === "sz") o.size = Math.max(4, Math.round((o.size || 20) * +b.dataset.v));
            if (!o.it) delete o.it;
            if (!o.al) delete o.al;
          })),
    );
    {
      const setSize = (o, z) => {
        if (isBeam(o)) {
          o.bz = z;
          o.sec = o.bt && z ? npBeamLabel(o.bt, z) : z;
          Object.assign(lastSteel, { bt: o.bt, bz: o.bz, sec: o.sec });
        } else {
          o.cs = z;
          colToSize(o);
          Object.assign(lastSteel, { ct: o.ct, cs: o.cs });
        }
      };
      fb.querySelector(".nfst-t").onchange = (e) =>
        upd((o) => {
          const v = e.target.value;
          if (isBeam(o)) {
            o.bt = v;
            const T = NP_BEAM_TYPES.find((x) => x[0] === v);
            setSize(o, T && T[2].length === 1 ? T[2][0][0] : "");
            if (!o.bt) delete o.bt;
          } else {
            o.ct = v;
            const T = NP_COL_TYPES.find((x) => x[0] === v);
            if (!T) {
              delete o.ct;
              delete o.cs;
              return;
            }
            setSize(o, T[2].includes(o.cs) ? o.cs : T[2][Math.min(2, T[2].length - 1)]);
          }
        });
      fb.querySelector(".nfst-s").onchange = (e) => {
        if (e.target.value === "__other") {
          fb.querySelector(".nfst-xrow").hidden = false;
          fb.querySelector(".nfst-x").value = "";
          fb.querySelector(".nfst-x").focus();
          return;
        }
        upd((o) => setSize(o, e.target.value));
      };
      fb.querySelector(".nfst-xrow").onsubmit = (e) => {
        e.preventDefault();
        const v = fb
          .querySelector(".nfst-x")
          .value.trim()
          .replace(/\s*[xX*]\s*/g, "×");
        if (v) upd((o) => setSize(o, v));
      };
      fb.querySelector(".nfst-p").onchange = (e) => upd((o) => (o.pad = e.target.value));
      const ssUpd = (fn) =>
        upd((o) => {
          fn(o);
          ssToSize(o);
        });
      fb.querySelector(".nfss-t").onchange = (e) =>
        ssUpd((o) => {
          o.bt = e.target.value;
          const T = NP_BEAM_TYPES.find((x) => x[0] === o.bt);
          if (T && !T[2].some((x) => x[0] === o.bz)) o.bz = T[2][Math.min(2, T[2].length - 1)][0];
          delete o.sec;
        });
      fb.querySelector(".nfss-s").onchange = (e) =>
        ssUpd((o) => {
          o.bz = e.target.value;
          delete o.sec;
        });
      fb.querySelector(".nfss-sv").onchange = (e) => ssUpd((o) => (o.sv = e.target.value));
      fb.querySelector(".nfss-fp").onchange = (e) => ssUpd((o) => (o.fp = e.target.value));
      fb.querySelector(".nfss-p").onchange = (e) => ssUpd((o) => (o.pad = e.target.value));
      fb.querySelector(".nfss-brf").onsubmit = (e) => {
        e.preventDefault();
        const v = Math.max(
          50,
          Math.min(600, Math.round(+fb.querySelector(".nfss-br").value || 150)),
        );
        ssUpd((o) => (o.br = v));
        toast("Bearing " + v + " mm" + (v < 100 ? " – check it with the engineer" : ""));
      };
      fb.querySelector(".nfss-lab").onclick = () =>
        upd((o) => {
          if (o.lab) delete o.lab;
          else o.lab = 1;
        });
      fb.querySelector(".nfss-lr").onclick = () =>
        upd((o) => {
          if (o.lr) delete o.lr;
          else o.lr = 1;
        });
      fb.querySelector(".nfbu-edit").onclick = () => {
        const o = cur();
        if (o && o.k === "secbu") buDlg(o);
      };
      fb.querySelector(".nfbu-ta").onclick = () => upd((o) => (o.ta = npsuAcross(o) ? 0 : 1));
      fb.querySelector(".nfbu-eof").onsubmit = (e) => {
        e.preventDefault();
        const v = Math.max(0, Math.min(1500, Math.round(+fb.querySelector(".nfbu-eo").value || 0)));
        upd((o) => (o.eo = v));
        toast(
          v
            ? "Eaves overhang " + v + " mm past the wall"
            : "No eaves: the roof is mitred to the wall",
        );
      };
      fb.querySelector(".nfbu-fd").onchange = (e) => {
        const v = e.target.value;
        upd((o) => {
          if (v === "trench") delete o.fd;
          else o.fd = v;
        });
        toast(
          v === "none"
            ? "No foundation: the wall stands on the floor"
            : v === "strip"
              ? "Strip foundation under the wall where it meets a ground floor"
              : "Trench fill foundation under the wall where it meets a ground floor",
        );
      };
      fb.querySelector(".nfbu-fdf").onsubmit = (e) => {
        e.preventDefault();
        const g2 = (c2, lo, hi, d2) => {
          const v = Math.round(+fb.querySelector(".nfbu-" + c2).value);
          return isFinite(v) && v ? Math.max(lo, Math.min(hi, v)) : d2;
        };
        const dd = g2("fdd", 450, 5000, 1000),
          ww = g2("fdw", 300, 2000, 600),
          gg = g2("gl", 75, 600, 150);
        upd((o) => {
          o.fdd = dd;
          o.fdw = ww;
          o.gl = gg;
        });
        toast(`Foundation ${ww} wide, ${dd} mm below ground; DPC ${gg} mm above ground`);
      };
      fb.querySelector(".nfbu-flip").onclick = () =>
        upd((o) => {
          if (o.fl) delete o.fl;
          else o.fl = 1;
        });
      fb.querySelector(".nfbu-lab").onclick = () =>
        upd((o) => {
          if (o.lab) delete o.lab;
          else o.lab = 1;
        });
      fb.querySelector(".nfs-build").onclick = () => {
        const o = cur();
        if (o) stairBuilder(o);
      };
      fb.querySelector(".nfst-sheet").onclick = () => {
        const o = cur();
        if (o && isBeam(o)) beamSheet(o);
      };
    }
    /* a survey opening: its mark, its frame width (at the drawing's scale) and, for a window, how it opens */
    fb.querySelector(".nfsv").onchange = (e) => {
      const ref = e.target.value;
      const x = surveyItems().find((y) => y.ref === ref);
      if (!x) return;
      upd((o) => {
        if (!isOpening(o)) return;
        o.mark = ref;
        let W = 0;
        try {
          W = DWS.sizeOf(x).W;
        } catch (err) {}
        if (W > 0 && doc.scale) {
          const len = toUnits(W);
          if (o.k === "window") {
            const cx = (o.a[0] + o.b[0]) / 2,
              cy = (o.a[1] + o.b[1]) / 2,
              h = Math.abs(o.b[1] - o.a[1]),
              wide = Math.abs(o.b[0] - o.a[0]) >= h;
            if (wide) {
              o.a = [cx - len / 2, cy - h / 2];
              o.b = [cx + len / 2, cy + h / 2];
            } else {
              const w0 = Math.abs(o.b[0] - o.a[0]);
              o.a = [cx - w0 / 2, cy - len / 2];
              o.b = [cx + w0 / 2, cy + len / 2];
            }
          } else {
            const L = lenOf(o.a, o.b) || 1;
            o.b = [o.a[0] + ((o.b[0] - o.a[0]) * len) / L, o.a[1] + ((o.b[1] - o.a[1]) * len) / L];
          }
        }
        if (o.k === "window") {
          const n = String(x.name || "").toLowerCase();
          const wo = /tilt/.test(n)
            ? "tt"
            : /top hung|top light/.test(n) && !/side hung/.test(n)
              ? "th"
              : /hinge right/.test(n)
                ? "sr"
                : /side hung|casement|hinge left/.test(n)
                  ? "sl"
                  : "";
          if (wo) o.wo = wo;
          else delete o.wo;
        }
        seatOnWall(o);
      });
      toast(ref + " from the survey: its width and how it opens are set");
    };
    fb.querySelectorAll(".nfwo button").forEach(
      (b) =>
        (b.onclick = () =>
          upd((o) => {
            if (!(o.t === "shape" && o.k === "window")) return;
            if (b.dataset.v) o.wo = b.dataset.v;
            else delete o.wo;
            if (b.dataset.v && !o.os) seatOnWall(o);
          })),
    );
    /* existing, to knock down or new; the next walls drawn on this page take it too */
    fb.querySelectorAll(".nfst button").forEach(
      (b) =>
        (b.onclick = () =>
          upd((o) => {
            if (!npIsWall(o)) return;
            if (b.dataset.v) o.st = b.dataset.v;
            else delete o.st;
            doc.pages[pg].wallSt = b.dataset.v || "";
          })),
    );
    fb.querySelector(".nftxrow").onsubmit = (e) => {
      e.preventDefault();
      upd((o) => {
        const t = fb.querySelector(".nftx").value;
        if (o.t === "shape") {
          o.lab = t.trim();
          if (!o.lab) delete o.lab;
          return;
        }
        if (t) o.s = t;
        const z = +fb.querySelector(".nftxs").value;
        if (z > 2) o.size = z;
      });
    };
    fb.querySelector(".nfly").onchange = (e) =>
      upd((o) => {
        o.ly = e.target.value;
      });
    fb.querySelector(".nfun-p").onchange = (e) =>
      upd((o) => {
        o.unit = { p: e.target.value };
        if (o.k === "ewBlock" || o.k === "ewBrk") blockSnap(o);
      });
    ["L", "H", "J"].forEach(
      (k2) =>
        (fb.querySelector(".nfun-" + k2).onchange = (e) => {
          const v = +e.target.value;
          if (!(v >= 0) || (k2 !== "J" && !v)) return;
          upd((o) => {
            const U2 = npUnit(o);
            o.unit = { p: U2.p, L: U2.L, H: U2.H, J: U2.J };
            o.unit[k2] = v;
            if (o.k === "ewBlock" || o.k === "ewBrk") blockSnap(o);
          });
        }),
    );
    ["w", "d", "dep"].forEach(
      (k2) =>
        (fb.querySelector(".nffd-" + k2).onchange = (e) => {
          const v = +e.target.value;
          if (!(v > 0)) return;
          upd((o) => {
            o.fd = Object.assign({ w: 600, d: 225, dep: 1000 }, o.fd || {});
            o.fd[k2] = v;
          });
        }),
    );
    fb.querySelectorAll(".nflv[data-f] select").forEach(
      (sl) =>
        (sl.onchange = () =>
          upd((o) => {
            o.lv = Object.assign(
              { a: o.k === "ewSolid" ? 215 : 100, cav: 50, ins: 100, b: 100 },
              o.lv || {},
            );
            o.lv[sl.dataset.f] = +sl.value;
            delete o.bu;
            if (o.k === "cavity") {
              const t = o.lv.a + o.lv.cav + o.lv.ins + o.lv.b;
              if (doc.scale) o.th = Math.max(6, toUnits(t));
              weldWall(o);
              orientCavity(o);
              toast("Cavity wall now " + t + " mm overall");
            }
          })),
    );
    fb.querySelector(".nfa-fix").onclick = () =>
      upd((o) => {
        if (o.fix) delete o.fix;
        else o.fix = 1;
      });
    fb.querySelector(".nfa-lock").onclick = () =>
      upd((o) => {
        o.lk = !o.lk;
        if (!o.lk) delete o.lk;
      });
    fb.querySelector(".nfa-dim").onclick = () => {
      const o = cur();
      if (o) {
        autoDim(o);
        fineFill();
      }
    };
    fb.querySelector(".nfa-vp").onclick = () => {
      const o = cur();
      if (o && vpOf(o)) vpDlg(o, false);
    };
    fb.querySelectorAll(".nfph button").forEach(
      (b) =>
        (b.onclick = () =>
          upd((o) => {
            o.k = b.dataset.v;
          })),
    );
    fb.querySelector(".nfpv").onchange = (e) =>
      upd((o) => {
        o.pave = e.target.value;
        delete o.name;
      });
    fb.querySelector(".nfc-lead").onchange = (e) =>
      upd((o) => {
        const v = e.target.value;
        if (v === "none") {
          delete o.lead;
          return;
        }
        if (!o.lead) o.lead = { p: [o.x - o.size * 2, o.y + o.size * 3] };
        o.lead.k = v;
      });
    fb.querySelector(".nfc-box").onchange = (e) =>
      upd((o) => {
        if (e.target.value) o.box = e.target.value;
        else delete o.box;
      });
    fb.querySelector(".nfbend").oninput = (e) => {
      const o = cur();
      if (!o) return;
      o.bend = +e.target.value / 100 || 0;
      if (!o.bend) delete o.bend;
      dirty = true;
      draw();
    };
    fb.querySelector(".nfbend").onchange = () => {
      snap();
    };
    fb.querySelector(".nfbend0").onclick = () =>
      upd((o) => {
        delete o.bend;
      });
    fb.querySelector(".nfa-std").onclick = () =>
      upd((o) => {
        const R = NP_REAL[o.k];
        if (!R || !doc.scale) return;
        const c0 = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2],
          w = toUnits(R[0]),
          h = toUnits(R[1]);
        o.a = [c0[0] - w / 2, c0[1] - h / 2];
        o.b = [c0[0] + w / 2, c0[1] + h / 2];
        if (o.k === "ewBlock" || o.k === "ewBrk") blockSnap(o);
        toast("Back to its standard size: " + R[0] + " × " + R[1] + " mm");
      });
    fb.querySelector(".nfa-dup").onclick = () => {
      const b = q('.np-sb[data-a="dup"]');
      if (b) b.click();
    };
    fb.querySelector(".nfa-del").onclick = () => {
      const b = q('.np-sb[data-a="del"]');
      if (b) {
        b.click();
        fb.hidden = true;
      }
    };
  }
  fb.querySelectorAll(".nfcorner button").forEach(
    (b) =>
      (b.onclick = () => {
        const o = doc.objs[sel];
        if (!o || o.k !== "tstud") return;
        snap();
        doc.objs.filter((x) => x.k === "tstud").forEach((x) => (x.corner = b.dataset.v));
        lastStud.corner = b.dataset.v;
        dirty = true;
        draw();
        fineFill();
      }),
  );
  fb.querySelectorAll(".nftee button").forEach(
    (b) =>
      (b.onclick = () => {
        const o = doc.objs[sel];
        if (!o || o.k !== "tstud") return;
        snap();
        doc.objs.filter((x) => x.k === "tstud").forEach((x) => (x.tee = b.dataset.v));
        lastStud.tee = b.dataset.v;
        dirty = true;
        draw();
        fineFill();
      }),
  );
  fb.querySelectorAll(".nftt button").forEach(
    (b) =>
      (b.onclick = () => {
        const o = doc.objs[sel];
        if (!o || o.k !== "truss") return;
        snap();
        o.tt = b.dataset.v;
        dirty = true;
        draw();
        fineFill();
      }),
  );
  fb.querySelector(".nfturnb").onclick = () => {
    const o = doc.objs[sel];
    if (!isStudW(o)) return;
    snap();
    o.turn = !o.turn;
    delete o.adds;
    dirty = true;
    draw();
    fineFill();
  };
  fb.querySelectorAll(".nfcc button").forEach(
    (b) =>
      (b.onclick = () => {
        const o = doc.objs[sel];
        if (!isStudW(o)) return;
        snap();
        o.cc = +b.dataset.v;
        lastStud.cc = o.cc;
        dirty = true;
        draw();
        fineFill();
      }),
  );
  const timberChip = (on) => {
    let c = ov.querySelector(".np-tchip");
    if (!on) {
      if (c) c.remove();
      return;
    }
    if (!c) {
      c = document.createElement("div");
      c.className = "np-tchip";
      c.innerHTML = `<span>➕ Tap beside a stud to add a timber. Tap again for a triple.</span><button type="button" class="btn primary">Done</button>`;
      ov.appendChild(c);
      c.querySelector("button").onclick = () => {
        addTimber = false;
        timberChip(false);
        fineOpen();
      };
    }
  };
  fb.querySelector(".nfaddt").onclick = () => {
    addTimber = !addTimber;
    if (addTimber) {
      fb.hidden = true;
      timberChip(true);
    } else {
      timberChip(false);
      fineFill();
    }
  };
  fb.querySelector(".nfclrt").onclick = () => {
    const o = doc.objs[sel];
    if (!isStudW(o)) return;
    snap();
    delete o.adds;
    dirty = true;
    draw();
    fineFill();
  };
  fb.querySelectorAll(".nfst").forEach(
    (b) =>
      (b.onclick = () => {
        const o = doc.objs[sel];
        if (!isStair(o)) return;
        snap();
        o.n = Math.max(2, Math.min(40, stairCalc(o).n + +b.dataset.d));
        dirty = true;
        draw();
        fineFill();
      }),
  );
  fb.querySelector(".nfsdir").onclick = () => {
    const o = doc.objs[sel];
    if (!isStair(o)) return;
    snap();
    o.down = !o.down;
    dirty = true;
    draw();
    fineFill();
  };
  fb.querySelector(".nfrise").onsubmit = (e) => {
    e.preventDefault();
    const o = doc.objs[sel];
    if (!isStair(o)) return;
    const v = parseFloat(fb.querySelector(".nfrisev").value);
    if (!(v > 300 && v < 6000)) {
      toast("Type the floor to floor height in mm, e.g. 2630");
      return;
    }
    snap();
    o.rise = v;
    dirty = true;
    draw();
    fineFill();
  };
  fb.querySelector(".nfsauto").onclick = () => {
    const o = doc.objs[sel];
    if (!isStair(o)) return;
    if (!doc.scale) {
      toast("Set a scale first");
      return;
    }
    snap();
    const rise = o.rise || 2600;
    const n = Math.max(2, Math.ceil(rise / 220 - 1e-9));
    const R = rise / n;
    const G = Math.max(
      220,
      Math.ceil(R / Math.tan((41.5 * Math.PI) / 180)),
      Math.min(700 - 2 * R, Math.max(550 - 2 * R, 625 - 2 * R)),
    );
    o.n = n;
    if (o.k === "stairs") {
      const len = toUnits(G * (n - 1));
      const x0 = Math.min(o.a[0], o.b[0]),
        y0 = Math.min(o.a[1], o.b[1]),
        w = Math.abs(o.b[0] - o.a[0]),
        h = Math.abs(o.b[1] - o.a[1]);
      if (w >= h) {
        o.a = [x0, y0];
        o.b = [x0 + len, y0 + h];
      } else {
        o.a = [x0, y0 + h - len];
        o.b = [x0 + w, y0 + h];
      }
    }
    dirty = true;
    draw();
    fineFill();
    const sc = stairCalc(o);
    toast(
      o.k === "stairs"
        ? `${n} risers of ${Math.round(R)} mm, going ${Math.round(sc.going)} mm: stairs length set to ${Math.round(G * (n - 1))} mm`
        : `${n} risers of ${Math.round(R)} mm. Drag the size to get a going of ${Math.round(G)} mm or more.`,
    );
  };
  const nudge = (b, first) => {
    const o = doc.objs[sel];
    if (!o) return;
    const [mx, my] = b.dataset.m.split(",").map(Number);
    const st = +fb.querySelector(".nfstep").value || 5;
    if (first) snap();
    if (fineWhat !== "all" && o.a && o.b) {
      o[fineWhat] = [o[fineWhat][0] + mx * st, o[fineWhat][1] + my * st];
    } else moveObj(o, mx * st, my * st);
    dirty = true;
    draw();
    fineFill();
  };
  fb.querySelectorAll(".nfb[data-m]").forEach((b) => {
    let t1 = 0,
      t2 = 0;
    const stop = () => {
      clearTimeout(t1);
      clearInterval(t2);
    };
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      nudge(b, true);
      t1 = setTimeout(() => {
        t2 = setInterval(() => nudge(b, false), 70);
      }, 400);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, stop));
    b.onclick = (e) => {
      if (e.detail === 0) nudge(b, true);
    };
  });
  fb.querySelectorAll(".nfwhat .nfseg button").forEach(
    (b) =>
      (b.onclick = () => {
        fineWhat = b.dataset.w;
        fineFill();
      }),
  );
  fb.querySelector(".nfslowc").onchange = (e) => {
    slowDrag = e.target.checked;
    try {
      localStorage.setItem("np.slow", slowDrag ? "1" : "0");
    } catch (x) {}
    toast(slowDrag ? "Slow drag on: drag a point or item for tiny moves" : "Slow drag off");
  };
  fb.querySelector(".nfang").onsubmit = (e) => {
    e.preventDefault();
    const o = doc.objs[sel];
    if (!o) return;
    const v = parseFloat(fb.querySelector(".nfangv").value);
    if (!isFinite(v)) {
      toast("Type an angle");
      return;
    }
    snap();
    if (npBoxy(o)) {
      o.r = ((((v * Math.PI) / 180) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    } else if (o.a && o.b) {
      const L = lenOf(o.a, o.b),
        r = (v * Math.PI) / 180;
      const fix = fineWhat === "b" ? "b" : "a",
        mv = fix === "a" ? "b" : "a";
      o[mv] = [
        o[fix][0] + Math.cos(fix === "a" ? r : r + Math.PI) * L,
        o[fix][1] + Math.sin(fix === "a" ? r : r + Math.PI) * L,
      ];
    }
    dirty = true;
    draw();
    fineFill();
    toast("Angle set");
  };
  fb.querySelectorAll(".nfb[data-r]").forEach(
    (b) =>
      (b.onclick = () => {
        const o = doc.objs[sel];
        if (!o) return;
        snap();
        turnObj(o, +b.dataset.r);
        draw();
        fineFill();
      }),
  );
  fb.querySelector(".nfsize").onsubmit = (e) => {
    e.preventDefault();
    const o = doc.objs[sel];
    if (!o) return;
    const A = parseFloat(fb.querySelector(".nfa").value),
      B = parseFloat(fb.querySelector(".nfb2").value);
    if (!(A > 0)) {
      toast("Type a size");
      return;
    }
    snap();
    if (o.a && o.b && !npBoxy(o)) {
      const L = lenOf(o.a, o.b) || 1,
        u = fromReal(A);
      o.b = [o.a[0] + ((o.b[0] - o.a[0]) / L) * u, o.a[1] + ((o.b[1] - o.a[1]) / L) * u];
    } else if (o.t === "img") {
      const w = fromReal(A),
        h = B > 0 ? fromReal(B) : (w * o.h) / o.w;
      o.w = w;
      o.h = h;
    } else if (o.a && o.b) {
      const w = fromReal(A),
        h = B > 0 ? fromReal(B) : Math.abs(o.b[1] - o.a[1]);
      const x0 = Math.min(o.a[0], o.b[0]),
        y0 = Math.min(o.a[1], o.b[1]);
      o.a = [x0, y0];
      o.b = [x0 + w, y0 + h];
    }
    dirty = true;
    draw();
    fineFill();
    toast("Size set");
  };
  /* pages */
  function drawPages() {
    q(".np-pages").innerHTML =
      doc.pages
        .map(
          (p, i) =>
            `<button type="button" class="np-pg" role="tab" data-i="${i}" aria-selected="${i === pg}">${esc(p.name || "Page " + (i + 1))}${i === pg ? ' <span class="np-pgm" aria-label="Rename or delete page">⋯</span>' : ""}</button>`,
        )
        .join("") +
      `<button type="button" class="np-pg np-pgadd" aria-label="Add a page">+ Page</button>`;
    q(".np-pages")
      .querySelectorAll(".np-pg[data-i]")
      .forEach(
        (b) =>
          (b.onclick = (ev) => {
            const i = +b.dataset.i;
            if (i === pg) {
              if (ev.target.closest(".np-pgm")) pageMenu();
              return;
            }
            goPage(i);
          }),
      );
    q(".np-pgadd").onclick = () => {
      doc.pages.push({ name: "Page " + (doc.pages.length + 1), objs: [] });
      dirty = true;
      goPage(doc.pages.length - 1);
      toast("New page added");
    };
  }
  function goPage(i) {
    doc.pages[pg].objs = doc.objs;
    if (elevRefresh(i)) setTimeout(() => toast("Brought up to date with the plan"), 50);
    msel.clear();
    chain = [];
    pg = i;
    doc.objs = doc.pages[i].objs;
    sel = null;
    undo = [];
    redo = [];
    drawPages();
    fit();
  }
  function pageMenu() {
    const p = doc.pages[pg];
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<form class="dimbox"><b>Page ${pg + 1}</b><label>Page name<input class="pgn" maxlength="40" value="${esc(p.name || "")}" placeholder="e.g. Ground floor"></label>
      <div class="dimbtns">${doc.pages.length > 1 ? `<button type="button" class="btn pgdel" style="color:#e11d2a">Delete page</button>` : ""}<button type="button" class="btn pgx">Cancel</button><button type="submit" class="btn primary">Save</button></div></form>`;
    ov.appendChild(d);
    const inp = d.querySelector(".pgn");
    setTimeout(() => inp.focus(), 30);
    d.querySelector(".pgx").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      p.name = inp.value.trim() || "Page " + (pg + 1);
      dirty = true;
      d.remove();
      drawPages();
    };
    const del = d.querySelector(".pgdel");
    if (del)
      del.onclick = () => {
        if (del.dataset.armed !== "1") {
          del.dataset.armed = "1";
          del.textContent = "Tap again to delete";
          return;
        }
        doc.pages.splice(pg, 1);
        pg = Math.max(0, pg - 1);
        doc.objs = doc.pages[pg].objs;
        dirty = true;
        d.remove();
        undo = [];
        redo = [];
        sel = null;
        drawPages();
        fit();
      };
  }
  /* paper setup */
  q(".np-setup").onclick = () => {
    const d = document.createElement("div");
    d.className = "dimask";
    const cs = doc.size;
    d.innerHTML = `<form class="dimbox npsetup"><b>📐 Paper and scale</b>
      <label>Paper size<select class="ps-size">${Object.keys(NP_SIZES)
        .map((k) => `<option value="${k}" ${cs === k ? "selected" : ""}>${k}</option>`)
        .join(
          "",
        )}${cs === "custom" ? `<option value="custom" selected>Long page (old style)</option>` : ""}</select></label>
      <div class="seg ps-or"><button type="button" data-v="land" aria-pressed="${doc.orient !== "port"}">▭ Landscape</button><button type="button" data-v="port" aria-pressed="${doc.orient === "port"}">▯ Portrait</button></div>
      <label>Scale<select class="ps-scale">${NP_SCALES.map((v) => `<option value="${v}" ${(+doc.scale || 0) === v ? "selected" : ""}>${v ? "1:" + v : "Not to scale (sketch)"}</option>`).join("")}</select></label>
      ${rsBestScale(doc.objs, 100, 100, [1]) != null ? `<button type="button" class="pillbtn ps-fit">Best fit for the room sketch</button>` : ""}
      <div class="who ps-note"></div>
      <label>Background<select class="ps-paper">${[
        ["plain", "Plain"],
        ["grid", "Squared (grid)"],
        ["lined", "Lined"],
      ]
        .map(([v, l]) => `<option value="${v}" ${doc.paper === v ? "selected" : ""}>${l}</option>`)
        .join("")}</select></label>
      <div class="dimbtns"><button type="button" class="btn psx">Cancel</button><button type="submit" class="btn primary">Done</button></div></form>`;
    ov.appendChild(d);
    wirePicks(d);
    let orient = doc.orient || "land";
    const note = () => {
      const sc = +d.querySelector(".ps-scale").value;
      d.querySelector(".ps-note").textContent = sc
        ? `At 1:${sc}, each grid square is ${npFmtLen(10 * sc)} and 1 cm on paper = ${npFmtLen(10 * sc)}. Symbols you tap to place come out at real size.`
        : "No scale: good for quick sketches. Measure lines are typed in by hand.";
    };
    d.querySelector(".ps-scale").onchange = note;
    note();
    /* the largest scale at which the measured room sketches fit the chosen paper */
    if (d.querySelector(".ps-fit"))
      d.querySelector(".ps-fit").onclick = () => {
        const sz = d.querySelector(".ps-size").value,
          [w, h] = npDims(sz === "custom" ? "A3" : sz, orient).map((v) => v / NP_U),
          best = rsBestScale(
            doc.objs,
            w,
            h,
            NP_SCALES.filter((v) => v),
          );
        if (best) {
          d.querySelector(".ps-scale").value = String(best);
          note();
          d.querySelector(".ps-note").textContent =
            `Best fit on ${sz}: 1:${best}. ` + d.querySelector(".ps-note").textContent;
        } else
          d.querySelector(".ps-note").textContent =
            `The room is too big for ${sz} even at 1:${Math.max(...NP_SCALES)}. Try a bigger paper size.`;
      };
    d.querySelectorAll(".ps-or button").forEach(
      (b) =>
        (b.onclick = () => {
          orient = b.dataset.v;
          d.querySelectorAll(".ps-or button").forEach((x) =>
            x.setAttribute("aria-pressed", String(x === b)),
          );
        }),
    );
    d.querySelector(".psx").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const sz = d.querySelector(".ps-size").value;
      if (sz !== "custom") {
        const [w, h] = npDims(sz, orient);
        doc.w = w;
        doc.h = h;
        doc.size = sz;
        doc.orient = orient;
      }
      doc.scale = +d.querySelector(".ps-scale").value || 0;
      doc.paper = d.querySelector(".ps-paper").value;
      dirty = true;
      q(".np-more").hidden = sized();
      d.remove();
      fit();
    };
  };
  const tf = q(".np-text");
  /* opens the writing box on a text already on the drawing, to change its words and look */
  function textOpen(i) {
    const o = doc.objs[i];
    if (!o || o.t !== "text") return;
    textEd = i;
    textAt = null;
    sel = i;
    tf.hidden = false;
    tf.querySelector(".np-ttx").value = o.s || "";
    tf.querySelector(".np-tsz").value = "1";
    tf.querySelector('.np-tst[data-k="b"]').setAttribute(
      "aria-pressed",
      String((o.wt || 600) >= 700),
    );
    tf.querySelector('.np-tst[data-k="i"]').setAttribute("aria-pressed", String(!!o.it));
    tf.querySelectorAll('.np-tst[data-k="al"]').forEach((x) =>
      x.setAttribute("aria-pressed", String(x.dataset.v === (o.al || "l"))),
    );
    tf.querySelector(".np-tlead").value = (o.lead && o.lead.k) || "none";
    tf.querySelector(".np-tbox").value = o.box || "";
    tf.querySelector('[type="submit"]').textContent = "Save";
    tf.querySelector(".np-ttx").focus();
    draw();
  }
  const textEdDone = () => {
    textEd = null;
    tf.querySelector('[type="submit"]').textContent = "Add";
    try {
      const v = (localStorage.getItem("np.tcall") || "none|").split("|");
      tf.querySelector(".np-tlead").value = v[0] || "none";
      tf.querySelector(".np-tbox").value = v[1] || "";
    } catch (e) {}
  };
  tf.onsubmit = (e) => {
    e.preventDefault();
    const t = tf
      .querySelector(".np-ttx")
      .value.replace(/[ \t]+$/gm, "")
      .replace(/^\n+|\n+$/g, "");
    tf.hidden = true;
    tf.querySelector(".np-ttx").placeholder = "Type your text… (Enter for a new line)";
    if (textEd != null) {
      const o = doc.objs[textEd];
      textEdDone();
      if (!o || o.t !== "text") return;
      snap();
      if (t) o.s = t;
      const f = +tf.querySelector(".np-tsz").value || 1;
      if (f !== 1) o.size = Math.max(6, Math.round((o.size || 20) * f));
      if (tf.querySelector('.np-tst[data-k="b"]').getAttribute("aria-pressed") === "true")
        o.wt = 800;
      else delete o.wt;
      if (tf.querySelector('.np-tst[data-k="i"]').getAttribute("aria-pressed") === "true")
        o.it = true;
      else delete o.it;
      const al = tf.querySelector('.np-tst[data-k="al"][aria-pressed="true"]');
      if (al && al.dataset.v !== "l") o.al = al.dataset.v;
      else delete o.al;
      const bk = tf.querySelector(".np-tbox").value,
        lk = tf.querySelector(".np-tlead").value;
      if (bk) o.box = bk;
      else delete o.box;
      if (lk === "none") delete o.lead;
      else if (o.lead) o.lead.k = lk;
      else o.lead = { p: [o.x - (o.size || 20) * 2.2, o.y + (o.size || 20) * 3.2], k: lk };
      dirty = true;
      draw();
      if (!t) toast("The words were left as they were – use 🗑 Delete to take the text off");
      return;
    }
    if (dimAsk != null) {
      const o = doc.objs[dimAsk];
      dimAsk = null;
      if (o && o.t === "dim" && t) {
        o.s = /^\d+([.,]\d+)?$/.test(t) ? t + " mm" : t;
        dirty = true;
      }
      draw();
      return;
    }
    if (!t || !textAt) return;
    snap();
    const base = (wid >= 12 ? 26 : 18) / s;
    const size = Math.round(sized() ? Math.min(60, Math.max(14, base)) : base);
    const lk = tf.querySelector(".np-tlead").value,
      bk = tf.querySelector(".np-tbox").value;
    try {
      localStorage.setItem("np.tcall", lk + "|" + bk);
    } catch (e) {}
    const o = {
      t: "text",
      x: textAt[0],
      y: textAt[1],
      s: t,
      c: col,
      size: Math.round(size * (+tf.querySelector(".np-tsz").value || 1)),
    };
    if (bk) o.box = bk;
    if (tf.querySelector('.np-tst[data-k="b"]').getAttribute("aria-pressed") === "true") o.wt = 800;
    if (tf.querySelector('.np-tst[data-k="i"]').getAttribute("aria-pressed") === "true")
      o.it = true;
    {
      const al = tf.querySelector('.np-tst[data-k="al"][aria-pressed="true"]');
      if (al && al.dataset.v !== "l") o.al = al.dataset.v;
    }
    if (lk !== "none") {
      o.lead = { p: textAt.slice(), k: lk };
      o.x = textAt[0] + size * 2.2;
      o.y = textAt[1] - size * 3.2;
    }
    doc.objs.push(o);
    textAt = null;
    draw();
    if (lk !== "none")
      toast(
        "Drag the text where you want it. The arrow stays pointing at the spot (drag its dot to move it)",
      );
  };
  try {
    const v = (localStorage.getItem("np.tcall") || "none|").split("|");
    tf.querySelector(".np-tlead").value = v[0] || "none";
    tf.querySelector(".np-tbox").value = v[1] || "";
  } catch (e) {}
  q(".np-tcancel").onclick = () => {
    tf.hidden = true;
    textAt = null;
    if (textEd != null) textEdDone();
    dimAsk = null;
    tf.querySelector(".np-ttx").placeholder = "Type your text… (Enter for a new line)";
  };
  /* bold, italic, line-up and size for new text */
  tf.querySelectorAll(".np-tst").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.k === "al")
          tf.querySelectorAll('.np-tst[data-k="al"]').forEach((x) =>
            x.setAttribute("aria-pressed", String(x === b)),
          );
        else b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
      }),
  );
  tf.querySelector(".np-ttx").addEventListener("keydown", (e) => {
    /* Ctrl/⌘ + Enter adds it; Enter on its own is a new line */
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      tf.querySelector('[type="submit"]').click();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      q(".np-tcancel").click();
    }
  });
  const fitImg = (im, r) => {
    let w = Math.min(doc.w * 0.8, Math.max(300, (r.width * 0.7) / s)),
      h = (w * im.naturalHeight) / im.naturalWidth;
    if (sized() && h > doc.h * 0.8) {
      h = doc.h * 0.8;
      w = (h * im.naturalWidth) / im.naturalHeight;
    }
    return [w, h];
  };
  const placeImg = async (src, im) => {
    const r = stage.getBoundingClientRect();
    let [cx, cy] = toPage(r.left + r.width / 2, r.top + r.height * 0.35);
    const [w, h] = fitImg(im, r);
    const x = Math.max(20, Math.min(doc.w - w - 20, cx - w / 2));
    let y = Math.max(20, cy);
    if (sized()) y = Math.min(y, doc.h - h - 20);
    if (!sized() && y + h > doc.h - 40) doc.h = Math.ceil((y + h + 400) / 100) * 100;
    doc.objs.push({ t: "img", x, y, w, h, src });
    setTool("move");
    sel = doc.objs.length - 1;
    draw();
  };
  q(".np-apppic").onclick = () => {
    const list = appPhotoChoices();
    const box = document.createElement("div");
    box.className = "dimask";
    box.innerHTML = `<div class="dimbox appick"><b>🖼 Pick a photo from the app</b>${list.length ? `<input type="search" class="ctsearch" placeholder="🔍 Search by site or name" aria-label="Search photos"><div class="appgrid">${list.map((p, i) => `<button type="button" class="ph apg" data-i="${i}" data-s="${esc((p.label || "").toLowerCase())}"><img src="${blobUrl(p.id)}" alt="" loading="lazy"><span class="phcap">${esc(p.label || "")}</span></button>`).join("")}</div>` : `<div class="who">No photos in the app yet. Use 📷 Add photo to take or upload one.</div>`}
      <div class="dimbtns"><button type="button" class="btn apx">Close</button></div></div>`;
    ov.appendChild(box);
    box.querySelector(".apx").onclick = () => box.remove();
    const sq = box.querySelector("input");
    if (sq)
      sq.oninput = () => {
        const q2 = sq.value.toLowerCase().trim();
        box.querySelectorAll(".apg").forEach((b) => (b.hidden = !!q2 && !b.dataset.s.includes(q2)));
      };
    box.querySelectorAll(".apg").forEach(
      (b) =>
        (b.onclick = async () => {
          const p = list[+b.dataset.i];
          box.remove();
          toast("Adding photo…");
          snap();
          const im = loadImg(p.id);
          if (!(im.complete && im.naturalWidth))
            await new Promise((r) => {
              im.onload = r;
              im.onerror = r;
              setTimeout(r, 8000);
            });
          if (!im.naturalWidth) {
            toast("That photo couldn't be loaded. Check your connection.");
            return;
          }
          await placeImg(p.id, im);
          toast("Drag to move, corner to resize");
        }),
    );
  };
  q(".np-photo input").onchange = async (e) => {
    const fs = [...e.target.files];
    e.target.value = "";
    if (!fs.length) return;
    snap();
    const r = stage.getBoundingClientRect();
    let [cx, cy] = toPage(r.left + r.width / 2, r.top + r.height * 0.35);
    for (const f of fs) {
      try {
        const b = await shrinkImage(f);
        const key = "local:" + ++lc;
        locals[key] = { blob: b, url: URL.createObjectURL(b) };
        const im = await loadImage(b);
        imgs[key] = im;
        const [w, h] = fitImg(im, r);
        const x = Math.max(20, Math.min(doc.w - w - 20, cx - w / 2));
        let y = Math.max(20, cy);
        if (sized()) y = Math.min(y, doc.h - h - 20);
        else if (y + h > doc.h - 40) doc.h = Math.ceil((y + h + 400) / 100) * 100;
        doc.objs.push({ t: "img", x, y, w, h, src: key });
        cy += h + 30;
      } catch (err) {
        toast("A photo couldn't be added");
      }
    }
    setTool("move");
    sel = doc.objs.length - 1;
    draw();
    toast("Drag to move, corner to resize");
  };

  /* 📥 import a drawing: PDF or picture from your files or the app, kept to its own scale, cropped to the part you want */
  const NP_SRC_SCALES = [
    ["1", "1:1"],
    ["5", "1:5"],
    ["10", "1:10"],
    ["20", "1:20"],
    ["25", "1:25"],
    ["50", "1:50"],
    ["100", "1:100"],
    ["200", "1:200"],
    ["250", "1:250"],
    ["500", "1:500"],
    ["1000", "1:1000"],
    ["1250", "1:1250"],
    ["2500", "1:2500"],
  ];
  function cropDlg(im, opt, done) {
    const nw = im.naturalWidth,
      nh = im.naturalHeight;
    let c = Object.assign({ x: 0, y: 0, w: 1, h: 1 }, opt.crop || {});
    let mode = "crop",
      mA = null,
      mB = null;
    const d = document.createElement("div");
    d.className = "dimask npimp";
    const isPdf = !!opt.wmm;
    d.innerHTML = `<div class="dimbox npimpbox"><b>${opt.check ? "📏 Check the scale – measure something you know" : opt.recrop ? "✂ Crop: keep the part you want" : "📥 Import drawing"}</b>
      <div class="seg npimode"><button type="button" data-m="crop" aria-pressed="true">✂ Crop</button>${opt.recrop ? "" : `<button type="button" data-m="meas" aria-pressed="false">📏 Measure a known length</button>`}</div>
      <div class="who npihint">Drag the box (or its corners) round the part you want to keep. Everything outside the box is left off.</div>
      <canvas class="npicv"></canvas>
      ${
        opt.recrop
          ? ""
          : `<label class="npiscl">What scale is this drawn at?<select class="npisc">${isPdf ? NP_SRC_SCALES.map(([v, l]) => `<option value="${v}"${v === String(opt.guess || 50) ? " selected" : ""}>${l}${isPdf ? " (at its paper size, " + Math.round(opt.wmm) + "×" + Math.round(opt.hmm) + " mm)" : ""}</option>`).join("") : ""}<option value="m"${isPdf ? "" : " selected"}>I'll measure a known length on it</option><option value="fit">Not to scale: just fit it on the page</option></select></label>
      <div class="npimeas" hidden><span class="who npimtxt">Tap <b>📏 Measure a known length</b> above, then tap both ends of something you know (a wall or a dimension).</span><label class="inl">Length<input class="npimm" type="number" inputmode="decimal" placeholder="mm" style="width:110px"> mm</label></div>`
      }
      <div class="who npinote">${!opt.recrop && !opt.check && !doc.scale ? "This drawing has no scale yet: one that fits will be set for it, so the import goes in to scale." : ""}</div>
      <div class="dimbtns"><button type="button" class="btn npix">Cancel</button>${opt.crop && (opt.crop.w < 1 || opt.crop.h < 1) ? `<button type="button" class="btn npiall">Show it all again</button>` : ""}<button type="button" class="btn primary npiok">${opt.check ? "✓ Done – set the scale" : opt.recrop ? "Keep this part" : "Place on drawing"}</button></div></div>`;
    ov.appendChild(d);
    const cvs = d.querySelector(".npicv"),
      gg = cvs.getContext("2d");
    const W = Math.min(window.innerWidth - 56, 860),
      H = Math.min(window.innerHeight * 0.42, 640);
    const k = Math.min(W / nw, H / nh);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(nw * k * dpr);
    cvs.height = Math.round(nh * k * dpr);
    cvs.style.width = Math.round(nw * k) + "px";
    cvs.style.height = Math.round(nh * k) + "px";
    const paint = () => {
      gg.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
      gg.fillStyle = "#fff";
      gg.fillRect(0, 0, nw, nh);
      gg.drawImage(im, 0, 0);
      const x = c.x * nw,
        y = c.y * nh,
        w = c.w * nw,
        h = c.h * nh;
      gg.fillStyle = "rgba(20,16,17,.55)";
      gg.fillRect(0, 0, nw, y);
      gg.fillRect(0, y + h, nw, nh - y - h);
      gg.fillRect(0, y, x, h);
      gg.fillRect(x + w, y, nw - x - w, h);
      gg.strokeStyle = "#e11d2a";
      gg.lineWidth = 2.5 / k;
      gg.setLineDash([8 / k, 5 / k]);
      gg.strokeRect(x, y, w, h);
      gg.setLineDash([]);
      gg.fillStyle = "#e11d2a";
      const hs = 9 / k;
      [
        [x, y],
        [x + w, y],
        [x, y + h],
        [x + w, y + h],
      ].forEach((p) => gg.fillRect(p[0] - hs, p[1] - hs, hs * 2, hs * 2));
      if (mA) {
        gg.strokeStyle = "#2f5fb3";
        gg.lineWidth = 3 / k;
        gg.beginPath();
        gg.arc(mA[0], mA[1], 7 / k, 0, 7);
        gg.stroke();
        if (mB) {
          gg.beginPath();
          gg.moveTo(mA[0], mA[1]);
          gg.lineTo(mB[0], mB[1]);
          gg.stroke();
          gg.beginPath();
          gg.arc(mB[0], mB[1], 7 / k, 0, 7);
          gg.stroke();
        }
      }
    };
    const pt = (e) => {
      const r = cvs.getBoundingClientRect();
      return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    };
    let dr = null;
    cvs.style.touchAction = "none";
    cvs.onpointerdown = (e) => {
      e.preventDefault();
      const p = pt(e);
      if (mode === "meas") {
        if (!mA || mB) {
          mA = p;
          mB = null;
        } else {
          mB = p;
          const m = d.querySelector(".npimm");
          if (m) setTimeout(() => m.focus(), 50);
        }
        d.querySelector(".npimtxt").textContent = mB
          ? "Now type the real length between the two points."
          : "Now tap the other end.";
        paint();
        return;
      }
      const x = c.x * nw,
        y = c.y * nh,
        w = c.w * nw,
        h = c.h * nh,
        tol = 22 / k;
      const cs = [
        [x, y, "tl"],
        [x + w, y, "tr"],
        [x, y + h, "bl"],
        [x + w, y + h, "br"],
      ];
      const hit = cs.find((q) => Math.abs(q[0] - p[0]) < tol && Math.abs(q[1] - p[1]) < tol);
      if (hit) dr = { k: hit[2], st: p, c: Object.assign({}, c) };
      else if (
        !(c.w > 0.995 && c.h > 0.995) &&
        p[0] > x &&
        p[0] < x + w &&
        p[1] > y &&
        p[1] < y + h
      )
        dr = { k: "move", st: p, c: Object.assign({}, c) };
      else dr = { k: "new", st: p, c: Object.assign({}, c) };
      try {
        cvs.setPointerCapture(e.pointerId);
      } catch (_) {}
    };
    cvs.onpointermove = (e) => {
      if (!dr) return;
      const p = pt(e);
      const fx = (v) => Math.max(0, Math.min(1, v / nw)),
        fy = (v) => Math.max(0, Math.min(1, v / nh));
      let x0 = dr.c.x,
        y0 = dr.c.y,
        x1 = dr.c.x + dr.c.w,
        y1 = dr.c.y + dr.c.h;
      if (dr.k === "move") {
        const dx = (p[0] - dr.st[0]) / nw,
          dy = (p[1] - dr.st[1]) / nh;
        const nx = Math.max(0, Math.min(1 - dr.c.w, dr.c.x + dx)),
          ny = Math.max(0, Math.min(1 - dr.c.h, dr.c.y + dy));
        c = { x: nx, y: ny, w: dr.c.w, h: dr.c.h };
        paint();
        return;
      }
      if (dr.k === "new") {
        x0 = fx(Math.min(dr.st[0], p[0]));
        x1 = fx(Math.max(dr.st[0], p[0]));
        y0 = fy(Math.min(dr.st[1], p[1]));
        y1 = fy(Math.max(dr.st[1], p[1]));
      } else {
        if (dr.k[1] === "l") x0 = fx(p[0]);
        else x1 = fx(p[0]);
        if (dr.k[0] === "t") y0 = fy(p[1]);
        else y1 = fy(p[1]);
      }
      const mn = 0.02;
      if (x1 - x0 < mn || y1 - y0 < mn) {
        if (dr.k === "new") return;
      }
      c = {
        x: Math.min(x0, x1),
        y: Math.min(y0, y1),
        w: Math.max(mn, Math.abs(x1 - x0)),
        h: Math.max(mn, Math.abs(y1 - y0)),
      };
      paint();
    };
    cvs.onpointerup = cvs.onpointercancel = () => {
      dr = null;
    };
    const setMode = (m) => {
      mode = m;
      d.querySelectorAll(".npimode button").forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.m === m)),
      );
      d.querySelector(".npihint").textContent =
        m === "crop"
          ? "Drag the box (or its corners) round the part you want to keep. Everything outside the box is left off."
          : "Tap one end of something you know the length of (a wall, a dimension line), then the other end.";
      const me = d.querySelector(".npimeas");
      if (me) me.hidden = m !== "meas";
      if (m === "meas") {
        const sc = d.querySelector(".npisc");
        if (sc) sc.value = "m";
      }
    };
    d.querySelectorAll(".npimode button").forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
    const sc = d.querySelector(".npisc");
    if (sc)
      sc.onchange = () => {
        if (sc.value === "m") setMode("meas");
        else {
          const me = d.querySelector(".npimeas");
          if (me) me.hidden = true;
          if (mode === "meas") setMode("crop");
        }
      };
    if (sc && sc.value === "m") {
      const me = d.querySelector(".npimeas");
      if (me) me.hidden = false;
    }
    /* checking the scale: straight to measuring */
    if (opt.check && sc) {
      sc.value = "m";
      sc.closest("label").style.display = "none";
      const cropB = d.querySelector(".npimode button[data-m=crop]");
      if (cropB) cropB.style.display = "none";
      setMode("meas");
    }
    d.querySelector(".npix").onclick = () => d.remove();
    const all = d.querySelector(".npiall");
    if (all)
      all.onclick = () => {
        c = { x: 0, y: 0, w: 1, h: 1 };
        paint();
      };
    d.querySelector(".npiok").onclick = () => {
      let mmpp = null;
      if (!opt.recrop) {
        const v = sc.value;
        if (v === "m") {
          const L = parseFloat(
            String((d.querySelector(".npimm") || {}).value || "").replace(",", "."),
          );
          if (!(mA && mB)) {
            toast("Tap both ends of a length you know first");
            setMode("meas");
            return;
          }
          if (!(L > 0)) {
            toast("Type the real length in mm");
            d.querySelector(".npimm").focus();
            return;
          }
          const px = Math.hypot(mB[0] - mA[0], mB[1] - mA[1]);
          if (px < 3) {
            toast("Tap two points further apart");
            return;
          }
          mmpp = L / px;
        } else if (v !== "fit") mmpp = (opt.wmm * +v) / nw;
      }
      d.remove();
      done({
        crop: c.w > 0.999 && c.h > 0.999 ? null : c,
        mmpp,
        /* the scale it's drawn at: picked, or worked out from a PDF's paper size */
        srcSc:
          !opt.recrop && sc && sc.value !== "m" && sc.value !== "fit"
            ? +sc.value
            : mmpp && opt.wmm
              ? Math.round((mmpp * nw) / opt.wmm)
              : 0,
      });
    };
    paint();
  }
  const impPlace = (key, im, res) => {
    const nw = im.naturalWidth,
      nh = im.naturalHeight,
      c = res.crop || { x: 0, y: 0, w: 1, h: 1 };
    const r = stage.getBoundingClientRect();
    /* no page scale yet: the smallest usual scale the import fits on the page at */
    let setSc = 0;
    if (res.mmpp && !doc.scale) {
      const rw = c.w * nw * res.mmpp,
        rh = c.h * nh * res.mmpp;
      setSc =
        [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 1250, 2500].find(
          (k) => rw / k <= (doc.w / NP_U) * 0.9 && rh / k <= (doc.h / NP_U) * 0.85,
        ) || 2500;
      doc.scale = setSc;
      status();
    }
    let u;
    if (res.mmpp && doc.scale) u = (res.mmpp * NP_U) / doc.scale;
    else {
      const [fw] = fitImg(im, r);
      u = fw / nw;
    }
    const w = c.w * nw * u,
      h = c.h * nh * u;
    const [cx, cy] = toPage(r.left + r.width / 2, r.top + r.height / 2);
    snap();
    const o = { t: "img", x: cx - w / 2, y: cy - h / 2, w, h, src: key };
    if (res.crop) o.crop = res.crop;
    if (res.mmpp) o.mmpp = res.mmpp;
    if (res.srcSc) o.srcSc = res.srcSc;
    if (!sized() && o.y + h > doc.h - 40) doc.h = Math.ceil((o.y + h + 400) / 100) * 100;
    doc.objs.push(o);
    setTool("move");
    sel = doc.objs.length - 1;
    draw();
    toast(
      res.mmpp && doc.scale
        ? (res.srcSc ? "Drawn at 1:" + res.srcSc + ", " : "Measured, ") +
            "placed to scale on this page at 1:" +
            doc.scale +
            (setSc ? " (the page had no scale, so 1:" + setSc + " was set)" : "") +
            (w > doc.w || h > doc.h
              ? ". It's bigger than the page: crop it, or pick bigger paper in 📐 Paper"
              : "")
        : "Placed, not to scale. Select it and tap 📏 Check the scale to put it to scale",
    );
  };
  function recropImg(o) {
    const im = loadImg(o.src);
    if (!(im.complete && im.naturalWidth)) {
      toast("Still loading, try again in a moment");
      return;
    }
    cropDlg(im, { recrop: true, crop: o.crop }, (res) => {
      const nw = im.naturalWidth,
        nh = im.naturalHeight,
        oc = o.crop || { x: 0, y: 0, w: 1, h: 1 },
        nc = res.crop || { x: 0, y: 0, w: 1, h: 1 };
      const u = o.w / (oc.w * nw);
      snap();
      const W = nc.w * nw * u,
        H = nc.h * nh * u;
      let d0 = [
        (nc.x + nc.w / 2 - (oc.x + oc.w / 2)) * nw * u,
        (nc.y + nc.h / 2 - (oc.y + oc.h / 2)) * nh * u,
      ];
      if (o.fl) d0[0] = -d0[0];
      if (o.r) d0 = rot(d0, [0, 0], o.r);
      const ccx = o.x + o.w / 2 + d0[0],
        ccy = o.y + o.h / 2 + d0[1];
      o.w = W;
      o.h = H;
      o.x = ccx - W / 2;
      o.y = ccy - H / 2;
      if (res.crop) o.crop = res.crop;
      else delete o.crop;
      dirty = true;
      draw();
      toast("Cropped. The scale hasn't changed");
    });
  }
  async function impPdfPages(buf) {
    await loadPdfJs();
    const pdf = await window.pdfjsLib.getDocument({
      data: new Uint8Array(buf),
      isEvalSupported: false,
    }).promise;
    return pdf;
  }
  async function impFromBlob(blob, type, name) {
    try {
      if (/pdf/i.test(type || "") || /\.pdf$/i.test(name || "")) {
        toast("Opening the PDF…");
        const pdf = await impPdfPages(await blob.arrayBuffer());
        let n = 1;
        if (pdf.numPages > 1) {
          n = await new Promise((res) => {
            const d = document.createElement("div");
            d.className = "dimask";
            d.innerHTML = `<div class="dimbox"><b>Which page?</b><div class="seg">${Array.from({ length: Math.min(pdf.numPages, 40) }, (_, i) => `<button type="button" data-p="${i + 1}">Page ${i + 1}</button>`).join("")}</div><div class="dimbtns"><button type="button" class="btn npx2">Cancel</button></div></div>`;
            ov.appendChild(d);
            d.querySelectorAll("[data-p]").forEach(
              (b) =>
                (b.onclick = () => {
                  d.remove();
                  res(+b.dataset.p);
                }),
            );
            d.querySelector(".npx2").onclick = () => {
              d.remove();
              res(0);
            };
          });
          if (!n) return;
        }
        const pg = await pdf.getPage(n);
        const v1 = pg.getViewport({ scale: 1 });
        const sc = Math.min(4, 3600 / Math.max(v1.width, v1.height));
        const v = pg.getViewport({ scale: sc });
        const cv2 = document.createElement("canvas");
        cv2.width = Math.round(v.width);
        cv2.height = Math.round(v.height);
        const g2 = cv2.getContext("2d");
        g2.fillStyle = "#fff";
        g2.fillRect(0, 0, cv2.width, cv2.height);
        await pg.render({ canvasContext: g2, viewport: v }).promise;
        const b = await new Promise((r) => cv2.toBlob(r, "image/jpeg", 0.9));
        cv2.width = cv2.height = 1;
        const key = "local:" + ++lc;
        locals[key] = { blob: b, url: URL.createObjectURL(b) };
        const im = await loadImage(b);
        imgs[key] = im;
        const wmm = (v1.width * 25.4) / 72,
          hmm = (v1.height * 25.4) / 72;
        cropDlg(im, { wmm, hmm, guess: doc.scale || 50 }, (res) => impPlace(key, im, res));
      } else {
        const b = await shrinkImage(blob, 3600);
        const key = "local:" + ++lc;
        locals[key] = { blob: b, url: URL.createObjectURL(b) };
        const im = await loadImage(b);
        imgs[key] = im;
        cropDlg(im, {}, (res) => impPlace(key, im, res));
      }
    } catch (e) {
      toast(
        /pdf/i.test(type || "")
          ? "That PDF couldn't be opened here. It needs signal the first time."
          : "That file couldn't be opened",
      );
    }
  }
  q(".np-import").onclick = () => {
    const d = document.createElement("div");
    d.className = "dimask";
    d.innerHTML = `<div class="dimbox"><b>📥 Import a drawing</b><div class="who">Bring in a plan or drawing (PDF or picture). Tell it the scale, or measure a length you know, and it goes in at the right size for this drawing. Then crop away what you don't need. <b>CAD files:</b> ask for a DXF (in AutoCAD: Save As › DXF) and it comes in as real lines at real size, ready to draw over.</div>
      <label class="btn primary" style="text-align:center">📁 From my files<input type="file" class="fpick" accept="application/pdf,.pdf,image/*,.dxf"></label>
      <button type="button" class="btn npiapp">🏗️ From the app (site plans & drawings)</button>
      <div class="dimbtns"><button type="button" class="btn npx3">Cancel</button></div></div>`;
    ov.appendChild(d);
    d.querySelector(".npx3").onclick = () => d.remove();
    d.querySelector("input").onchange = async (e) => {
      const f = e.target.files[0];
      d.remove();
      if (!f) return;
      /* a CAD file (dxf-import.js): real lines, circles and text at real size */
      if (/.dxf$/i.test(f.name || "")) {
        try {
          const r = npDxfImport(await f.text(), doc, NP_U);
          if (r.objs.length) {
            snap();
            r.objs.forEach((o) => doc.objs.push(o));
            dirty = true;
            draw();
          }
          toast(r.msg);
        } catch (er) {
          toast("Couldn't read that DXF file. Try saving it again as DXF (AutoCAD 2010 or later).");
        }
        return;
      }
      impFromBlob(f, f.type, f.name);
    };
    d.querySelector(".npiapp").onclick = () => {
      d.remove();
      siteFilePicker(doc.site || null, [], async (items) => {
        const it = (items || []).find((x) => /pdf|image/i.test(x.contentType || ""));
        if (!it) {
          toast("Pick a PDF or a picture");
          return;
        }
        toast("Opening…");
        try {
          const b = await (await fetch(blobUrl(it.assetId))).blob();
          impFromBlob(b, it.contentType, it.fileName);
        } catch (e) {
          toast("Couldn't open that file. Check your connection.");
        }
      });
    };
  };
  /* title box drawn on the page itself (bottom right), so the preview, PDF and anyone opening it see it */
  let logoIm = null;
  try {
    logoIm = loadImg(lhLogoId());
  } catch (e) {}
  function tbox(ctx, i) {
    if (!sized() || !doc.info || !doc.info.show) return;
    const U = NP_U,
      co = coData(),
      inf = doc.info,
      pgx = doc.pages[i] || {};
    const Wmm = doc.w / U,
      Hmm = doc.h / U;
    const M = 6,
      bw = Math.min(122, Wmm * 0.5),
      bh = 41,
      bx = (Wmm - M - bw) * U,
      by = (Hmm - M - bh) * U,
      W = bw * U;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = 0.35 * U;
    ctx.strokeStyle = "#222";
    ctx.strokeRect(M * U, M * U, doc.w - 2 * M * U, doc.h - 2 * M * U);
    ctx.fillStyle = "#fff";
    ctx.fillRect(bx, by, W, bh * U);
    ctx.strokeRect(bx, by, W, bh * U);
    ctx.fillStyle = brandHex();
    ctx.fillRect(bx, by, W, 1.6 * U);
    const fit = (t, max) => {
      t = String(t || "");
      if (ctx.measureText(t).width <= max) return t;
      while (t.length > 1 && ctx.measureText(t + "…").width > max) t = t.slice(0, -1);
      return t + "…";
    };
    const txt = (t, x, y, mm, bold, col, max) => {
      ctx.font = `${bold ? 700 : 500} ${mm * U}px system-ui,-apple-system,sans-serif`;
      ctx.fillStyle = col || "#111";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(fit(t, max || W), x, y);
    };
    const lgw = 32 * U,
      lgh = 11 * U;
    if (logoIm && logoIm.complete && logoIm.naturalWidth) {
      const k = Math.min(lgw / logoIm.naturalWidth, lgh / logoIm.naturalHeight);
      const w = logoIm.naturalWidth * k,
        h = logoIm.naturalHeight * k;
      ctx.drawImage(logoIm, bx + W - 2 * U - w, by + 2.8 * U + (lgh - h) / 2, w, h);
    }
    const pad = 2.5 * U,
      tw = W - pad * 2 - 34 * U;
    /* long text: shrink to fit, then split onto two lines rather than running under the logo */
    const wrapTxt = (t, x, y, mm, minMm, bold, col, max, y2, mm2) => {
      t = String(t || "");
      const fnt = (v) => {
        ctx.font = `${bold ? 700 : 500} ${v * U}px system-ui,-apple-system,sans-serif`;
      };
      for (let v = mm; v >= minMm - 1e-6; v -= 0.2) {
        fnt(v);
        if (ctx.measureText(t).width <= max) {
          ctx.fillStyle = col;
          ctx.textBaseline = "alphabetic";
          ctx.fillText(t, x, y);
          return;
        }
      }
      fnt(mm2);
      const ws = t.split(/\s+/);
      let a = "";
      let i = 0;
      for (; i < ws.length; i++) {
        const tr = a ? a + " " + ws[i] : ws[i];
        if (ctx.measureText(tr).width > max && a) break;
        a = tr;
      }
      const b = ws.slice(i).join(" ");
      ctx.fillStyle = col;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(fit(a, max), x, y2[0]);
      if (b) ctx.fillText(fit(b, max), x, y2[1]);
    };
    txt(co.name.toUpperCase(), bx + pad, by + 6 * U, 2.6, true, brandHex(), tw);
    const head = pgx.type || q(".np-title").value.trim() || "Drawing";
    wrapTxt(
      head,
      bx + pad,
      by + 11.6 * U,
      4.2,
      3.0,
      true,
      "#111",
      tw,
      [by + 9.4 * U, by + 12.4 * U],
      2.7,
    );
    const ttl = q(".np-title").value.trim();
    if (pgx.type && ttl && ttl !== pgx.type)
      wrapTxt(
        ttl,
        bx + pad,
        by + 15.2 * U,
        2.4,
        1.8,
        false,
        "#444",
        tw,
        [by + 14.6 * U, by + 16.6 * U],
        1.7,
      );
    {
      const ct = [
        co.mobile || co.phone ? "Tel " + (co.mobile || co.phone) : "",
        co.email || "",
        co.website
          ? String(co.website)
              .replace(/^https?:\/\//, "")
              .replace(/\/$/, "")
          : "",
      ]
        .filter(Boolean)
        .join("  ·  ");
      if (ct)
        wrapTxt(
          ct,
          bx + pad,
          by + 19.2 * U,
          2.3,
          1.6,
          false,
          "#333",
          W - pad * 2,
          [by + 18.0 * U, by + 20.1 * U],
          1.6,
        );
    }
    const ln = (x1, y1, x2, y2) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    ctx.lineWidth = 0.25 * U;
    ctx.strokeStyle = "#888";
    const cell = (lab, val, x, y, w) => {
      txt(lab, x + 1.6 * U, y + 2.5 * U, 1.7, true, "#777", w - 3 * U);
      wrapTxt(
        val,
        x + 1.6 * U,
        y + 5.7 * U,
        2.7,
        2.1,
        false,
        "#111",
        w - 3 * U,
        [y + 4.4 * U, y + 6.2 * U],
        1.75,
      );
    };
    const r1 = by + 21 * U,
      r2 = r1 + 6.4 * U,
      r3 = r2 + 6.4 * U;
    ln(bx, r1, bx + W, r1);
    ln(bx, r2, bx + W, r2);
    ln(bx, r3, bx + W, r3);
    {
      const cl = (doc.site || opts.site) && ownerMode() ? siteClient(doc.site || opts.site) : null;
      const cn = inf.client != null ? inf.client : cl ? cl.name : "";
      const ca = inf.clientAddr != null ? inf.clientAddr : cl ? clAddr(cl) : "";
      cell("CLIENT", [cn, ca].filter(Boolean).join(" · ") || "—", bx, r1, W);
    }
    const c3 = W / 3;
    ln(bx + c3, r2, bx + c3, r3);
    ln(bx + 2 * c3, r2, bx + 2 * c3, r3);
    cell("SCALE", (doc.scale ? "1:" + doc.scale : "Not to scale") + " @ " + doc.size, bx, r2, c3);
    cell(
      "DATE",
      inf.date
        ? parse(inf.date).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "—",
      bx + c3,
      r2,
      c3,
    );
    cell("REV", inf.rev || "—", bx + 2 * c3, r2, c3);
    const c2 = W / 2;
    ln(bx + c2, r3, bx + c2, by + bh * U);
    cell(
      "SHEET",
      `${i + 1} of ${doc.pages.length}${pgx.name && pgx.name !== pgx.type ? " · " + pgx.name : ""}`,
      bx,
      r3,
      c2,
    );
    cell("DRAWN BY", inf.by || myName(), bx + c2, r3, c2);
    if (inf.status) {
      const SC = {
        "For construction": "#15803d",
        "As built": "#334155",
        "For approval": "#b45309",
        "For comment": "#b45309",
        "Preliminary": "#64748b",
      };
      const sh = 5 * U;
      ctx.fillStyle = SC[inf.status] || brandHex();
      ctx.fillRect(bx, by - sh, W, sh);
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 0.35 * U;
      ctx.strokeRect(bx, by - sh, W, sh);
      ctx.font = `700 ${2.8 * U}px system-ui,-apple-system,sans-serif`;
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(inf.status.toUpperCase(), bx + W / 2, by - sh / 2);
      ctx.textAlign = "left";
    }
    if ((inf.revs || []).length) {
      const rs = inf.revs.slice(-5),
        rh = 3.8 * U,
        top = by - (inf.status ? 5 * U : 0) - rh * (rs.length + 1);
      ctx.fillStyle = "#fff";
      ctx.fillRect(bx, top, W, rh * (rs.length + 1));
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 0.35 * U;
      ctx.strokeRect(bx, top, W, rh * (rs.length + 1));
      const cx1 = bx + 9 * U,
        cx2 = bx + 26 * U;
      [["REV", "DATE", "DESCRIPTION"], ...rs.map((r) => [r.r, r.date, r.note])].forEach(
        (row, k) => {
          const yy = top + rh * k + rh * 0.72,
            hd = !k,
            cl = hd ? "#777" : "#111",
            mm = hd ? 1.7 : 2.1;
          txt(row[0], bx + 1.6 * U, yy, mm, true, cl, 7 * U);
          txt(row[1], cx1, yy, mm, hd, cl, 16 * U);
          txt(row[2], cx2, yy, mm, hd, cl, W - (cx2 - bx) - 2 * U);
          if (k) {
            ctx.strokeStyle = "#ccc";
            ctx.lineWidth = 0.2 * U;
            ctx.beginPath();
            ctx.moveTo(bx, top + rh * k);
            ctx.lineTo(bx + W, top + rh * k);
            ctx.stroke();
          }
        },
      );
    }
    ctx.restore();
  }
  q(".np-title").addEventListener("input", () => draw());
  q(".np-info").onclick = () => {
    const d = document.createElement("div");
    d.className = "dimask";
    const inf = doc.info,
      pgx = doc.pages[pg];
    const known = NP_TYPES.includes(pgx.type || "");
    d.innerHTML = `<form class="dimbox npsetup"><b>🏷 Drawing details</b><div class="who">Shown in the title box on the drawing and on the PDF.</div>
      <label>What drawing is this?${doc.pages.length > 1 ? ` <span class="who">(this page: ${esc(pgx.name || "Page " + (pg + 1))})</span>` : ""}<select class="ni-type"><option value="">Choose…</option>${NP_TYPE_GROUPS.map(([g, ts]) => `<optgroup label="${esc(g)}">${ts.map((t) => `<option ${pgx.type === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</optgroup>`).join("")}<option value="__other" ${pgx.type && !known ? "selected" : ""}>Other (type it in)</option></select></label>
      <input class="ni-other" maxlength="60" placeholder="e.g. Garage conversion layout" value="${esc(pgx.type && !known ? pgx.type : "")}" ${pgx.type && !known ? "" : "hidden"}>
      ${pickField("ni-job", "Job", siteNames(), doc.site || opts.site || "", "e.g. 12 High Street", false)}
      <div class="grid2"><label>Date<input type="date" class="ni-date" value="${esc(inf.date || iso(new Date()))}"></label><label>Scale<select class="ni-scale">${NP_SCALES.map((v) => `<option value="${v}" ${(+doc.scale || 0) === v ? "selected" : ""}>${v ? "1:" + v : "Not to scale"}</option>`).join("")}</select></label></div>
      ${(() => {
        const cl =
          (doc.site || opts.site) && ownerMode() ? siteClient(doc.site || opts.site) : null;
        return `<div class="grid2"><label>Client name<input class="ni-cn" maxlength="80" placeholder="Filled in from the job" value="${esc(inf.client != null ? inf.client : cl ? cl.name : "")}"></label>${apField("Client address", inf.clientAddr != null ? inf.clientAddr : cl ? clAddr(cl) : "", { cls: "ni-ca", style: "grid-column:1/-1" })}</div>`;
      })()}
      <div class="grid2"><label>Revision<input class="ni-rev" maxlength="10" placeholder="e.g. A" value="${esc(inf.rev || "")}"></label><label>Drawn by<input class="ni-by" maxlength="40" value="${esc(inf.by || myName())}"></label></div>
      <label>Status<select class="ni-st">${["", "Preliminary", "For comment", "For approval", "For planning", "For building regs", "For tender", "For construction", "As built"].map((v) => `<option value="${v}" ${(inf.status || "") === v ? "selected" : ""}>${v || "No status"}</option>`).join("")}</select></label>
      ${(inf.revs || []).length ? `<div class="who" style="margin-top:6px">Revisions so far: ${inf.revs.map((r) => `<b>${esc(r.r)}</b> ${esc(r.date)} – ${esc(r.note)}`).join(" · ")}</div>` : ""}
      <label>New revision: what changed? <span class="who">(leave blank if nothing; it gets the next letter)</span><input class="ni-revnote" maxlength="80" placeholder="e.g. Kitchen window widened to 1200"></label>
      ${sized() ? `<label class="inl" style="margin-top:8px;color:var(--ink)"><input type="checkbox" class="ni-show" ${inf.show ? "checked" : ""}> Show the title box on the drawing</label>` : `<div class="who" style="margin-top:6px">Pick a paper size in 📐 Paper to show a title box on the drawing.</div>`}
      <div class="dimbtns"><button type="button" class="btn nix">Cancel</button><button type="submit" class="btn primary">Done</button></div></form>`;
    ov.appendChild(d);
    wirePicks(d);
    const ty = d.querySelector(".ni-type"),
      ot = d.querySelector(".ni-other");
    {
      const js = d.querySelector("#ni-job"),
        fill = () => {
          const v = pickVal("ni-job");
          const cl = v && ownerMode() ? siteClient(v) : null;
          const cn = d.querySelector(".ni-cn"),
            ca = d.querySelector(".ni-ca");
          if (cl) {
            cn.value = cl.name || "";
            ca.value = clAddr(cl);
          }
        };
      if (js) js.addEventListener("change", fill);
    }
    ty.onchange = () => {
      ot.hidden = ty.value !== "__other";
      if (!ot.hidden) ot.focus();
    };
    d.querySelector(".nix").onclick = () => d.remove();
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const t = ty.value === "__other" ? ot.value.trim() : ty.value;
      pgx.type = t;
      if (t && (!pgx.name || /^Page \d+$/.test(pgx.name))) pgx.name = t;
      doc.site = pickVal("ni-job");
      inf.date = d.querySelector(".ni-date").value;
      doc.scale = +d.querySelector(".ni-scale").value || 0;
      inf.rev = d.querySelector(".ni-rev").value.trim();
      {
        const cn = d.querySelector(".ni-cn").value.trim(),
          ca = d.querySelector(".ni-ca").value.trim();
        const cl = doc.site && ownerMode() ? siteClient(doc.site) : null;
        inf.client = !cn || (cl && cn === cl.name) ? null : cn;
        inf.clientAddr = !ca || (cl && ca === clAddr(cl)) ? null : ca;
        if (inf.client === null) delete inf.client;
        if (inf.clientAddr === null) delete inf.clientAddr;
      }
      inf.by = d.querySelector(".ni-by").value.trim();
      inf.status = d.querySelector(".ni-st").value;
      if (!inf.status) delete inf.status;
      {
        const rn = d.querySelector(".ni-revnote").value.trim();
        if (rn) {
          inf.revs = inf.revs || [];
          const last = inf.revs.length ? inf.revs[inf.revs.length - 1].r : "";
          const nx = last ? String.fromCharCode(Math.min(90, last.charCodeAt(0) + 1)) : "A";
          inf.revs.push({
            r: nx,
            date: new Date().toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "2-digit",
            }),
            note: rn,
          });
          inf.rev = nx;
        }
      }
      const sh = d.querySelector(".ni-show");
      if (sh) inf.show = sh.checked;
      if (!q(".np-title").value.trim() && t) q(".np-title").value = t;
      dirty = true;
      d.remove();
      drawPages();
      draw();
      if (wantSend) {
        wantSend = false;
        setTimeout(() => q(".np-send") && q(".np-send").click(), 50);
      }
    };
  };
  let wantSend = false,
    sendFlag = false;
  if (q(".np-send"))
    q(".np-send").onclick = () => {
      doc.pages[pg].objs = doc.objs;
      if (!doc.pages.some((p) => p.objs.length)) {
        toast("Draw something first");
        return;
      }
      const miss = [];
      if (!doc.pages.some((p) => p.type)) miss.push("what the drawing is");
      if (!doc.site) miss.push("the job");
      if (!q(".np-title").value.trim()) miss.push("a title");
      if (miss.length) {
        wantSend = true;
        toast("Fill in the details first: " + miss.join(", "));
        q(".np-info").click();
        return;
      }
      sendFlag = true;
      q(".np-save").click();
    };
  /* render a page to a canvas (for save + PDF) */
  async function renderPage(i, k, H) {
    const objs = i === pg ? doc.objs : doc.pages[i].objs;
    const h = H || doc.h;
    const oc = document.createElement("canvas");
    oc.width = Math.max(1, Math.round(doc.w * k));
    oc.height = Math.max(1, Math.round(h * k));
    const og = oc.getContext("2d");
    og.scale(k, k);
    og.__s = k;
    paper(og, doc.w, h, 0, 0, doc.w, h);
    og.__mm = doc.scale ? NP_U / doc.scale : 0;
    for (const o of objs) {
      if (o.t === "img") {
        const im = imgs[o.src] || loadImg(o.src);
        if (im && !(im.complete && im.naturalWidth))
          await new Promise((r) => {
            im.onload = r;
            im.onerror = r;
            setTimeout(r, 8000);
          });
      }
    }
    vpList.objs = objs;
    try {
      npDrawAll(og, visObjs(objs), drawObj);
    } finally {
      vpList.objs = null;
    }
    if (logoIm && !logoIm.complete)
      await new Promise((r) => {
        logoIm.addEventListener("load", r);
        logoIm.addEventListener("error", r);
        setTimeout(r, 4000);
      });
    tbox(og, i);
    return oc;
  }
  /* ===== keyboard shortcuts on a computer (ignored while typing in a box, or with a form or dialog open) ===== */
  const NP_KEYS = {
    l: "line",
    w: "pwall",
    d: "dim",
    a: "dima",
    t: "text",
    b: "rect",
    c: "circle",
    p: "pen",
    e: "erase",
    v: "move",
    m: "move",
    r: "room",
    k: "roomsk",
    x: "tape",
  };
  const NP_KEYHELP =
    "Keys: L line · W wall · D measure · A angle · X tape measure · K room sketch · R room · B box · C circle · T text · P pen · E rubber · V select · Esc stop · Delete · arrows nudge (Shift = more) · Ctrl+Z undo · Ctrl+Y redo · Ctrl+D copy · Ctrl+S save";
  const onKey = (e) => {
    if (!ov.isConnected) return;
    const tg = e.target;
    if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return;
    if (ov.querySelector(".dimask") || !$("sheet").hidden || !$("viewer").hidden) return;
    const k = e.key || "",
      lk = k.toLowerCase(),
      ctl = e.ctrlKey || e.metaKey;
    const press = (selr) => {
      const b = q(selr);
      if (b && !b.disabled && !b.hidden) b.click();
    };
    if (ctl && lk === "z") {
      e.preventDefault();
      press(e.shiftKey ? ".np-redo" : ".np-undo");
      return;
    }
    if (ctl && lk === "y") {
      e.preventDefault();
      press(".np-redo");
      return;
    }
    if (ctl && lk === "c" && (sel != null || msel.size)) {
      e.preventDefault();
      npCopy(msel.size ? [...msel].map((j) => doc.objs[j]).filter(Boolean) : [doc.objs[sel]]);
      return;
    }
    if (ctl && lk === "v") {
      e.preventDefault();
      press(".np-paste");
      return;
    }
    if (ctl && lk === "d") {
      e.preventDefault();
      press('.np-sb[data-a="dup"]');
      return;
    }
    if (ctl && lk === "s") {
      e.preventDefault();
      press(".np-save");
      return;
    }
    if (ctl || e.altKey) return;
    if (k === "Delete" || k === "Backspace") {
      if (sel != null || msel.size) {
        e.preventDefault();
        press('.np-sb[data-a="del"]');
      }
      return;
    }
    if (k === "Escape") {
      cur = null;
      chain = [];
      sel = null;
      msel.clear();
      draw();
      return;
    }
    if (k.startsWith("Arrow") && sel != null && doc.objs[sel]) {
      e.preventDefault();
      const step = doc.scale ? toUnits(e.shiftKey ? 100 : 10) : (e.shiftKey ? 10 : 1) / s;
      const d = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      }[k];
      if (!d) return;
      snap();
      moveObj(doc.objs[sel], d[0], d[1]);
      dirty = true;
      draw();
      return;
    }
    if (k === "?" || (k === "/" && e.shiftKey)) {
      toast(NP_KEYHELP);
      return;
    }
    const t = NP_KEYS[lk];
    if (t && q(`.np-t[data-t="${t}"]`)) {
      e.preventDefault();
      setTool(t);
    }
  };
  document.addEventListener("keydown", onKey);
  const close = () => {
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", size);
    ov.remove();
    document.body.style.overflow = "";
    Object.values(locals).forEach((l) => URL.revokeObjectURL(l.url));
  };
  q(".np-cancel").onclick = () => {
    if (dirty && !q(".np-cancel").dataset.armed) {
      q(".np-cancel").dataset.armed = "1";
      q(".np-cancel").textContent = "Discard?";
      setTimeout(() => {
        const b = q(".np-cancel");
        if (b) {
          b.dataset.armed = "";
          b.textContent = "Cancel";
        }
      }, 3000);
      return;
    }
    close();
  };
  if (q(".np-dxf"))
    q(".np-dxf").onclick = async () => {
      if (!S.dl) {
        toast("Downloads only work when the page is opened in claude.ai");
        return;
      }
      if (!doc.baseScale && !doc.objs.some(vpOf))
        toast(
          "No scale set, so the DXF is in paper millimetres. Set a scale in 📐 Paper for real sizes",
        );
      try {
        const txt = npDxf(doc, pg, visObjs, drawObj, npLayerOf);
        const nm =
          (
            (q(".np-title").value.trim() || "Drawing") +
            (doc.pages.length > 1 ? " - " + (doc.pages[pg].name || "Page " + (pg + 1)) : "")
          )
            .replace(/[^\w\s&().-]/g, "")
            .trim() || "Drawing";
        await S.dl.save({
          filename: nm + ".dxf",
          data: new Blob([txt], { type: "application/dxf" }),
        });
        toast("DXF saved: real sizes in millimetres, one CAD layer per app layer");
      } catch (e) {
        if (!(e && e.code === "declined")) toast("Couldn't make the DXF");
      }
    };
  q(".np-pdf").onclick = async () => {
    NP_SCX = 0;
    if (doc.pages.some((x, i) => x.auto && elevRefresh(i))) draw();
    const btn = q(".np-pdf");
    if (!S.dl) {
      toast("Downloads only work when the page is opened in claude.ai");
      return;
    }
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = "Making…";
    try {
      await loadJsPdf();
    } catch (e) {
      toast("Couldn't load the PDF maker. Check your connection.");
      btn.disabled = false;
      btn.textContent = old;
      return;
    }
    try {
      doc.pages[pg].objs = doc.objs;
      const title = q(".np-title").value.trim() || "Drawing";
      const Wmm = doc.w / NP_U,
        Hmm = doc.h / NP_U;
      const pdf = new window.jspdf.jsPDF({
        unit: "mm",
        format: [Wmm, Hmm],
        orientation: Wmm >= Hmm ? "landscape" : "portrait",
      });
      const co = coData();
      const clean = (t) =>
        String(t || "")
          .replace(/[–—]/g, "-")
          .replace(/[‘’]/g, "'")
          .replace(/[“”]/g, '"')
          .replace(/[^\x09\x0A\x0D\x20-\x7E£·•°]/g, "");
      const k = Math.min(150 / 25.4 / NP_U, 4000 / Math.max(doc.w, doc.h));
      for (let i = 0; i < doc.pages.length; i++) {
        if (i) pdf.addPage([Wmm, Hmm], Wmm >= Hmm ? "landscape" : "portrait");
        btn.textContent = `Page ${i + 1}/${doc.pages.length}…`;
        const oc = await renderPage(i, k);
        pdf.addImage(oc.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, Wmm, Hmm);
        const M = 6;
        if (!(doc.info && doc.info.show && sized())) {
          pdf.setDrawColor(40);
          pdf.setLineWidth(0.35);
          pdf.rect(M, M, Wmm - 2 * M, Hmm - 2 * M);
        }
        if (doc.scale) {
          pdf.setFontSize(6.5);
          pdf.setTextColor(110);
          pdf.text(
            clean("Check all sizes on site. Do not scale if printed at a different size."),
            M + 2,
            Hmm - M - 2,
          );
        }
      }
      const fn =
        (clean(title)
          .replace(/[^\w\s-]/g, "")
          .trim() || "Drawing") +
        " " +
        iso(new Date()) +
        ".pdf";
      const blobOut = pdf.output("blob");
      try {
        await S.dl.save({ filename: fn, data: blobOut });
        toast("PDF saved: " + fn);
      } catch (e2) {
        if (!(e2 && e2.code === "declined")) pdfShow(blobOut, fn);
      }
    } catch (e) {
      toast("Couldn't make the PDF");
    }
    btn.disabled = false;
    btn.textContent = old;
  };
  q(".np-save").onclick = async () => {
    const btn = q(".np-save");
    doc.pages[pg].objs = doc.objs;
    if (!doc.pages.some((p) => p.objs.length)) {
      toast("The drawing is empty");
      return;
    }
    if (!opts.local && !S.assets) {
      toast(uploadErr({ code: "not_granted" }));
      return;
    }
    btn.disabled = true;
    try {
      doc.title = q(".np-title").value.trim();
      const loc = opts.local
        ? []
        : doc.pages
            .flatMap((p) => p.objs)
            .filter((o) => o.t === "img" && o.src.startsWith("local:"));
      for (let i = 0; i < loc.length; i++) {
        btn.textContent = `Photos ${i + 1}/${loc.length}…`;
        const a = await uploadFile(locals[loc[i].src].blob, "page-photo.jpg");
        imgs[a.id] = imgs[loc[i].src];
        loc[i].src = a.id;
      }
      btn.textContent = "Saving…";
      /* preview: every page stacked, so whoever opens it sees the lot */
      const k = Math.min(1, 1600 / doc.w);
      const parts = [];
      for (let i = 0; i < doc.pages.length; i++) {
        let H = doc.h;
        if (!sized()) {
          let maxY = 0;
          doc.pages[i].objs.forEach((o) => {
            const b = bbox(o);
            maxY = Math.max(maxY, b[1] + b[3]);
          });
          H = Math.min(doc.h, Math.max(1400, Math.ceil((maxY + 120) / 50) * 50));
        }
        if (doc.pages.length > 1 && !doc.pages[i].objs.length) continue;
        parts.push({ i, c: await renderPage(i, k, H) });
      }
      const gap = doc.pages.length > 1 ? Math.round(70 * k) + 20 : 0;
      const PW = parts[0].c.width,
        PH = parts.reduce((a, p) => a + p.c.height + gap, 0) - (gap ? 0 : 0);
      const oc = document.createElement("canvas");
      oc.width = PW;
      oc.height = Math.min(16000, PH);
      const og = oc.getContext("2d");
      og.fillStyle = "#d9d4d4";
      og.fillRect(0, 0, oc.width, oc.height);
      let y = 0;
      parts.forEach((p) => {
        if (gap) {
          og.fillStyle = "#3a3434";
          og.font = `700 ${Math.max(14, Math.round(gap * 0.5))}px system-ui,sans-serif`;
          og.textBaseline = "middle";
          og.fillText(doc.pages[p.i].name || "Page " + (p.i + 1), 10, y + gap / 2);
          y += gap;
        }
        og.drawImage(p.c, 0, y);
        y += p.c.height;
      });
      const prev = await new Promise((res, rej) =>
        oc.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.86),
      );
      const out = Object.assign({}, doc);
      delete out.objs;
      out.objs = doc.pages[0].objs;
      if (opts.local) {
        close();
        opts.onSave &&
          opts.onSave({
            blob: prev,
            title: doc.title,
            objs: doc.pages[0].objs,
            w: doc.w,
            h: doc.h,
          });
        return;
      }
      const pa = await uploadFile(prev, "page.jpg");
      const ja = await S.assets.upload(
        new Blob([JSON.stringify(out)], { type: "application/json" }),
        { type: "application/json" },
      );
      close();
      opts.onSave &&
        opts.onSave({
          preview: pa.id,
          src: ja.id,
          title: doc.title,
          site: doc.site || "",
          send: sendFlag,
          type: (doc.pages.find((p) => p.type) || {}).type || "",
        });
    } catch (e) {
      sendFlag = false;
      btn.disabled = false;
      btn.textContent = "Save";
      toast(uploadErr(e));
    }
  };
  if (opts.render) {
    /* headless: hand back each page as a picture at print quality */
    const out = [];
    const k = Math.min(150 / 25.4 / NP_U, 3200 / Math.max(doc.w, doc.h));
    for (let i = 0; i < doc.pages.length; i++) {
      if (doc.pages.length > 1 && !doc.pages[i].objs.length) continue;
      let H = doc.h;
      if (!sized()) {
        let maxY = 0;
        doc.pages[i].objs.forEach((o) => {
          const b = bbox(o);
          maxY = Math.max(maxY, b[1] + b[3]);
        });
        H = Math.min(doc.h, Math.max(1400, Math.ceil((maxY + 120) / 50) * 50));
      }
      const oc = await renderPage(i, k, H);
      const wmm = sized() ? doc.w / NP_U : 210,
        hmm = sized() ? doc.h / NP_U : (210 * H) / doc.w;
      out.push({
        data: oc.toDataURL("image/jpeg", 0.88),
        wmm,
        hmm,
        name: doc.pages[i].name || "",
        title: doc.title || opts.title || "",
      });
    }
    return out;
  }
  window.addEventListener("resize", size);
  drawPages();
  size();
  fit();
  if (opts.addPhoto) {
    const pend = opts.addPhoto;
    (async () => {
      try {
        const b = await (await fetch(blobUrl(pend))).blob();
        const im = await loadImage(b);
        let w = doc.w - 200,
          h = (w * im.naturalHeight) / im.naturalWidth;
        if (sized() && h > doc.h - 200) {
          h = doc.h - 200;
          w = (h * im.naturalWidth) / im.naturalHeight;
        }
        doc.objs.push({ t: "img", x: 100, y: 100, w, h, src: pend });
        if (!sized() && h + 200 > doc.h) doc.h = Math.ceil((h + 600) / 100) * 100;
        draw();
      } catch (e) {}
    })();
  }
}

/* Runs once when the app starts, called from core/boot.js. Nothing else in this file runs at load. */
function initPaving() {
  NP_SHAPES.push(
    ...NP_XSHAPES,
    ["ductsup", "═ MVHR supply duct (blue)", "Heating & ventilation", "pro"],
    ["ductext", "═ MVHR extract duct (red)", "Heating & ventilation", "pro"],
    ["contour", "∿ Contour line (type the height)", "Survey & existing site", "pro"],
    ["bndry", "─·─ Site boundary", "Survey & existing site", "pro"],
    ["redline", "▬ Red line boundary", "Survey & existing site", "pro"],
    ["hedgerem", "✕ Hedge to be removed", "Survey & existing site", "pro"],
    ["fencerem", "✕ Fence to be removed", "Survey & existing site", "pro"],
    ["swale", "≈ Swale", "Drainage", "pro"],
    ["easement", "┄ Easement corridor (type the name)", "Services", "pro"],
    ["treefence", "╪ Tree protection fencing", "Construction phase", "pro"],
    ["walkway", "┅ Pedestrian walkway", "Construction phase", "pro"],
    ["lintelp", "┅ Lintel over opening (plan)", "Walls & structure", "pro"],
    ["steelub", "━ Steel beam with size (type it)", "Walls & structure", "pro"],
    ["movjoint", "‖ Movement joint", "Walls & structure", "pro"],
    ["firewall", "▧ Fire-rated wall", "Walls & structure", "pro"],
    ["kerb", "▭ Kerb (raised)", "External works", "pro"],
    ["kerbdrop", "▭ Dropped kerb", "External works", "pro"],
    ["kerbflush", "▭ Flush kerb / edging", "External works", "pro"],
    ["retweep", "▭ Retaining wall with weep holes", "External works", "pro"],
    ["gabion", "▦ Gabion wall", "External works", "pro"],
    ["secline", "A─A Section line (type the letter)", "Notes & details", "pro"],
    ["matchline", "─·─ Match line", "Notes & details", "pro"],
    ["lvlline", "─ 134.270 Level line (type the level)", "Landscaping", "pro"],
    ["embank", "╤ Top of bank / embankment", "Landscaping", "pro"],
    ["ubt", "┅ Telecoms underground cable (purple)", "Bridges, poles & cables", "pro"],
    ["fibre", "┅ Fibre optic cable (orange)", "Bridges, poles & cables", "pro"],
    ["ohl", "─·─ Overhead power line", "Bridges, poles & cables", "pro"],
    ["ohbt", "─·─ Overhead telecoms line", "Bridges, poles & cables", "pro"],
    ["landdrain", "┅ Perforated land drain", "Drainage", "pro"],
  );
  Object.assign(NP_REAL, NP_XREAL, {
    ductsup: [3000],
    ductext: [3000],
    contour: [5000],
    bndry: [5000],
    redline: [5000],
    hedgerem: [4000],
    fencerem: [4000],
    swale: [5000],
    easement: [6000],
    treefence: [5000],
    walkway: [5000],
    lintelp: [1500],
    steelub: [4000],
    movjoint: [3000],
    firewall: [3000],
    kerb: [4000],
    kerbdrop: [3000],
    kerbflush: [4000],
    retweep: [4000],
    gabion: [4000],
    secline: [6000],
    matchline: [6000],
    lvlline: [5000],
    embank: [5000],
    ubt: [5000],
    fibre: [5000],
    ohl: [10000],
    ohbt: [10000],
    landdrain: [5000],
  });
}
