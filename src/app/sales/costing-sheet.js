/* ================= COSTING SHEET: a whole job priced stage by stage – materials and labour for each stage, totalled like James's spreadsheets ================= */
import { apField } from "../clients/address-parts.js";
import { $, esc, gbp, store, toast } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { newId } from "../files/outbox.js";
import { printBlob } from "../files/print.js";
import { coData } from "../owner/company-details.js";
import { crewIds, nameOf } from "../owner/owner.js";
import { cmpFirms, cmpPeople } from "../people/companies.js";
import { EMP_TYPES } from "../people/employment-types.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { ejpDb } from "./estimator-page.js";
import { lhFinish, lhFrame } from "./letterhead-setup.js";
import { qcsClient } from "./quick-costing.js";
import { sdNo, sdR2, sdSales, sdSet } from "./sales-calc.js";
import { sdEdit } from "./sales-edit.js";
import { sbsBtnHtml, sbsOpen } from "./side-by-side.js";
import { empTypeOf, siteLabel } from "../sites/job-details.js";
import { siteClient } from "../sites/summary.js";
import { loadXlsx } from "../timesheets/day-work-xlsx.js";
export { cshForClient, cshForSite, cshListHtml, cshListWire };
/* James (Dec 2026), sending his Hulham Road extension spreadsheet: "this is what i do for estimates at the moment to
   price it. would be good something like this but better". His spreadsheet has a sheet for each stage (site set up,
   clearance, foundations, floor, walls, roof, windows and doors, steels, render, drainage, internal walls, plaster-
   boarding): materials as £ each × how many, labour as amounts underneath; a Totals sheet adds up each stage's
   materials and labour, puts 15% on the materials, adds the labour, then VAT.
   📊 Costing sheet does the same on one page, and more:
   - the stages are cards (his usual ones to start with; rename, add, move or take out), each with its lines – 🧱
     material, 👷 labour, 🚜 plant & hire, 🔧 subcontractor – what, how many, the unit and £ each; each line, stage and
     the job totals itself as it's typed;
   - prices are remembered: type an item he has priced before (here or in a quick costing) and its last price and
     unit go in, with where it was from;
   - a line with a price but no quantity is flagged (it adds nothing – the CDM line in his spreadsheet);
   - the totals as his Totals sheet: each stage's materials, labour and total; then a mark-up on materials, plant &
     hire (15% to start, as his) and one on labour and subcontractors (none to start), a contingency, the price before
     VAT, the VAT, the total and the profit in it, kept in view;
   - 📥 Bring in a spreadsheet: his existing ones (.xlsx/.xls/.csv) are read in – each sheet a stage, its lines and
     labour – so old jobs become costings to copy;
   - 📄 Make it an estimate: a section for each stage with its lines, the mark-ups and contingency in the prices;
   - for a job, a client or enquiry, or a new client typed in; ⧉ copy one to start the next.
   Owner-only: todos/cs-{id} (kind "costsheet"): { name, site, clientId, client, cPhone, cEmail, cAddr, stages: [{ id,
   n }], lines: [{ id, st (stage id), k mat|lab|plant|sub, d, q, u, r }], mkMat, mkLab, mkSub (missing on older sheets: mkLab is used), cont, vat (%), vz (true: zero-rated), notes, from
   (the spreadsheet it was brought in from), updated }; the estimate made from it carries fromCs. */
const CSH_KINDS = [
  ["mat", "🧱", "Material", "each"],
  ["lab", "👷", "Labour", "day"],
  ["plant", "🚜", "Plant & hire", "day"],
  ["sub", "🔧", "Subcontractor", "item"],
];
const CSH_STAGES = [
  "Site set up",
  "Site clearance",
  "Foundations",
  "Floor",
  "Walls",
  "Steels",
  "Roof",
  "Windows & doors",
  "Drainage",
  "Render",
  "Internal walls",
  "Plasterboarding",
];
const CSH_UNITS = [
  "each",
  "day",
  "hour",
  "week",
  "m",
  "m²",
  "m³",
  "bag",
  "sheet",
  "tonne",
  "item",
  "load",
  "length",
  "pack",
];
let CSH_CUR = null;
let CSH_SAVE_T = null;
const cshAll = () =>
  (S.costSheets || []).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
const cshN = (v) => {
  const n = parseFloat(v);
  return isFinite(n) ? n : 0;
};
const cshLine = (l) => sdR2(cshN(l.q) * cshN(l.r));
const cshLabSide = (k) => k === "lab" || k === "sub";
const cshKind = (k) => CSH_KINDS.find((x) => x[0] === k) || CSH_KINDS[0];
/* a price but no quantity: it adds nothing, so it's pointed out */
const cshNoQty = (l) => cshN(l.r) > 0 && !(cshN(l.q) > 0);
const cshEst = (D) => sdSales().find((e) => e.type === "estimate" && e.fromCs === D.id) || null;
function cshTotals(D) {
  const st = {};
  (D.stages || []).forEach((s) => (st[s.id] = { mat: 0, lab: 0 }));
  let mat = 0,
    lab = 0,
    sub = 0;
  (D.lines || []).forEach((l) => {
    const v = cshLine(l);
    if (!st[l.st]) st[l.st] = { mat: 0, lab: 0 };
    if (cshLabSide(l.k)) {
      st[l.st].lab = sdR2(st[l.st].lab + v);
      if (l.k === "sub") sub = sdR2(sub + v);
      else lab = sdR2(lab + v);
    } else {
      st[l.st].mat = sdR2(st[l.st].mat + v);
      mat = sdR2(mat + v);
    }
  });
  const cost = sdR2(mat + lab + sub);
  const upMat = sdR2((mat * cshN(D.mkMat)) / 100);
  const upLab = sdR2((lab * cshN(D.mkLab)) / 100);
  const upSub = sdR2((sub * cshN(cshMkSub(D))) / 100);
  const cont = sdR2(((cost + upMat + upLab + upSub) * cshN(D.cont)) / 100);
  const net = sdR2(cost + upMat + upLab + upSub + cont);
  const vat = sdR2((net * cshN(D.vat)) / 100);
  return {
    st,
    mat,
    lab: sdR2(lab + sub),
    sub,
    cost,
    upMat,
    upLab,
    upSub,
    cont,
    net,
    vat,
    total: sdR2(net + vat),
  };
}
function cshBlank(pre) {
  const D = {
    id: "cs-" + newId(),
    name: "",
    site: "",
    clientId: "",
    client: "",
    cPhone: "",
    cEmail: "",
    cAddr: "",
    stages: CSH_STAGES.map((n) => ({ id: newId(), n })),
    lines: [],
    mkMat: store.get("jeb.csMkMat", 15),
    mkLab: store.get("jeb.csMkLab", 0),
    mkSub: store.get("jeb.csMkSub", 0),
    cont: store.get("jeb.csCont", 0),
    vat: sdSet().vatReg === false ? 0 : 20,
    notes: "",
  };
  if (pre && pre.site) {
    D.site = pre.site;
    D.name = siteLabel(pre.site);
    const c = siteClient(pre.site);
    if (c) qcsClient(D, c);
  }
  if (pre && pre.client) {
    qcsClient(D, pre.client);
    D.name = D.name || [pre.client.name, pre.client.work].filter(Boolean).join(" – ");
  }
  return D;
}
/* every price he has used before (newest first wins): item → { r, u, from } */
function cshPrices(skipId) {
  const m = new Map();
  const add = (l, from, at) => {
    const k = String(l.d || "")
      .trim()
      .toLowerCase();
    if (!k || !(cshN(l.r) > 0)) return;
    const had = m.get(k);
    if (!had || had.at < at) m.set(k, { d: String(l.d).trim(), r: cshN(l.r), u: l.u, from, at });
  };
  (S.costSheets || [])
    .filter((D) => D.id !== skipId)
    .forEach((D) =>
      (D.lines || []).forEach((l) => add(l, D.name || "a costing sheet", D.updated || 0)),
    );
  (S.quickCosts || []).forEach((D) =>
    (D.lines || []).forEach((l) => add(l, D.name || "a quick costing", D.updated || 0)),
  );
  return m;
}
/* the list: on 📐 Estimating */
function cshListHtml() {
  const all = cshAll();
  const L = S.f.cshAll ? all : all.slice(0, 7);
  return `<div class="card csh-list"><div class="cardbody"><div class="csh-lh"><b>📊 Costing sheets</b><span class="csh-lb"><label class="btn fhpickbtn csh-imp">📥 Bring in a spreadsheet<input type="file" id="csh-in" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" multiple></label><button type="button" class="btn primary" id="csh-new">＋ New costing sheet</button></span></div>
    <div class="who">Price a whole job stage by stage, like your spreadsheets: the materials and labour for each stage, all totalled with your mark-ups and VAT – then make it an estimate. Bring in your old spreadsheets to copy from.</div>
    ${L.map((D) => {
      const t = cshTotals(D);
      return `<div class="csh-lrow"><button type="button" class="incrow csh-open" data-id="${esc(D.id)}"><span><b>${esc(D.name || "Costing sheet")}</b><br><span class="who">${esc([D.site ? siteLabel(D.site) : D.client, D.updated ? new Date(D.updated).toLocaleDateString("en-GB") : ""].filter(Boolean).join(" · "))}${cshEst(D) ? " · 📄 estimate " + esc(sdNo(cshEst(D))) : ""}</span></span><b>${gbp(t.total)}</b></button><button type="button" class="linkdanger csh-ldel" data-id="${esc(D.id)}" aria-label="Delete ${esc(D.name || "this costing sheet")}">🗑</button></div>`;
    }).join(
      "",
    )}${all.length > 7 ? `<button type="button" class="pillbtn csh-more" id="csh-more">${S.f.cshAll ? "Show the last 7" : "Show all " + all.length}</button>` : ""}</div></div>`;
}
function cshListWire() {
  document.querySelectorAll(".csh-ldel").forEach(
    (b) =>
      (b.onclick = async () => {
        if (b.dataset.armed !== "1") {
          b.dataset.armed = "1";
          b.textContent = "Tap again to delete";
          return;
        }
        try {
          await S.db.doc("todos/" + b.dataset.id).delete();
          S.costSheets = (S.costSheets || []).filter((x) => x.id !== b.dataset.id);
          toast("Deleted – it's in Deleted items for 30 days");
          render();
        } catch (er) {
          toast("Couldn't delete it");
        }
      }),
  );
  if ($("csh-more"))
    $("csh-more").onclick = () => {
      S.f.cshAll = !S.f.cshAll;
      render();
    };
  if ($("csh-new")) $("csh-new").onclick = () => cshOpen(cshBlank());
  if ($("csh-in"))
    $("csh-in").onchange = async (e) => {
      const fl = [...(e.target.files || [])];
      e.target.value = "";
      for (const f of fl) await cshImport(f, fl.length === 1);
      if (fl.length > 1) render();
    };
  document.querySelectorAll(".csh-open").forEach(
    (b) =>
      (b.onclick = () => {
        const D = cshAll().find((x) => x.id === b.dataset.id);
        if (D) cshOpen(JSON.parse(JSON.stringify(D)), true);
      }),
  );
}
function cshForSite(n) {
  const have = cshAll().find((D) => D.site === n);
  cshOpen(have ? JSON.parse(JSON.stringify(have)) : cshBlank({ site: n }), !!have);
}
function cshForClient(c) {
  const have = cshAll().find((D) => D.clientId && D.clientId === c.id);
  cshOpen(have ? JSON.parse(JSON.stringify(have)) : cshBlank({ client: c }), !!have);
}
/* the sheet */
function cshOpen(D, saved) {
  if (!ownerMode()) return;
  const keepOpen = CSH_CUR && CSH_CUR.D.id === D.id ? CSH_CUR.open : null;
  cshMatsWatch();
  CSH_CUR = { D, saved: !!saved, open: keepOpen || new Set(), prices: cshPrices(D.id) };
  const sites = (S.sites || []).filter((x) => !x.archived && x.name).map((x) => x.name);
  const cls = (S.clients || []).filter((c) => c && c.name && c.stage !== "lost");
  const t = cshTotals(D);
  const f = (k, l, v, extra) =>
    `<label>${l}<input data-cf="${k}" value="${esc(v == null ? "" : String(v))}" ${extra || 'maxlength="120" autocomplete="off"'}></label>`;
  const row = (l, no) =>
    `<div class="csh-row${cshNoQty(l) ? " csh-warn" : ""}" data-id="${esc(l.id)}"><button type="button" class="iconbtn csh-no" aria-label="Item ${no} – move it">${no}</button><select class="csh-k" aria-label="Material, labour, plant or subcontractor">${CSH_KINDS.map(([k, ic, n]) => `<option value="${k}"${k === l.k ? " selected" : ""} title="${esc(n)}">${ic} ${esc(n)}</option>`).join("")}</select><input class="csh-d" autocomplete="off" value="${esc(l.d)}" maxlength="120" placeholder="${l.k === "lab" ? "e.g. Bricklayer" : "e.g. Concrete blocks"}" aria-label="What"><input class="csh-q" type="number" inputmode="decimal" step="any" min="0" value="${esc(String(l.q))}" aria-label="How many"><select class="csh-u" aria-label="Unit">${CSH_UNITS.concat(
      CSH_UNITS.includes(l.u) || !l.u ? [] : [l.u],
    )
      .map((u) => `<option${u === l.u ? " selected" : ""}>${esc(u)}</option>`)
      .join(
        "",
      )}</select><input class="csh-r" type="number" inputmode="decimal" step="any" min="0" value="${esc(String(l.r))}" placeholder="£ each" aria-label="£ each"><b class="csh-lt">${cshNoQty(l) ? "no quantity" : cshLine(l) ? gbp(cshLine(l)) : ""}</b><button type="button" class="linkdanger csh-x" aria-label="Take this line out">✕</button></div>`;
  const stage = (s, i) => {
    const L = (D.lines || []).filter((l) => l.st === s.id);
    const v = t.st[s.id] || { mat: 0, lab: 0 };
    return `<details class="card csh-stage" data-st="${esc(s.id)}"${CSH_CUR.open.has(s.id) ? " open" : ""}><summary><span class="csh-sn">${i + 1}. ${esc(s.n || "Stage")}</span><span class="csh-ss" data-st="${esc(s.id)}">${cshStageSum(v, L)}</span><span class="csh-smv2"><button type="button" class="iconbtn csh-up" aria-label="Move this stage up"${i === 0 ? " disabled" : ""}>↑</button><button type="button" class="iconbtn csh-dn" aria-label="Move this stage down"${i === D.stages.length - 1 ? " disabled" : ""}>↓</button></span></summary>
      <div class="csh-sbody"><div class="csh-shead"><input class="csh-snm" value="${esc(s.n || "")}" maxlength="60" aria-label="Stage name"><span class="csh-smv"><button type="button" class="linkdanger csh-sdel">Take out this stage</button></span></div>
      ${L.length ? `<div class="csh-hd who"><span>No.</span><span>Type</span><span>What</span><span>How many</span><span>Unit</span><span>£ each</span><span>Total</span><span></span></div>` : ""}
      ${L.map((l, j) => row(l, i + 1 + "." + (j + 1))).join("")}
      <div class="csh-adds">${CSH_KINDS.map(([k, ic, n]) => `<button type="button" class="pillbtn csh-add" data-k="${k}">＋ ${ic} ${esc(n)}</button>`).join("")}</div></div></details>`;
  };
  openViewer(`<div class="csh-page" id="csh">
    <div class="actions"><button type="button" class="btn" id="csh-back">‹ Estimating</button>${CSH_CUR.saved ? `<button type="button" class="linkdanger csh-tdel" id="csh-tdel">🗑 Delete</button>` : ""}${sbsBtnHtml("csh-sbs")}</div>
    <h2>📊 ${esc(D.name || "New costing sheet")}</h2>
    ${D.from ? `<div class="who">Brought in from ${esc(D.from)}.</div>` : ""}
    <div class="card"><div class="csh-g">
      ${f("name", "Name", D.name, 'maxlength="80" autocomplete="off" placeholder="e.g. Hulham Road – rear extension"')}
      <label>Job<select id="csh-site"><option value="">Not on a job</option>${sites.map((s) => `<option value="${esc(s)}"${s === D.site ? " selected" : ""}>${esc(siteLabel(s))}</option>`).join("")}</select></label>
      <label>Client or enquiry<select id="csh-cl"><option value="">A new client – type below</option>${cls.map((c) => `<option value="${esc(c.id)}"${c.id === D.clientId ? " selected" : ""}>${esc([c.name, c.work].filter(Boolean).join(" – "))}</option>`).join("")}</select></label>
      ${f("client", "Client's name", D.client)}${f("cPhone", "Phone", D.cPhone, 'type="tel" maxlength="30"')}${f("cEmail", "Email", D.cEmail, 'type="email" maxlength="120"')}${apField("Address", D.cAddr || "", { attr: 'data-cf="cAddr"', style: "grid-column:1/-1" })}
    </div></div>
    <div class="csh-tools"><button type="button" class="pillbtn" id="csh-all">${(D.stages || []).every((s) => CSH_CUR.open.has(s.id)) ? "Close all stages" : "Open all stages"}</button></div>
    ${(D.stages || []).map(stage).join("")}
    <button type="button" class="btn csh-addst" id="csh-addst">＋ Add a stage</button>
    <div class="card csh-tot"><h3>Totals</h3><div id="csh-table"></div><div id="csh-pie"></div>
      <div class="csh-g">
      ${f("mkMat", "Mark-up on materials, plant &amp; hire (%)", D.mkMat, 'type="number" inputmode="decimal" step="any" min="0"')}
      ${f("mkLab", "Mark-up on labour (%)", D.mkLab, 'type="number" inputmode="decimal" step="any" min="0"')}
      ${f("mkSub", "Mark-up on subcontractors (%)", cshMkSub(D), 'type="number" inputmode="decimal" step="any" min="0"')}
      ${f("cont", "Contingency (%)", D.cont, 'type="number" inputmode="decimal" step="any" min="0"')}
      <label>VAT<select id="csh-vat">${[
        [20, "20%"],
        [5, "5% (e.g. converting a building into homes)"],
        ["z", "0% – zero-rated (e.g. new-build homes, disabled adaptations)"],
        [0, "No VAT"],
      ]
        .map(
          ([v, x]) => `<option value="${v}"${cshVatSel(D) === v ? " selected" : ""}>${x}</option>`,
        )
        .join("")}</select></label></div>
      <div id="csh-sum"></div>
      <label>Notes (just for you)<textarea data-cf="notes" rows="2" maxlength="3000" placeholder="e.g. Steel price from the fabricator's quote of 12 Nov; check the drainage run on site">${esc(D.notes || "")}</textarea></label></div>
    <div class="csh-bar"><div><span class="who">Total for the client</span><b id="csh-big"></b></div><button type="button" class="btn primary" id="csh-est">📄 ${cshEst(D) ? "Make another estimate" : "Make it an estimate"}</button></div>
    ${cshEst(D) ? `<div class="actions"><button type="button" class="btn" id="csh-open-est">📄 Open estimate ${esc(sdNo(cshEst(D)))}</button></div>` : ""}
    <div class="actions"><button type="button" class="btn" id="csh-print">🖨️ Print</button><button type="button" class="btn" id="csh-pdf">📄 Save as PDF</button><button type="button" class="btn" id="csh-copy">⧉ Copy it for another job</button>${CSH_CUR.saved ? `<button type="button" class="linkdanger" id="csh-del">Delete this costing sheet</button>` : ""}</div>
    <div class="who" id="csh-stat">${CSH_CUR.saved ? "Saved." : "It's saved as soon as you change something."}</div></div>`);
  cshSums();
  cshWire();
}
function cshStageSum(v, L) {
  const n = L.filter((l) => cshLine(l) > 0).length;
  const warn = L.some(cshNoQty) ? ` <span class="csh-flag">⚠ no quantity</span>` : "";
  return v.mat + v.lab
    ? `${gbp(sdR2(v.mat + v.lab))}<span class="who"> · ${n} line${n === 1 ? "" : "s"}</span>${warn}`
    : `<span class="who">nothing yet</span>${warn}`;
}
/* the totals, redrawn as you type (the lines themselves stay as they are, so typing isn't lost) */
function cshSums() {
  const D = CSH_CUR.D;
  const t = cshTotals(D);
  document.querySelectorAll("#csh .csh-row").forEach((r) => {
    const l = D.lines.find((x) => x.id === r.dataset.id);
    if (!l) return;
    r.querySelector(".csh-lt").textContent = cshNoQty(l)
      ? "no quantity"
      : cshLine(l)
        ? gbp(cshLine(l))
        : "";
    r.classList.toggle("csh-warn", cshNoQty(l));
  });
  document.querySelectorAll("#csh .csh-ss").forEach((b) => {
    const L = D.lines.filter((l) => l.st === b.dataset.st);
    b.innerHTML = cshStageSum(t.st[b.dataset.st] || { mat: 0, lab: 0 }, L);
  });
  const used = (D.stages || []).filter((s) => {
    const v = t.st[s.id];
    return v && v.mat + v.lab;
  });
  $("csh-table").innerHTML = used.length
    ? `<table class="csh-tbl"><thead><tr><th>Stage</th><th>Materials, plant &amp; hire</th><th>Labour &amp; subbies</th><th>Total</th></tr></thead><tbody>${used
        .map((s) => {
          const v = t.st[s.id];
          return `<tr><td>${esc(s.n || "Stage")}</td><td>${gbp(v.mat)}</td><td>${gbp(v.lab)}</td><td><b>${gbp(sdR2(v.mat + v.lab))}</b></td></tr>`;
        })
        .join(
          "",
        )}</tbody><tfoot><tr><td>Cost of the job</td><td>${gbp(t.mat)}</td><td>${gbp(t.lab)}</td><td><b>${gbp(t.cost)}</b></td></tr></tfoot></table>`
    : `<div class="who">Open a stage and add its materials and labour – the totals build up here.</div>`;
  $("csh-pie").innerHTML = cshPieHtml(D, t);
  const up = sdR2(t.upMat + t.upLab + t.upSub + t.cont);
  $("csh-sum").innerHTML = `<div class="csh-sums">
    <div class="drow csh-strong"><span>Cost of the job</span><b>${gbp(t.cost)}</b></div>
    ${t.upMat ? `<div class="drow"><span>Mark-up on materials, plant &amp; hire (${esc(String(cshN(D.mkMat)))}%)</span><span>${gbp(t.upMat)}</span></div>` : ""}
    ${t.upLab ? `<div class="drow"><span>Mark-up on labour (${esc(String(cshN(D.mkLab)))}%)</span><span>${gbp(t.upLab)}</span></div>` : ""}
    ${t.upSub ? `<div class="drow"><span>Mark-up on subcontractors (${esc(String(cshN(cshMkSub(D))))}%)</span><span>${gbp(t.upSub)}</span></div>` : ""}
    ${t.cont ? `<div class="drow"><span>Contingency (${esc(String(cshN(D.cont)))}%)</span><span>${gbp(t.cont)}</span></div>` : ""}
    <div class="drow csh-strong"><span>Price before VAT</span><b>${gbp(t.net)}</b></div>
    ${t.vat ? `<div class="drow"><span>VAT (${esc(String(cshN(D.vat)))}%)</span><span>${gbp(t.vat)}</span></div>` : D.vz ? `<div class="drow"><span>VAT (0% – zero-rated)</span><span>${gbp(0)}</span></div>` : ""}
    <div class="drow csh-grand"><span>Total for the client</span><b>${gbp(t.total)}</b></div>
    ${t.cost ? `<div class="who">Profit and overhead in it: ${gbp(up)} (${Math.round((up / t.net) * 100) || 0}% of the price before VAT).</div>` : ""}</div>`;
  $("csh-big").textContent = gbp(t.total);
}
function cshSaveSoon() {
  clearTimeout(CSH_SAVE_T);
  const st = $("csh-stat");
  if (st) st.textContent = "Saving…";
  CSH_SAVE_T = setTimeout(cshSaveNow, 600);
}
async function cshSave(D) {
  const rec = JSON.parse(JSON.stringify(D));
  delete rec.id;
  rec.kind = "costsheet";
  rec.updated = Date.now();
  await S.db.doc("todos/" + D.id).set(rec);
  D.updated = rec.updated;
  S.costSheets = (S.costSheets || [])
    .filter((x) => x.id !== D.id)
    .concat([Object.assign({ id: D.id }, rec)]);
}
async function cshSaveNow() {
  clearTimeout(CSH_SAVE_T);
  CSH_SAVE_T = null;
  if (!CSH_CUR) return;
  try {
    await cshSave(CSH_CUR.D);
    CSH_CUR.saved = true;
    const st = $("csh-stat");
    if (st) st.textContent = "Saved.";
  } catch (e) {
    const st = $("csh-stat");
    if (st) st.textContent = "Couldn't save – check your signal.";
  }
}
function cshWire() {
  const D = CSH_CUR.D;
  const root = $("csh");
  const again = (focusSel) => {
    const vb = $("viewer-body");
    const sy = vb ? vb.scrollTop : 0;
    cshOpen(D, CSH_CUR.saved);
    if (vb) vb.scrollTop = sy;
    if (focusSel) {
      const el = document.querySelector(focusSel);
      if (el) el.focus();
    }
  };
  $("csh-sbs").onclick = () => sbsOpen(D.clientId);
  $("csh-back").onclick = async () => {
    if (CSH_SAVE_T) await cshSaveNow();
    CSH_CUR = null;
    closeViewer();
    render();
  };
  root.querySelectorAll("[data-cf]").forEach(
    (el) =>
      (el.oninput = () => {
        const k = el.dataset.cf;
        D[k] = el.value;
        if (k === "mkMat") store.set("jeb.csMkMat", cshN(el.value));
        if (k === "mkLab") store.set("jeb.csMkLab", cshN(el.value));
        if (k === "mkSub") store.set("jeb.csMkSub", cshN(el.value));
        if (k === "cont") store.set("jeb.csCont", cshN(el.value));
        cshSums();
        cshSaveSoon();
      }),
  );
  $("csh-vat").onchange = (e) => {
    D.vz = e.target.value === "z";
    D.vat = D.vz ? 0 : +e.target.value;
    cshSums();
    cshSaveSoon();
  };
  $("csh-site").onchange = (e) => {
    D.site = e.target.value;
    if (D.site) {
      if (!D.name) D.name = siteLabel(D.site);
      const c = siteClient(D.site);
      if (c && !D.client) qcsClient(D, c);
    }
    cshSaveSoon();
    again();
  };
  $("csh-cl").onchange = (e) => {
    const c = (S.clients || []).find((x) => x.id === e.target.value);
    if (c) {
      qcsClient(D, c);
      if (!D.name) D.name = [c.name, c.work].filter(Boolean).join(" – ");
    } else D.clientId = "";
    cshSaveSoon();
    again();
  };
  root.querySelectorAll(".csh-stage").forEach((el) => {
    const s = D.stages.find((x) => x.id === el.dataset.st);
    if (!s) return;
    el.ontoggle = () => {
      if (el.open) CSH_CUR.open.add(s.id);
      else CSH_CUR.open.delete(s.id);
    };
    el.querySelector(".csh-snm").oninput = (e) => {
      s.n = e.target.value;
      el.querySelector(".csh-sn").textContent = D.stages.indexOf(s) + 1 + ". " + (s.n || "Stage");
      cshSums();
      cshSaveSoon();
    };
    const move = (by) => {
      const i = D.stages.indexOf(s),
        j = i + by;
      if (j < 0 || j >= D.stages.length) return;
      D.stages.splice(i, 1);
      D.stages.splice(j, 0, s);
      cshSaveSoon();
      again();
    };
    el.querySelector(".csh-up").onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      move(-1);
    };
    el.querySelector(".csh-dn").onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      move(1);
    };
    el.querySelector(".csh-sdel").onclick = (e) => {
      const b = e.currentTarget;
      const has = D.lines.some((l) => l.st === s.id);
      if (has && b.dataset.armed !== "1") {
        b.dataset.armed = "1";
        b.textContent = "Tap again – its lines go too";
        return;
      }
      D.stages = D.stages.filter((x) => x.id !== s.id);
      D.lines = D.lines.filter((l) => l.st !== s.id);
      cshSaveSoon();
      again();
    };
    el.querySelectorAll(".csh-add").forEach(
      (b) =>
        (b.onclick = () => {
          const k = cshKind(b.dataset.k);
          const l = { id: newId(), st: s.id, k: k[0], d: "", q: 1, u: k[3], r: "" };
          D.lines.push(l);
          CSH_CUR.open.add(s.id);
          again(`#csh .csh-row[data-id="${l.id}"] .csh-d`);
        }),
    );
  });
  root.querySelectorAll(".csh-row").forEach((r) => {
    const l = D.lines.find((x) => x.id === r.dataset.id);
    if (!l) return;
    const on = (sel, k) =>
      (r.querySelector(sel).oninput = (e) => {
        l[k] = e.target.value;
        cshSums();
        cshSaveSoon();
      });
    on(".csh-d", "d");
    on(".csh-q", "q");
    on(".csh-r", "r");
    /* suggestions while typing: the price list, the team, earlier costings */
    const di = r.querySelector(".csh-d");
    const pick = (x) => {
      l.d = x.d;
      if (x.r > 0) l.r = x.r;
      if (x.u) l.u = x.u;
      cshSaveSoon();
      again(`#csh .csh-row[data-id="${l.id}"] .csh-q`);
      if (x.r > 0) toast(`${gbp(x.r)}${x.u ? " a " + x.u : ""} – ${x.sub}`);
    };
    di.addEventListener("input", () => cshSugShow(r, l, pick));
    di.addEventListener("focus", () => cshSugShow(r, l, pick));
    di.addEventListener("blur", () => setTimeout(() => cshSugHide(r), 250));
    di.addEventListener("keydown", (e) => {
      /* Escape closes the list only, not the costing sheet */
      if (e.key === "Escape" && r.querySelector(".csh-sug")) {
        e.preventDefault();
        e.stopPropagation();
        cshSugHide(r);
      }
    });
    /* an item priced before: its last price and unit go in */
    r.querySelector(".csh-d").onchange = (e) => {
      const p = CSH_CUR.prices.get(
        String(e.target.value || "")
          .trim()
          .toLowerCase(),
      );
      if (!p || cshN(l.r) > 0) return;
      l.r = p.r;
      if (p.u) l.u = p.u;
      r.querySelector(".csh-r").value = String(p.r);
      const us = r.querySelector(".csh-u");
      if (p.u && [...us.options].some((o) => o.value === p.u)) us.value = p.u;
      cshSums();
      cshSaveSoon();
      toast(`${gbp(p.r)} ${p.u ? "a " + p.u : "each"} – the last price you used (${p.from})`);
    };
    r.querySelector(".csh-u").onchange = (e) => {
      l.u = e.target.value;
      cshSaveSoon();
    };
    r.querySelector(".csh-k").onchange = (e) => {
      l.k = e.target.value;
      cshSums();
      cshSaveSoon();
    };
    r.querySelector(".csh-no").onclick = () => cshMoveDlg(D, l, again);
    r.querySelector(".csh-x").onclick = () => {
      D.lines = D.lines.filter((x) => x.id !== l.id);
      cshSaveSoon();
      again();
    };
  });
  $("csh-all").onclick = () => {
    const all = D.stages.every((s) => CSH_CUR.open.has(s.id));
    CSH_CUR.open = all ? new Set() : new Set(D.stages.map((s) => s.id));
    again();
  };
  $("csh-addst").onclick = () => {
    const s = { id: newId(), n: "" };
    D.stages.push(s);
    CSH_CUR.open.add(s.id);
    cshSaveSoon();
    again(`#csh .csh-stage[data-st="${s.id}"] .csh-snm`);
  };
  if ($("csh-open-est"))
    $("csh-open-est").onclick = () => {
      const e = cshEst(D);
      if (!e) return;
      closeViewer();
      sdEdit(e);
    };
  $("csh-print").onclick = () => cshPdfOut(D, "print");
  $("csh-pdf").onclick = () => cshPdfOut(D, "save");
  $("csh-copy").onclick = async () => {
    if (CSH_SAVE_T) await cshSaveNow();
    const C = JSON.parse(JSON.stringify(D));
    C.id = "cs-" + newId();
    C.name = (D.name || "Costing sheet") + " (copy)";
    delete C.from;
    const ids = {};
    C.stages.forEach((s) => {
      ids[s.id] = newId();
      s.id = ids[s.id];
    });
    C.lines.forEach((l) => {
      l.id = newId();
      l.st = ids[l.st] || l.st;
    });
    CSH_CUR = null;
    cshOpen(C, false);
    cshSaveSoon();
    toast("Copied – change what you need for the new job");
  };
  if ($("csh-tdel"))
    $("csh-tdel").onclick = (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== "1") {
        b.dataset.armed = "1";
        b.textContent = "Tap again to delete it";
        return;
      }
      const d = $("csh-del");
      if (d) {
        d.dataset.armed = "1";
        d.click();
      }
    };
  if ($("csh-del"))
    $("csh-del").onclick = async (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== "1") {
        b.dataset.armed = "1";
        b.textContent = "Tap again to delete it (it goes to Deleted items for 30 days)";
        return;
      }
      clearTimeout(CSH_SAVE_T);
      CSH_SAVE_T = null;
      try {
        await S.db.doc("todos/" + D.id).delete();
        S.costSheets = (S.costSheets || []).filter((x) => x.id !== D.id);
        CSH_CUR = null;
        closeViewer();
        toast("Deleted – it's in Deleted items for 30 days");
        render();
      } catch (er) {
        toast("Couldn't delete it");
      }
    };
  /* 📄 the estimate: a section for each stage, with its lines; the mark-ups and contingency are in the prices */
  $("csh-est").onclick = async () => {
    const t = cshTotals(D);
    if (!t.cost) return toast("Put in some costs first");
    if (CSH_SAVE_T) await cshSaveNow();
    const kc = 1 + cshN(D.cont) / 100;
    const vc = +D.vat === 20 ? "S20" : +D.vat === 5 ? "R5" : D.vz ? "Z0" : "NV";
    const lines = [];
    D.stages.forEach((s) => {
      const L = D.lines.filter((l) => l.st === s.id && cshLine(l) > 0);
      if (!L.length) return;
      lines.push({ h: 1, d: s.n || "Stage" });
      L.forEach((l) => {
        const k = 1 + cshN(l.k === "sub" ? cshMkSub(D) : cshLabSide(l.k) ? D.mkLab : D.mkMat) / 100;
        const r = sdR2(cshN(l.r) * k * kc);
        lines.push({
          d: l.d || cshKind(l.k)[2],
          m: "q",
          q: cshN(l.q),
          u: l.u,
          r,
          a: sdR2(cshN(l.q) * r),
          vc,
          k: cshLabSide(l.k) ? "lab" : "mat",
        });
      });
    });
    closeViewer();
    sdEdit({
      type: "estimate",
      clientId: D.clientId || "",
      client: D.client || "",
      email: D.cEmail || "",
      address: String(D.cAddr || "").replace(/\s*,\s*/g, "\n"),
      dear: D.client || "",
      title: D.name || "",
      site: D.site || "",
      lines,
      fromCs: D.id,
    });
    toast(
      "The estimate is filled in from the costing sheet, a section for each stage – check it and save",
    );
  };
}
/* 📥 a spreadsheet he priced a job in: each sheet a stage. His layout – a heading row with "Unit Price" and "Quantity",
   the materials under it down to "Subtotal", then the labour as amounts – is read exactly; any other sheet gives a
   line for each row with words and a price (and how many, when there are two numbers). Totals sheets are left out. */
function cshReadRows(name, rows) {
  const txt = (v) => (typeof v === "string" ? v.trim() : "");
  const num = (v) =>
    typeof v === "number"
      ? v
      : /^\s*£?\s*-?[\d,]+(\.\d+)?\s*$/.test(String(v))
        ? parseFloat(String(v).replace(/[£,\s]/g, ""))
        : null;
  const skip =
    /^(sub\s*-?total|total|grand\s*total|vat|labour:|profit|number:|frame:|materials pricing sheet)/i;
  const out = [];
  const h = rows.findIndex(
    (r) =>
      r.some((c) => /unit\s*price|price|rate|£\s*each/i.test(txt(c))) &&
      r.some((c) => /quan|qty/i.test(txt(c))),
  );
  if (h >= 0) {
    const hr = rows[h];
    const pc = hr.findIndex((c) => /unit\s*price|price|rate|£\s*each/i.test(txt(c)));
    const qc = hr.findIndex((c) => /quan|qty/i.test(txt(c)));
    let lab = false;
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      if (r.some((c) => /^sub\s*-?total/i.test(txt(c)))) lab = true;
      const what = r
        .slice(0, Math.min(pc, qc))
        .map(txt)
        .find((x) => x && !/^\d+$/.test(x));
      if (!what || skip.test(what)) continue;
      const p = num(r[pc]);
      const q = num(r[qc]);
      if (!lab) {
        if (p == null && q == null) continue;
        out.push({
          k: /labour|labor/i.test(what) ? "lab" : "mat",
          d: what,
          q: q == null ? "" : q,
          r: p == null ? "" : p,
        });
      } else if (p != null && p > 0)
        out.push({ k: "lab", d: /^labour$/i.test(what) ? "Labour" : what, q: 1, r: p, u: "item" });
    }
  } else
    rows.forEach((r) => {
      const what = (r || []).map(txt).find((x) => x && !/^\d+$/.test(x) && num(x) == null);
      const ns = (r || []).map(num).filter((x) => x != null);
      if (!what || skip.test(what) || !ns.length) return;
      out.push({
        k: /labour|labor|days?\b/i.test(what) ? "lab" : "mat",
        d: what,
        q: ns.length > 1 ? ns[1] : 1,
        r: ns[0],
      });
    });
  return out;
}
async function cshImport(file, open) {
  try {
    await loadXlsx();
  } catch (e) {
    return toast("Couldn't open the spreadsheet reader – check your signal and try again");
  }
  let wb;
  try {
    wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  } catch (e) {
    return toast(`Couldn't read ${file.name}`);
  }
  const D = cshBlank();
  D.name = String(file.name || "Spreadsheet").replace(/\.(xlsx|xls|csv)$/i, "");
  D.from = file.name;
  D.stages = [];
  wb.SheetNames.forEach((sn) => {
    if (/total|summary|front|cover/i.test(sn) && wb.SheetNames.length > 1) return;
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: "" });
    const L = cshReadRows(sn, rows);
    if (!L.length) return;
    const s = { id: newId(), n: wb.SheetNames.length > 1 ? sn : "Costs" };
    D.stages.push(s);
    L.forEach((x) =>
      D.lines.push({
        id: newId(),
        st: s.id,
        k: x.k,
        d: x.d,
        q: x.q,
        u: x.u || cshKind(x.k)[3],
        r: x.r,
      }),
    );
  });
  if (!D.lines.length) return toast(`Nothing to price found in ${file.name}`);
  try {
    await cshSave(D);
  } catch (e) {
    return toast("Couldn't save it – check your signal");
  }
  const flagged = D.lines.filter(cshNoQty).length;
  toast(
    `Brought in ${file.name}: ${D.stages.length} stage${D.stages.length === 1 ? "" : "s"}, ${D.lines.length} line${D.lines.length === 1 ? "" : "s"}${flagged ? ` – ${flagged} with a price but no quantity` : ""}`,
  );
  if (open) cshOpen(JSON.parse(JSON.stringify(D)), true);
}

/* which VAT choice is picked: 20, 5, "z" (zero-rated: 0% but still a VAT-registered sale) or 0 (no VAT) */
function cshVatSel(D) {
  return D.vz && !+D.vat ? "z" : +D.vat;
}

/* an item's number (stage.item, e.g. 3.2) */
function cshItemNo(D, l) {
  const si = D.stages.findIndex((x) => x.id === l.st);
  return si + 1 + "." + (D.lines.filter((x) => x.st === l.st).indexOf(l) + 1);
}
/* tap an item's number: move it up or down its stage, or into another stage (it goes to the end there) */
function cshMoveDlg(D, l, again) {
  const old = document.querySelector(".csh-mv-mask");
  if (old) old.remove();
  const d = document.createElement("div");
  d.className = "dimask csh-mv-mask";
  const draw = () => {
    const L = D.lines.filter((x) => x.st === l.st);
    const j = L.indexOf(l);
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Move this item"><b>Move item <span class="csh-mv-no">${esc(cshItemNo(D, l))}</span></b>
      <div class="who">${esc(l.d || "(not named yet)")}</div>
      <div class="dimbtns"><button type="button" class="btn csh-mv-up"${j <= 0 ? " disabled" : ""}>↑ Up</button><button type="button" class="btn csh-mv-dn"${j >= L.length - 1 ? " disabled" : ""}>↓ Down</button></div>
      <label>Move to another stage<select class="csh-mv-st">${D.stages.map((s, i) => `<option value="${esc(s.id)}"${s.id === l.st ? " selected" : ""}>${i + 1}. ${esc(s.n || "Stage")}</option>`).join("")}</select></label>
      <div class="dimbtns"><button type="button" class="btn primary csh-mv-ok">Done</button></div></div>`;
    const step = (by) => {
      const k = L[j + by];
      if (!k) return;
      const a = D.lines.indexOf(l),
        b = D.lines.indexOf(k);
      D.lines[a] = k;
      D.lines[b] = l;
      done();
    };
    d.querySelector(".csh-mv-up").onclick = () => step(-1);
    d.querySelector(".csh-mv-dn").onclick = () => step(1);
    d.querySelector(".csh-mv-st").onchange = (e) => {
      const st = e.target.value;
      if (!D.stages.some((x) => x.id === st) || st === l.st) return;
      D.lines = D.lines.filter((x) => x !== l);
      l.st = st;
      D.lines.push(l);
      CSH_CUR.open.add(st);
      done();
    };
    d.querySelector(".csh-mv-ok").onclick = () => d.remove();
  };
  const done = () => {
    cshSaveSoon();
    again();
    draw();
  };
  d.onclick = (e) => {
    if (e.target === d) d.remove();
  };
  draw();
  document.body.appendChild(d);
}

/* the mark-up on subcontractors (older sheets had one mark-up for labour and subcontractors together) */
function cshMkSub(D) {
  return D.mkSub == null ? D.mkLab : D.mkSub;
}

/* ---------- the breakdown as a pie: each stage's share of the cost (the biggest 7, the rest together) ---------- */
const CSH_PIE_COL = [
  "#2f6fd6",
  "#e07a2f",
  "#2f9e72",
  "#c2408a",
  "#8460cf",
  "#c9a227",
  "#2fa3c2",
  "#8a8a8a",
];
function cshPieData(D, t) {
  const all = (D.stages || [])
    .map((s, i) => {
      const v = t.st[s.id];
      return { n: i + 1 + ". " + (s.n || "Stage"), v: v ? sdR2(v.mat + v.lab) : 0 };
    })
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v);
  const top = all.slice(0, all.length > 8 ? 7 : 8);
  const rest = sdR2(all.slice(top.length).reduce((a, x) => a + x.v, 0));
  if (rest > 0) top.push({ n: "Everything else", v: rest });
  const tot = top.reduce((a, x) => a + x.v, 0);
  return top.map((x, i) => ({
    ...x,
    p: tot ? (x.v / tot) * 100 : 0,
    c: CSH_PIE_COL[i % CSH_PIE_COL.length],
  }));
}
function cshPct(p) {
  return p >= 10 || p === 0 ? Math.round(p) + "%" : p.toFixed(1) + "%";
}
function cshPieHtml(D, t) {
  const P = cshPieData(D, t);
  if (!P.length) return "";
  let a = -Math.PI / 2;
  const pt = (ang) =>
    (60 + 56 * Math.cos(ang)).toFixed(2) + " " + (60 + 56 * Math.sin(ang)).toFixed(2);
  const paths = P.map((x) => {
    if (x.p >= 99.99)
      return `<circle cx="60" cy="60" r="56" fill="${x.c}"><title>${esc(x.n)}: 100%</title></circle>`;
    const b = a + (x.p / 100) * Math.PI * 2;
    const d = `M60 60 L${pt(a)} A56 56 0 ${b - a > Math.PI ? 1 : 0} 1 ${pt(b)} Z`;
    a = b;
    return `<path d="${d}" fill="${x.c}" stroke="var(--surface)" stroke-width="1.5"><title>${esc(x.n)}: ${cshPct(x.p)}</title></path>`;
  }).join("");
  return `<div class="csh-pie"><h3>Where the money goes</h3><div class="csh-pie-in"><svg viewBox="0 0 120 120" role="img" aria-label="Pie chart of the cost by stage">${paths}</svg>
    <ul class="csh-leg">${P.map((x) => `<li><i style="background:${x.c}"></i><span>${esc(x.n)}</span><b>${cshPct(x.p)}</b><span class="who">${gbp(x.v)}</span></li>`).join("")}</ul></div>
    <div class="who">Each stage's share of the cost of the job (before mark-ups and VAT).</div></div>`;
}
/* ---------- 🖨️ Print / 📄 Save as PDF: every stage and its lines, the totals table, the pie and the sums ---------- */
function cshTxt(v) {
  return String(v == null ? "" : v)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\xff–—€]/g, "")
    .trim();
}
async function cshPdfBlob(D) {
  await loadJsPdf();
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  const LH = await lhFrame();
  const W = 210,
    M = 14,
    co = coData(),
    t = cshTotals(D),
    bottom = (LH.bot || 282) - 8,
    top2 = LH.top || 18;
  let y = top2;
  if (!LH.pics) {
    doc.setFillColor(...BRGB());
    doc.rect(0, 0, W, 6, "F");
    await pdfLogo(doc, W - M, 10, 50, 22);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(cshTxt((co.name || "").toUpperCase()), M, y);
    y += 16;
  }
  const need = (h) => {
    if (y + h > bottom) {
      doc.addPage();
      y = top2;
    }
  };
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(
    doc.splitTextToSize(
      cshTxt("Costing sheet" + (D.name ? " – " + D.name : "")),
      W - 2 * M - 52,
    )[0],
    M,
    y,
  );
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(
    cshTxt(
      [
        D.client && "Client: " + D.client,
        D.site && "Job: " + siteLabel(D.site),
        "Printed " + new Date().toLocaleDateString("en-GB"),
      ]
        .filter(Boolean)
        .join("    "),
    ),
    M,
    y,
  );
  doc.setTextColor(0);
  y += 9;
  /* columns: No., Type, What, How many, Unit, £ each, Total */
  const C = [M, M + 11, M + 35, M + 122, M + 126, M + 154, W - M];
  const kindName = (k) => (CSH_KINDS.find((x) => x[0] === k) || CSH_KINDS[0])[2];
  D.stages.forEach((st, si) => {
    const L = D.lines.filter((l) => l.st === st.id);
    if (!L.some((l) => cshLine(l) > 0 || l.d)) return;
    const v = t.st[st.id] || { mat: 0, lab: 0 };
    need(20);
    doc.setFillColor(...BRGB());
    doc.rect(M, y - 4.2, W - 2 * M, 6.2, "F");
    doc.setTextColor(255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(cshTxt(si + 1 + ". " + (st.n || "Stage")), M + 2, y);
    doc.text(gbp(sdR2(v.mat + v.lab)), W - M - 2, y, { align: "right" });
    doc.setTextColor(0);
    y += 6;
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text("No.", C[0], y);
    doc.text("Type", C[1], y);
    doc.text("What", C[2], y);
    doc.text("How many", C[3], y, { align: "right" });
    doc.text("Unit", C[4], y);
    doc.text("£ each", C[5], y, { align: "right" });
    doc.text("Total", C[6], y, { align: "right" });
    doc.setTextColor(0);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    L.forEach((l, j) => {
      const what = doc.splitTextToSize(cshTxt(l.d) || "–", 84);
      need(what.length * 4 + 2);
      doc.text(si + 1 + "." + (j + 1), C[0], y);
      doc.text(kindName(l.k), C[1], y);
      doc.text(what, C[2], y);
      doc.text(String(cshN(l.q) || ""), C[3], y, { align: "right" });
      doc.text(cshTxt(l.u), C[4], y);
      doc.text(cshN(l.r) ? gbp(cshN(l.r)) : "", C[5], y, { align: "right" });
      doc.text(cshNoQty(l) ? "no quantity" : cshLine(l) ? gbp(cshLine(l)) : "", C[6], y, {
        align: "right",
      });
      y += what.length * 4 + 1;
      doc.setDrawColor(225);
      doc.line(M, y - 3, W - M, y - 3);
    });
    doc.setFontSize(8.5);
    doc.setTextColor(90);
    doc.text(
      `Materials, plant & hire ${gbp(v.mat)}    Labour & subbies ${gbp(v.lab)}`,
      W - M,
      y + 1,
      { align: "right" },
    );
    doc.setTextColor(0);
    y += 9;
  });
  /* the totals by stage */
  const used = D.stages.filter((s) => {
    const v = t.st[s.id];
    return v && v.mat + v.lab;
  });
  need(16 + used.length * 5);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Totals", M, y);
  y += 6;
  doc.setFontSize(8.5);
  doc.setTextColor(100);
  doc.text("Stage", M, y);
  doc.text("Materials, plant & hire", W - M - 60, y, { align: "right" });
  doc.text("Labour & subbies", W - M - 30, y, { align: "right" });
  doc.text("Total", W - M, y, { align: "right" });
  doc.setTextColor(0);
  y += 4.5;
  doc.setFontSize(9.5);
  const trow = (n, a, b, c, bold) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.text(doc.splitTextToSize(cshTxt(n), W - 2 * M - 100)[0], M, y);
    doc.text(gbp(a), W - M - 60, y, { align: "right" });
    doc.text(gbp(b), W - M - 30, y, { align: "right" });
    doc.text(gbp(c), W - M, y, { align: "right" });
    y += 5;
  };
  used.forEach((s) => {
    const v = t.st[s.id];
    trow(D.stages.indexOf(s) + 1 + ". " + (s.n || "Stage"), v.mat, v.lab, sdR2(v.mat + v.lab));
  });
  doc.setDrawColor(150);
  doc.line(M, y - 3.6, W - M, y - 3.6);
  trow("Cost of the job", t.mat, t.lab, t.cost, true);
  y += 5;
  /* the pie, with its key */
  const P = cshPieData(D, t);
  if (P.length) {
    need(66);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Where the money goes", M, y);
    y += 4;
    const r = 25,
      cx = M + r + 2,
      cy = y + r + 2;
    let a = -Math.PI / 2;
    P.forEach((x) => {
      const b = a + (x.p / 100) * Math.PI * 2;
      doc.setFillColor(x.c);
      /* one filled shape per slice: the centre, then round the edge (relative steps, as jsPDF's lines() wants) */
      const n = Math.max(2, Math.ceil((b - a) / 0.04));
      const pts = [[cx, cy]];
      for (let i = 0; i <= n; i++) {
        const ang = a + ((b - a) * i) / n;
        pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      }
      const segs = pts.slice(1).map((q, i) => [q[0] - pts[i][0], q[1] - pts[i][1]]);
      doc.lines(segs, cx, cy, [1, 1], "F", true);
      a = b;
    });
    let ly = y + 5;
    doc.setFontSize(9.5);
    P.forEach((x) => {
      doc.setFillColor(x.c);
      doc.rect(M + 2 * r + 12, ly - 3, 3.5, 3.5, "F");
      doc.setFont("helvetica", "normal");
      doc.text(doc.splitTextToSize(cshTxt(x.n), 78)[0], M + 2 * r + 18, ly);
      doc.setFont("helvetica", "bold");
      doc.text(cshPct(x.p), W - M - 28, ly, { align: "right" });
      doc.setFont("helvetica", "normal");
      doc.text(gbp(x.v), W - M, ly, { align: "right" });
      ly += 5.5;
    });
    y = Math.max(cy + r, ly) + 8;
  }
  /* the sums */
  const rows = [["Cost of the job", t.cost, 1]];
  if (t.upMat) rows.push([`Mark-up on materials, plant & hire (${cshN(D.mkMat)}%)`, t.upMat]);
  if (t.upLab) rows.push([`Mark-up on labour (${cshN(D.mkLab)}%)`, t.upLab]);
  if (t.upSub) rows.push([`Mark-up on subcontractors (${cshN(cshMkSub(D))}%)`, t.upSub]);
  if (t.cont) rows.push([`Contingency (${cshN(D.cont)}%)`, t.cont]);
  rows.push(["Price before VAT", t.net, 1]);
  if (t.vat) rows.push([`VAT (${cshN(D.vat)}%)`, t.vat]);
  else if (D.vz) rows.push(["VAT (0% – zero-rated)", 0]);
  rows.push(["Total for the client", t.total, 1]);
  need(rows.length * 5.5 + 12);
  doc.setFontSize(10);
  rows.forEach(([n, v, b]) => {
    doc.setFont("helvetica", b ? "bold" : "normal");
    doc.text(cshTxt(n), W - M - 40, y, { align: "right" });
    doc.text(gbp(v), W - M, y, { align: "right" });
    y += 5.5;
  });
  const up = sdR2(t.upMat + t.upLab + t.upSub + t.cont);
  if (t.cost) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(
      `Profit and overhead in it: ${gbp(up)} (${Math.round((up / t.net) * 100) || 0}% of the price before VAT).`,
      W - M,
      y + 1,
      { align: "right" },
    );
    doc.setTextColor(0);
    y += 8;
  }
  if (D.notes) {
    const nl = doc.splitTextToSize(cshTxt(D.notes), W - 2 * M);
    need(nl.length * 4.2 + 8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Notes", M, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(nl, M, y + 5);
  }
  lhFinish(doc, LH);
  const name =
    (cshTxt("Costing sheet " + (D.name || ""))
      .replace(/[\\/:*?"<>|]+/g, "-")
      .trim() || "Costing sheet") + ".pdf";
  return { blob: doc.output("blob"), name };
}
async function cshPdfOut(D, how) {
  toast("Making the PDF…");
  let p;
  try {
    p = await cshPdfBlob(D);
  } catch (e) {
    toast("Couldn't make the PDF. Check your connection.");
    return;
  }
  if (how === "print") return printBlob(p.blob, p.name);
  if (!S.dl)
    return toast("Downloads only work when the app is open in claude.ai or on the website");
  try {
    await S.dl.save({ filename: p.name, data: p.blob });
  } catch (e) {}
}

/* ---------- suggestions as he types "What": materials and plant from the price list (the estimator's materials),
   labour from his team by name (their day rate), and anything priced on an earlier costing. Tap one: its name,
   price and unit go in. ---------- */
let CSH_MATS = [];
let CSH_MW = null;
function cshMatsWatch() {
  if (CSH_MW) return;
  CSH_MW = 1;
  try {
    CSH_MW = ejpDb()
      .collection("materials")
      .onSnapshot(
        (s) => {
          CSH_MATS = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
        },
        () => {},
      );
  } catch (e) {}
}
function cshPeople() {
  const pr = (S.payRates || {}).per || {};
  return crewIds()
    .filter((id) => id !== S.me && !(S.team[id] || {}).left)
    .map((id) => {
      const det = (S.team[id] && S.team[id].details) || {};
      const day = +det.dayRate || (+pr[id] ? Math.round(+pr[id] * 8 * 100) / 100 : 0);
      return {
        d: nameOf(id),
        r: day,
        u: "day",
        sub: [
          det.trade,
          EMP_TYPES[empTypeOf(id)],
          +det.dayRate ? "" : +pr[id] ? "£" + pr[id] + " an hour × 8" : "no day rate yet",
        ]
          .filter(Boolean)
          .join(" · "),
        src: "👷",
      };
    })
    .filter((p) => p.d);
}
/* subcontractors: the companies (their "day rate or prices", e.g. "£280 a day") and the self-employed trades (day rate) */
function cshRateText(t) {
  const m = String(t || "")
    .replace(/,/g, "")
    .match(/£?\s*(\d+(?:\.\d+)?)/);
  const r = m ? +m[1] : 0;
  const u = /hour|hr\b/i.test(t)
    ? "hour"
    : /day/i.test(t)
      ? "day"
      : /week/i.test(t)
        ? "week"
        : r
          ? "item"
          : "";
  return { r, u };
}
function cshSubbies() {
  let firms = [],
    ppl = [];
  try {
    firms = cmpFirms();
    ppl = cmpPeople();
  } catch (e) {}
  const F = firms
    .filter((fm) => fm && fm.name)
    .map((fm) => {
      const x = cshRateText(fm.rate);
      return {
        d: fm.name,
        r: x.r,
        u: x.u || "day",
        sub: [fm.trades, fm.rate || "no rate yet"].filter(Boolean).join(" · "),
        src: "🏢",
        now: fm.status === "now",
      };
    });
  const P = ppl
    .filter((p) => p && (p.d.tradingName || p.name))
    .map((p) => ({
      d: p.d.tradingName || p.name,
      r: +p.d.dayRate || 0,
      u: "day",
      sub: [
        p.d.trade,
        p.d.tradingName && p.d.tradingName !== p.name ? p.name : "",
        +p.d.dayRate ? "" : "no day rate yet",
      ]
        .filter(Boolean)
        .join(" · "),
      src: "🔧",
      now: !!p.now,
    }));
  return F.concat(P).sort((a, b) => b.now - a.now || a.d.localeCompare(b.d));
}
const CSH_PLANT_RE =
  /plant|hire|skip|scaffold|digger|excavat|dumper|mixer|tool|access|welfare|toilet/i;
function cshSugs(l, q) {
  const words = String(q || "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const hit = (s) => words.every((w) => s.toLowerCase().includes(w));
  let out = [];
  if (l.k === "lab") out = out.concat(cshPeople().filter((p) => hit(p.d + " " + p.sub)));
  if (l.k === "sub") out = out.concat(cshSubbies().filter((p) => hit(p.d + " " + p.sub)));
  if ((l.k === "mat" || l.k === "plant") && words.length) {
    const L = CSH_MATS.filter(
      (m) => m && m.name && hit([m.name, m.category, m.supplier].join(" ")),
    );
    const pl = (m) => (CSH_PLANT_RE.test(m.category || "") ? 2 : CSH_PLANT_RE.test(m.name) ? 1 : 0);
    L.sort(
      (a, b) => (l.k === "plant" ? pl(b) - pl(a) : pl(a) - pl(b)) || a.name.localeCompare(b.name),
    );
    out = out.concat(
      L.map((m) => ({
        d: m.name,
        r: +m.price || 0,
        u: m.unit || "",
        sub: [m.category, m.supplier].filter(Boolean).join(" · ") || "price list",
        src: "📋",
      })),
    );
  }
  if (words.length || l.k === "lab" || l.k === "sub")
    out = out.concat(
      [...((CSH_CUR && CSH_CUR.prices) || new Map()).values()]
        .filter((p) => hit(p.d))
        .map((p) => ({ d: p.d, r: p.r, u: p.u || "", sub: "used on " + p.from, src: "🕘" })),
    );
  const seen = new Set();
  return out
    .filter((x) => {
      const k = x.d.trim().toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 10);
}
function cshSugHide(r) {
  const b = r.querySelector(".csh-sug");
  if (b) b.remove();
}
function cshSugShow(r, l, pick) {
  const q = r.querySelector(".csh-d").value;
  const L = cshSugs(l, q);
  let b = r.querySelector(".csh-sug");
  if (!L.length) return cshSugHide(r);
  if (!b) {
    b = document.createElement("div");
    b.className = "csh-sug";
    b.setAttribute("role", "listbox");
    r.appendChild(b);
  }
  b.innerHTML = L.map(
    (x, i) =>
      `<button type="button" class="csh-sg" role="option" data-i="${i}"><span><span class="csh-sgn">${x.src} ${esc(x.d)}</span><span class="who">${esc([x.u, x.sub].filter(Boolean).join(" · "))}</span></span><b>${x.r ? gbp(x.r) : ""}</b></button>`,
  ).join("");
  b.querySelectorAll(".csh-sg").forEach((o) => {
    o.onpointerdown = (e) => e.preventDefault();
    o.onmousedown = (e) => e.preventDefault();
    o.onclick = () => pick(L[+o.dataset.i]);
  });
}
