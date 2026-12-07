/* ================= PAYMENT PLAN: an estimate paid in percentages – deposit, stages, final – each one a tap to invoice ================= */
import { $, esc, gbp, iso, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { newId } from "../files/outbox.js";
import {
  SD_IK,
  sdCalc,
  sdFinalLines,
  sdLines,
  sdNo,
  sdR2,
  sdSales,
  sdSaveRec,
  sdSet,
  sdTag,
  sdVc,
} from "./sales-calc.js";
import { sdEdit } from "./sales-edit.js";
import { vrAll, vrCheckAll, vrNet, vrSave } from "./variations.js";
export { pplHtml, pplRows, pplTermsText, pplWire };
/* James (Nov 2026): "Percentage based invoicing". On an estimate: 💷 Payment plan – the stages it's paid in, each a
   % of the estimate (a deposit, stage payments, the rest on completion), adding up to 100%. Each stage shows its £,
   then the invoice made for it and whether it's paid. 🧾 Invoice this stage makes the invoice: a deposit or stage
   payment for that % of the estimate; the last stage is the final invoice, which works out the rest (the estimate,
   extra work held for the final, less everything invoiced before). The plan's stages go on the estimate PDF as the
   payment terms. Owner-private: todos/ppl-{estimate id} (kind "payplan": { estId, stages: [{ id, name, pct }] }). */
const PPL_DEF = [
  ["Deposit", 20],
  ["Stage payment – to wall plate", 30],
  ["Stage payment – first fix", 30],
  ["On completion", 20],
];
const pplOf = (e) => (e && e.id ? (S.payPlans || []).find((p) => p.estId === e.id) || null : null);
const pplPctSum = (st) => Math.round((st || []).reduce((a, s) => a + (+s.pct || 0), 0) * 100) / 100;
/* each stage with its £ and the invoice made for it */
function pplRows(e) {
  const p = pplOf(e);
  if (!p) return [];
  const net = sdCalc(e).net;
  const invs = sdSales().filter((x) => x.type === "invoice" && x.fromId === e.id && x.planStage);
  return (p.stages || []).map((s, i) => {
    const inv = invs.find((x) => x.planStage === s.id) || null;
    const c = inv ? sdCalc(inv) : null;
    return {
      s,
      i,
      last: i === p.stages.length - 1,
      amt: sdR2((net * (+s.pct || 0)) / 100),
      inv,
      paid: !!(c && c.total > 0 && c.paid >= c.total - 0.005),
    };
  });
}
/* the card on the estimate */
function pplHtml(e) {
  if (!e || e.type !== "estimate" || !e.id) return "";
  const p = pplOf(e);
  if (!p)
    return `<section class="card ppl-card"><div class="cardbody"><b>💷 Payment plan</b><div class="who">Get paid in stages: a deposit, stage payments and the rest on completion, each a % of the estimate and one tap to invoice.</div><div class="actions"><button type="button" class="btn" id="ppl-set">💷 Set up a payment plan</button></div></div></section>`;
  const R = pplRows(e);
  const next = R.find((r) => !r.inv);
  const sum = pplPctSum(p.stages);
  vrCheckAll();
  const vs = pplVars(e);
  return `<section class="card ppl-card"><div class="cardbody"><div class="checkhead"><b>💷 Payment plan</b><button type="button" class="pillbtn" id="ppl-set">✎ Change</button></div>
    ${sum !== 100 ? `<div class="notice warn">The stages add up to ${sum}%, not 100%.</div>` : ""}
    ${R.map((r) => `<div class="drow ppl-row${r === next ? " ppl-next" : ""}"><span><b>${esc(r.s.name)}</b> · ${esc(r.s.pct)}%${r.inv ? ` <button type="button" class="pillbtn ppl-inv" data-id="${esc(r.inv.id)}">${esc(sdNo(r.inv))}</button> ${r.paid ? '<span class="tag ok">Paid</span>' : sdTag(r.inv)}` : ""}</span><span>${r.last && r.inv ? gbp(sdCalc(r.inv).net) : gbp(r.amt)}</span></div>`).join("")}
    ${vs.length ? `<div class="notice ppl-vars">📝 ${vs.length} signed variation${vs.length === 1 ? "" : "s"} (${esc(vs.map((v) => v.number).join(", "))}), ${gbp(vs.reduce((a, v) => a + vrNet(v), 0))} + VAT${next ? " – they go on the next invoice" : ""}.</div>` : ""}
    ${next ? `<div class="actions"><button type="button" class="btn primary" id="ppl-go" data-s="${esc(next.s.id)}">🧾 Invoice ${esc(next.s.name.toLowerCase())} (${esc(next.s.pct)}%${next.last ? ", the rest" : ""})</button></div>` : `<div class="who">✓ Every stage has been invoiced.</div>`}
  </div></section>`;
}
async function pplSave(e, stages) {
  const id = "ppl-" + e.id;
  const rec = { kind: "payplan", estId: e.id, stages, updated: Date.now() };
  await S.db.doc("todos/" + id).set(rec);
  S.payPlans = (S.payPlans || [])
    .filter((p) => p.estId !== e.id)
    .concat([Object.assign({ id }, rec)]);
}
/* wire the card: saveFirst() saves the estimate form and gives back the saved estimate */
function pplWire(e, saveFirst, reopen) {
  if ($("ppl-set"))
    $("ppl-set").onclick = async () => {
      const r = await saveFirst();
      if (r) pplEdit(r, reopen);
    };
  document
    .querySelectorAll(".ppl-inv")
    .forEach((b) => (b.onclick = () => sdEdit(sdSales().find((x) => x.id === b.dataset.id))));
  if ($("ppl-go"))
    $("ppl-go").onclick = async () => {
      const r = await saveFirst();
      if (r) pplInvoice(r, $("ppl-go") ? $("ppl-go").dataset.s : "");
    };
}
function pplEdit(e, reopen) {
  const p = pplOf(e);
  let st = p
    ? JSON.parse(JSON.stringify(p.stages || []))
    : PPL_DEF.map(([name, pct]) => ({ id: newId(), name, pct }));
  const done = new Set(
    pplRows(e)
      .filter((r) => r.inv)
      .map((r) => r.s.id),
  );
  const net = sdCalc(e).net;
  const rows = () =>
    st
      .map(
        (s, i) =>
          `<div class="ppl-erow"><input class="ppl-n" data-i="${i}" maxlength="60" value="${esc(s.name)}" aria-label="Stage ${i + 1} name"${done.has(s.id) ? " readonly" : ""}><input class="ppl-p" data-i="${i}" type="number" inputmode="decimal" step="0.5" min="0" max="100" value="${esc(s.pct)}" aria-label="Stage ${i + 1} percent"${done.has(s.id) ? " readonly" : ""}><span class="ppl-pc">%</span><span class="ppl-am">${gbp(sdR2((net * (+s.pct || 0)) / 100))}</span>${done.has(s.id) ? '<span class="tag ok">Invoiced</span>' : `<button type="button" class="iconbtn ppl-x" data-i="${i}" aria-label="Remove stage ${i + 1}">✕</button>`}</div>`,
      )
      .join("");
  openSheet(
    `<h3 id="sheettitle">💷 Payment plan – estimate ${esc(e.number)}</h3>
    <div class="who">Estimate ${gbp(net)} before VAT. Each stage is a % of it; the last stage is the final invoice and picks up the rest, with any extra work.</div>
    <div id="ppl-rows">${rows()}</div><div class="who" id="ppl-sum"></div>
    <div class="actions"><button type="button" class="btn" id="ppl-add">＋ Add a stage</button></div>
    ${formFoot(false, "Save the plan")}`,
    async () => {
      st = st.filter((s) => String(s.name).trim() || +s.pct);
      if (!st.length) return showErr("Add at least one stage");
      if (pplPctSum(st) !== 100)
        return showErr(`The stages add up to ${pplPctSum(st)}% – make them 100%`);
      try {
        await pplSave(e, st);
        closeForm();
        toast("Payment plan saved");
        if (reopen) reopen(e);
      } catch (er) {
        showErr("Couldn't save. Check your connection.");
      }
    },
  );
  const sum = () => {
    const t = pplPctSum(st);
    $("ppl-sum").textContent =
      t === 100 ? "Adds up to 100% ✓" : `Adds up to ${t}% – it needs to be 100%`;
  };
  const wire = () => {
    $("ppl-rows")
      .querySelectorAll(".ppl-n")
      .forEach((i) => (i.oninput = () => (st[+i.dataset.i].name = i.value)));
    $("ppl-rows")
      .querySelectorAll(".ppl-p")
      .forEach(
        (i) =>
          (i.oninput = () => {
            st[+i.dataset.i].pct = +i.value || 0;
            i.parentNode.querySelector(".ppl-am").textContent = gbp(
              sdR2((net * (+i.value || 0)) / 100),
            );
            sum();
          }),
      );
    $("ppl-rows")
      .querySelectorAll(".ppl-x")
      .forEach(
        (b) =>
          (b.onclick = () => {
            st.splice(+b.dataset.i, 1);
            $("ppl-rows").innerHTML = rows();
            wire();
            sum();
          }),
      );
  };
  $("ppl-add").onclick = () => {
    const left = Math.max(0, sdR2(100 - pplPctSum(st)));
    st.splice(Math.max(0, st.length - 1), 0, { id: newId(), name: "Stage payment", pct: left });
    $("ppl-rows").innerHTML = rows();
    wire();
    sum();
  };
  wire();
  sum();
}
/* the invoice for a stage */
/* signed variations on the estimate's job not on an invoice yet (sales/variations.js) – they go on the next stage
   invoice (James, Dec 2026: "the signed variation goes straight into your payment schedule") */
const pplVars = (e) =>
  e && e.site ? vrAll().filter((v) => v.site === e.site && v.status === "signed" && !v.invId) : [];
async function pplInvoice(e, sid) {
  const R = pplRows(e);
  const r = R.find((x) => x.s.id === sid) || R.find((x) => !x.inv);
  if (!r || r.inv) return;
  const vc0 = (sdLines(e)[0] && sdVc(sdLines(e)[0], e)) || sdSet().vc || "S20";
  const ik = r.last ? "final" : /deposit/i.test(r.s.name) || r.i === 0 ? "deposit" : "stage";
  const lines = r.last
    ? sdFinalLines(e, "").lines
    : [
        {
          d: `${r.s.name} (${r.s.pct}%) on estimate ${e.number}${e.title ? " – " + e.title : ""}`,
          a: r.amt,
          vc: vc0,
          k: "lab",
        },
      ];
  const vs = pplVars(e);
  vs.forEach((v) =>
    lines.push({
      d: `Variation ${v.number}: ${v.title}${v.sign ? ` (agreed ${shortDay(iso(new Date(v.sign.at)))})` : ""}`,
      a: vrNet(v),
      vc: v.vc || vc0,
      k: "lab",
    }),
  );
  try {
    const inv = await sdSaveRec({
      type: "invoice",
      ik,
      date: iso(new Date()),
      clientId: e.clientId || "",
      client: e.client,
      business: e.business || "",
      email: e.email || "",
      address: e.address || "",
      title: e.title || "",
      site: e.site || "",
      lines,
      inc: !!e.inc,
      part: `${r.s.name} (${r.s.pct}%)`,
      fromId: e.id,
      planStage: r.s.id,
      status: "draft",
      cis: "",
    });
    for (const v of vs) await vrSave(Object.assign({}, v, { invId: inv.id }));
    if (r.last)
      for (const x of sdFinalLines(e, inv.id).held.filter((x) => !x.inFinal))
        await sdSaveRec(Object.assign({}, x, { inFinal: inv.id }));
    if (!["accepted", "invoiced"].includes(e.status) || r.last)
      await sdSaveRec(Object.assign({}, e, { status: r.last ? "invoiced" : "accepted" }));
    toast(`${SD_IK[ik]} ${sdNo(inv)} made for ${r.s.name.toLowerCase()} – check it and send it`);
    S.f.sv = "inv";
    sdEdit(inv);
  } catch (er) {
    toast("Couldn't make the invoice. Check your connection.");
  }
}
/* the plan as payment terms on the estimate PDF */
function pplTermsText(e) {
  const p = pplOf(e);
  if (!p || !(p.stages || []).length) return "";
  const net = sdCalc(e).net;
  return (
    "Payment plan:\n" +
    p.stages
      .map((s) => `${s.name}: ${s.pct}% (${gbp(sdR2((net * (+s.pct || 0)) / 100))} + VAT)`)
      .join("\n")
  );
}
