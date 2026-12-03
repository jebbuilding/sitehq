/* ================= QUICK COSTING: a simple costing sheet for smaller jobs – lines in, everything totalled, then the estimate ================= */
import { apField } from "../clients/address-parts.js";
import { $, esc, gbp, store, toast } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { newId } from "../files/outbox.js";
import { sdNo, sdR2, sdSales, sdSet } from "./sales-calc.js";
import { sdEdit } from "./sales-edit.js";
import { sbsBtnHtml, sbsOpen } from "./side-by-side.js";
import { siteLabel } from "../sites/job-details.js";
import { siteClient } from "../sites/summary.js";
export { qcsClient, qcsForClient, qcsForSite, qcsListHtml, qcsListWire };
/* James (Dec 2026): "you made me a costing spreadsheet. Could we do a simple one that's in the app when it's for smaller
   work that's easy to use and totals everything … that ties to a job/site/new client with a tab to open estimate".
   📐 Estimating, a job's page and a client's page have 🧮 Quick costing: what it's for (a job on the books, a client or
   enquiry, or a new client typed in), then five sections of lines – 👷 Labour, 🧱 Materials, 🚜 Plant & hire,
   🔧 Subcontractors, 🗑 Skips, waste & other – each line what it is, how many, the unit and the cost of one; every line,
   section and the whole job totals itself as you type. Then the mark-up (overhead and profit) and a contingency, the
   price before VAT, the VAT and the total. 📄 Make it an estimate opens a new estimate filled in from it – one line for
   each costing line with the mark-up already in, labour and subcontractors as labour, the rest as materials (so 📦
   Order the materials picks them up) – ready to check and send; the estimate is linked back (estId). Owner-only:
   todos/qc-{id} (kind "qcost"): { name, site, clientId, client, cPhone, cEmail, cAddr, lines: [{ id, s (section), d,
   q, u, r }], mk (%), cont (%), vat (%), vz (true: zero-rated), notes, estId, updated }. (💷 Price this job on a client is the fuller one,
   for collecting prices from suppliers and trades.) */
const QCS_SECTIONS = [
  ["lab", "👷 Labour", "e.g. Bricklayer", "day"],
  ["mat", "🧱 Materials", "e.g. Dense blocks 100mm", "each"],
  ["plant", "🚜 Plant & hire", "e.g. Mini digger", "day"],
  ["sub", "🔧 Subcontractors", "e.g. Electrician – first fix", "item"],
  ["oth", "🗑 Skips, waste & other", "e.g. 8-yard skip", "each"],
];
const QCS_UNITS = [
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
];
let QCS_CUR = null;
let QCS_SAVE_T = null;
const qcsAll = () =>
  (S.quickCosts || []).slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
const qcsN = (v) => {
  const n = parseFloat(v);
  return isFinite(n) ? n : 0;
};
const qcsLine = (l) => sdR2(qcsN(l.q) * qcsN(l.r));
/* the estimate made from a costing (it carries fromQc) */
const qcsEst = (D) => sdSales().find((e) => e.type === "estimate" && e.fromQc === D.id) || null;
function qcsTotals(D) {
  const by = {};
  QCS_SECTIONS.forEach(([k]) => (by[k] = 0));
  (D.lines || []).forEach((l) => (by[l.s] = sdR2((by[l.s] || 0) + qcsLine(l))));
  const cost = sdR2(Object.values(by).reduce((a, v) => a + v, 0));
  const mk = sdR2((cost * qcsN(D.mk)) / 100);
  const cont = sdR2(((cost + mk) * qcsN(D.cont)) / 100);
  const net = sdR2(cost + mk + cont);
  const vat = sdR2((net * qcsN(D.vat)) / 100);
  return { by, cost, mk, cont, net, vat, total: sdR2(net + vat) };
}
function qcsBlank(pre) {
  const set = sdSet();
  const D = {
    id: "qc-" + newId(),
    name: "",
    site: "",
    clientId: "",
    client: "",
    cPhone: "",
    cEmail: "",
    cAddr: "",
    lines: QCS_SECTIONS.map(([s, , , u]) => ({ id: newId(), s, d: "", q: 1, u, r: "" })),
    mk: store.get("jeb.qcMk", 20),
    cont: store.get("jeb.qcCont", 0),
    vat: set.vatReg === false ? 0 : 20,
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
function qcsClient(D, c) {
  D.clientId = c.id || "";
  D.client = c.name || "";
  D.cPhone = c.phone || "";
  D.cEmail = c.email || "";
  D.cAddr = [String(c.address || "").replace(/\s*\n\s*/g, ", "), c.postcode]
    .filter(Boolean)
    .join(", ");
}
/* the list: on 📐 Estimating */
function qcsListHtml() {
  const all = qcsAll();
  const L = S.f.qcsAll ? all : all.slice(0, 7);
  return `<div class="card qcs-list"><div class="cardbody"><div class="qcs-lh"><b>🧮 Quick costings</b><button type="button" class="btn primary" id="qcs-new">＋ New quick costing</button></div>
    <div class="who">A simple costing sheet for smaller work: put in the labour, materials, plant, subcontractors and skips, and it totals everything with your mark-up and VAT – then make it an estimate in one tap.</div>
    ${
      L.length
        ? L.map((D) => {
            const t = qcsTotals(D);
            return `<div class="qcs-lrow"><button type="button" class="incrow qcs-open" data-id="${esc(D.id)}"><span><b>${esc(D.name || "Quick costing")}</b><br><span class="who">${esc([D.site ? siteLabel(D.site) : D.client, D.updated ? new Date(D.updated).toLocaleDateString("en-GB") : ""].filter(Boolean).join(" · "))}${qcsEst(D) ? " · 📄 estimate " + esc(sdNo(qcsEst(D))) : ""}</span></span><b>${gbp(t.total)}</b></button><button type="button" class="linkdanger qcs-ldel" data-id="${esc(D.id)}" aria-label="Delete ${esc(D.name || "this costing")}">🗑</button></div>`;
          }).join("")
        : ""
    }${all.length > 7 ? `<button type="button" class="pillbtn qcs-more" id="qcs-more">${S.f.qcsAll ? "Show the last 7" : "Show all " + all.length}</button>` : ""}</div></div>`;
}
function qcsListWire() {
  document.querySelectorAll(".qcs-ldel").forEach(
    (b) =>
      (b.onclick = async () => {
        if (b.dataset.armed !== "1") {
          b.dataset.armed = "1";
          b.textContent = "Tap again to delete";
          return;
        }
        try {
          await S.db.doc("todos/" + b.dataset.id).delete();
          S.quickCosts = (S.quickCosts || []).filter((x) => x.id !== b.dataset.id);
          toast("Deleted – it's in Deleted items for 30 days");
          render();
        } catch (er) {
          toast("Couldn't delete it");
        }
      }),
  );
  if ($("qcs-more"))
    $("qcs-more").onclick = () => {
      S.f.qcsAll = !S.f.qcsAll;
      render();
    };
  if ($("qcs-new")) $("qcs-new").onclick = () => qcsOpen(qcsBlank());
  document.querySelectorAll(".qcs-open").forEach(
    (b) =>
      (b.onclick = () => {
        const D = qcsAll().find((x) => x.id === b.dataset.id);
        if (D) qcsOpen(JSON.parse(JSON.stringify(D)), true);
      }),
  );
}
/* the costing for a job or a client: the newest one for it, or a new one */
function qcsForSite(n) {
  const have = qcsAll().find((D) => D.site === n);
  qcsOpen(have ? JSON.parse(JSON.stringify(have)) : qcsBlank({ site: n }), !!have);
}
function qcsForClient(c) {
  const have = qcsAll().find((D) => D.clientId && D.clientId === c.id);
  qcsOpen(have ? JSON.parse(JSON.stringify(have)) : qcsBlank({ client: c }), !!have);
}
/* the sheet */
function qcsOpen(D, saved) {
  if (!ownerMode()) return;
  QCS_CUR = { D, saved: !!saved };
  const sites = (S.sites || []).filter((x) => !x.archived && x.name).map((x) => x.name);
  const cls = (S.clients || []).filter((c) => c && c.name && c.stage !== "lost");
  const f = (k, l, v, extra) =>
    `<label>${l}<input data-qf="${k}" value="${esc(v == null ? "" : String(v))}" ${extra || 'maxlength="120" autocomplete="off"'}></label>`;
  const row = (l) =>
    `<div class="qcs-row" data-id="${esc(l.id)}"><input class="qcs-d" value="${esc(l.d)}" maxlength="120" placeholder="${esc((QCS_SECTIONS.find((x) => x[0] === l.s) || [])[2] || "")}" aria-label="What"><input class="qcs-q" type="number" inputmode="decimal" step="any" min="0" value="${esc(String(l.q))}" aria-label="How many"><select class="qcs-u" aria-label="Unit">${QCS_UNITS.map((u) => `<option${u === l.u ? " selected" : ""}>${esc(u)}</option>`).join("")}</select><input class="qcs-r" type="number" inputmode="decimal" step="any" min="0" value="${esc(String(l.r))}" placeholder="£ each" aria-label="Cost of one £"><b class="qcs-lt">${qcsLine(l) ? gbp(qcsLine(l)) : ""}</b><button type="button" class="linkdanger qcs-x" aria-label="Take this line out">✕</button></div>`;
  openViewer(`<div class="qcs-page" id="qcs">
    <div class="actions"><button type="button" class="btn" id="qcs-back">‹ All quick costings</button>${QCS_CUR.saved ? `<button type="button" class="linkdanger qcs-tdel" id="qcs-tdel">🗑 Delete</button>` : ""}${sbsBtnHtml("qcs-sbs")}</div>
    <h2>🧮 ${esc(D.name || "New quick costing")}</h2>
    <div class="card"><div class="qcs-g">
      ${f("name", "Name", D.name, 'maxlength="80" autocomplete="off" placeholder="e.g. 14 Mill Lane – new patio"')}
      <label>Job${`<select id="qcs-site"><option value="">Not on a job</option>${sites.map((s) => `<option value="${esc(s)}"${s === D.site ? " selected" : ""}>${esc(siteLabel(s))}</option>`).join("")}</select>`}</label>
      <label>Client or enquiry<select id="qcs-cl"><option value="">A new client – type below</option>${cls.map((c) => `<option value="${esc(c.id)}"${c.id === D.clientId ? " selected" : ""}>${esc([c.name, c.work].filter(Boolean).join(" – "))}</option>`).join("")}</select></label>
      ${f("client", "Client's name", D.client)}${f("cPhone", "Phone", D.cPhone, 'type="tel" maxlength="30"')}${f("cEmail", "Email", D.cEmail, 'type="email" maxlength="120"')}${apField("Address", D.cAddr || "", { attr: 'data-qf="cAddr"', style: "grid-column:1/-1" })}
    </div></div>
    ${QCS_SECTIONS.map(
      ([k, l]) =>
        `<div class="card qcs-sec" data-s="${k}"><div class="qcs-sh"><b>${esc(l)}</b><b class="qcs-st" data-s="${k}"></b></div>
        <div class="qcs-hd who"><span>What</span><span>How many</span><span>Unit</span><span>£ each</span><span>Total</span><span></span></div>
        ${(D.lines || [])
          .filter((x) => x.s === k)
          .map(row)
          .join("")}
        <button type="button" class="pillbtn qcs-add" data-s="${k}">＋ Add a line</button></div>`,
    ).join("")}
    <div class="card qcs-tot"><div class="qcs-g">
      ${f("mk", "Mark-up – overhead and profit (%)", D.mk, 'type="number" inputmode="decimal" step="any" min="0"')}
      ${f("cont", "Contingency (%)", D.cont, 'type="number" inputmode="decimal" step="any" min="0"')}
      <label>VAT<select id="qcs-vat">${[
        [20, "20%"],
        [5, "5% (e.g. converting a building into homes)"],
        ["z", "0% – zero-rated (e.g. new-build homes, disabled adaptations)"],
        [0, "No VAT"],
      ]
        .map(
          ([v, t]) => `<option value="${v}"${qcsVatSel(D) === v ? " selected" : ""}>${t}</option>`,
        )
        .join("")}</select></label></div>
      <div id="qcs-sum"></div>
      <label>Notes (just for you)<textarea data-qf="notes" rows="2" maxlength="1500" placeholder="e.g. Allowed 2 days for the digger; check access for the skip">${esc(D.notes || "")}</textarea></label></div>
    <div class="qcs-bar"><div><span class="who">Total</span><b id="qcs-big"></b></div><button type="button" class="btn primary" id="qcs-est">📄 ${qcsEst(D) ? "Make another estimate" : "Make it an estimate"}</button></div>
    ${qcsEst(D) ? `<div class="actions"><button type="button" class="btn" id="qcs-open-est">📄 Open estimate ${esc(sdNo(qcsEst(D)))}</button></div>` : ""}
    <div class="actions"><button type="button" class="btn" id="qcs-copy">⧉ Copy it</button>${QCS_CUR.saved ? `<button type="button" class="linkdanger" id="qcs-del">Delete this costing</button>` : ""}</div>
    <div class="who" id="qcs-stat">${QCS_CUR.saved ? "Saved." : "It's saved as soon as you change something."}</div></div>`);
  qcsSums();
  qcsWire();
}
/* the totals, redrawn as you type (the lines themselves stay as they are, so typing isn't lost) */
function qcsSums() {
  const D = QCS_CUR.D;
  const t = qcsTotals(D);
  document
    .querySelectorAll("#qcs .qcs-st")
    .forEach((b) => (b.textContent = gbp(t.by[b.dataset.s] || 0)));
  document.querySelectorAll("#qcs .qcs-row").forEach((r) => {
    const l = D.lines.find((x) => x.id === r.dataset.id);
    if (l) r.querySelector(".qcs-lt").textContent = qcsLine(l) ? gbp(qcsLine(l)) : "";
  });
  $("qcs-sum").innerHTML = `<div class="qcs-sums">
    ${QCS_SECTIONS.filter(([k]) => t.by[k])
      .map(([k, l]) => `<div class="drow"><span>${esc(l)}</span><span>${gbp(t.by[k])}</span></div>`)
      .join("")}
    <div class="drow qcs-strong"><span>Cost of the job</span><b>${gbp(t.cost)}</b></div>
    ${t.mk ? `<div class="drow"><span>Mark-up (${esc(String(qcsN(D.mk)))}%)</span><span>${gbp(t.mk)}</span></div>` : ""}
    ${t.cont ? `<div class="drow"><span>Contingency (${esc(String(qcsN(D.cont)))}%)</span><span>${gbp(t.cont)}</span></div>` : ""}
    <div class="drow qcs-strong"><span>Price before VAT</span><b>${gbp(t.net)}</b></div>
    ${t.vat ? `<div class="drow"><span>VAT (${esc(String(qcsN(D.vat)))}%)</span><span>${gbp(t.vat)}</span></div>` : D.vz ? `<div class="drow"><span>VAT (0% – zero-rated)</span><span>${gbp(0)}</span></div>` : ""}
    <div class="drow qcs-grand"><span>Total for the client</span><b>${gbp(t.total)}</b></div>
    ${t.cost ? `<div class="who">Profit and overhead in it: ${gbp(t.mk + t.cont)} (${Math.round(((t.mk + t.cont) / t.net) * 100) || 0}% of the price)</div>` : ""}</div>`;
  $("qcs-big").textContent = gbp(t.total);
}
function qcsSaveSoon() {
  clearTimeout(QCS_SAVE_T);
  const st = $("qcs-stat");
  if (st) st.textContent = "Saving…";
  QCS_SAVE_T = setTimeout(qcsSaveNow, 600);
}
async function qcsSaveNow() {
  clearTimeout(QCS_SAVE_T);
  QCS_SAVE_T = null;
  if (!QCS_CUR) return;
  const D = QCS_CUR.D;
  const rec = JSON.parse(JSON.stringify(D));
  delete rec.id;
  rec.kind = "qcost";
  rec.updated = Date.now();
  try {
    await S.db.doc("todos/" + D.id).set(rec);
    D.updated = rec.updated;
    QCS_CUR.saved = true;
    S.quickCosts = (S.quickCosts || [])
      .filter((x) => x.id !== D.id)
      .concat([Object.assign({ id: D.id }, rec)]);
    const st = $("qcs-stat");
    if (st) st.textContent = "Saved.";
  } catch (e) {
    const st = $("qcs-stat");
    if (st) st.textContent = "Couldn't save – check your signal.";
  }
}
function qcsWire() {
  const D = QCS_CUR.D;
  const root = $("qcs");
  const again = () => {
    const vb = $("viewer-body");
    const sy = vb ? vb.scrollTop : 0;
    qcsOpen(D, QCS_CUR.saved);
    if (vb) vb.scrollTop = sy;
  };
  $("qcs-sbs").onclick = () => sbsOpen(D.clientId);
  $("qcs-back").onclick = async () => {
    if (QCS_SAVE_T) await qcsSaveNow();
    QCS_CUR = null;
    closeViewer();
    render();
  };
  root.querySelectorAll("[data-qf]").forEach(
    (el) =>
      (el.oninput = () => {
        const k = el.dataset.qf;
        D[k] = k === "mk" || k === "cont" ? el.value : el.value;
        if (k === "mk") store.set("jeb.qcMk", qcsN(el.value));
        if (k === "cont") store.set("jeb.qcCont", qcsN(el.value));
        qcsSums();
        qcsSaveSoon();
      }),
  );
  $("qcs-vat").onchange = (e) => {
    D.vz = e.target.value === "z";
    D.vat = D.vz ? 0 : +e.target.value;
    qcsSums();
    qcsSaveSoon();
  };
  $("qcs-site").onchange = (e) => {
    D.site = e.target.value;
    if (D.site) {
      if (!D.name) D.name = siteLabel(D.site);
      const c = siteClient(D.site);
      if (c && !D.client) qcsClient(D, c);
    }
    qcsSaveSoon();
    again();
  };
  $("qcs-cl").onchange = (e) => {
    const c = (S.clients || []).find((x) => x.id === e.target.value);
    if (c) {
      qcsClient(D, c);
      if (!D.name) D.name = [c.name, c.work].filter(Boolean).join(" – ");
    } else D.clientId = "";
    qcsSaveSoon();
    again();
  };
  root.querySelectorAll(".qcs-row").forEach((r) => {
    const l = D.lines.find((x) => x.id === r.dataset.id);
    if (!l) return;
    const on = (sel, k, num) =>
      (r.querySelector(sel).oninput = (e) => {
        l[k] = num ? e.target.value : e.target.value;
        qcsSums();
        qcsSaveSoon();
      });
    on(".qcs-d", "d");
    on(".qcs-q", "q", true);
    on(".qcs-r", "r", true);
    r.querySelector(".qcs-u").onchange = (e) => {
      l.u = e.target.value;
      qcsSaveSoon();
    };
    r.querySelector(".qcs-x").onclick = () => {
      D.lines = D.lines.filter((x) => x.id !== l.id);
      qcsSaveSoon();
      again();
    };
  });
  root.querySelectorAll(".qcs-add").forEach(
    (b) =>
      (b.onclick = () => {
        const sec = QCS_SECTIONS.find((x) => x[0] === b.dataset.s);
        D.lines.push({ id: newId(), s: b.dataset.s, d: "", q: 1, u: sec[3], r: "" });
        again();
        const rows = document.querySelectorAll(
          `#qcs .qcs-sec[data-s="${b.dataset.s}"] .qcs-row .qcs-d`,
        );
        if (rows.length) rows[rows.length - 1].focus();
      }),
  );
  if ($("qcs-open-est"))
    $("qcs-open-est").onclick = () => {
      const e = qcsEst(D);
      if (!e) return;
      closeViewer();
      sdEdit(e);
    };
  $("qcs-copy").onclick = async () => {
    if (QCS_SAVE_T) await qcsSaveNow();
    const C = JSON.parse(JSON.stringify(D));
    C.id = "qc-" + newId();
    C.name = (D.name || "Quick costing") + " (copy)";
    C.lines.forEach((l) => (l.id = newId()));
    qcsOpen(C, false);
    qcsSaveSoon();
    toast("Copied – change what you need");
  };
  if ($("qcs-tdel"))
    $("qcs-tdel").onclick = (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== "1") {
        b.dataset.armed = "1";
        b.textContent = "Tap again to delete it";
        return;
      }
      const d = $("qcs-del");
      if (d) {
        d.dataset.armed = "1";
        d.click();
      }
    };
  if ($("qcs-del"))
    $("qcs-del").onclick = async (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== "1") {
        b.dataset.armed = "1";
        b.textContent = "Tap again to delete it (it goes to Deleted items for 30 days)";
        return;
      }
      clearTimeout(QCS_SAVE_T);
      QCS_SAVE_T = null;
      try {
        await S.db.doc("todos/" + D.id).delete();
        S.quickCosts = (S.quickCosts || []).filter((x) => x.id !== D.id);
        QCS_CUR = null;
        closeViewer();
        toast("Deleted – it's in Deleted items for 30 days");
        render();
      } catch (er) {
        toast("Couldn't delete it");
      }
    };
  /* 📄 the estimate: a line for each costing line, the mark-up and contingency spread through them */
  $("qcs-est").onclick = async () => {
    const t = qcsTotals(D);
    if (!t.cost) return toast("Put in some costs first");
    if (QCS_SAVE_T) await qcsSaveNow();
    const k = 1 + qcsN(D.mk) / 100;
    const k2 = 1 + qcsN(D.cont) / 100;
    const vc = +D.vat === 20 ? "S20" : +D.vat === 5 ? "R5" : D.vz ? "Z0" : "NV";
    const lines = (D.lines || [])
      .filter((l) => qcsLine(l) > 0)
      .map((l) => {
        /* how many × the price of one, with the mark-up in it – so the estimate keeps the quantities */
        const r = sdR2(qcsN(l.r) * k * k2);
        return {
          d: l.d || (QCS_SECTIONS.find((x) => x[0] === l.s) || [])[1].replace(/^\S+\s/, ""),
          m: "q",
          q: qcsN(l.q),
          u: l.u,
          r,
          a: sdR2(qcsN(l.q) * r),
          vc,
          k: l.s === "lab" || l.s === "sub" ? "lab" : "mat",
        };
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
      fromQc: D.id,
    });
    toast("The estimate is filled in from the costing – check it and save");
  };
}

/* which VAT choice is picked: 20, 5, "z" (zero-rated: 0% but still a VAT-registered sale) or 0 (no VAT) */
function qcsVatSel(D) {
  return D.vz && !+D.vat ? "z" : +D.vat;
}
