/* ================= SPAN CHART: span tables James brings in (his TDUK / TRADA sheets), and which timber does a span ================= */
import { calcSave, calcState, fmtN, numv } from "./calculator.js";
import { spsTables } from "./span-sums.js";
import { bossFirst } from "../core/company-names.js";
import { $, esc, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, ownerMode } from "../core/state.js";
import { uploadFile } from "../files/files.js";
import { loadPdfJs, openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
export { calcSpans };
/* James (Nov 2026): "Timber capacity chart … floor joists and rafters, work them out from TRADA" – and he gave his
   Timber Development UK C24 span tables sheet. Calculator › Span chart: he adds the sheet (PDF or a photo of a page)
   once – Claude reads each table on it into the chart (the title, the grade, the dead-load bands, the spacings and
   every size's maximum clear span) for him to check, and the sheet itself is kept to open beside it; or ✎ Type one
   in. Then pick the table (Floor joists, Rafters …), the dead load and the span: for each spacing, the sizes that
   do it – the smallest first – with how much spare. The tables are his data (settings/spans, readable by the team,
   written by James), not part of the app – they're the publisher's figures. A guide only: the sheet's own notes
   apply, and an engineer checks anything out of the ordinary. */
const SPC = { data: null, loading: null };
async function spcLoad() {
  if (SPC.data) return SPC.data;
  if (!SPC.loading)
    SPC.loading = S.db
      .doc("settings/spans")
      .get()
      .then((d) => (SPC.data = d.exists ? d.data() : { tables: [] }))
      .catch(() => (SPC.data = { tables: [] }));
  return SPC.loading;
}
async function spcSave(d) {
  const rec = Object.assign({}, d, { updated: Date.now() });
  await S.db.doc("settings/spans").set(rec);
  SPC.data = rec;
}
const spcSize = (s) =>
  String(s || "")
    .replace(/\s*mm\s*$/i, "")
    .replace(/\s*[x×]\s*/i, "×")
    .trim();
const spcArea = (s) => {
  const m = /(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)/.exec(String(s || ""));
  return m ? +m[1] * +m[2] : 0;
};
/* the chart */
async function calcSpans() {
  const B = $("calcbody");
  B.innerHTML = `<div class="who">Loading the span tables…</div>`;
  const D = await spcLoad();
  if ($("calcbody") !== B || !B.isConnected) return;
  const C = calcState();
  if (!C.spn) C.spn = { t: 0, load: 0, span: "" };
  const O = C.spn;
  /* the app's own worked-out tables first (calculators/span-sums.js), then any James has added */
  const T = spsTables().concat((D.tables || []).filter((t) => t && (t.rows || []).length));
  const owner = ownerMode();
  if (!T.length) {
    B.innerHTML = `<div class="notice">No span tables yet. ${owner ? "Add your span table sheet (a PDF, or a photo of a page) – the app reads every table on it for you to check – or type one in." : "Ask " + esc(bossFirst()) + " to add the span tables."}</div>
      ${owner ? `<div class="actions"><label class="btn primary fpkw">📄 Add a span table sheet<input type="file" class="fpick" id="spc-file" accept="application/pdf,image/*,.json,application/json" aria-label="Add a span table sheet"></label><button type="button" class="btn" id="spc-type">✎ Type one in</button></div>` : ""}`;
    spcWireAdd();
    return;
  }
  const ti = Math.min(Math.max(0, +O.t || 0), T.length - 1);
  const t = T[ti];
  const li = Math.min(Math.max(0, +O.load || 0), (t.loads || [""]).length - 1);
  const need = numv(O.span);
  const spc = t.spacings && t.spacings.length ? t.spacings : [400, 450, 600];
  const val = (r, si) => +(((r.spans || [])[li] || [])[si] || 0);
  const rows = (t.rows || []).slice().sort((a, b) => spcArea(a.size) - spcArea(b.size));
  const best = spc.map((sp, si) => {
    const ok = rows.filter((r) => val(r, si) >= need - 1e-9 && val(r, si) > 0);
    ok.sort((a, b) => spcArea(a.size) - spcArea(b.size) || val(a, si) - val(b, si));
    return ok.slice(0, 3);
  });
  B.innerHTML = `<div class="spc-tabs" role="group" aria-label="Which table">${T.map((x, i) => `<button type="button" class="pillbtn spc-t" data-i="${i}" aria-pressed="${i === ti}">${esc(x.title || "Span table")}${x.grade ? " · " + esc(x.grade) : ""}</button>`).join("")}</div>
    ${t.note ? `<div class="who">${esc(t.note)}</div>` : ""}
    ${(t.loads || []).length > 1 ? `<div class="flabel">Dead load</div><div class="spc-tabs" role="group" aria-label="Dead load">${t.loads.map((l, i) => `<button type="button" class="pillbtn spc-l" data-i="${i}" aria-pressed="${i === li}">${esc(l)}</button>`).join("")}</div>` : ""}
    <div class="spc-in"><label for="spc-span">Clear span you need (m)<input id="spc-span" inputmode="decimal" value="${esc(O.span || "")}" placeholder="e.g. 3.9"></label></div>
    <div class="spc-best">${
      need > 0
        ? spc
            .map(
              (sp, si) =>
                `<div class="spc-col"><b>${sp} mm centres</b>${best[si].length ? best[si].map((r, k) => `<div class="spc-hit${k ? "" : " spc-first"}"><b>${esc(spcSize(r.size))}</b><span>${fmtN(val(r, si), 2)} m · ${fmtN(val(r, si) - need, 2)} m spare</span></div>`).join("") : `<div class="who">Nothing in this table spans ${fmtN(need, 2)} m at ${sp} mm – closer centres, a bigger section or an engineer's beam.</div>`}</div>`,
            )
            .join("")
        : `<div class="who">Put in the span to see the sizes that do it.</div>`
    }</div>
    <details class="spc-full"><summary>The whole table</summary><div class="tblwrap"><table class="fltbl"><thead><tr><th>Size</th>${spc.map((sp) => `<th style="text-align:right">${sp}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(spcSize(r.size))}</td>${spc.map((sp, si) => `<td style="text-align:right"${need > 0 && val(r, si) >= need ? ' class="spc-ok"' : ""}>${val(r, si) ? fmtN(val(r, si), 2) : "–"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>
    <div class="who" style="margin-top:10px">${t.builtin ? "Maximum clear spans worked out by the app (Eurocode 5, solid C24 timber, simply supported, joists at the centres shown, load-sharing). Our own sums, kept on the safe side – not a published table. A guide only: anything unusual (point loads, openings, notches, trimmers, other loads) needs an engineer, and Building Control may ask for calculations." : `Maximum clear spans from ${t.source ? esc(t.source) : "your span table"}. A guide only: the sheet's own notes and loads apply; anything unusual (point loads, openings, notches, other loads) needs an engineer.`}</div>
    <div class="actions">${D.assetId ? `<button type="button" class="btn" id="spc-src">📄 Open the sheet</button>` : ""}${owner ? `<label class="btn fpkw">📄 Add another sheet<input type="file" class="fpick" id="spc-file" accept="application/pdf,image/*,.json,application/json" aria-label="Add a span table sheet"></label><button type="button" class="btn" id="spc-type">✎ Type one in</button>${t.builtin ? "" : `<button type="button" class="linkdanger" id="spc-del">Remove this table</button>`}` : ""}</div>`;
  B.querySelectorAll(".spc-t").forEach(
    (b) =>
      (b.onclick = () => {
        O.t = +b.dataset.i;
        O.load = 0;
        calcSave();
        calcSpans();
      }),
  );
  B.querySelectorAll(".spc-l").forEach(
    (b) =>
      (b.onclick = () => {
        O.load = +b.dataset.i;
        calcSave();
        calcSpans();
      }),
  );
  /* kept as it's typed, so a redraw doesn't lose it; the sizes update when you finish */
  $("spc-span").oninput = () => {
    O.span = $("spc-span").value;
    calcSave();
  };
  $("spc-span").onchange = () => {
    O.span = $("spc-span").value;
    calcSave();
    calcSpans();
  };
  if ($("spc-src"))
    $("spc-src").onclick = () =>
      openFile(D.assetId, D.sourceName || "Span tables.pdf", "application/pdf");
  if ($("spc-del"))
    $("spc-del").onclick = async () => {
      const b = $("spc-del");
      if (b.dataset.sure !== "1") {
        b.dataset.sure = "1";
        b.textContent = "Tap again to remove " + (t.title || "it");
        return;
      }
      try {
        await spcSave(Object.assign({}, D, { tables: (D.tables || []).filter((x) => x !== t) }));
        O.t = 0;
        calcSave();
        calcSpans();
      } catch (e) {
        toast("Couldn't save. Check your connection.");
      }
    };
  spcWireAdd();
}
function spcWireAdd() {
  if ($("spc-file"))
    $("spc-file").onchange = (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (f) spcRead(f);
    };
  if ($("spc-type")) $("spc-type").onclick = () => spcType();
}
/* the sheet → pictures of its pages → Claude reads the tables */
async function spcRead(file) {
  /* a span table file (the tables already read, e.g. from Claude Code) – works on our own hosting too, where the app
     can't read a PDF itself */
  if (/json/i.test(file.type) || /.json$/i.test(file.name || "")) return spcReadFile(file);
  let sample = null;
  try {
    sample = await window.claude.use("sample");
  } catch (e) {}
  if (!sample) {
    toast("Reading span tables needs the claude.ai app – type the table in instead");
    return spcType();
  }
  toast("Reading the span tables…");
  const pics = [];
  try {
    if (/pdf/i.test(file.type) || /\.pdf$/i.test(file.name || "")) {
      await loadPdfJs();
      const pdf = await window.pdfjsLib.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
      }).promise;
      for (let p = 1; p <= Math.min(pdf.numPages, 12); p++) {
        const pg = await pdf.getPage(p);
        const v0 = pg.getViewport({ scale: 1 });
        const vp = pg.getViewport({ scale: 1600 / Math.max(v0.width, v0.height) });
        const cv = document.createElement("canvas");
        cv.width = Math.round(vp.width);
        cv.height = Math.round(vp.height);
        const g = cv.getContext("2d");
        g.fillStyle = "#fff";
        g.fillRect(0, 0, cv.width, cv.height);
        await pg.render({ canvasContext: g, viewport: vp }).promise;
        pics.push(await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.88)));
      }
    } else pics.push(file);
  } catch (e) {
    toast("Couldn't open that file");
    return;
  }
  const prompt = `This is a page from a timber span table sheet. If it has a span table, reply with JSON only:
{"tables":[{"title": e.g. "Domestic floor joists", "grade": e.g. "C24", "note": the imposed load and any other condition written above the table, in a few words, "loads": the dead-load column headings in order, e.g. ["Gk ≤ 0.25 kN/m²","Gk ≤ 0.5 kN/m²"], "spacings": the centre-to-centre spacings in mm in order, e.g. [400,450,600], "rows":[{"size": e.g. "45x195", "spans": one array per dead-load heading, each with the maximum clear span in metres for each spacing, e.g. [[4.13,4.13,3.97],[4.13,4.11,3.74]]}]}]}
Copy every number exactly as printed. If the page has no span table, reply {"tables":[]}.`;
  const found = [];
  for (const b of pics) {
    try {
      const j = await sample.json(prompt, { images: [b], modelTier: "default" });
      (j && Array.isArray(j.tables) ? j.tables : []).forEach((t) => {
        const rows = (t.rows || [])
          .map((r) => ({
            size: spcSize(r.size),
            spans: (r.spans || []).map((a) => (Array.isArray(a) ? a.map((x) => +x || 0) : [])),
          }))
          .filter((r) => r.size && r.spans.length);
        if (rows.length)
          found.push({
            id: newId(),
            title: String(t.title || "Span table").slice(0, 60),
            grade: String(t.grade || "").slice(0, 10),
            note: String(t.note || "").slice(0, 200),
            loads: (t.loads || []).map((x) => String(x).slice(0, 40)),
            spacings: (t.spacings || []).map((x) => +x || 0).filter(Boolean),
            rows,
            source: file.name || "",
          });
      });
    } catch (e) {}
  }
  if (!found.length) {
    toast("No span tables found in that – type one in instead");
    return;
  }
  let assetId = "";
  try {
    assetId = (await uploadFile(file, file.name || "Span tables.pdf")).id;
  } catch (e) {}
  spcConfirm(found, assetId, file.name);
}
function spcClean(t, src) {
  const rows = (t.rows || [])
    .map((r) => ({
      size: spcSize(r.size),
      spans: (r.spans || []).map((a) => (Array.isArray(a) ? a.map((x) => +x || 0) : [])),
    }))
    .filter((r) => r.size && r.spans.length);
  return rows.length
    ? {
        id: newId(),
        title: String(t.title || "Span table").slice(0, 60),
        grade: String(t.grade || "").slice(0, 10),
        note: String(t.note || "").slice(0, 200),
        loads: (t.loads || []).map((x) => String(x).slice(0, 40)),
        spacings: (t.spacings || []).map((x) => +x || 0).filter(Boolean),
        rows,
        source: String(t.source || src || "").slice(0, 120),
      }
    : null;
}
async function spcReadFile(file) {
  let j = null;
  try {
    j = JSON.parse(await file.text());
  } catch (e) {}
  const found = ((j && Array.isArray(j.tables) && j.tables) || [])
    .map((t) => spcClean(t, file.name))
    .filter(Boolean);
  if (!found.length) {
    toast("No span tables in that file");
    return;
  }
  spcConfirm(found, "", file.name);
}
function spcConfirm(found, assetId, fileName) {
  const file = { name: fileName || "" };
  openSheet(
    `<h3 id="sheettitle">🪵 ${found.length} span table${found.length === 1 ? "" : "s"} found</h3>
    <div class="who">Check them against the sheet, then save. You can open the sheet from the chart any time.</div>
    ${found.map((t) => `<div class="drow"><span><b>${esc(t.title)}</b>${t.grade ? " · " + esc(t.grade) : ""}<span class="who"> · ${t.rows.length} sizes · ${(t.loads || []).length || 1} dead load${(t.loads || []).length === 1 ? "" : "s"}</span></span><span>${esc(t.rows[0].size)}: ${esc(((t.rows[0].spans || [])[0] || []).join(" / "))} m</span></div>`).join("")}
    ${formFoot(false, "Save them to the span chart")}`,
    async () => {
      const D = await spcLoad();
      const keep = (D.tables || []).filter(
        (x) => !found.some((f) => f.title === x.title && f.grade === x.grade),
      );
      try {
        await spcSave(
          Object.assign({}, D, {
            tables: keep.concat(found),
            assetId: assetId || D.assetId || "",
            sourceName: assetId ? file.name : D.sourceName || "",
          }),
        );
        closeForm();
        toast("Span tables saved");
        /* open the first one just added (the app's own tables come first) */
        const C = calcState();
        C.spn = Object.assign({}, C.spn, { t: spsTables().length + keep.length, load: 0 });
        calcSave();
        calcSpans();
      } catch (e) {
        showErr("Couldn't save. Check your connection.");
      }
    },
  );
}
/* ✎ Type one in: one line per size, the spans for each dead load and spacing in order */
function spcType() {
  openSheet(
    `<h3 id="sheettitle">✎ Type in a span table</h3>
    <label for="spt-title">Which table<input id="spt-title" maxlength="60" placeholder="e.g. Floor joists"></label>
    <div class="grid2"><label for="spt-grade">Grade<input id="spt-grade" maxlength="10" placeholder="C24"></label><label for="spt-sp">Spacings (mm)<input id="spt-sp" value="400, 450, 600"></label></div>
    <label for="spt-loads">Dead-load columns, in order<input id="spt-loads" placeholder="e.g. up to 0.25, up to 0.5, up to 1.25 kN/m²"></label>
    <label for="spt-note">Conditions (optional)<input id="spt-note" maxlength="200" placeholder="e.g. Imposed load 1.5 kN/m²"></label>
    <label for="spt-rows">One line per size: the size, then the spans in metres – every spacing for the first dead load, then the next<textarea id="spt-rows" rows="8" placeholder="45x195 4.13 4.13 3.97 4.13 4.11 3.74"></textarea></label>
    ${formFoot(false, "Save to the span chart")}`,
    async () => {
      const sp = $("spt-sp")
        .value.split(/[ ,]+/)
        .map((x) => +x)
        .filter(Boolean);
      const loads = $("spt-loads")
        .value.split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      const nL = Math.max(1, loads.length);
      const rows = $("spt-rows")
        .value.split("\n")
        .map((l) => l.trim().split(/\s+/))
        .filter((a) => a.length > 1)
        .map((a) => {
          const v = a.slice(1).map((x) => +x || 0);
          const spans = [];
          for (let i = 0; i < nL; i++) spans.push(v.slice(i * sp.length, (i + 1) * sp.length));
          return { size: spcSize(a[0]), spans };
        });
      if (!$("spt-title").value.trim()) return showErr("Say which table it is");
      if (!sp.length || !rows.length) return showErr("Put the spacings and at least one size");
      const D = await spcLoad();
      try {
        await spcSave(
          Object.assign({}, D, {
            tables: (D.tables || []).concat([
              {
                id: newId(),
                title: $("spt-title").value.trim(),
                grade: $("spt-grade").value.trim(),
                note: $("spt-note").value.trim(),
                loads,
                spacings: sp,
                rows,
                source: "typed in",
              },
            ]),
          }),
        );
        closeForm();
        toast("Saved to the span chart");
        const C = calcState();
        C.spn = Object.assign({}, C.spn, {
          t: spsTables().length + (D.tables || []).length,
          load: 0,
        });
        calcSave();
        calcSpans();
      } catch (e) {
        showErr("Couldn't save. Check your connection.");
      }
    },
    "spt-title",
  );
}
