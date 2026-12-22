/* ================= INVOICES ================= */
import { bossFirst } from "../core/company-names.js";
import { pickField, pickVal } from "../core/fields.js";
import { $, addDays, esc, gbp, iso, monday, shortDay, stamp, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, setEditing, setFormType, showErr } from "../core/sheet.js";
import { S, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { blobUrl, isImg, uploadErr } from "../files/files.js";
import { openFile } from "../files/in-app-files.js";
import { newId, submitJob } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { cmpEdit, cmpFirms, cmpPeople, cmpPerson } from "../people/companies.js";
import { myDetails, openDetails } from "../people/personal-details.js";
import { isInv } from "./materials-receipts.js";
import { tiuOpen, tiuPath } from "./trade-invoice-upload.js";
import { shrinkImage } from "../safety/training.js";
import { cisEditSub, cisIs, cisPayAfter, cisRateOf, cisSub } from "../sales/cis-returns.js";
import { sdR2 } from "../sales/sales-calc.js";
import { siteLabel } from "../sites/job-details.js";
export {
  empInvoices,
  invCard,
  invCisBreak,
  invDetail,
  invRcVat,
  invVatNo,
  openInvoice,
  wireInvoices,
};
const INV_ST = {
  sent: ["Sent", "day"],
  received: ["Received", ""],
  approved: ["Approved", "warn"],
  query: ["Query", "bad"],
  paid: ["Paid", "ok"],
};
const INV_FLOW = [
  ["sent", "Sent", "Sent by the trade"],
  ["received", "Received", "You've got it"],
  ["approved", "Approved", "Checked and OK to pay"],
  ["paid", "Paid", "Money sent"],
];
/* on James's side, a CIS subbie's invoice says what to pay and what to keep for HMRC, worked out from their CIS rate
   (the labour – the invoice less its materials and VAT), and the reverse charge VAT when they're VAT registered – it
   goes on the VAT return by itself (sales/vat-return.js) (James, Dec 2026: "CIS deductions are applied to
   subcontractor invoices automatically, and the domestic VAT reverse charge too") */
/* James (Dec 2026): "if a trade sends me an invoice and they are cis registered have it under deductions so i know how
   much to pay them" – an invoice counts as CIS when the trade sent it as CIS or James has them as a CIS subbie
   (sales/cis-returns.js cisSubList), and the invoice's page has 🏛️ Deductions: the total, less VAT and materials, the
   labour, the CIS taken off at their rate, and what to pay them. */
const invIsCis = (v, who) => !!v && +v.amount > 0 && (!!v.cis || cisIs(who));
function invCisBreak(v, who) {
  if (!invIsCis(v, who)) return null;
  const amt = +v.amount || 0,
    vat = +v.vat || 0,
    mat = +v.mat || 0;
  const pay = cisPayAfter(who, amt, vat, mat);
  return {
    amt,
    vat,
    mat,
    lab: sdR2(Math.max(0, amt - vat - mat)),
    rate: cisRateOf(who),
    ded: sdR2(amt - pay),
    pay,
  };
}
function invDedHtml(v, who) {
  const b = invCisBreak(v, who);
  if (!b) return "";
  const r = (l, x, cls) =>
    `<div class="drow ${cls || ""}"><span>${esc(l)}</span><span>${x}</span></div>`;
  return `<div class="flabel">🏛️ Deductions</div><div class="details inv-ded">
    ${r("Invoice total", gbp(b.amt))}${b.vat ? r("Less VAT", "−" + gbp(b.vat)) : ""}${r("Less materials", b.mat ? "−" + gbp(b.mat) : "£0.00" + (v.cis ? "" : " <span class='who'>(not given – ask them)</span>"))}
    ${r("Labour", gbp(b.lab))}${r("CIS deduction at " + b.rate + "%", b.ded > 0 ? "−" + gbp(b.ded) : gbp(0))}
    ${r("Pay them", "<b>" + gbp(b.pay) + "</b>", "inv-pay")}${b.ded > 0 ? r("Keep for HMRC", gbp(b.ded)) : ""}</div>
    ${b.rate === "30" ? `<div class="notice warn">They're at 30% – not verified with HMRC yet. Verify them in 🏛️ CIS returns to take 20% instead.</div>` : ""}`;
}
function invCisLine(v, who) {
  if (!invIsCis(v, who)) return "";
  const pay = cisPayAfter(who, v.amount, v.vat, v.mat);
  const ded = sdR2((+v.amount || 0) - pay);
  const rc = invVatNo(who) && !(+v.vat > 0) ? invRcVat(v) : 0;
  return `<div class="sub inv-cis">🏛️ CIS: pay <b>${gbp(pay)}</b>${ded > 0 ? `, keep ${gbp(ded)} for HMRC (${esc(cisRateOf(who))}% of ${gbp(sdR2((+v.amount || 0) - (+v.vat || 0) - (+v.mat || 0)))} labour)` : " – no CIS to take off"}${rc ? ` · reverse charge VAT ${gbp(rc)} goes on your VAT return (in and back out)` : ""}</div>`;
}
/* the reverse charge VAT on a VAT-registered CIS subbie's invoice: 20% of what they charged (they don't add VAT) */
/* their VAT number, on the app or not */
const invVatNo = (who) =>
  S.team && S.team[who] ? (S.team[who].details || {}).vatNo || "" : cisSub(who).vatNo || "";
const invRcVat = (v) => sdR2(((+v.amount || 0) - (+v.vat || 0)) * 0.2);
function invCard(v, owner, who) {
  const st = INV_ST[v.status || "sent"] || INV_ST.sent;
  return `<div class="entry inv" data-i="${esc(v.id)}" data-w="${esc(who || "")}"><div class="main">
    <div class="job"><span class="tag ${st[1]}">${st[0]}</span>Invoice ${esc(v.number || "")}${owner ? ` ${invWhoBtn(who)}` : ""}</div>
    <div class="sub">${v.byOwner ? "Uploaded" + (owner ? " by you" : " by " + esc(bossFirst())) : "Sent"} ${stamp(v.sentAt)}${v.deliveredAt && v.deliveredAt - v.sentAt > 600000 ? ` (arrived ${stamp(v.deliveredAt)}, no signal when sent)` : ""}${v.invDate ? ` · dated ${shortDay(v.invDate)}` : ""}${v.from && v.to ? ` · work ${shortDay(v.from)} – ${shortDay(v.to)}` : ""}${v.site ? ` · ${esc(siteLabel(v.site))}` : ""}</div>
    ${v.status === "paid" && v.paidAt ? `<div class="sub">Paid ${stamp(v.paidAt)}</div>` : ""}${v.status !== "paid" && v.payRun ? `<div class="sub">💷 In the pay run for ${esc(shortDay(v.payRun))}</div>` : ""}
    ${v.notes ? `<div class="sub">${esc(v.notes)}</div>` : ""}
    ${owner ? invCisLine(v, who) : ""}
    ${v.status === "query" && v.query ? `<div class="sub" style="color:var(--danger)">Query: ${esc(v.query)}</div>` : ""}
    <div class="filerow"><button type="button" class="pillbtn v-view">View details${owner ? " & stage" : ""} ›</button><button type="button" class="pillbtn v-open">Open ${esc(v.fileName || "file")}</button></div></div>
    ${v.amount ? `<div class="amt">${gbp(v.amount)}</div>` : ""}</div>`;
}
/* the trade's name links to their page (James, Dec 2026: "trade invoices should link to their account") */
function invWhoBtn(who) {
  return `<button type="button" class="inv-who" data-w="${esc(who || "")}" aria-label="Open ${esc(nameOf(who))}'s page">👤 ${esc(nameOf(who))} ›</button>`;
}
function invOpenPerson(who) {
  const p = cmpPeople().find((x) => (x.id || x.key) === who);
  const fm = cmpFirms().find((x) => x.id === who);
  if ($("sheet") && !$("sheet").hidden) closeForm();
  if (fm) cmpEdit(fm);
  else if (p && p.sub) cisEditSub(p.sub);
  else if (p) cmpPerson(p);
  else if (!S.team[who]) toast(nameOf(who) + " isn't on your books any more");
  else openDetails({ id: who });
}
function invWireWho(root) {
  (root || document).querySelectorAll(".inv-who").forEach(
    (b) =>
      (b.onclick = (e) => {
        e.stopPropagation();
        invOpenPerson(b.dataset.w);
      }),
  );
}
function wireInvoices(list, owner) {
  invWireWho($("main"));
  $("main")
    .querySelectorAll(".inv")
    .forEach((row) => {
      const v = list.find((x) => x.id === row.dataset.i && (!owner || x.who === row.dataset.w));
      if (!v) return;
      row.querySelector(".v-open").onclick = (e) => {
        e.stopPropagation();
        openFile(v.assetId, v.fileName || "invoice", v.contentType);
      };
      const open = () => invDetail(v, owner, owner ? row.dataset.w : S.me);
      row.querySelector(".v-view").onclick = (e) => {
        e.stopPropagation();
        open();
      };
      row.querySelector(".main").onclick = (e) => {
        if (e.target.closest("button,a,select,input")) return;
        open();
      };
      row.querySelector(".main").style.cursor = "pointer";
    });
}
function invDetail(v, owner, who) {
  const st = v.status || "sent",
    idx = st === "query" ? 1 : INV_FLOW.findIndex((x) => x[0] === st);
  const at = { sent: v.sentAt, received: v.receivedAt, approved: v.approvedAt, paid: v.paidAt };
  const row = (l, x) =>
    x ? `<div class="drow"><span>${esc(l)}</span><span>${x}</span></div>` : "";
  const img = isImg(v.contentType) && v.assetId;
  openSheet(
    `<h3 id="sheettitle">Invoice ${esc(v.number || "")}</h3>
    <div class="invhead"><div>${owner ? invWhoBtn(who) : "<b>Your invoice</b>"}<div class="who">${v.site ? esc(siteLabel(v.site)) : "No site given"}</div></div>${v.amount ? `<div class="invamt">${gbp(v.amount)}</div>` : ""}</div>
    ${owner ? invDedHtml(v, who) : ""}
    <div class="flabel">Stage</div>
    <ol class="invsteps">${INV_FLOW.map(([k, l, h], i) => `<li class="${i < idx || (st === "paid" && k === "paid") ? "done" : i === idx ? "cur" : ""}">${owner && k !== "sent" ? `<button type="button" class="invstep" data-s="${k}" aria-pressed="${k === st}">` : `<div class="invstep">`}<span class="dot">${i < idx || st === "paid" ? "✓" : i + 1}</span><b>${l}</b><small>${at[k] ? esc(stamp(at[k])) : esc(h)}</small>${owner && k !== "sent" ? "</button>" : "</div>"}</li>`).join("")}</ol>
    ${st === "query" ? `<div class="notice warn"><b>On query.</b> ${esc(v.query || "")}${v.queryAt ? ` <span class="who">(${esc(stamp(v.queryAt))})</span>` : ""}</div>` : ""}
    ${
      owner
        ? `<div class="actions">${st !== "paid" ? `<button type="button" class="btn primary" id="iv-next">${st === "sent" ? "✓ Mark received" : st === "received" || st === "query" ? "✓ Approve it" : "£ Mark as paid"}</button>` : ""}${st !== "query" && st !== "paid" ? `<button type="button" class="btn" id="iv-query">❓ Query it</button>` : ""}</div>
      <div id="iv-paybox" hidden class="cfinv"><div class="grid2"><label for="iv-paidon">Paid on<input id="iv-paidon" type="date" value="${iso(new Date())}"></label><label for="iv-ref">Payment reference (optional)<input id="iv-ref" maxlength="60" placeholder="e.g. BACS INV-0042"></label></div><button type="button" class="btn primary" id="iv-paysave">Save as paid</button></div>
      <div id="iv-qbox" hidden class="cfinv"><label for="iv-q">What's the query? (the trade sees this)<textarea id="iv-q" maxlength="400" placeholder="e.g. Hours for Tuesday don't match the timesheet">${esc(v.query || "")}</textarea></label><button type="button" class="btn primary" id="iv-qsave">Send query</button></div>`
        : ""
    }
    <div class="flabel">Details</div>
    <div class="details">${row("Invoice number", esc(v.number || ""))}${row("Amount", v.amount ? gbp(v.amount) : "")}${row("Invoice date", v.invDate ? esc(shortDay(v.invDate)) : "")}${row("Work period", v.from && v.to ? esc(shortDay(v.from) + " – " + shortDay(v.to)) : "")}${row("Site", esc(siteLabel(v.site) || ""))}
      ${row(v.byOwner ? "Uploaded by " + (owner ? "you" : bossFirst()) : "Sent", esc(stamp(v.sentAt)))}${v.deliveredAt && v.deliveredAt - v.sentAt > 600000 ? row("Arrived", esc(stamp(v.deliveredAt)) + " (no signal when sent)") : ""}${row("Received", v.receivedAt ? esc(stamp(v.receivedAt)) : "")}${row("Approved", v.approvedAt ? esc(stamp(v.approvedAt)) : "")}
      ${row("Paid", v.paidAt ? esc(v.paidOn ? shortDay(v.paidOn) : stamp(v.paidAt)) : "")}${row("Payment ref", esc(v.paidRef || ""))}${row("Their notes", esc(v.notes || ""))}</div>
    <div class="flabel">The invoice</div>
    ${img ? `<button type="button" class="invimg" id="iv-img"><img src="${blobUrl(v.assetId)}" alt="Invoice ${esc(v.number || "")}"></button>` : ""}
    <div class="actions"><button type="button" class="btn" id="iv-file">📄 Open ${esc(v.fileName || "file")}</button>${owner && v.byOwner ? `<button type="button" class="btn" id="iv-change">✎ Change or delete</button>` : ""}</div>
    <div class="formactions"><span></span><span><button type="button" class="btn" id="f-cancel">Close</button></span></div>`,
    null,
  );
  invWireWho($("sheet"));
  $("iv-file").onclick = () => openFile(v.assetId, v.fileName || "invoice", v.contentType);
  if ($("iv-img"))
    $("iv-img").onclick = () => openFile(v.assetId, v.fileName || "invoice", v.contentType);
  if (!owner) return;
  if ($("iv-change")) $("iv-change").onclick = () => tiuOpen(Object.assign({}, v, { who }));
  const save = async (patch, msg) => {
    try {
      await S.db.doc(tiuPath(who, v.id)).update(patch);
      Object.assign(v, patch);
      toast(msg);
      render();
      invDetail(v, owner, who);
    } catch (e) {
      toast("Couldn't save. Check your connection.");
    }
  };
  const go = (k) => {
    if (k === "paid") {
      $("iv-paybox").hidden = false;
      $("iv-qbox").hidden = true;
      $("iv-paidon").focus();
      return;
    }
    const p = { status: k };
    if (k === "received" && !v.receivedAt) p.receivedAt = Date.now();
    if (k === "approved" && !v.approvedAt) {
      p.approvedAt = Date.now();
      if (!v.receivedAt) p.receivedAt = Date.now();
    }
    if (k !== "paid" && st === "paid") {
      p.paidAt = null;
      p.paidOn = "";
      p.paidRef = "";
    }
    save(p, "Marked as " + INV_ST[k][0].toLowerCase());
  };
  document.querySelectorAll(".invstep[data-s]").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.s === st && st !== "paid") return;
        go(b.dataset.s);
      }),
  );
  if ($("iv-next"))
    $("iv-next").onclick = () =>
      go(st === "sent" ? "received" : st === "received" || st === "query" ? "approved" : "paid");
  if ($("iv-query"))
    $("iv-query").onclick = () => {
      $("iv-qbox").hidden = false;
      $("iv-paybox").hidden = true;
      $("iv-q").focus();
    };
  $("iv-paysave").onclick = () => {
    const d = $("iv-paidon").value;
    const now = Date.now();
    save(
      {
        status: "paid",
        paidAt: now,
        paidOn: d || iso(new Date()),
        paidRef: $("iv-ref").value.trim(),
        receivedAt: v.receivedAt || now,
        approvedAt: v.approvedAt || now,
      },
      "Marked as paid",
    );
  };
  $("iv-qsave").onclick = () => {
    const q = $("iv-q").value.trim();
    if (!q) {
      $("iv-q").focus();
      return;
    }
    save(
      { status: "query", query: q, queryAt: Date.now(), receivedAt: v.receivedAt || Date.now() },
      "Query sent",
    );
  };
}
/* a trade paid under CIS (My details › CIS, or set as CIS): the materials and the VAT in the invoice, and the reverse
   charge reminder when they are VAT registered (HMRC: the invoice must say the reverse charge applies and show no VAT) */
/* James (Dec 2026): "the trade invoice might be labour and materials. make sure that can be input on their side" – every
   trade's invoice has the materials and VAT in it (labour is the rest, shown as they type), CIS or not; it's marked CIS
   (data.cis) when their details say so */
const invMyCis = () => {
  const d = myDetails() || {};
  return d.empType === "cis" || (!!d.cisStatus && d.cisStatus !== "no");
};
function invCisHtml() {
  const d = myDetails() || {};
  const cis = invMyCis();
  return `<div class="flabel">Labour and materials</div>
    <div class="grid2"><label for="i-mat">Materials in it £${cis ? " (no CIS tax on materials)" : ""}<input id="i-mat" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"></label>
    <label for="i-vat">VAT on it £<input id="i-vat" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00"></label></div>
    <div class="who" id="i-lab">Put the invoice total above, and the materials here – the rest is labour.</div>
    ${d.vatNo ? `<div class="notice">You're VAT registered, so work for ${esc(coData().name || bossFirst())} is under the <b>reverse charge</b>: don't add VAT, and put this on your invoice: <b>“Reverse charge: VAT Act 1994 Section 55A applies”</b>. Leave VAT on it at 0.</div>` : ""}`;
}
function empInvoices() {
  const list = S.mine.invoices.filter(isInv).sort((a, b) => b.sentAt - a.sentAt);
  $("main").innerHTML =
    `<div class="notice">For self-employed workers. Send your invoice here and the date and time you sent it is recorded. You'll see when ${esc(bossFirst())} has received and paid it.</div>
    ${S.assets ? "" : `<div class="notice warn"><b>You can't attach files yet.</b> Ask ${esc(bossFirst())} to change your access to this app to <b>Editor</b> in the app's Share menu, then close and reopen the app.</div>`}
    <div class="actions"><button class="btn primary" id="addI" type="button">+ Send an invoice</button></div>
    ${list.length ? `<div class="day">${list.map((v) => invCard(v, false)).join("")}</div>` : '<div class="empty"><strong>No invoices sent yet</strong>Attach your invoice as a PDF or a photo.</div>'}`;
  $("addI").onclick = openInvoice;
  wireInvoices(list, false);
}
function openInvoice() {
  if (!S.assets) {
    toast(
      `You don't have permission to upload. Ask ${bossFirst()} to make you an Editor on this page.`,
    );
    return;
  }
  setFormType("invoice");
  setEditing(null);
  const mon = monday(new Date());
  openSheet(
    `<h3 id="sheettitle">Send an invoice</h3>
    <div class="grid2"><label for="i-num">Invoice number<input id="i-num" required maxlength="40" placeholder="e.g. 0042"></label>
    <label for="i-date">Invoice date<input id="i-date" type="date" required value="${iso(new Date())}"></label></div>
    <div class="grid2"><label for="i-from">Work from (optional)<input id="i-from" type="date" value="${iso(addDays(mon, -7))}"></label>
    <label for="i-to">Work to (optional)<input id="i-to" type="date" value="${iso(addDays(mon, -1))}"></label></div>
    ${pickField("i-site", "Site (optional)", siteNames(), "", "e.g. 12 High Street", false)}
    <label for="i-amt">Invoice total £ (optional)<input id="i-amt" type="number" inputmode="decimal" min="0" step="0.01" placeholder="e.g. 850.00"></label>
    ${invCisHtml()}
    <label for="i-file">Invoice file (PDF or photo)<input id="i-file" type="file" accept="application/pdf,image/*,.doc,.docx,.rtf,.odt,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required></label>
    <label for="i-notes">Notes (optional)<textarea id="i-notes" maxlength="300"></textarea></label>
    ${formFoot(false, "Send invoice")}`,
    saveInvoice,
    "i-num",
  );
  const labTxt = () => {
    const a = +$("i-amt").value || 0,
      m = +$("i-mat").value || 0,
      v = +$("i-vat").value || 0;
    $("i-lab").textContent = a
      ? `Labour ${gbp(Math.max(0, a - m - v))} + materials ${gbp(m)}${v ? " + VAT " + gbp(v) : ""} = ${gbp(a)}${m + v > a + 0.005 ? " – materials and VAT come to more than the total" : ""}`
      : "Put the invoice total above, and the materials here – the rest is labour.";
  };
  ["i-amt", "i-mat", "i-vat"].forEach((id) => {
    if ($(id)) $(id).oninput = labTxt;
  });
}
async function saveInvoice() {
  let f = $("i-file").files[0];
  if (
    f &&
    (/^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name || "")) &&
    !/gif|svg/.test(f.type)
  ) {
    try {
      const j = await shrinkImage(f, 2600);
      f = new File([j], (f.name || "invoice").replace(/\.[^.]+$/, "") + ".jpg", {
        type: "image/jpeg",
      });
    } catch (e) {
      if (/heic|heif/i.test(f.type + f.name)) {
        showErr(
          "That photo is in iPhone HEIC format and couldn't be read. Take the photo with the Take photo button, or set the camera to Most Compatible.",
        );
        return;
      }
    }
  }
  const data = {
    number: $("i-num").value.trim(),
    invDate: $("i-date").value,
    from: $("i-from").value,
    to: $("i-to").value,
    site: pickVal("i-site"),
    amount: $("i-amt").value ? Math.round(+$("i-amt").value * 100) / 100 : null,
    notes: $("i-notes").value.trim(),
    status: "sent",
  };
  /* under CIS: the materials and VAT in it, so the CIS return fills in by itself (sales/cis-returns.js) */
  if ($("i-mat")) {
    data.mat = $("i-mat").value ? Math.round(+$("i-mat").value * 100) / 100 : 0;
    data.vat = $("i-vat").value ? Math.round(+$("i-vat").value * 100) / 100 : 0;
    if (invMyCis()) data.cis = true;
  }
  if (!data.number) {
    showErr("Add the invoice number.");
    return;
  }
  if (!f) {
    showErr("Attach the invoice file.");
    return;
  }
  if (f.size > 20 * 1048576) {
    showErr(uploadErr({ code: "too_large" }));
    return;
  }
  $("f-save").disabled = true;
  $("f-save").textContent = "Sending…";
  try {
    const now = Date.now();
    const r = await submitJob({
      coll: "invoices",
      docId: newId(),
      data: Object.assign(data, {
        fileName: f.name,
        contentType: f.type,
        size: f.size,
        sentAt: now,
        created: now,
      }),
      files: [{ blob: f, name: f.name, field: "assetId", meta: true }],
    });
    closeForm();
    toast(
      r === "queued"
        ? "Invoice kept on this phone. It will send when you have signal."
        : "Invoice sent " + stamp(now),
    );
    render();
  } catch (e) {
    showErr(uploadErr(e));
    $("f-save").disabled = false;
    $("f-save").textContent = "Send invoice";
  }
}
