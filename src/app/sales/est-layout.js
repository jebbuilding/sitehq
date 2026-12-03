/* ================= EST LAYOUT: how an estimate shows its prices, and PDFs or pictures added to the end ================= */
import { $, esc, toast } from "../core/helpers.js";
import { uploadFile } from "../files/files.js";
import { shrinkImage } from "../safety/training.js";
export { ESL };
/* James (Dec 2026): "in estimate allow me choices for layout like basic, the breakdown with each cost next to it and
   extras something like that should be options", and "a way to add pdfs to it". On the estimate screen the layouts
   are picture tiles (the total only, each heading's total, every line, a table with each cost next to it, or sections
   like his Word estimate), with + Add an optional extra next to them. On estimates and invoices, 📎 Add PDFs or
   pictures: each goes on the end of the PDF page for page, after the terms (kept on the record as addPdfs
   [{ id, name }]). The layout is kept in a hidden #sd-bd so the rest of the screen reads it as before. */
const ESL = (() => {
  const LAYOUTS = [
    ["total", "Basic", "Just the total, + VAT and Inc VAT"],
    ["head", "Headings", "Each heading with its total"],
    ["table", "Breakdown table", "Every cost next to it – qty, rate, amount"],
    ["all", "Every line", "Each line and its price, as a list"],
    ["sections", "Sections", "Each section with its work and total, like my Word estimate"],
  ];
  /* a tiny drawing of each layout: bars for text, a darker bar for a price */
  const MINI = {
    total: "<i></i><i class=s></i><b class=t></b>",
    head: "<i></i><span><i class=s></i><b></b></span><span><i class=s></i><b></b></span><b class=t></b>",
    table:
      "<em></em><span><i class=s></i><b></b></span><span class=z><i class=s></i><b></b></span><span><i class=s></i><b></b></span><b class=t></b>",
    all: "<i class=s></i><span><i class=x></i><b></b></span><span><i class=x></i><b></b></span><span><i class=x></i><b></b></span><b class=t></b>",
    sections:
      "<i class=s></i><i class=x></i><i class=x></i><b class=t></b><i class=s></i><i class=x></i>",
  };
  let att = [];
  /* the layout tiles (estimates) */
  function layHtml(d) {
    return `<div class="flabel" id="esl-lab">How the estimate shows the prices</div>
      <div class="esl-tiles" role="radiogroup" aria-labelledby="esl-lab">${LAYOUTS.map(
        ([k, l, s]) =>
          `<button type="button" class="esl-tile" role="radio" data-v="${k}" aria-checked="${d.bd === k}"><span class="esl-mini" aria-hidden="true">${MINI[k]}</span><b>${esc(l)}</b><span class="who">${esc(s)}</span></button>`,
      ).join("")}</div>
      <input type="hidden" id="sd-bd" value="${esc(d.bd || "all")}">
      <div class="sd-acts"><button type="button" class="btn" id="esl-opt">+ Add an optional extra</button><span class="who esl-optw">Shown on its own with its price, not in the total – the client can choose it</span></div>`;
  }
  /* the PDFs and pictures added to the end (estimates and invoices) */
  function attHtml(d, est) {
    att = (d.addPdfs || []).filter((a) => a && a.id).map((a) => Object.assign({}, a));
    return `<section class="card esl-att" id="esl-att"><b>📎 PDFs and pictures added to the end</b>
      <div class="who">Drawings, a brochure, a supplier's spec – each goes on the end of the ${est ? "estimate" : "invoice"} PDF, page for page${est ? ", after your terms" : ""}.</div>
      <div class="esl-list" id="esl-list"></div>
      <span class="btn sd-filebtn">📎 Add PDFs or pictures<input type="file" id="esl-file" data-cam="1" multiple accept="application/pdf,.pdf,image/*" aria-label="Add PDFs or pictures to the end"></span></section>`;
  }
  function list() {
    const el = $("esl-list");
    if (!el) return;
    el.innerHTML = att.length
      ? att
          .map(
            (a, i) =>
              `<div class="esl-row"><span>${/pdf/i.test(a.name || "") ? "📕" : "🖼️"} ${esc(a.name || "File")}</span><span>${i ? `<button type="button" class="pillbtn esl-up" data-i="${i}" aria-label="Move ${esc(a.name || "file")} up">▲</button>` : ""}<button type="button" class="pillbtn esl-del" data-i="${i}" aria-label="Take ${esc(a.name || "file")} off">✕</button></span></div>`,
          )
          .join("")
      : `<div class="who">Nothing added yet.</div>`;
    el.querySelectorAll(".esl-del").forEach(
      (b) =>
        (b.onclick = () => {
          att.splice(+b.dataset.i, 1);
          list();
        }),
    );
    el.querySelectorAll(".esl-up").forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.i;
          [att[i - 1], att[i]] = [att[i], att[i - 1]];
          list();
        }),
    );
  }
  /* addExtra(): puts a new optional section on the estimate */
  function wire(addExtra) {
    document.querySelectorAll(".esl-tile").forEach(
      (b) =>
        (b.onclick = () => {
          document
            .querySelectorAll(".esl-tile")
            .forEach((x) => x.setAttribute("aria-checked", String(x === b)));
          $("sd-bd").value = b.dataset.v;
        }),
    );
    if ($("esl-opt")) $("esl-opt").onclick = addExtra;
    list();
    $("esl-file").onchange = async (e) => {
      const fs = [...e.target.files];
      e.target.value = "";
      if (!fs.length) return;
      toast("Adding " + (fs.length > 1 ? fs.length + " files" : fs[0].name) + "…");
      for (const f of fs) {
        try {
          const pic = /^image\//.test(f.type);
          const name = pic ? f.name.replace(/\.\w+$/, "") + ".jpg" : f.name || "file.pdf";
          const blob = pic ? await shrinkImage(f, 2400) : f;
          const up = await uploadFile(blob, name);
          const id = up && up.id ? up.id : up;
          att.push({ id, name });
        } catch (er) {
          toast((f.name || "A file") + " couldn't be added – check you have signal");
        }
      }
      list();
      toast("Added – it goes on the end of the PDF when you save");
    };
  }
  const read = () => att.map((a) => ({ id: a.id, name: a.name || "" }));
  return { layHtml, attHtml, wire, read };
})();
