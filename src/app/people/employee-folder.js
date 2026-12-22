/* ================= EMPLOYEE FOLDER: each person's papers in one folder – what should be on file, letters to make, and every document ================= */
import { $, esc, iso, parse } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { uploadFile } from "../files/files.js";
import { openBlob } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf, roleOf } from "../owner/owner.js";
import { PSL } from "./payslips.js";
import { openPdoc, pdocRow, pdocsOf, wirePdocs } from "./personal-documents.js";
import { openPromptSender } from "./reminders.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { lhFinish, lhFrame } from "../sales/letterhead-setup.js";
import { sdTaxYear } from "../sales/sales-calc.js";
export { EMF };
/* James, Dec 2026: "in Employee folder give prompts that make it easily like employment reference, P60, thing liking
   that but open into the folder first so it doesn't clutter up the important information". On the team page each
   person's card has one 📁 button with how many documents they have; it opens their folder:
   - ✍️ Make a letter: an employment (or work) reference, and for an employee a confirmation of employment (for a
     mortgage, a landlord or a bank) – on the letterhead, from their details and the timesheets, kept in the folder;
   - What should be on file: for an employee the contract, right to work, P45 from their last job, the P60 for the last
     tax year and payslips; for a subbie the agreement and a CIS statement; a driving licence if they drive – each with
     ✓ or 📤 Add;
   - every document they have, with Ask for a document and Upload one for them.
   Letters are saved like the other personal documents (sheets/{id}/signoffs/pd-*, kind "reference" or "letter"),
   so they can see them in their own documents too. */
const EMF = (() => {
  const isEmp = (id) => roleOf(id) === "employee";
  /* their first and last day on the timesheets */
  function workDates(id) {
    const d = (S.data.entries[id] || [])
      .filter((e) => e.date)
      .map((e) => e.date)
      .sort();
    return { first: d[0] || "", last: d[d.length - 1] || "" };
  }
  /* what should be on file, and whether it is */
  function checklist(id, list) {
    const det = (S.team[id] && S.team[id].details) || {};
    const has = (k, since) => list.some((x) => x.kind === k && (!since || x.created >= since));
    const today = iso(new Date());
    const ty = sdTaxYear(today);
    const out = [];
    if (isEmp(id)) {
      out.push(["contract", "Employment contract", has("contract")]);
      out.push(["rtw", "Right to work (passport or share code)", has("rtw") || has("passport")]);
      out.push(["p45", "P45 from their last job (or a starter checklist)", has("p45")]);
      /* the P60 for the tax year just gone comes out by 31 May */
      if (today >= `${ty}-05-31`)
        out.push([
          "p60",
          `P60 for ${ty - 1}–${String(ty).slice(2)}`,
          has("p60", new Date(`${ty}-04-06T00:00:00`).getTime()),
        ]);
      out.push(["payslip", "Payslips", has("payslip")]);
    } else {
      out.push(["subagree", "Subcontractor agreement", has("subagree")]);
      out.push(["cis", "CIS payment and deduction statement", has("cis")]);
    }
    if (det.driving === "Yes") out.push(["licence", "Driving licence", has("licence")]);
    return out;
  }
  function btnHtml(id, n) {
    return `<button type="button" class="btn emf-open" data-w="${esc(id)}">📁 ${isEmp(id) ? "Employee" : "Their"} folder <span class="who">${n} document${n === 1 ? "" : "s"}</span></button>`;
  }
  function open(id) {
    const list = pdocsOf(S.data.signoffs[id]);
    const det = (S.team[id] && S.team[id].details) || {};
    const ck = checklist(id, list);
    const missing = ck.filter((c) => !c[2]).length;
    openViewer(`<div class="emf"><div class="vhead"><b>📁 ${esc(nameOf(id))}</b></div>
      <div class="who">${esc([isEmp(id) ? "Employed" : "Self-employed or company", det.trade].filter(Boolean).join(" · "))}</div>
      <div class="flabel">✍️ Make a letter</div>
      <div class="emf-make"><button type="button" class="btn" id="emf-ref">✍️ ${isEmp(id) ? "Employment" : "Work"} reference</button>${isEmp(id) ? '<button type="button" class="btn" id="emf-conf">📄 Confirmation of employment</button>' : ""}</div>
      <div class="flabel">What should be on file${missing ? ` – ${missing} missing` : " – all there"}</div>
      ${ck
        .map(
          ([k, l, ok]) =>
            `<div class="emf-ck ${ok ? "emf-ok" : "emf-miss"}"><span>${ok ? "✓" : "○"} ${esc(l)}</span>${ok ? "" : `<button type="button" class="pillbtn emf-add" data-k="${k}">📤 Add</button>`}</div>`,
        )
        .join("")}
      <div class="flabel">All their documents (${list.length})</div>
      <div class="pdbox">${list.map((x) => pdocRow(x, true)).join("") || '<div class="nothing">No documents yet.</div>'}</div>
      <div class="actions"><button type="button" class="pillbtn" id="emf-ask">Ask for a document</button><button type="button" class="pillbtn" id="emf-up">Upload one for them</button></div></div>`);
    const again = () => setTimeout(() => open(id), 400);
    wirePdocs(document.querySelector(".emf .pdbox"), list, id, true, again);
    document
      .querySelectorAll(".emf-add")
      .forEach(
        (b) =>
          (b.onclick = () =>
            b.dataset.k === "payslip" ? PSL.open(id) : openPdoc(b.dataset.k, id, again)),
      );
    $("emf-ask").onclick = () => openPromptSender([id], { form: "persdoc", ref: "licence" });
    $("emf-up").onclick = () => openPdoc("licence", id, again);
    $("emf-ref").onclick = () => letter(id, "reference");
    if ($("emf-conf")) $("emf-conf").onclick = () => letter(id, "confirm");
  }
  const QUALS = [
    ["rel", "Reliable and on time"],
    ["qual", "Good quality work"],
    ["safe", "Works safely"],
    ["team", "Gets on well with the team and with clients"],
    ["again", "We would happily work with them again"],
  ];
  function letter(id, kind) {
    const det = (S.team[id] && S.team[id].details) || {};
    const wd = workDates(id);
    const ref = kind === "reference";
    openSheet(
      `<h3 id="sheettitle">${ref ? "✍️ Reference" : "📄 Confirmation of employment"} – ${esc(nameOf(id))}</h3>
      <label for="emf-to">Who it's for (optional)<input id="emf-to" maxlength="120" placeholder="${ref ? "e.g. ABC Construction Ltd – leave blank for To whom it may concern" : "e.g. Nationwide Building Society"}"></label>
      <label for="emf-job">Job<input id="emf-job" maxlength="80" value="${esc(det.trade || "")}"></label>
      <div class="grid2"><label for="emf-from">Started<input id="emf-from" type="date" value="${esc(wd.first)}"></label>${ref ? `<label for="emf-end">Finished (blank if still with you)<input id="emf-end" type="date"></label>` : `<label for="emf-hrs">Hours a week<input id="emf-hrs" inputmode="decimal" maxlength="5" value="40"></label>`}</div>
      ${
        ref
          ? `<fieldset class="emf-q"><legend>What to say about them</legend>${QUALS.map(([k, l]) => `<label class="tick"><input type="checkbox" class="emf-qk" value="${k}" checked> <span>${esc(l)}</span></label>`).join("")}</fieldset>`
          : `<div class="grid2"><label for="emf-pay">Pay £ (optional)<input id="emf-pay" inputmode="decimal" maxlength="10"></label><label for="emf-per">Per<select id="emf-per"><option value="hour">hour</option><option value="year">year</option></select></label></div>
        <label class="tick"><input type="checkbox" id="emf-perm" checked> <span>Permanent, not on notice</span></label>`
      }
      <label for="emf-more">Anything to add (optional)<textarea id="emf-more" maxlength="800"></textarea></label>
      <label class="tick"><input type="checkbox" id="emf-keep" checked> <span>Keep a copy in their folder</span></label>
      ${formFoot(false, "Make the letter")}`,
      async () => {
        const v = {
          to: $("emf-to").value.trim(),
          job: $("emf-job").value.trim(),
          from: $("emf-from").value,
          more: $("emf-more").value.trim(),
        };
        if (!v.from) return showErr("Put the day they started.");
        if (ref) {
          v.end = $("emf-end").value;
          v.q = [...document.querySelectorAll(".emf-qk:checked")].map((x) => x.value);
        } else {
          v.hrs = $("emf-hrs").value.trim();
          v.pay = $("emf-pay").value.trim();
          v.per = $("emf-per").value;
          v.perm = $("emf-perm").checked;
        }
        const keep = $("emf-keep").checked;
        $("f-save").disabled = true;
        let p;
        try {
          p = await pdf(id, kind, v);
          if (keep) {
            const a = await uploadFile(p.blob, p.name);
            await S.db.doc("sheets/" + id + "/signoffs/pd-" + newId()).set({
              type: "persdoc",
              kind: ref ? "reference" : "letter",
              label: ref ? "" : "Confirmation of employment",
              number: "",
              expires: "",
              note: v.to ? "For " + v.to : "",
              photos: [a.id],
              types: ["application/pdf"],
              names: [p.name],
              created: Date.now(),
              byOwner: true,
            });
          }
        } catch (e) {
          $("f-save").disabled = false;
          return showErr("Couldn't make the letter. Check your connection.");
        }
        closeForm();
        openBlob(p.blob, p.name);
      },
      "emf-to",
    );
  }
  const long = (d) =>
    parse(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  async function pdf(id, kind, v) {
    await loadJsPdf();
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    const LH = await lhFrame();
    const co = coData();
    const det = (S.team[id] && S.team[id].details) || {};
    const name = det.fullName || nameOf(id);
    const first = String(name).split(/\s+/)[0];
    const M = 22,
      W = 210;
    let y = LH.top || 18;
    if (!LH.pics) {
      doc.setFillColor(...BRGB());
      doc.rect(0, 0, W, 6, "F");
      await pdfLogo(doc, W - M, 10, 50, 22);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text(co.name || "", M, 20);
      y = 40;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(long(iso(new Date())), W - M, y + 6, { align: "right" });
    y += 16;
    const para = (t, gap) => {
      const L = doc.splitTextToSize(t, W - 2 * M);
      doc.text(L, M, y);
      y += L.length * 5.6 + (gap == null ? 5 : gap);
    };
    para(v.to ? v.to : "To whom it may concern", 8);
    doc.setFont("helvetica", "bold");
    para(`${kind === "reference" ? "Reference" : "Confirmation of employment"}: ${name}`, 6);
    doc.setFont("helvetica", "normal");
    const emp = isEmp(id);
    const job = v.job ? `as a ${v.job}` : "";
    if (kind === "reference") {
      para(
        `${name} ${v.end ? "worked" : "has worked"} for ${co.name || "us"} ${job}${emp ? "" : " on a self-employed basis"} from ${long(v.from)}${v.end ? ` to ${long(v.end)}` : " and still works with us"}.`,
      );
      const say = {
        rel: `${first} is reliable and on time.`,
        qual: `${first}'s work is of a good standard.`,
        safe: `${first} works safely and follows site rules.`,
        team: `${first} gets on well with the rest of the team and with our clients.`,
      };
      const s = (v.q || []).filter((k) => say[k]).map((k) => say[k]);
      if (s.length) para(s.join(" "));
      if ((v.q || []).includes("again")) para(`We would happily work with ${first} again.`);
    } else {
      para(
        `This is to confirm that ${name} has been employed by ${co.name || "us"} ${job} since ${long(v.from)}${v.hrs ? `, working ${v.hrs} hours a week` : ""}.`,
      );
      if (v.pay)
        para(
          `${first}'s pay is £${(+String(v.pay).replace(/[^0-9.]/g, "") || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${v.per === "year" ? "a year" : "an hour"}, before tax.`,
        );
      if (v.perm) para(`${first}'s job is permanent and they are not under notice.`);
    }
    if (v.more) para(v.more);
    para(
      `If you need anything else, please contact me${co.mobile ? ` on ${co.mobile}` : ""}${co.email ? ` or at ${co.email}` : ""}.`,
      10,
    );
    para("Yours faithfully,", 18);
    doc.setFont("helvetica", "bold");
    para(co.owner || "", 0);
    doc.setFont("helvetica", "normal");
    para(co.name || "", 0);
    lhFinish(doc, LH);
    const what = kind === "reference" ? "Reference" : "Confirmation of employment";
    return { blob: doc.output("blob"), name: `${what} – ${name}.pdf` };
  }
  return { open, btnHtml, checklist, pdf };
})();
