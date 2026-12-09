/* ================= BUILDING REGULATIONS: every Approved Document (Parts A–T), the latest on gov.uk, and your own saved copies ================= */
import { $, esc, iso, toast } from "../core/helpers.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { openViewer } from "../core/viewer.js";
import { uploadErr, uploadFile } from "../files/files.js";
import { openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
export { BRG };
/* James (Dec 2026): "In paperwork can you add building documents and add all the parts and keep them updated for me to
   access when needed". Paperwork › 📘 Building regulations lists every Approved Document for England – what each part
   covers, when gov.uk last changed it, and 🌐 Open the latest (the gov.uk page always has the current version). 📎 Save a
   copy keeps a PDF in SiteHQ for site, with no signal needed; if a part has changed since the copy was saved, it says so
   (⚠ Newer version out).
   James (Dec 2026): "allow me to upload and update building regs manually if you dont do it and a way to keep me updated
   with updates and changes to them". So:
   – Keeping up: the page asks gov.uk itself (its public content API, which any page may read) when each part last
     changed and gov.uk's note of what changed – when the page opens, from 🔄 Check gov.uk now, and once a day from his
     Today page. A part that changed since he last looked shows 🆕 with the note, and Today shows "📘 Building regs
     changed" until he taps ✓ Got it. Where gov.uk can't be reached (no signal, or the claude.ai copy, which may block
     it) nothing changes and the page says when it last managed to check.
   – By hand: ✏️ Update by hand on any part sets the date it changed and a note (that counts like gov.uk's own date);
     ＋ Add a document to a part keeps extra documents on that part (James, Dec 2026: "allow me to add extra documents to
     building regs parts") – the same as ＋ Add a document, with Which part set;
     📎 Save a copy / Replace keeps his own PDF; ＋ Add a document adds anything else he wants with them (a guide, a
     British Standard, his building control's notes) – a name, what it's for, a link and/or a PDF.
   The built-in list (BRG_PARTS) has gov.uk's dates as of BRG_CHECKED; dates from gov.uk or by hand only move them on.
   Owner-only: todos/bregs (kind "bregs": copies { key: { assetId, name, type, at } }, live { key: { at, note } } from
   gov.uk, checkedAt, manual { key: { at, note } }, seen { key: date he last saw }, extra [{ id, title, covers, url,
   assetId, name, type, at }]). */
const BRG_CHECKED = "2026-12-07";
/* [key, part, title, what it covers, gov.uk last changed (YYYY-MM-DD), gov.uk page] */
const BRG_PARTS = [
  [
    "A",
    "Part A",
    "Structure",
    "Loading, ground movement, foundations, walls, lintels and beams, disproportionate collapse.",
    "2013-09-01",
    "structure-approved-document-a",
  ],
  [
    "B",
    "Part B",
    "Fire safety (volumes 1 and 2)",
    "Means of escape, fire doors, alarms, spread of fire, cavity barriers, fire service access. Volume 1 houses, volume 2 other buildings.",
    "2026-09-16",
    "fire-safety-approved-document-b",
  ],
  [
    "C",
    "Part C",
    "Site preparation and resistance to contaminants and moisture",
    "Clearing the site, contaminated land, radon, damp-proofing floors and walls, condensation, flooding.",
    "2013-09-03",
    "site-preparation-and-resistance-to-contaminates-and-moisture-approved-document-c",
  ],
  [
    "D",
    "Part D",
    "Toxic substances",
    "Cavity wall insulation with urea formaldehyde foam.",
    "2010-12-02",
    "toxic-substances-approved-document-d",
  ],
  [
    "E",
    "Part E",
    "Resistance to the passage of sound",
    "Sound insulation between homes, internal walls and floors, sound testing.",
    "2015-03-04",
    "resistance-to-sound-approved-document-e",
  ],
  [
    "F",
    "Part F",
    "Ventilation (volumes 1 and 2)",
    "Extract fans, trickle vents, background and purge ventilation, commissioning.",
    "2022-06-15",
    "ventilation-approved-document-f",
  ],
  [
    "G",
    "Part G",
    "Sanitation, hot water safety and water efficiency",
    "Bathrooms, unvented hot water, hot water temperature, water use per person.",
    "2024-10-01",
    "sanitation-hot-water-safety-and-water-efficiency-approved-document-g",
  ],
  [
    "H",
    "Part H",
    "Drainage and waste disposal",
    "Foul and rainwater drainage, building over sewers, septic tanks, bin storage.",
    "2010-12-04",
    "drainage-and-waste-disposal-approved-document-h",
  ],
  [
    "J",
    "Part J",
    "Combustion appliances and fuel storage systems",
    "Flues, chimneys, hearths, wood burners, oil and LPG tanks, carbon monoxide alarms.",
    "2022-09-30",
    "combustion-appliances-and-fuel-storage-systems-approved-document-j",
  ],
  [
    "K",
    "Part K",
    "Protection from falling, collision and impact",
    "Stairs, ladders, ramps, guarding and balustrades, glazing safety, windows and doors.",
    "2013-01-03",
    "protection-from-falling-collision-and-impact-approved-document-k",
  ],
  [
    "L",
    "Part L",
    "Conservation of fuel and power (volumes 1 and 2)",
    "Insulation U-values, windows and doors, heating, airtightness, extensions and renovations.",
    "2023-02-02",
    "conservation-of-fuel-and-power-approved-document-l",
  ],
  [
    "M",
    "Part M",
    "Access to and use of buildings (volumes 1 and 2)",
    "Level access, door widths, switches and sockets heights, accessible WCs.",
    "2024-10-01",
    "access-to-and-use-of-buildings-approved-document-m",
  ],
  [
    "O",
    "Part O",
    "Overheating",
    "Limiting solar gain and removing heat in new homes.",
    "2022-06-15",
    "overheating-approved-document-o",
  ],
  [
    "P",
    "Part P",
    "Electrical safety – dwellings",
    "Notifiable electrical work in homes, who can sign it off.",
    "2013-01-01",
    "electrical-safety-approved-document-p",
  ],
  [
    "Q",
    "Part Q",
    "Security – dwellings",
    "Doors and windows that resist break-in in new homes.",
    "2024-11-22",
    "security-in-dwellings-approved-document-q",
  ],
  [
    "R",
    "Part R",
    "Infrastructure for electronic communications",
    "Gigabit broadband ready ducting and connection points.",
    "2022-10-04",
    "infrastructure-for-electronic-communications-approved-document-r",
  ],
  [
    "S",
    "Part S",
    "Infrastructure for charging electric vehicles",
    "EV chargers and cable routes for new homes and major renovations.",
    "2023-04-17",
    "infrastructure-for-charging-electric-vehicles-approved-document-s",
  ],
  [
    "T",
    "Part T",
    "Toilet accommodation",
    "Separate single-sex and universal toilets in non-domestic buildings.",
    "2025-11-03",
    "toilet-accommodation-approved-document-t",
  ],
  [
    "7",
    "Regulation 7",
    "Materials and workmanship",
    "Using proper materials and doing the work in a workmanlike way.",
    "2018-11-29",
    "material-and-workmanship-approved-document-7",
  ],
];
const BRG_MORE = [
  [
    "All the parts in one (the merged Approved Documents)",
    "https://www.gov.uk/guidance/building-regulations-and-approved-documents-index",
  ],
  [
    "Manual to the Building Regulations",
    "https://www.gov.uk/government/publications/manual-to-the-building-regulations",
  ],
];
const BRG = (() => {
  const url = (slug) => "https://www.gov.uk/government/publications/" + slug;
  const api = (slug) => "https://www.gov.uk/api/content/government/publications/" + slug;
  const rec = () => (S.bregs && S.bregs[0]) || {};
  const sub = (k) => rec()[k] || {};
  /* his own documents: with a part (part: "B") they show on that part, without one under Your own documents */
  const extras = () => (Array.isArray(rec().extra) ? rec().extra : []);
  const day = (s) =>
    s
      ? new Date(String(s).slice(0, 10) + "T12:00:00").toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "";
  let checking = false,
    autoTried = "";
  /* when the part last changed, and the note: the newest of the built-in date, gov.uk's and his own */
  function changed(p) {
    let best = { at: p[4], note: "", from: "list" };
    const L = sub("live")[p[0]],
      M = sub("manual")[p[0]];
    if (L && L.at > best.at) best = { at: L.at, note: L.note || "", from: "gov.uk" };
    else if (L && L.at === best.at && L.note) best.note = L.note;
    if (M && M.at && M.at >= best.at) best = { at: M.at, note: M.note || "", from: "you" };
    return best;
  }
  /* changed since he last looked: newer than both the built-in date and what he has ticked ✓ Got it on */
  const isNew = (p) => changed(p).at > [p[4], sub("seen")[p[0]] || ""].sort().pop();
  const fresh = () => BRG_PARTS.filter(isNew);
  /* a saved copy older than the part's last change */
  const stale = (at, cp) => !!cp && iso(new Date(cp.at)) < at;
  async function save(ch) {
    const data = Object.assign(
      { copies: {}, live: {}, manual: {}, seen: {}, extra: [] },
      rec(),
      ch,
      { kind: "bregs", updated: Date.now() },
    );
    delete data.id;
    await S.db.doc("todos/bregs").set(data);
    S.bregs = [Object.assign({ id: "bregs" }, data)];
  }
  /* ask gov.uk when each part last changed; false if it can't be reached */
  async function check() {
    if (checking) return false;
    checking = true;
    try {
      const got = await Promise.all(
        BRG_PARTS.map(async (p) => {
          try {
            const r = await fetch(api(p[5]), { headers: { Accept: "application/json" } });
            if (!r.ok) return null;
            const j = await r.json();
            const at = String(j.public_updated_at || "").slice(0, 10);
            if (!/^\d{4}-\d\d-\d\d$/.test(at)) return null;
            const h = ((j.details || {}).change_history || [])[0] || {};
            return [p[0], { at, note: String(h.note || "").slice(0, 400) }];
          } catch (e) {
            return null;
          }
        }),
      );
      const ok = got.filter(Boolean);
      if (!ok.length) return false;
      const live = Object.assign({}, sub("live"));
      ok.forEach(([k, v]) => (live[k] = v));
      await save({ live, checkedAt: Date.now() });
      return true;
    } finally {
      checking = false;
    }
  }
  function cardHtml(p) {
    const cp = sub("copies")[p[0]],
      pd = extras().filter((x) => x.part === p[0]),
      ch = changed(p),
      nw = isNew(p);
    return `<div class="brg-card${nw ? " brg-new" : ""}" data-k="${esc(p[0])}"><div class="brg-h"><span class="brg-p">${esc(p[1])}</span><b>${esc(p[2])}</b>${nw ? '<span class="tag warn">🆕 Changed</span>' : ""}</div>
      <div class="who">${esc(p[3])}</div>
      <div class="who">Last changed ${esc(day(ch.at))}${ch.from === "you" ? " (you put this in)" : ""}${cp ? ` · your copy saved ${esc(day(iso(new Date(cp.at))))}` : ""}</div>
      ${ch.note ? `<div class="brg-note">${nw ? "<b>What changed:</b> " : ""}${esc(ch.note)}</div>` : ""}
      ${stale(ch.at, cp) ? `<div class="notice warn">⚠ Newer version out – it changed after your copy was saved. Open the latest and save the new one.</div>` : ""}
      <div class="actions"><a class="btn primary" href="${esc(url(p[5]))}" target="_blank" rel="noopener">🌐 Open the latest</a>${cp ? `<button type="button" class="btn brg-open">📄 My copy</button>` : ""}<label class="btn brg-f">📎 ${cp ? "Replace my copy" : "Save a copy"}<input type="file" accept="application/pdf,.pdf" class="brg-in" aria-label="Save a copy of ${esc(p[1])}"></label>${nw ? '<button type="button" class="btn brg-seen">✓ Got it</button>' : ""}<button type="button" class="pillbtn brg-man">✏️ Update by hand</button>${cp ? `<button type="button" class="linkdanger brg-x">Remove my copy</button>` : ""}</div>
      ${pd.length ? `<div class="brg-pds"><div class="flabel">Your documents for ${esc(p[1])}</div>${pd.map(docRow).join("")}</div>` : ""}<button type="button" class="pillbtn brg-padd">＋ Add a document to ${esc(p[1])}</button></div>`;
  }
  /* one of his documents on a part */
  function docRow(x) {
    return `<div class="brg-pd" data-x="${esc(x.id)}"><span class="brg-pdt"><b>📎 ${esc(x.title)}</b>${x.covers ? `<br><span class="who">${esc(x.covers)}</span>` : ""}</span>${x.url ? `<a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener">🌐 Link</a>` : ""}${x.assetId ? `<button type="button" class="btn brg-dopen">📄 Open</button>` : ""}<button type="button" class="pillbtn brg-ded" aria-label="Change ${esc(x.title)}">✏️</button></div>`;
  }
  function extraHtml(x) {
    return `<div class="brg-card" data-x="${esc(x.id)}"><div class="brg-h"><span class="brg-p">📎</span><b>${esc(x.title)}</b></div>
      ${x.covers ? `<div class="who">${esc(x.covers)}</div>` : ""}
      <div class="who">Added ${esc(day(iso(new Date(x.at || Date.now()))))}</div>
      <div class="actions">${x.url ? `<a class="btn primary" href="${esc(x.url)}" target="_blank" rel="noopener">🌐 Open the link</a>` : ""}${x.assetId ? `<button type="button" class="btn brg-dopen">📄 Open</button>` : ""}<button type="button" class="pillbtn brg-ded">✏️ Change</button></div></div>`;
  }
  function listHtml(q) {
    const w = String(q || "")
      .toLowerCase()
      .trim();
    const L = BRG_PARTS.filter(
      (p) =>
        !w ||
        (
          p[1] +
          " " +
          p[2] +
          " " +
          p[3] +
          " " +
          changed(p).note +
          " " +
          extras()
            .filter((x) => x.part === p[0])
            .map((x) => x.title + " " + (x.covers || ""))
            .join(" ")
        )
          .toLowerCase()
          .includes(w),
    );
    const X = extras().filter(
      (x) =>
        !x.part && (!w || ((x.title || "") + " " + (x.covers || "")).toLowerCase().includes(w)),
    );
    const old = BRG_PARTS.filter((p) => stale(changed(p).at, sub("copies")[p[0]])).length;
    const nw = fresh().length;
    return `${nw ? `<div class="notice warn">🆕 ${nw} part${nw === 1 ? " has" : "s have"} changed since you last looked – tap ✓ Got it once you've read it.</div>` : ""}${old ? `<div class="notice warn">⚠ ${old} of your saved copies ${old === 1 ? "is" : "are"} out of date.</div>` : ""}${L.map(cardHtml).join("")}${X.length ? `<div class="flabel">Your own documents</div>${X.map(extraHtml).join("")}` : ""}${L.length || X.length ? "" : '<div class="nothing">Nothing matches that.</div>'}`;
  }
  const checkedLine = () =>
    rec().checkedAt
      ? `Last checked with gov.uk ${esc(day(iso(new Date(rec().checkedAt))))} at ${esc(new Date(rec().checkedAt).toTimeString().slice(0, 5))}.`
      : `The list was last checked against gov.uk on ${esc(day(BRG_CHECKED))}.`;
  function open() {
    openViewer(`<div class="brg"><div class="vhead"><b>📘 Building regulations</b></div>
      <div class="who">Every Approved Document for England. 🌐 Open the latest always goes to the current version on gov.uk. Save a copy of the ones you use for site – it opens with no signal. SiteHQ checks gov.uk for changes every day and tells you on Today.</div>
      <div class="brg-chk"><span class="who" id="brg-when">${checkedLine()}</span><button type="button" class="btn" id="brg-check">🔄 Check gov.uk now</button><button type="button" class="btn" id="brg-add">＋ Add a document</button></div>
      <label for="brg-q">Find a part<input id="brg-q" type="search" placeholder="e.g. stairs, fire doors, U-value, drainage" autocomplete="off"></label>
      <div id="brg-list">${listHtml("")}</div>
      <div class="flabel">Also on gov.uk</div><div class="actions">${BRG_MORE.map(([t, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">🌐 ${esc(t)}</a>`).join("")}</div></div>`);
    $("brg-q").oninput = redraw;
    $("brg-check").onclick = () => checkNow(true);
    $("brg-add").onclick = () => extraForm(null);
    wire();
    /* opening the page checks too, if it hasn't today */
    if (!rec().checkedAt || iso(new Date(rec().checkedAt)) !== iso(new Date())) checkNow(false);
  }
  async function checkNow(loud) {
    const b = $("brg-check");
    if (b) {
      b.disabled = true;
      b.textContent = "🔄 Checking…";
    }
    const ok = await check();
    if (b) {
      b.disabled = false;
      b.textContent = "🔄 Check gov.uk now";
    }
    if (loud)
      toast(
        ok
          ? fresh().length
            ? "🆕 " + fresh().length + " changed – see the parts marked 🆕"
            : "Checked – nothing new on gov.uk"
          : "Couldn't reach gov.uk – try again with signal, or ✏️ Update by hand",
      );
    if ($("brg-when")) $("brg-when").innerHTML = checkedLine();
    redraw();
  }
  function manForm(p) {
    const M = sub("manual")[p[0]] || {};
    openSheet(
      `<h3 id="sheettitle">✏️ ${esc(p[1])} – update by hand</h3>
      <div class="who">If you know ${esc(p[1])} has changed (from building control, a trade magazine, or gov.uk), put in when and what. It counts the same as gov.uk's own date: your saved copy is flagged if it's older.</div>
      <label for="brg-mat">Date it changed<input type="date" id="brg-mat" value="${esc(M.at || "")}" required></label>
      <label for="brg-mnote">What changed (optional)<textarea id="brg-mnote" rows="3" maxlength="400" placeholder="e.g. New rules on second staircases">${esc(M.note || "")}</textarea></label>
      ${formFoot(!!M.at, "Save")}`,
      async () => {
        const at = $("brg-mat").value;
        if (!/^\d{4}-\d\d-\d\d$/.test(at)) return showErr("Put in the date it changed");
        const manual = Object.assign({}, sub("manual"));
        manual[p[0]] = { at, note: $("brg-mnote").value.trim(), by: Date.now() };
        const seen = Object.assign({}, sub("seen"));
        seen[p[0]] = at;
        await save({ manual, seen });
        closeForm();
        toast(p[1] + " updated");
        redraw();
      },
      "brg-mat",
    );
    armDelete(async () => {
      const manual = Object.assign({}, sub("manual"));
      delete manual[p[0]];
      await save({ manual });
      closeForm();
      redraw();
    });
  }
  function extraForm(x, part) {
    const e = x || { part: part || "" };
    openSheet(
      `<h3 id="sheettitle">${x ? "✏️ Change document" : "＋ Add a document"}</h3>
      <div class="who">Anything else you want with the building regs – a guide, a British Standard, your building control's notes, the Welsh or Scottish rules.</div>
      <label for="brg-xt">Name<input id="brg-xt" maxlength="120" required value="${esc(e.title || "")}" placeholder="e.g. LABC guide to loft conversions"></label>
      <label for="brg-xc">What it's for (optional)<input id="brg-xc" maxlength="200" value="${esc(e.covers || "")}"></label>
      <label for="brg-xp">Which part (optional)<select id="brg-xp"><option value="">None – keep it under Your own documents</option>${BRG_PARTS.map((p) => `<option value="${esc(p[0])}"${e.part === p[0] ? " selected" : ""}>${esc(p[1] + " – " + p[2])}</option>`).join("")}</select></label>
      <label for="brg-xu">Link (optional)<input id="brg-xu" type="url" maxlength="500" value="${esc(e.url || "")}" placeholder="https://…"></label>
      <label class="btn brg-f">📎 ${e.assetId ? "Replace the PDF" : "Add a PDF (optional)"}<input type="file" id="brg-xf" accept="application/pdf,.pdf"></label>
      <div class="who" id="brg-xfn">${e.assetId ? esc(e.name || "") : ""}</div>
      ${formFoot(!!x, x ? "Save" : "Add it")}`,
      async () => {
        const title = $("brg-xt").value.trim(),
          link = $("brg-xu").value.trim();
        const f = $("brg-xf").files && $("brg-xf").files[0];
        if (!title) return showErr("Give it a name");
        if (link && !/^https?:\/\//i.test(link)) return showErr("The link should start https://");
        if (!link && !f && !e.assetId) return showErr("Add a link or a PDF");
        const d = Object.assign({}, e, {
          id: e.id || newId(),
          title,
          covers: $("brg-xc").value.trim(),
          url: link,
          part: $("brg-xp").value,
          at: e.at || Date.now(),
        });
        if (f) {
          if (!S.assets) return showErr(uploadErr({ code: "not_granted" }));
          try {
            d.name = title.replace(/[\\/:*?"<>|]/g, "") + ".pdf";
            d.assetId = await uploadFile(f, d.name);
            d.type = f.type || "application/pdf";
          } catch (er) {
            return showErr(uploadErr(er));
          }
        }
        const extra = extras()
          .filter((y) => y.id !== d.id)
          .concat([d]);
        await save({ extra });
        closeForm();
        toast(title + (x ? " saved" : " added"));
        redraw();
      },
      "brg-xt",
    );
    $("brg-xf").onchange = () => {
      const f = $("brg-xf").files[0];
      $("brg-xfn").textContent = f ? f.name : "";
    };
    if (x)
      armDelete(async () => {
        await save({ extra: extras().filter((y) => y.id !== x.id) });
        closeForm();
        redraw();
      });
  }
  function wire() {
    document.querySelectorAll("#brg-list [data-x]").forEach((c) => {
      const x = () => extras().find((y) => y.id === c.dataset.x);
      const ob = c.querySelector(".brg-dopen");
      if (ob) ob.onclick = () => openFile(x().assetId, x().name, x().type);
      c.querySelector(".brg-ded").onclick = () => extraForm(x());
    });
    document.querySelectorAll("#brg-list .brg-card[data-k]").forEach((c) => {
      const k = c.dataset.k,
        p = BRG_PARTS.find((x) => x[0] === k);
      const cp = () => sub("copies")[k];
      const ob = c.querySelector(".brg-open");
      if (ob) ob.onclick = () => openFile(cp().assetId, cp().name, cp().type);
      c.querySelector(".brg-man").onclick = () => manForm(p);
      c.querySelector(".brg-padd").onclick = () => extraForm(null, k);
      const sb = c.querySelector(".brg-seen");
      if (sb)
        sb.onclick = async () => {
          const seen = Object.assign({}, sub("seen"));
          seen[k] = changed(p).at;
          await save({ seen });
          redraw();
        };
      const xb = c.querySelector(".brg-x");
      if (xb)
        xb.onclick = async () => {
          if (xb.dataset.armed !== "1") {
            xb.dataset.armed = "1";
            xb.textContent = "Sure?";
            return;
          }
          const copies = Object.assign({}, sub("copies"));
          delete copies[k];
          await save({ copies });
          redraw();
        };
      c.querySelector(".brg-in").onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        e.target.value = "";
        if (!f) return;
        if (!S.assets) return toast(uploadErr({ code: "not_granted" }));
        toast("Saving " + p[1] + "…");
        try {
          const nm = "Approved Document " + k + " – " + p[2] + ".pdf";
          const id = await uploadFile(f, nm);
          const copies = Object.assign({}, sub("copies"));
          copies[k] = { assetId: id, name: nm, type: f.type || "application/pdf", at: Date.now() };
          /* saving a new copy counts as having seen the change */
          const seen = Object.assign({}, sub("seen"));
          seen[k] = changed(p).at;
          await save({ copies, seen });
          toast(p[1] + " saved");
          redraw();
        } catch (x) {
          toast(uploadErr(x));
        }
      };
    });
  }
  function redraw() {
    if (!$("brg-list")) return;
    $("brg-list").innerHTML = listHtml($("brg-q") ? $("brg-q").value : "");
    wire();
  }
  /* Today: the parts that changed since he last looked */
  function todayCard() {
    if (!S.owner) return "";
    const L = fresh();
    if (!L.length) return "";
    return `<div class="card brg-today"><div class="cardbody"><b>📘 Building regs changed</b>${L.map((p) => `<button type="button" class="incrow brg-go"><span><b>${esc(p[1])} ${esc(p[2])}</b><br><span class="who">${esc(day(changed(p).at))}${changed(p).note ? " · " + esc(changed(p).note.slice(0, 140)) : ""}</span></span><span>›</span></button>`).join("")}</div></div>`;
  }
  /* …and the once-a-day check with gov.uk, while he's on Today */
  function wireToday() {
    document.querySelectorAll(".brg-go").forEach((b) => (b.onclick = open));
    const t = iso(new Date());
    if (!S.owner || S.preview || autoTried === t || !S.db) return;
    if (rec().checkedAt && iso(new Date(rec().checkedAt)) === t) return;
    autoTried = t;
    check().then((ok) => {
      if (ok && fresh().length && S.otab === "today" && !document.querySelector(".brg")) render();
    });
  }
  return { open, todayCard, wireToday, check };
})();
