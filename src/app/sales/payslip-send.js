/* ================= PAYSLIP SEND: tick the payslips of a finished pay run to email, print or save ================= */
import { $, esc, parse, stamp, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, sheetEnterNext, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { printBlob } from "../files/print.js";
import { coData } from "../owner/company-details.js";
import { PYR } from "./payroll.js";
import { sdShareMail } from "./sales-email.js";
import { sdLongDate } from "./sales-pdf.js";
export { PSS };
/* James, 23 Dec 2026: "I need to be able to add which payslips to email, print or save". Under a finished pay run each
   payslip has a tick (all ticked to start with). Email goes to one person at a time, each with only their own payslip,
   through the same steps as an invoice (sales/sales-email.js), or all the ticked ones to one address such as the
   accountant. Who's been emailed is kept on the pay run (emailed[uid] { at, to }). */
const PSS = (() => {
  const offOf = (r) => ((S.f.pssOff = S.f.pssOff || {})[r.id] = S.f.pssOff[r.id] || {});
  const ticked = (r) => (r.lines || []).filter((l) => !offOf(r)[l.id]);
  const runById = (id) => (S.payRuns || []).find((r) => r.id === id);
  const perName = (r) =>
    r.freq === "monthly"
      ? parse(r.workFrom || r.from).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
      : `week ending ${sdLongDate(r.workTo || r.to)}`;
  const clean = (s) => s.replace(/[\\/:*?"<>|]+/g, "-");
  const fileOf = (r, l) => clean(`Payslip ${l.name} ${perName(r)}.pdf`);
  const emailOf = (id) => (((S.team || {})[id] || {}).details || {}).email || "";
  const okMail = (v) => /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(v);
  const sentLine = (e) => (e ? `✓ Emailed ${stamp(e.at)}${e.to ? " to " + e.to : ""}` : "");
  const tick = (r, l) =>
    `<label class="pss-t"><input type="checkbox" class="pss-c" data-r="${esc(r.id)}" data-id="${esc(l.id)}"${offOf(r)[l.id] ? "" : " checked"} aria-label="Pick ${esc(l.name)}'s payslip"></label>`;
  const sent = (r, l) => {
    const e = (r.emailed || {})[l.id];
    return e ? ` · ${esc(sentLine(e))}` : "";
  };
  function bar(r) {
    const n = ticked(r).length,
      all = (r.lines || []).length;
    const dis = n ? "" : " disabled";
    return `<div class="pss-bar"><div class="pss-n"><b>${n} of ${all} payslip${all === 1 ? "" : "s"} ticked</b>${all > 1 ? `<button type="button" class="linkbtn pss-all" data-r="${esc(r.id)}">${n === all ? "Untick all" : "Tick all"}</button>` : ""}</div>
      <div class="actions"><button type="button" class="btn primary pss-mail" data-r="${esc(r.id)}"${dis}>📧 Email</button><button type="button" class="btn pss-print" data-r="${esc(r.id)}"${dis}>🖨️ Print</button><button type="button" class="btn pss-save" data-r="${esc(r.id)}"${dis}>⬇ Save</button></div></div>`;
  }
  const sign = () => {
    const co = coData();
    return `Kind regards\n${co.owner || ""}\n${co.name || ""}${co.mobile || co.phone ? "\n" + (co.mobile || co.phone) : ""}`;
  };
  async function noteSent(r, ids, to) {
    const cur = Object.assign({}, (runById(r.id) || r).emailed);
    ids.forEach((id) => (cur[id] = { at: Date.now(), to }));
    try {
      await S.db.doc("todos/" + r.id).update({ emailed: cur });
    } catch (e) {
      toast("Couldn't note it as emailed. Check your connection.");
    }
  }
  function mailForm(r) {
    const L = ticked(r);
    /* made ready while he checks the addresses */
    const blobs = {};
    const blob = (l) => (blobs[l.id] = blobs[l.id] || PYR.slipBlob(r, l).catch(() => null));
    openSheet(
      `<h3 id="sheettitle">📧 Email payslips – ${esc(perName(r))}</h3>
      <div class="who">One email each, so nobody sees anyone else's pay. Tap Email next to each person, check it in your email, and press Send there.</div>
      ${L.map(
        (l) =>
          `<div class="pss-m" data-id="${esc(l.id)}"><label>${esc(l.name)}<input type="email" class="pss-to" maxlength="160" value="${esc(emailOf(l.id))}" placeholder="their email address"></label><button type="button" class="btn pss-go">📧 Email</button><div class="who pss-done">${esc(sentLine((r.emailed || {})[l.id]))}</div></div>`,
      ).join("")}
      ${L.length > 1 ? `<details class="pss-one"><summary>Or send all ${L.length} in one email, to your accountant for example</summary><div class="pss-m"><label>Send them all to<input type="email" id="pss-ato" maxlength="160" placeholder="accountant's email address"></label><button type="button" class="btn" id="pss-ago">📧 Email all ${L.length}</button></div></details>` : ""}
      ${formFoot(false, "Done")}`,
      () => {
        closeForm();
        render();
      },
      null,
    );
    sheetEnterNext();
    document.querySelectorAll(".pss-m[data-id]").forEach((el) => {
      const l = L.find((x) => x.id === el.dataset.id);
      const b = el.querySelector(".pss-go");
      blob(l);
      b.onclick = async () => {
        const to = el.querySelector(".pss-to").value.trim();
        if (!okMail(to)) return showErr(`Put in ${l.name}'s email address.`);
        $("f-err").hidden = true;
        b.disabled = true;
        try {
          const f = await blob(l);
          if (!f) {
            delete blobs[l.id];
            return showErr("Couldn't make the payslip. Check your connection.");
          }
          const how = await sdShareMail({
            to,
            subject: `Your payslip – ${perName(r)} – ${coData().name || ""}`,
            body: `Hi ${String(l.name).split(" ")[0]},\n\nPlease find attached your payslip for ${perName(r)}.\n\nIf anything doesn't look right, please let me know.\n\n${sign()}`,
            blob: f,
            filename: fileOf(r, l),
          });
          if (!how) return;
          await noteSent(r, [l.id], to);
          el.querySelector(".pss-done").textContent = sentLine({ at: Date.now(), to });
        } finally {
          b.disabled = false;
        }
      };
    });
    if ($("pss-ago"))
      $("pss-ago").onclick = async () => {
        const to = $("pss-ato").value.trim();
        if (!okMail(to)) return showErr("Put in the email address to send them all to.");
        const own = L.find((l) => emailOf(l.id).toLowerCase() === to.toLowerCase());
        if (own)
          return showErr(
            `That's ${own.name}'s address – they'd see everyone's pay. Use the Email button next to their name.`,
          );
        $("f-err").hidden = true;
        const F = [];
        for (const l of L) {
          const f = await blob(l);
          if (!f) {
            delete blobs[l.id];
            return showErr("Couldn't make the payslips. Check your connection.");
          }
          F.push({ blob: f, filename: fileOf(r, l) });
        }
        await sdShareMail({
          to,
          subject: `Payslips – ${perName(r)} – ${coData().name || ""}`,
          body: `Hi,\n\nPlease find attached our payslips for ${perName(r)}.\n\n${sign()}`,
          blob: F[0].blob,
          filename: F[0].filename,
          more: F.slice(1),
        });
      };
  }
  const allName = (r) => clean(`Payslips ${perName(r)}.pdf`);
  async function print(r) {
    const L = ticked(r);
    toast("Making the payslips…");
    try {
      const b = await PYR.slipsBlob(L.map((l) => [r, l]));
      await printBlob(b, L.length === 1 ? fileOf(r, L[0]) : allName(r));
    } catch (e) {
      toast("Couldn't make the payslips. Check your connection.");
    }
  }
  async function saveEach(r, L) {
    toast("Making the payslips…");
    try {
      for (const l of L)
        await S.dl.save({ filename: fileOf(r, l), data: await PYR.slipBlob(r, l) });
    } catch (e) {
      toast("Couldn't save them all. Check your connection.");
    }
  }
  async function saveOne(r, L) {
    toast("Making the payslips…");
    try {
      await S.dl.save({ filename: allName(r), data: await PYR.slipsBlob(L.map((l) => [r, l])) });
    } catch (e) {
      toast("Couldn't save them. Check your connection.");
    }
  }
  function save(r) {
    const L = ticked(r);
    if (L.length === 1) return saveEach(r, L);
    openSheet(
      `<h3 id="sheettitle">⬇ Save ${L.length} payslips</h3>
      <label class="inl"><input type="radio" name="pss-how" value="each" checked> A separate PDF for each person</label>
      <label class="inl"><input type="radio" name="pss-how" value="one"> One PDF with all of them in</label>${formFoot(false, "Save")}`,
      async () => {
        const each = document.querySelector("input[name=pss-how]:checked").value === "each";
        closeForm();
        await (each ? saveEach(r, L) : saveOne(r, L));
      },
      null,
    );
  }
  function wire() {
    const m = $("main");
    const on = (c, fn) =>
      m.querySelectorAll(c).forEach(
        (b) =>
          (b.onclick = () => {
            const r = runById(b.dataset.r);
            if (r) fn(r);
          }),
      );
    m.querySelectorAll(".pss-c").forEach(
      (c) =>
        (c.onchange = () => {
          const r = runById(c.dataset.r);
          if (!r) return;
          if (c.checked) delete offOf(r)[c.dataset.id];
          else offOf(r)[c.dataset.id] = true;
          c.blur();
          render();
        }),
    );
    on(".pss-all", (r) => {
      const all = ticked(r).length === r.lines.length;
      S.f.pssOff[r.id] = all ? Object.fromEntries(r.lines.map((l) => [l.id, true])) : {};
      render();
    });
    on(".pss-mail", mailForm);
    on(".pss-print", print);
    on(".pss-save", save);
  }
  return { tick, sent, bar, wire };
})();
