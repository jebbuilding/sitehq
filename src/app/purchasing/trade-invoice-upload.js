/* ================= TRADE INVOICE UPLOAD (owner): James uploads an invoice a trade or company sent him and links it to them ================= */
import { pickField, pickVal } from "../core/fields.js";
import { $, esc, gbp, iso, toast } from "../core/helpers.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { uploadErr, uploadFile } from "../files/files.js";
import { newId } from "../files/outbox.js";
import { noBin } from "../owner/deleted-items.js";
import { allTeam, nameOf, teamIds } from "../owner/owner.js";
import { isInv } from "./materials-receipts.js";
import { shrinkImage } from "../safety/training.js";
import { acPdfPicture } from "../sales/acct-receipts.js";
import {
  cisAddSub,
  cisBooks,
  cisDown,
  cisIs,
  cisOwnSubs,
  cisPayAfter,
  cisSame,
  cisSub,
  cisTwin,
} from "../sales/cis-returns.js";
import { sdR2 } from "../sales/sales-calc.js";
export { tiuList, tiuOpen, tiuPath };
/* James (Dec 2026): "i also need a way to upload trade invoices and link it to a trade". On 📑 Trades' invoices: the
   file first (PDF or photo – read for him when the app can), then who it's from – anyone on the app, or a self-employed
   person or company with no app access, or someone new, added there and then. For someone on the app it goes with the
   invoices they send (they see it too); for the rest it's James's own record, todos/tinv-* (kind "tradeinv", same
   fields plus `who`), and allTeam("invoices") brings both together, so stages, pay run, CIS, job costs, what's owed and
   bank matching all work the same. */

/* where a trade's invoice is kept */
const tiuPath = (who, id) =>
  /^tinv-/.test(id) ? "todos/" + id : "sheets/" + who + "/invoices/" + id;
/* James's own records, as invoices */
const tiuList = () =>
  (S.tradeInvs || []).map((v) => Object.assign({}, v, { kind: "invoice", byOwner: true }));
const tiuOnApp = (who) => !!(S.team && S.team[who]);
/* everyone an invoice can be from: [id, name, group] */
function tiuPeople() {
  const app = teamIds().map((id) => [id, nameOf(id), "On the app"]);
  const own = cisOwnSubs();
  const off = own
    .concat(cisBooks().filter((s) => !own.some((k) => cisSame(k, s))))
    .map((s) => [
      s.id,
      s.name + (s.trading && s.trading !== s.name ? " (" + s.trading + ")" : ""),
      s.type === "company" ? "Companies (no app access)" : "Self-employed (no app access)",
    ]);
  return app.concat(off).sort((a, b) => a[1].localeCompare(b[1]));
}
/* what the invoice says, read for him; null when the app can't here */
async function tiuRead(file) {
  let sample = null;
  try {
    sample = await window.claude.use("sample");
    const lim = sample && (await sample.limits().catch(() => null));
    if (!lim || !lim.images) return null;
  } catch (e) {
    return null;
  }
  const img = /pdf/.test(file.type) ? await acPdfPicture(file) : await shrinkImage(file, 1800);
  const j = await sample.json(
    `This is an invoice a subcontractor or trade sent to a UK building company. Read it and reply with JSON only, no other words:
{"from": the name of the person or business the invoice is from (not who it is to), "number": invoice number, "date": "YYYY-MM-DD", "total": invoice total as a number before any CIS deduction, "materials": materials in it without VAT as a number (0 if none shown), "vat": VAT charged as a number (0 if none), "site": the job or site address it is for, "utr": their UTR if shown}
If something can't be read, use "" (or 0 for numbers). UK dates are day/month/year.`,
    { images: [img], modelTier: "default" },
  );
  if (!j || typeof j !== "object") return null;
  const num = (v) => {
    const n = +String(v == null ? "" : v).replace(/[£,\s]/g, "");
    return n > 0 ? sdR2(n) : 0;
  };
  const txt = (v, n) => String(v || "").slice(0, n);
  return {
    from: txt(j.from, 80),
    number: txt(j.number, 40),
    date: /^\d{4}-\d{2}-\d{2}$/.test(j.date || "") ? j.date : "",
    total: num(j.total),
    mat: num(j.materials),
    vat: num(j.vat),
    site: txt(j.site, 160),
    utr: txt(j.utr, 14).replace(/\D/g, ""),
  };
}
/* v0: an invoice James uploaded, to change; who0: who it's from, when that's known */
function tiuOpen(v0, who0) {
  const v = v0 || {};
  const people = tiuPeople();
  const from = v.who || who0 || "";
  if (from && !people.some((p) => p[0] === from)) people.push([from, nameOf(from), "Others"]);
  const groups = [...new Set(people.map((p) => p[2]))];
  const today = iso(new Date());
  const st = v.status || "received";
  const num = (x) => (+x ? +x : "");
  openSheet(
    `<h3 id="sheettitle">${v0 ? "Change this invoice" : "📤 Upload a trade's invoice"}</h3>
    ${v0 ? `<div class="who">File: ${esc(v.fileName || "")}. Pick another below only to swap it.</div>` : ""}
    <label for="tiu-file">The invoice (PDF or photo)<input id="tiu-file" type="file" accept="application/pdf,image/*"></label>
    <div class="who" id="tiu-say" role="status"></div>
    <label for="tiu-who">Who it's from<select id="tiu-who"${v0 && st === "paid" ? " disabled" : ""}><option value="">Choose…</option>${groups
      .map(
        (g) =>
          `<optgroup label="${esc(g)}">${people
            .filter((p) => p[2] === g)
            .map(
              ([id, n]) =>
                `<option value="${esc(id)}"${id === from ? " selected" : ""}>${esc(n)}</option>`,
            )
            .join("")}</optgroup>`,
      )
      .join("")}<option value="__new">➕ Someone new – add them here</option></select></label>
    <div id="tiu-new" class="cfinv tiu-new" hidden><label for="tiu-nname">Their name<input id="tiu-nname" maxlength="80" placeholder="Person or company"></label>
      <div class="grid2"><label for="tiu-ntype">They are<select id="tiu-ntype"><option value="sole">Self-employed</option><option value="company">A company</option></select></label><label for="tiu-nutr">UTR (if you have it)<input id="tiu-nutr" maxlength="13" inputmode="numeric"></label></div>
      <label class="inl"><input type="checkbox" id="tiu-ncis" checked> Pay them under CIS</label><div class="who">They don't get access to the app.</div></div>
    <div class="who" id="tiu-note"></div>
    <div class="grid2"><label for="tiu-num">Invoice number<input id="tiu-num" maxlength="40" value="${esc(v.number || "")}" placeholder="e.g. 0042"></label>
    <label for="tiu-date">Invoice date<input id="tiu-date" type="date" value="${esc(v.invDate || (v0 ? "" : today))}"></label></div>
    ${pickField("tiu-site", "Site (optional)", siteNames(), v.site || "", "e.g. 12 High Street", false)}
    <label for="tiu-amt">Invoice total £ (before any CIS is taken off)<input id="tiu-amt" type="number" inputmode="decimal" min="0" step="0.01" value="${num(v.amount)}"></label>
    <div class="grid2"><label for="tiu-mat">Materials in it £<input id="tiu-mat" type="number" inputmode="decimal" min="0" step="0.01" value="${num(v.mat)}" placeholder="0.00"></label>
    <label for="tiu-vat">VAT on it £<input id="tiu-vat" type="number" inputmode="decimal" min="0" step="0.01" value="${num(v.vat)}" placeholder="0.00"></label></div>
    <div class="who" id="tiu-sum"></div>
    ${
      v0
        ? ""
        : `<div class="grid2"><label for="tiu-st">Where it's up to<select id="tiu-st"><option value="received">Got it – to check</option><option value="approved">Checked, OK to pay</option><option value="paid">Already paid</option></select></label><label for="tiu-paid" id="tiu-paidw" class="tiu-paidw" hidden>Paid on<input id="tiu-paid" type="date" value="${today}"></label></div>`
    }
    <label for="tiu-notes">Notes (optional)<textarea id="tiu-notes" maxlength="300">${esc(v.notes || "")}</textarea></label>
    ${formFoot(!!v0, v0 ? "Save" : "Save the invoice")}`,
    () => tiuSave(v0),
    v0 ? "tiu-num" : "tiu-who",
  );
  const who = () => $("tiu-who").value;
  const isCis = () => (who() === "__new" ? $("tiu-ncis").checked : cisIs(who()));
  const sum = () => {
    const a = +$("tiu-amt").value || 0,
      m = +$("tiu-mat").value || 0,
      t = +$("tiu-vat").value || 0;
    const lab = sdR2(Math.max(0, a - m - t));
    const cis = isCis();
    const pay = who() === "__new" ? sdR2(a - cisDown(lab * 0.2)) : cisPayAfter(who(), a, t, m);
    $("tiu-sum").textContent = !a
      ? ""
      : m + t > a + 0.005
        ? "Materials and VAT come to more than the total."
        : `Labour ${gbp(lab)}` +
          (cis ? ` · CIS to keep ${gbp(sdR2(a - pay))} · pay them ${gbp(pay)}` : "");
  };
  const show = () => {
    $("tiu-new").hidden = who() !== "__new";
    $("tiu-note").textContent =
      !who() || who() === "__new"
        ? ""
        : tiuOnApp(who())
          ? "They're on the app, so they'll see this with the invoices they've sent."
          : "Only you see this.";
    sum();
  };
  $("tiu-who").onchange = show;
  $("tiu-ncis").onchange = sum;
  ["tiu-amt", "tiu-mat", "tiu-vat"].forEach((id) => ($(id).oninput = sum));
  if ($("tiu-st"))
    $("tiu-st").onchange = () => ($("tiu-paidw").hidden = $("tiu-st").value !== "paid");
  show();
  /* reading only fills empty boxes, and James checks before saving */
  let turn = 0;
  $("tiu-file").onchange = async () => {
    const f = $("tiu-file").files[0];
    const my = ++turn;
    if (!f || v0) return;
    $("tiu-say").textContent = "Reading it…";
    let got = null;
    try {
      got = await tiuRead(f);
    } catch (e) {}
    if (my !== turn || !$("tiu-say") || $("tiu-file").files[0] !== f) return;
    if (!got) {
      $("tiu-say").textContent = "Fill in the details below.";
      return;
    }
    const put = (id, x) => {
      if (x && !$(id).value) $(id).value = x;
    };
    put("tiu-num", got.number);
    if (got.date && $("tiu-date").value === today) $("tiu-date").value = got.date;
    put("tiu-amt", got.total);
    put("tiu-mat", got.mat);
    put("tiu-vat", got.vat);
    if (!who() && (got.from || got.utr)) {
      const hit = people.find(([id, n]) => {
        const s = cisSub(id);
        return [n, s.name, s.trading].some(
          (name) => name && cisSame({ name, utr: s.utr }, { name: got.from, utr: got.utr }),
        );
      });
      $("tiu-who").value = hit ? hit[0] : "__new";
      if (!hit) {
        $("tiu-nname").value = got.from;
        if (got.utr.length === 10) $("tiu-nutr").value = got.utr;
        if (/\b(ltd|limited|plc|llp)\b/i.test(got.from)) $("tiu-ntype").value = "company";
      }
    }
    if (got.site && !$("tiu-notes").value && !pickVal("tiu-site"))
      $("tiu-notes").value = ("Job on the invoice: " + got.site).slice(0, 300);
    $("tiu-say").textContent = "Read from the invoice – check it's right before you save.";
    show();
  };
  if (v0)
    armDelete(async () => {
      await S.db.doc(tiuPath(v.who, v.id)).delete();
      if (S.tradeInvs) S.tradeInvs = S.tradeInvs.filter((x) => x.id !== v.id);
      render();
    });
}
async function tiuSave(v0) {
  let who = $("tiu-who").value;
  const amount = sdR2(+$("tiu-amt").value || 0);
  const mat = sdR2(+$("tiu-mat").value || 0),
    vat = sdR2(+$("tiu-vat").value || 0);
  let f = $("tiu-file").files[0];
  if (!f && !v0) return showErr("Pick the invoice – a PDF or a photo.");
  if (!who) return showErr("Choose who it's from.");
  const number = $("tiu-num").value.trim();
  if (!(amount > 0)) return showErr("Put the invoice total.");
  if (mat + vat > amount + 0.005) return showErr("Materials and VAT come to more than the total.");
  let sub = null;
  if (who === "__new") {
    const name = $("tiu-nname").value.trim();
    const utr = $("tiu-nutr").value.replace(/\s/g, "");
    if (!name) return showErr("Put their name.");
    if (utr && !/^\d{10}$/.test(utr)) return showErr("A UTR is 10 numbers.");
    const twin = cisTwin({ name, utr });
    if (twin) return showErr(`${twin.name} is already on your books – choose them in the list.`);
    sub = { name, utr, type: $("tiu-ntype").value, cis: $("tiu-ncis").checked };
  } else if (
    number &&
    allTeam("invoices").some(
      (x) =>
        isInv(x) &&
        x.who === who &&
        (!v0 || x.id !== v0.id) &&
        String(x.number || "").toLowerCase() === number.toLowerCase(),
    )
  )
    return showErr(`Invoice ${number} from ${nameOf(who)} is already in the app.`);
  const btn = $("f-save");
  const lab = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Saving…";
  try {
    const now = Date.now();
    const data = {
      number,
      invDate: $("tiu-date").value,
      site: pickVal("tiu-site"),
      amount,
      mat,
      vat,
      notes: $("tiu-notes").value.trim(),
      byOwner: true,
    };
    if (f) {
      if (/^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name || ""))
        f = new File(
          [await shrinkImage(f, 2600)],
          (f.name || "invoice").replace(/\.[^.]+$/, "") + ".jpg",
          { type: "image/jpeg" },
        );
      const up = await uploadFile(f, f.name || "invoice");
      Object.assign(data, {
        assetId: up.id,
        fileName: f.name || "invoice",
        contentType: f.type || "application/pdf",
        size: f.size,
      });
    }
    if (sub) who = await cisAddSub(sub);
    data.cis = cisIs(who);
    if (!v0) {
      const st = $("tiu-st").value;
      Object.assign(data, { status: st, sentAt: now, created: now, receivedAt: now });
      if (st !== "received") data.approvedAt = now;
      if (st === "paid")
        Object.assign(data, { paidAt: now, paidOn: $("tiu-paid").value || iso(new Date()) });
    }
    const app = tiuOnApp(who);
    if (v0 && v0.who === who) await S.db.doc(tiuPath(who, v0.id)).update(data);
    else {
      /* a new one, or moved to someone else: written to its new place before the old one goes */
      const old = Object.assign({}, v0 || {});
      ["id", "who", "kind"].forEach((k) => delete old[k]);
      const rec = Object.assign(old, data);
      if (app) await S.db.doc("sheets/" + who + "/invoices/" + newId()).set(rec);
      else
        await S.db
          .doc("todos/tinv-" + newId())
          .set(Object.assign(rec, { kind: "tradeinv", who, updated: now }));
      if (v0) await noBin(() => S.db.doc(tiuPath(v0.who, v0.id)).delete());
    }
    closeForm();
    toast(v0 ? "Saved" : "Invoice saved for " + nameOf(who));
    render();
  } catch (e) {
    showErr(uploadErr(e));
    btn.disabled = false;
    btn.textContent = lab;
  }
}
