/* ================= COST PLUS STATEMENTS: a signed statement of a cost-plus job's costs for a period, with every invoice copied in, made into the invoice ================= */
import { clAddr } from "../clients/stages-planner.js";
import { bossName } from "../core/company-names.js";
import { $, addDays, esc, gbp, hrs, iso, parse, stamp, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { getFileBlob, loadPdfJs, openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { loadJsPdf, sigPad } from "../safety/site-inductions.js";
import { jcData, jcJob, jcSave } from "./job-costs.js";
import { lhFinish, lhFrame } from "./letterhead-setup.js";
import { SD_VATC, sdR2, sdSaveRec } from "./sales-calc.js";
import { sdEdit } from "./sales-edit.js";
import { sdShareMail } from "./sales-email.js";
import { siteFull, siteLabel } from "../sites/job-details.js";
import { same } from "../sites/project-pages.js";
import { siteClient } from "../sites/summary.js";
export { cpsAll, cpsView };
/* James (Nov 2026): "Cost plus for invoicing that ties to a job and accounts … gets signed off and each one has the
   invoices attached (my scan or picture) and can be sent in that sheet". Laid out like his own Cost Plus Statement
   spreadsheet: 1. materials, plant hire and subcontractor invoices (zero-rated and standard-rated, ex VAT), 2. labour
   by person with the dates and hours, 3. the summary – cost, mark-up, net, VAT, total to date, less previously
   invoiced, amount due – 4. notes, variations and exclusions, 5. signed by him and the client. The costs are the
   job's own (sales/job-costs.js): receipts and bills booked to the site in Accounts, subbies' invoices, CIS bills,
   bank payments, tip runs, hours from the timesheets – each at the job's mark-ups. A new statement picks up what
   isn't on an invoice or an earlier statement, for the dates chosen. The PDF is on the letterhead with a copy of
   every invoice's scan or photo after it; 📤 Send shares it all. Once both have signed it's locked; 🧾 Make the
   invoice puts it in Accounts as a draft and ticks those costs off as invoiced.
   Owner-private: todos/cps-{id} (kind "cpstate": { site, no, from, to, notes, inv: [{ key, kind, date, desc,
   supplier, cost, pct, charge, zero, vc, asset }], lab: [{ who, name, from, to, hours, rate, cost, charge, keys }], labVc,
   labMode, coSig/clSig { name, sig (picture), at }, status "draft"|"signed"|"invoiced", invId, created }). */
const cpsAll = (site) =>
  (S.cpStates || []).filter((x) => same(x.site, site)).sort((a, b) => (+a.no || 0) - (+b.no || 0));
const cpsKeys = (site, but) => {
  const k = new Set();
  cpsAll(site).forEach((x) => {
    if (x.id === but) return;
    (x.inv || []).forEach((i) => k.add(i.key));
    (x.lab || []).forEach((l) => (l.keys || []).forEach((q) => k.add(q)));
  });
  return k;
};
async function cpsSave(x) {
  const rec = Object.assign({}, x, { kind: "cpstate", updated: Date.now() });
  const id = rec.id || "cps-" + newId();
  delete rec.id;
  if (!rec.created) rec.created = Date.now();
  await S.db.doc("todos/" + id).set(rec);
  const out = Object.assign({ id }, rec);
  S.cpStates = (S.cpStates || []).filter((q) => q.id !== id).concat([out]);
  return out;
}
const cpsLocked = (x) => !!(x.coSig && x.clSig) || x.status === "invoiced";
/* each line's VAT: the same rates as estimates and invoices (sales-calc.js SD_VATC) – a line made before there was a
   choice is 0% or 20% */
const cpsVcs = () => Object.keys(SD_VATC);
const cpsVc = (i) => (i.vc && SD_VATC[i.vc] ? i.vc : i.zero ? "Z0" : "S20");
const cpsLabVc = (x) => (x.labVc && SD_VATC[x.labVc] ? x.labVc : "S20");
const cpsVcName = (vc) =>
  vc === "Z0"
    ? "Zero-rated items"
    : vc === "S20"
      ? "Standard-rated items"
      : SD_VATC[vc].p + " items";
const cpsVcOpts = (cur) =>
  cpsVcs()
    .map((k) => `<option value="${k}"${k === cur ? " selected" : ""}>${esc(SD_VATC[k].l)}</option>`)
    .join("");
/* the summary, as on his spreadsheet: a row for each VAT rate used (always zero-rated and standard-rated, as on it),
   and labour; reverse-charge lines show the rate but no VAT – the customer accounts for it */
function cpsCalc(x) {
  const r2 = sdR2;
  const row = (label, its, vc, extra) => {
    const v = SD_VATC[vc] || SD_VATC.S20;
    const cost = r2(its.reduce((a, i) => a + (+i.cost || 0), 0));
    const net = r2(its.reduce((a, i) => a + (+i.charge || 0), 0));
    const vat = v.rc || v.nb ? 0 : r2((net * v.r) / 100);
    return Object.assign(
      {
        label,
        vc,
        rc: !!v.rc,
        cost,
        mark: r2(net - cost),
        net,
        vatR: v.r,
        vat,
        total: r2(net + vat),
      },
      extra || {},
    );
  };
  const used = new Set((x.inv || []).map(cpsVc));
  const rows = cpsVcs()
    .filter((k) => k === "Z0" || k === "S20" || used.has(k))
    .sort((p, q) => (p === "Z0" ? -1 : q === "Z0" ? 1 : p === "S20" ? -1 : q === "S20" ? 1 : 0))
    .map((k) =>
      row(
        cpsVcName(k),
        (x.inv || []).filter((i) => cpsVc(i) === k),
        k,
      ),
    );
  const lab = row(
    "Labour",
    (x.lab || []).map((l) => ({ cost: l.cost, charge: l.charge })),
    cpsLabVc(x),
  );
  rows.push(lab);
  const sum = (f) => r2(rows.reduce((a, q) => a + q[f], 0));
  const tot = {
    cost: sum("cost"),
    mark: sum("mark"),
    net: sum("net"),
    vat: sum("vat"),
    total: sum("total"),
  };
  /* earlier statements on the job, signed or invoiced */
  const prev = r2(
    cpsAll(x.site)
      .filter((q) => q.id !== x.id && (+q.no || 0) < (+x.no || 0) && cpsLocked(q))
      .reduce((a, q) => a + cpsCalc(q).due, 0),
  );
  return {
    rows,
    tot,
    prev,
    toDate: r2(prev + tot.total),
    due: tot.total,
    rc: rows.some((r) => r.rc && r.net),
  };
}
/* what a new statement holds: costs not invoiced and not on another statement, between the dates */
function cpsBuild(site, from, to, but) {
  const d = jcData(site);
  const taken = cpsKeys(site, but);
  const inRange = (i) => (!from || (i.date || "") >= from) && (!to || (i.date || "") <= to);
  const open = d.notInv.filter((i) => !taken.has(i.key) && inRange(i));
  const inv = open
    .filter((i) => i.kind !== "lab")
    .map((i) => ({
      key: i.key,
      kind: i.kind,
      date: i.date || "",
      desc: i.desc || "",
      supplier: i.supplier || "",
      cost: sdR2(+i.cost || 0),
      pct: +i.pct || 0,
      charge: sdR2(+i.charge || 0),
      zero: !!i.zero,
      vc: i.zero ? "Z0" : "S20",
      asset: i.asset || "",
    }));
  const by = {};
  open
    .filter((i) => i.kind === "lab")
    .forEach((i) => {
      const b = (by[i.who] = by[i.who] || {
        who: i.who,
        name: nameOf(i.who),
        from: i.date,
        to: i.date,
        hours: 0,
        cost: 0,
        charge: 0,
        rate: i.chargeRate || 0,
        keys: [],
      });
      b.hours += +i.hours || 0;
      b.cost += +i.cost || 0;
      b.charge += +i.charge || 0;
      if (i.date && i.date < b.from) b.from = i.date;
      if (i.date && i.date > b.to) b.to = i.date;
      b.keys.push(i.key);
    });
  const lab = Object.values(by).map((b) =>
    Object.assign(b, {
      hours: Math.round(b.hours * 100) / 100,
      cost: sdR2(b.cost),
      charge: sdR2(b.charge),
    }),
  );
  return {
    inv,
    lab,
    labMode: d.j.labMode,
    matPct: d.j.matPct,
    subPct: d.j.subPct,
    labPct: d.j.labPct,
  };
}
const cpsDay = (v) => (v ? parse(v).toLocaleDateString("en-GB") : "–");
const cpsName = (x) => "Cost plus statement " + (x.no || 1);
/* the job's statements */
function cpsView(site) {
  const L = cpsAll(site);
  const tag = (x) =>
    x.status === "invoiced"
      ? '<span class="tag ok">Invoiced</span>'
      : cpsLocked(x)
        ? '<span class="tag ok">Signed</span>'
        : x.coSig || x.clSig
          ? '<span class="tag warn">Waiting for a signature</span>'
          : '<span class="tag">Draft</span>';
  openViewer(`<h2 class="cps-h">📋 Cost plus statements</h2><div class="who">${esc(siteFull(site))}</div>
    <div class="who">Each statement lists the costs for a period – every invoice and receipt booked to this job in Accounts, and the hours from the timesheets – at the job's mark-ups, with a copy of each invoice in the PDF. You and the client sign it, then it becomes the invoice.</div>
    <div class="actions"><button type="button" class="btn primary" id="cps-new">＋ New statement</button></div>
    ${L.length ? `<div class="cps-list">${L.map((x) => `<button type="button" class="btn sjbig cps-row" data-id="${esc(x.id)}"><span><b>${esc(cpsName(x))}</b><span class="who">${esc(cpsDay(x.from))} to ${esc(cpsDay(x.to))} · ${(x.inv || []).length} invoice${(x.inv || []).length === 1 ? "" : "s"} · ${(x.lab || []).length} on labour</span></span><span class="cps-amt"><b>${gbp(cpsCalc(x).due)}</b>${tag(x)}</span></button>`).join("")}</div>` : `<div class="nothing">No statements yet for this job.</div>`}`);
  $("cps-new").onclick = () => cpsNew(site);
  document
    .querySelectorAll("#viewer-body .cps-row")
    .forEach((b) => (b.onclick = () => cpsOpen(S.cpStates.find((x) => x.id === b.dataset.id))));
}
function cpsNew(site) {
  const L = cpsAll(site);
  const last = L[L.length - 1];
  const open = jcData(site).notInv.filter((i) => !cpsKeys(site).has(i.key));
  const dates = open
    .map((i) => i.date)
    .filter(Boolean)
    .sort();
  let from = dates[0] || iso(new Date());
  if (last && last.to && last.to >= from) from = iso(addDays(parse(last.to), 1));
  openSheet(
    `<h3 id="sheettitle">📋 New cost plus statement</h3><div class="who">${esc(siteFull(site))}</div>
    <div class="who">${open.length ? `${open.length} cost${open.length === 1 ? " isn't" : "s aren't"} on an invoice or a statement yet.` : "Every cost on this job is already on an invoice or a statement."}</div>
    <div class="grid2"><label for="cps-from">Costs from<input id="cps-from" type="date" value="${esc(from)}"></label><label for="cps-to">Costs to<input id="cps-to" type="date" value="${esc(iso(new Date()))}"></label></div>
    ${formFoot(false, "Make the statement")}`,
    async () => {
      const f = $("cps-from").value,
        t = $("cps-to").value;
      if (f && t && f > t) return showErr("The start date is after the end date");
      const b = cpsBuild(site, f, t);
      if (!b.inv.length && !b.lab.length)
        return showErr("No costs in those dates that aren't already invoiced or on a statement");
      $("f-save").disabled = true;
      try {
        const x = await cpsSave(
          Object.assign(b, {
            site,
            no: (L.reduce((a, q) => Math.max(a, +q.no || 0), 0) || 0) + 1,
            from: f,
            to: t,
            notes: "",
            status: "draft",
          }),
        );
        closeForm();
        cpsOpen(x);
      } catch (e) {
        $("f-save").disabled = false;
        showErr("Couldn't save. Check your connection.");
      }
    },
    "cps-from",
  );
}
/* one statement: what's on it, the signatures and what to do with it */
function cpsOpen(x) {
  if (!x) return;
  const lock = cpsLocked(x);
  const c = cpsCalc(x);
  const cl = siteClient(x.site);
  const invRows =
    (x.inv || [])
      .map(
        (i) =>
          `<tr><td>${esc(cpsDay(i.date))}</td><td>${esc(i.desc)}${i.asset ? ` <button type="button" class="pillbtn cps-see" data-a="${esc(i.asset)}">📎 See it</button>` : ` <span class="tag warn">No copy</span>`}</td><td>${lock ? esc(SD_VATC[cpsVc(i)].p) : `<select class="cps-vc" data-k="${esc(i.key)}" aria-label="VAT on ${esc(i.desc)}">${cpsVcOpts(cpsVc(i))}</select>`}</td><td class="num">${gbp(i.cost)}</td><td class="num">${i.pct}%</td><td class="num">${gbp(i.charge)}</td></tr>`,
      )
      .join("") || `<tr><td colspan="6" class="who">None.</td></tr>`;
  const sig = (k, label) => {
    const s = x[k];
    return s
      ? `<div class="cps-sig"><img src="${esc(s.sig)}" alt="Signature of ${esc(s.name)}"><div><b>${esc(s.name)}</b><span class="who">${esc(label)} · signed ${esc(stamp(s.at))}</span></div></div>`
      : lock
        ? ""
        : `<button type="button" class="btn${k === "clSig" ? " primary" : ""} cps-sign" data-k="${k}">✍️ ${esc(label)} signs</button>`;
  };
  openViewer(`<div class="cps-page"><div class="actions"><button type="button" class="btn" id="cps-back">‹ All statements</button></div>
    <h2 class="cps-h">📋 ${esc(cpsName(x))}</h2><div class="who">${esc(siteFull(x.site))}${cl ? " · " + esc(cl.name) : ""} · costs ${esc(cpsDay(x.from))} to ${esc(cpsDay(x.to))}</div>
    ${x.sentAt ? `<div class="who">📤 Emailed ${esc(stamp(x.sentAt))}${x.sentTo ? " to " + esc(x.sentTo) : ""}</div>` : ""}${lock ? `<div class="notice">🔒 Signed by both of you, so it's locked.${x.status === "invoiced" ? " It's been made into an invoice." : ""}</div>` : ""}
    <section class="card"><div class="cardbody"><b>1. Materials, plant hire &amp; subcontractor invoices</b>
      <div class="tablewrap"><table class="cps-tbl"><thead><tr><th>Date</th><th>Invoice</th><th>VAT</th><th class="num">£ ex VAT</th><th class="num">Mark-up</th><th class="num">Charge</th></tr></thead><tbody>${invRows}</tbody></table></div></div></section>
    <section class="card"><div class="cardbody"><div class="checkhead"><b>2. Labour</b>${lock ? `<span class="who">VAT: ${esc(SD_VATC[cpsLabVc(x)].p)}</span>` : `<label class="inl cps-labvc">VAT on labour <select id="cps-labvc">${cpsVcOpts(cpsLabVc(x))}</select></label>`}</div><div class="tablewrap"><table class="cps-tbl"><thead><tr><th>Name</th><th>From</th><th>To</th><th class="num">Hours</th><th class="num">£/h</th><th class="num">Amount</th></tr></thead><tbody>${
      (x.lab || [])
        .map(
          (l) =>
            `<tr><td>${esc(l.name)}</td><td>${esc(cpsDay(l.from))}</td><td>${esc(cpsDay(l.to))}</td><td class="num">${hrs(l.hours)}</td><td class="num">${x.labMode === "rates" ? gbp(l.rate) : "+" + esc(x.labPct) + "%"}</td><td class="num">${gbp(l.charge)}</td></tr>`,
        )
        .join("") || `<tr><td colspan="6" class="who">No hours in these dates.</td></tr>`
    }</tbody></table></div></div></section>
    <section class="card"><div class="cardbody"><b>3. Summary</b><div class="tablewrap"><table class="cps-tbl"><thead><tr><th></th><th class="num">Cost</th><th class="num">Mark-up</th><th class="num">Net</th><th class="num">VAT</th><th class="num">Total</th></tr></thead><tbody>${c.rows.map((r) => `<tr><td>${esc(r.label)}</td><td class="num">${gbp(r.cost)}</td><td class="num">${gbp(r.mark)}</td><td class="num">${gbp(r.net)}</td><td class="num">${r.rc ? "Reverse charge " + r.vatR + "%" : r.vatR + "%"} ${gbp(r.vat)}</td><td class="num">${gbp(r.total)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><th>This statement</th><th class="num">${gbp(c.tot.cost)}</th><th class="num">${gbp(c.tot.mark)}</th><th class="num">${gbp(c.tot.net)}</th><th class="num">${gbp(c.tot.vat)}</th><th class="num">${gbp(c.tot.total)}</th></tr></tfoot></table></div>
      <div class="drow"><span>Total to date (inc VAT)</span><span>${gbp(c.toDate)}</span></div><div class="drow"><span>Less previously invoiced (inc VAT)</span><span>${gbp(c.prev)}</span></div><div class="drow cps-due"><span>Amount due this statement</span><span>${gbp(c.due)}</span></div>${c.rc ? `<div class="who">Reverse charge: the customer must account to HMRC for the VAT on the reverse-charge lines.</div>` : ""}</div></section>
    <section class="card"><div class="cardbody"><b>4. Notes, variations &amp; exclusions</b>${lock ? `<div class="talkbody">${esc(x.notes || "None.")}</div>` : `<textarea id="cps-notes" rows="3" maxlength="2000" aria-label="Notes, variations and exclusions">${esc(x.notes || "")}</textarea>`}</div></section>
    <section class="card"><div class="cardbody"><b>5. Sign-off</b><div class="who">By signing, both agree the costs above for the period shown are correct and accepted for payment, in line with ${esc(coData().name)}'s terms and conditions.</div>
      <div class="cps-sigs">${sig("coSig", "For " + coData().name)}${sig("clSig", "The client")}</div></div></section>
    <div class="actions"><button type="button" class="btn primary" id="cps-send">📤 Send</button><button type="button" class="btn" id="cps-pdf">📄 PDF</button>${lock && x.status !== "invoiced" ? `<button type="button" class="btn primary" id="cps-inv">🧾 Make the invoice</button>` : ""}${!lock ? `<button type="button" class="btn" id="cps-redo">↻ Pick up new costs</button><button type="button" class="linkdanger" id="cps-del">Delete</button>` : ""}</div></div>`);
  $("cps-back").onclick = () => cpsView(x.site);
  $("cps-pdf").onclick = () => cpsPdfSave(x);
  $("cps-send").onclick = () => cpsSend(x);
  if ($("cps-inv")) $("cps-inv").onclick = () => cpsInvoice(x);
  document.querySelectorAll("#viewer-body .cps-see").forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          const bl = await getFileBlob(b.dataset.a);
          openFile(b.dataset.a, "invoice", bl.type);
        } catch (e) {
          toast("Couldn't open it. Check your connection.");
        }
      }),
  );
  const keep = async (ch) => {
    const n = $("cps-notes");
    const nx = await cpsSave(Object.assign({}, x, n ? { notes: n.value } : {}, ch || {}));
    return nx;
  };
  if ($("cps-notes"))
    $("cps-notes").onchange = () => keep().catch(() => toast("Couldn't save the notes"));
  document.querySelectorAll("#viewer-body .cps-vc").forEach(
    (sel) =>
      (sel.onchange = async () => {
        const inv = (x.inv || []).map((i) =>
          i.key === sel.dataset.k
            ? Object.assign({}, i, { vc: sel.value, zero: !SD_VATC[sel.value].r })
            : i,
        );
        try {
          cpsOpen(await keep({ inv }));
        } catch (e) {
          toast("Couldn't save. Check your connection.");
        }
      }),
  );
  if ($("cps-labvc"))
    $("cps-labvc").onchange = async () => {
      try {
        cpsOpen(await keep({ labVc: $("cps-labvc").value }));
      } catch (e) {
        toast("Couldn't save. Check your connection.");
      }
    };
  document
    .querySelectorAll("#viewer-body .cps-sign")
    .forEach((b) => (b.onclick = () => cpsSign(x, b.dataset.k)));
  if ($("cps-redo"))
    $("cps-redo").onclick = async () => {
      const b = cpsBuild(x.site, x.from, x.to, x.id);
      const was = {};
      (x.inv || []).forEach((i) => (was[i.key] = cpsVc(i)));
      b.inv.forEach(
        (i) => was[i.key] && Object.assign(i, { vc: was[i.key], zero: !SD_VATC[was[i.key]].r }),
      );
      try {
        cpsOpen(await keep(Object.assign(b, { coSig: null, clSig: null })));
        toast("Costs brought up to date – sign it again");
      } catch (e) {
        toast("Couldn't save. Check your connection.");
      }
    };
  if ($("cps-del"))
    $("cps-del").onclick = async () => {
      const b = $("cps-del");
      if (b.dataset.sure !== "1") {
        b.dataset.sure = "1";
        b.textContent = "Tap again to delete (it goes to Deleted items)";
        return;
      }
      try {
        await S.db.doc("todos/" + x.id).delete();
        S.cpStates = (S.cpStates || []).filter((q) => q.id !== x.id);
        cpsView(x.site);
      } catch (e) {
        toast("Couldn't delete it. Check your connection.");
      }
    };
}
/* sign on the device: James for the firm, the client on his iPad */
function cpsSign(x, k) {
  const cl = siteClient(x.site);
  const who = k === "coSig" ? coData().owner || bossName() : cl ? cl.name : "";
  const d = document.createElement("div");
  d.className = "dimask";
  d.style.zIndex = "130";
  d.innerHTML = `<div class="dimbox" style="width:min(560px,100%)"><b>✍️ ${esc(cpsName(x))} – ${gbp(cpsCalc(x).due)}</b><div class="who">${k === "clSig" ? "Hand the device to the client to check and sign." : "Sign for " + esc(coData().name) + "."}</div>
    <label class="inl"><input type="checkbox" class="cps-ok"> The costs shown for ${esc(cpsDay(x.from))} to ${esc(cpsDay(x.to))} are correct and accepted for payment</label>
    <label>Full name<input class="cps-nm" maxlength="80" value="${esc(who)}"></label>
    <div><div class="checkhead"><span class="flabel" style="margin:0">Sign with your finger</span><button type="button" class="pillbtn cps-clr">Clear</button></div><canvas class="sigpad cps-pad" aria-label="Signature box"></canvas></div>
    <div class="dimbtns"><button type="button" class="btn cps-x">Cancel</button><button type="button" class="btn primary cps-go">✍ Sign</button></div></div>`;
  document.body.appendChild(d);
  const pad = sigPad(d.querySelector(".cps-pad"));
  d.querySelector(".cps-clr").onclick = () => pad.clear();
  d.querySelector(".cps-x").onclick = () => d.remove();
  d.querySelector(".cps-go").onclick = async () => {
    const nm = d.querySelector(".cps-nm").value.trim();
    if (!d.querySelector(".cps-ok").checked) return toast("Tick the box to agree");
    if (!nm) return toast("Add the name");
    if (!pad.drawn) return toast("Please sign in the box");
    d.querySelector(".cps-go").disabled = true;
    const n = $("cps-notes");
    const nx = Object.assign({}, x, n ? { notes: n.value } : {}, {
      [k]: { name: nm, sig: d.querySelector(".cps-pad").toDataURL("image/png"), at: Date.now() },
    });
    if (nx.coSig && nx.clSig && nx.status === "draft") nx.status = "signed";
    try {
      const saved = await cpsSave(nx);
      d.remove();
      toast(cpsLocked(saved) ? "Signed by both – it's locked now" : "Signed");
      cpsOpen(saved);
    } catch (e) {
      d.querySelector(".cps-go").disabled = false;
      toast("Couldn't save. Check your connection.");
    }
  };
}
const cpsClean = (t) =>
  String(t || "")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x09\x0A\x0D\x20-\x7E£·•°×]/g, "");
/* a picture of each invoice, for the pages after the statement */
async function cpsCopies(x) {
  const out = [];
  const seen = new Set();
  for (const i of x.inv || []) {
    if (!i.asset || seen.has(i.asset)) continue;
    seen.add(i.asset);
    try {
      const b = await getFileBlob(i.asset);
      const label = cpsClean([cpsDay(i.date), i.desc].join(" - "));
      if (/pdf/.test(b.type)) {
        await loadPdfJs();
        const pdf = await window.pdfjsLib.getDocument({
          data: new Uint8Array(await b.arrayBuffer()),
        }).promise;
        for (let p = 1; p <= Math.min(pdf.numPages, 6); p++) {
          const pg = await pdf.getPage(p);
          const v0 = pg.getViewport({ scale: 1 });
          const vp = pg.getViewport({ scale: 1400 / Math.max(v0.width, v0.height) });
          const cv = document.createElement("canvas");
          cv.width = Math.round(vp.width);
          cv.height = Math.round(vp.height);
          const g = cv.getContext("2d");
          g.fillStyle = "#fff";
          g.fillRect(0, 0, cv.width, cv.height);
          await pg.render({ canvasContext: g, viewport: vp }).promise;
          out.push({ u: cv.toDataURL("image/jpeg", 0.8), w: cv.width, h: cv.height, label });
        }
      } else if (/^image\//.test(b.type)) {
        const u = await new Promise((res) => {
          const im = new Image();
          im.onload = () => {
            const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
            const cv = document.createElement("canvas");
            cv.width = Math.round(im.naturalWidth * k);
            cv.height = Math.round(im.naturalHeight * k);
            const g = cv.getContext("2d");
            g.fillStyle = "#fff";
            g.fillRect(0, 0, cv.width, cv.height);
            g.drawImage(im, 0, 0, cv.width, cv.height);
            URL.revokeObjectURL(im.src);
            res({ u: cv.toDataURL("image/jpeg", 0.8), w: cv.width, h: cv.height });
          };
          im.onerror = () => res(null);
          im.src = URL.createObjectURL(b);
        });
        if (u) out.push(Object.assign(u, { label }));
      }
    } catch (e) {}
  }
  return out;
}
async function cpsPdfBlob(x) {
  await loadJsPdf();
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  const LH = await lhFrame();
  const W = 210,
    M = 14,
    co = coData(),
    cl = siteClient(x.site),
    c = cpsCalc(x),
    bottom = (LH.bot || 282) - 8;
  const top2 = LH.top || 18;
  let y = top2;
  if (!LH.pics) {
    doc.setFillColor(...BRGB());
    doc.rect(0, 0, W, 6, "F");
    await pdfLogo(doc, W - M, 10, 50, 22);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(cpsClean(co.name.toUpperCase()), M, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    [co.address, co.phone || co.mobile, co.email, co.website]
      .filter(Boolean)
      .forEach((t, i) => doc.text(cpsClean(t), M, y + 4.5 + i * 4));
    y += 24;
  }
  const need = (h) => {
    if (y + h > bottom) {
      doc.addPage();
      y = top2;
    }
  };
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Cost Plus Statement " + (x.no || 1), M, y);
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "normal");
  doc.text("Invoices & labour to date", M, y + 5.5);
  y += 12;
  const pairs = [
    ["Client", cl ? cl.name : ""],
    ["Date issued", cpsDay(iso(new Date()))],
    ["Site address", (cl && clAddr(cl)) || x.site],
    ["Costs period from", cpsDay(x.from)],
    ["Job", siteLabel(x.site)],
    ["Costs period to", cpsDay(x.to)],
    ["Statement no", String(x.no || 1)],
    [
      "Mark-up",
      x.matPct === x.subPct ? x.matPct + "%" : `materials ${x.matPct}%, subbies ${x.subPct}%`,
    ],
  ];
  doc.setFontSize(9.5);
  for (let i = 0; i < pairs.length; i += 2) {
    [pairs[i], pairs[i + 1]].forEach((p, j) => {
      if (!p) return;
      const xx = M + j * 92;
      doc.setFont("helvetica", "bold");
      doc.text(p[0] + ":", xx, y);
      doc.setFont("helvetica", "normal");
      doc.text(doc.splitTextToSize(cpsClean(p[1]), 52)[0] || "", xx + 34, y);
    });
    y += 5;
  }
  y += 2;
  doc.setFontSize(8.5);
  doc.setTextColor(90);
  doc.text(
    "All costs are shown excluding VAT. Mark-up is added to the cost, then VAT at the rate shown.",
    M,
    y,
  );
  doc.setTextColor(0);
  y += 6;
  const head = (t) => {
    need(14);
    doc.setFillColor(...BRGB());
    doc.rect(M, y - 4.2, W - 2 * M, 6.2, "F");
    doc.setTextColor(255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(t, M + 2, y);
    doc.setTextColor(0);
    y += 6;
  };
  /* a simple table: columns [label, width, right-aligned] */
  const table = (cols, rows, foot) => {
    const line = (cells, bold, shade) => {
      const wrapped = cells.map((v, i) => doc.splitTextToSize(cpsClean(v), cols[i][1] - 2));
      const h = Math.max(...wrapped.map((w) => w.length)) * 4 + 1.6;
      need(h + 2);
      if (shade) {
        doc.setFillColor(242, 240, 237);
        doc.rect(M, y - 3.4, W - 2 * M, h, "F");
      }
      doc.setFont("helvetica", bold ? "bold" : "normal");
      let xx = M;
      wrapped.forEach((w, i) => {
        const [, cw, right] = cols[i];
        doc.text(w, right ? xx + cw - 1 : xx + 1, y, right ? { align: "right" } : {});
        xx += cw;
      });
      y += h;
      doc.setDrawColor(225);
      doc.line(M, y - 3.2, W - M, y - 3.2);
    };
    doc.setFontSize(8.5);
    line(
      cols.map((q) => q[0]),
      true,
      true,
    );
    rows.forEach((r) => line(r, false, false));
    if (foot) line(foot, true, true);
    y += 3;
  };
  const money = (v) =>
    "£" + (+v || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  head("1. MATERIALS, PLANT HIRE & SUBCONTRACTOR INVOICES");
  const inv = (x.inv || []).slice().sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  /* only 0% and 20%: his spreadsheet's two columns; any other rate: a VAT column with each line's rate */
  const two = inv.every((i) => ["Z0", "S20"].includes(cpsVc(i)));
  if (two)
    table(
      [
        ["No.", 10],
        ["Invoice date", 22],
        ["Supplier / invoice", 76],
        ["Zero-rated (£ ex VAT)", 37, true],
        ["Standard-rated (£ ex VAT)", 37, true],
      ],
      inv.map((i, n) => [
        String(n + 1),
        cpsDay(i.date),
        i.desc,
        cpsVc(i) === "Z0" ? money(i.cost) : "",
        cpsVc(i) === "Z0" ? "" : money(i.cost),
      ]),
      [
        "",
        "",
        "Total invoices",
        money(inv.filter((i) => cpsVc(i) === "Z0").reduce((a, i) => a + i.cost, 0)),
        money(inv.filter((i) => cpsVc(i) !== "Z0").reduce((a, i) => a + i.cost, 0)),
      ],
    );
  else
    table(
      [
        ["No.", 10],
        ["Invoice date", 22],
        ["Supplier / invoice", 82],
        ["VAT", 32],
        ["£ ex VAT", 36, true],
      ],
      inv.map((i, n) => [
        String(n + 1),
        cpsDay(i.date),
        i.desc,
        SD_VATC[cpsVc(i)].p,
        money(i.cost),
      ]),
      ["", "", "Total invoices", "", money(inv.reduce((a, i) => a + i.cost, 0))],
    );
  head("2. LABOUR");
  table(
    [
      ["No.", 10],
      ["Name", 42],
      ["Date from", 24],
      ["Date to", 24],
      ["Hours", 18, true],
      [x.labMode === "rates" ? "Rate (£/hr)" : "Cost", 32, true],
      ["Amount (£)", 32, true],
    ],
    (x.lab || []).map((l, n) => [
      String(n + 1),
      l.name,
      cpsDay(l.from),
      cpsDay(l.to),
      hrs(l.hours),
      x.labMode === "rates" ? money(l.rate) : money(l.cost),
      money(l.charge),
    ]),
    [
      "",
      "Total labour",
      "",
      "",
      hrs((x.lab || []).reduce((a, l) => a + l.hours, 0)),
      "",
      money((x.lab || []).reduce((a, l) => a + l.charge, 0)),
    ],
  );
  head("3. SUMMARY");
  table(
    [
      ["Cost type", 46],
      ["Cost (£ ex VAT)", 28, true],
      ["Mark-up (£)", 24, true],
      ["Net total (£)", 26, true],
      ["VAT rate", 16, true],
      ["VAT (£)", 20, true],
      ["Total (£ inc VAT)", 22, true],
    ],
    c.rows.map((r) => [
      r.label,
      money(r.cost),
      money(r.mark),
      money(r.net),
      (r.rc ? "RC " : "") + r.vatR + "%",
      money(r.vat),
      money(r.total),
    ]),
    [
      "Total this statement",
      money(c.tot.cost),
      money(c.tot.mark),
      money(c.tot.net),
      "",
      money(c.tot.vat),
      money(c.tot.total),
    ],
  );
  if (c.rc) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.text(
      "Reverse charge: the customer must account to HMRC for the VAT on the reverse-charge lines.",
      M,
      y,
    );
    y += 6;
  }
  need(22);
  doc.setFontSize(10);
  [
    ["Total to date (inc VAT):", money(c.toDate), false],
    ["Less previously invoiced (inc VAT):", money(c.prev), false],
    ["AMOUNT DUE THIS STATEMENT:", money(c.due), true],
  ].forEach(([a, b, big]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(big ? 12 : 10);
    doc.text(a, W - M - 40, y, { align: "right" });
    doc.text(b, W - M, y, { align: "right" });
    y += big ? 7 : 5.5;
  });
  y += 2;
  head("4. NOTES / VARIATIONS / EXCLUSIONS");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.splitTextToSize(cpsClean(x.notes || "None."), W - 2 * M).forEach((l) => {
    need(5);
    doc.text(l, M, y);
    y += 4.6;
  });
  y += 3;
  /* the sign-off stays together on one page */
  need(58);
  head("5. SIGN-OFF / AGREEMENT OF COSTS");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc
    .splitTextToSize(
      cpsClean(
        `By signing below, both parties agree the costs shown above for the period stated are correct and accepted for payment, in line with ${co.name} terms and conditions.`,
      ),
      W - 2 * M,
    )
    .forEach((l) => {
      need(5);
      doc.text(l, M, y);
      y += 4.4;
    });
  y += 3;
  [
    ["coSig", "For " + co.name],
    ["clSig", "Client"],
  ].forEach(([k, l], i) => {
    const xx = M + i * 92,
      s = x[k];
    doc.setFont("helvetica", "bold");
    doc.text(cpsClean(l), xx, y);
    doc.setFont("helvetica", "normal");
    doc.text("Name: " + cpsClean(s ? s.name : ""), xx, y + 6);
    doc.text("Signature:", xx, y + 13);
    if (s && s.sig)
      try {
        doc.addImage(s.sig, "PNG", xx + 18, y + 7, 50, 16);
      } catch (e) {}
    doc.setDrawColor(150);
    doc.line(xx + 18, y + 23, xx + 82, y + 23);
    doc.text("Date: " + (s ? new Date(s.at).toLocaleDateString("en-GB") : ""), xx, y + 29);
  });
  y += 34;
  /* a copy of every invoice, one to a page */
  const copies = await cpsCopies(x);
  copies.forEach((p) => {
    doc.addPage();
    let yy = top2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Invoice copy: " + p.label.slice(0, 90), M, yy);
    yy += 4;
    const maxW = W - 2 * M,
      maxH = bottom - yy;
    const k = Math.min(maxW / p.w, maxH / p.h);
    doc.addImage(p.u, "JPEG", M + (maxW - p.w * k) / 2, yy, p.w * k, p.h * k);
  });
  lhFinish(doc, LH);
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(120);
    doc.text(
      `${cpsClean(cpsName(x))} - page ${i} of ${n}`,
      W - M,
      LH.pics && LH.pics.bot && i === 1 ? LH.bot + 3 : 290,
      {
        align: "right",
      },
    );
    doc.setTextColor(0);
  }
  const name =
    cpsClean(`${cpsName(x)} - ${siteLabel(x.site)}`).replace(/[\\/:*?"<>|]/g, "") + ".pdf";
  return { blob: doc.output("blob"), name, copies: copies.length };
}
async function cpsPdfSave(x) {
  toast("Making the PDF…");
  let p;
  try {
    p = await cpsPdfBlob(x);
  } catch (e) {
    toast("Couldn't make the PDF. Check your connection.");
    return;
  }
  if (!S.dl) {
    toast("Downloads only work when the app is open in claude.ai or on the website");
    return;
  }
  try {
    await S.dl.save({ filename: p.name, data: p.blob });
  } catch (e) {}
}
/* email it: the client's address, subject and message to check first, then the share sheet with the PDF (and,
   if ticked, each invoice as its own file) – or, on a computer, the files saved and an email started. Noted on the
   statement when it's sent. */
function cpsSend(x) {
  const cl = siteClient(x.site);
  const c = cpsCalc(x);
  const subject = `${cpsName(x)} – ${siteLabel(x.site)}`;
  const body = `Dear ${cl && cl.name ? cl.name : "Sir or Madam"},\n\nPlease find attached ${cpsName(x).toLowerCase()} for ${siteLabel(x.site)}, covering the costs from ${cpsDay(x.from)} to ${cpsDay(x.to)}, with a copy of each invoice. The amount due is ${gbp(c.due)} including VAT.\n\nKind regards,\n${coData().owner || bossName()}\n${coData().name}`;
  const nInv = new Set((x.inv || []).filter((i) => i.asset).map((i) => i.asset)).size;
  openSheet(
    `<h3 id="sheettitle">📤 Email ${esc(cpsName(x).toLowerCase())}</h3>
    ${x.sentAt ? `<div class="who">Last sent ${esc(stamp(x.sentAt))}${x.sentTo ? " to " + esc(x.sentTo) : ""}.</div>` : ""}
    <label for="cpm-to">To<input id="cpm-to" type="email" inputmode="email" value="${esc((cl && cl.email) || "")}" placeholder="client@example.com"></label>
    <label for="cpm-sub">Subject<input id="cpm-sub" maxlength="160" value="${esc(subject)}"></label>
    <label for="cpm-body">Message<textarea id="cpm-body" rows="8">${esc(body)}</textarea></label>
    ${nInv ? `<label class="inl"><input type="checkbox" id="cpm-sep"> Also attach each invoice as its own file (${nInv})</label>` : ""}
    <div class="who">The statement PDF always has a copy of each invoice in it.</div>
    ${formFoot(false, "📤 Email it")}`,
    async () => {
      $("f-save").disabled = true;
      toast("Making the PDF…");
      let p;
      try {
        p = await cpsPdfBlob(x);
      } catch (e) {
        $("f-save").disabled = false;
        return showErr("Couldn't make the PDF. Check your connection.");
      }
      const more = [];
      if ($("cpm-sep") && $("cpm-sep").checked) {
        const seen = new Set();
        for (const i of x.inv || []) {
          if (!i.asset || seen.has(i.asset)) continue;
          seen.add(i.asset);
          try {
            const b = await getFileBlob(i.asset);
            const ext = /pdf/.test(b.type) ? "pdf" : /png/.test(b.type) ? "png" : "jpg";
            more.push({
              blob: b,
              filename:
                cpsClean(`${cpsDay(i.date)} ${i.supplier || i.desc}`)
                  .replace(/[\/:*?"<>|]/g, "-")
                  .slice(0, 60) +
                "." +
                ext,
            });
          } catch (e) {}
        }
      }
      const to = $("cpm-to").value.trim();
      const how = await sdShareMail({
        blob: p.blob,
        filename: p.name,
        to,
        subject: $("cpm-sub").value,
        body: $("cpm-body").value,
        more,
      });
      if (!how) {
        $("f-save").disabled = false;
        return;
      }
      closeForm();
      try {
        cpsOpen(await cpsSave(Object.assign({}, x, { sentAt: Date.now(), sentTo: to })));
      } catch (e) {}
    },
    "cpm-to",
  );
}
/* the signed statement → a draft invoice in Accounts, and its costs ticked off as invoiced on the job */
async function cpsInvoice(x) {
  const cl = siteClient(x.site);
  const c = cpsCalc(x);
  const lines = [];
  (x.lab || []).forEach((l) =>
    lines.push({
      d:
        `Labour – ${l.name}: ${hrs(l.hours)} h (${cpsDay(l.from)} to ${cpsDay(l.to)})` +
        (x.labMode === "rates" ? ` @ ${gbp(l.rate)}/h` : ""),
      a: sdR2(l.charge),
      vc: cpsLabVc(x),
      k: "lab",
    }),
  );
  c.rows
    .filter((r) => r.label !== "Labour")
    .forEach((r) => {
      if (!r.net) return;
      lines.push({
        d: `Materials, plant hire & subcontractors (${SD_VATC[r.vc].p}): cost ${gbp(r.cost)} + mark-up ${gbp(r.mark)} – see ${cpsName(x).toLowerCase()}`,
        a: r.net,
        vc: r.vc,
        k: "mat",
      });
    });
  try {
    const inv = await sdSaveRec({
      type: "invoice",
      ik: "oneoff",
      date: iso(new Date()),
      clientId: cl ? cl.id : "",
      client: cl ? cl.name : "",
      email: cl ? cl.email || "" : "",
      address: cl ? clAddr(cl) : "",
      title: `${cpsName(x)} – ${siteLabel(x.site)} (${cpsDay(x.from)} to ${cpsDay(x.to)})`,
      site: x.site,
      lines,
      status: "draft",
    });
    const j = jcJob(x.site);
    const invoiced = Object.assign({}, j.invoiced);
    (x.inv || []).forEach((i) => (invoiced[i.key] = inv.id));
    (x.lab || []).forEach((l) => (l.keys || []).forEach((k) => (invoiced[k] = inv.id)));
    await jcSave(Object.assign({}, j, { invoiced }));
    await cpsSave(Object.assign({}, x, { status: "invoiced", invId: inv.id }));
    closeViewer();
    toast("Draft invoice made – check it and send it");
    S.otab = "sales";
    render();
    sdEdit(inv);
  } catch (e) {
    toast("Couldn't make the invoice. Check your connection.");
  }
}
