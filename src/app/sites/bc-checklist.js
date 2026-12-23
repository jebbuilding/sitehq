/* ================= BC CHECKLIST: a job's building control inspections and party wall steps – due dates, reminders, ticked off by a report or photo ================= */
import { ptOnFor } from "../clients/portal.js";
import { $, esc, iso, parse, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet } from "../core/sheet.js";
import { S, isArchivedSite } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { uploadErr, uploadFile } from "../files/files.js";
import { allTeam } from "../owner/owner.js";
import { HOL_BANK } from "../planner/holidays.js";
import { pgCalc, pgOnWork, pgRec } from "../planner/programme.js";
import { shrinkImage } from "../safety/training.js";
import { bcSave } from "./building-control.js";
import { siteLabel } from "./job-details.js";
import { projectSites, same } from "./project-pages.js";
import { sdiSlug } from "./site-diary.js";
import { siteClient } from "./summary.js";
export { BCL };
/* James (Dec 2026): "Building control and paperwork tracker for each job. Each job gets a checklist of the stages:
   foundations, DPC, drainage, insulation, completion, and any party wall notices. When a stage is due for inspection,
   SiteHQ reminds you, and a photo or certificate ticks it off." On a site's 🏛️ Building control tile, above the
   reports: each stage with its status (to do, booked for a day, ✓ passed, not needed), when it's due – worked out
   from the job's 📊 Programme (the stage it goes with, by its name) or typed in – and what ticked it: a building
   control report on this site for that stage marked passed (added below, as before), or 📎 a photo or certificate
   added here (kept as a report too, so it goes in the client's portal the same way). "Party wall applies" adds the
   party wall steps. Due in the next 3 working days (or overdue) and not booked: on Today, to book it.
   Owner-only: todos/bcl-{site slug} (kind "bccheck"): { site, pw (party wall applies), items: { key: { st "" | booked |
   pass | na, due (typed), booked (date), note } }, updated }. The general guide only – what's inspected, and when, is
   up to the job's building control body and the approved plans. */
const BCL = (() => {
  /* key, name, building control report stage it matches, the programme stage it goes with (by name), and whether
     it's due at that stage's start ("s") or end ("e"); party wall steps are only shown when "Party wall applies" */
  const ITEMS = [
    ["apply", "Plans approved, or building notice given", "", null, "", false, -10],
    [
      "commence",
      "Commencement – tell building control 2 days before starting",
      "Commencement",
      null,
      "",
      false,
      -2,
    ],
    [
      "found",
      "Foundations – dug, inspect before the concrete",
      "Foundations / excavation",
      /found|dig|excavat/i,
      "s",
      false,
    ],
    ["dpc", "Damp proof course", "Damp proof course", /damp|dpc/i, "e", false],
    ["drain", "Drainage – before it's backfilled", "Drainage", /drain/i, "e", false],
    ["slab", "Oversite / floor slab", "Oversite / floor slab", /slab|oversite/i, "s", false],
    [
      "insul",
      "Insulation – before it's covered",
      "Insulation",
      /insulat|plasterboard|board/i,
      "s",
      false,
    ],
    ["preplaster", "Pre-plaster (first fix, fire stopping)", "Pre-plaster", /plaster/i, "s", false],
    ["complete", "Completion inspection", "Completion / final inspection", "last", "e", false],
    ["cert", "Completion certificate received", "Completion certificate", "last", "e", false, 10],
    ["pwnotice", "Party wall notices served (at least 1–2 months before)", "", null, "", true, -40],
    ["pwagree", "Neighbour's consent, or party wall award", "", null, "", true, -10],
    ["pwcond", "Schedule of condition – photos of the neighbour's side", "", null, "", true, -5],
  ].map(([k, name, bc, re, at, pw, off]) => ({
    k,
    name,
    bc,
    re,
    at,
    pw,
    off: off || 0,
    /* an inspection to book, or paperwork to do */
    insp: ["found", "dpc", "drain", "slab", "insul", "preplaster", "complete"].includes(k),
  }));
  const recId = (site) => "bcl-" + sdiSlug(site);
  const recOf = (site) =>
    (S.bcChecks || []).find((x) => x.id === recId(site)) || { site, pw: false, items: {} };
  async function save(site, rec) {
    const out = Object.assign({}, rec, { kind: "bccheck", site, updated: Date.now() });
    delete out.id;
    await S.db.doc("todos/" + recId(site)).set(out);
    S.bcChecks = (S.bcChecks || [])
      .filter((x) => x.id !== recId(site))
      .concat([Object.assign({ id: recId(site) }, out)]);
  }
  /* a working day so many working days from another (bank holidays don't count, as in the programme) */
  const wdAdd = (ds, n) => {
    const d = parse(ds);
    let k = Math.abs(n);
    while (k > 0) {
      d.setDate(d.getDate() + (n > 0 ? 1 : -1));
      if (d.getDay() !== 0 && d.getDay() !== 6 && !HOL_BANK.includes(iso(d))) k--;
    }
    return iso(d);
  };
  /* when each step is due: typed in, else from the programme */
  function dueOf(site, it) {
    const r = recOf(site);
    const v = (r.items || {})[it.k] || {};
    if (v.due) return { d: v.due, from: "" };
    const pr = pgRec(site);
    if (!pr || pr.simple) return { d: "", from: "" };
    const dt = pgCalc(pr);
    const st = pr.stages || [];
    if (!st.length) return { d: "", from: "" };
    if (!it.re)
      return { d: pr.start ? wdAdd(pgOnWork(pr.start), it.off) : "", from: "the job's start" };
    if (it.re === "last") {
      const last = st
        .map((s) => dt[s.id].to)
        .sort()
        .slice(-1)[0];
      return { d: it.off ? wdAdd(last, it.off) : last, from: "the end of the job" };
    }
    const s = st.find((x) => it.re.test(x.name || ""));
    if (!s) return { d: "", from: "" };
    return { d: it.at === "e" ? dt[s.id].to : dt[s.id].from, from: s.name };
  }
  /* a passed report on this site for the step's stage ticks it */
  const reportFor = (site, it) =>
    it.bc
      ? (S.bcReports || []).find(
          (x) => same(x.site, site) && x.stage === it.bc && x.result === "pass",
        )
      : null;
  function rows(site) {
    const r = recOf(site);
    return ITEMS.filter((it) => !it.pw || r.pw).map((it) => {
      const v = (r.items || {})[it.k] || {};
      const rep = reportFor(site, it);
      const st = rep ? "pass" : v.st || "";
      return { it, v, rep, st, due: dueOf(site, it) };
    });
  }
  function html(site) {
    const r = recOf(site);
    const R = rows(site);
    const today = iso(new Date());
    const done = R.filter((x) => x.st === "pass" || x.st === "na").length;
    return `<div class="card bcq"><div class="cardbody"><div class="bcq-h"><b>✅ Inspections and paperwork</b><span class="who">${done} of ${R.length} done</span></div>
      <div class="who">Each stage building control usually inspects, when it's due (from the 📊 Programme, or tap to set a date), and what ticked it off. A passed report below for that stage ticks it, or add a photo or certificate here. Check what your building control body wants for this job.</div>
      <label class="inl"><input type="checkbox" id="bcq-pw"${r.pw ? " checked" : ""}> Party wall applies (work on or near a shared wall or boundary)</label>
      ${R.map(({ it, v, rep, st, due }) => {
        const late = due.d && st === "" && due.d < today;
        const soon = due.d && st === "" && !late && due.d <= wdAdd(today, 3);
        return `<div class="bcq-row bcl-${st || "todo"}" data-k="${it.k}"><div class="bcq-main"><b>${st === "pass" ? "✓ " : st === "na" ? "– " : ""}${esc(it.name)}</b>
          <span class="who">${
            st === "pass"
              ? rep
                ? `Passed – report of ${esc(shortDay(rep.date))}`
                : `Done${v.at ? " " + esc(shortDay(v.at)) : ""}${v.note ? " · " + esc(v.note) : ""}`
              : st === "na"
                ? "Not needed on this job"
                : st === "booked"
                  ? `📅 Booked for ${esc(v.booked ? shortDay(v.booked) : "a day not set")}`
                  : due.d
                    ? `Due ${esc(shortDay(due.d))}${due.from ? ` (${esc(due.from)})` : ""}`
                    : "No date yet – tap Date"
          }${late ? ` <span class="tag bad">Overdue – ${it.insp ? "book it" : "do it"}</span>` : soon ? ` <span class="tag day">${it.insp ? "Book it now" : "Do it now"}</span>` : ""}</span></div>
          <div class="bcq-acts">${
            st === "pass" && rep
              ? ""
              : `${it.insp ? `<button type="button" class="pillbtn bcq-st" data-v="booked">📅 Booked</button>` : ""}<label class="pillbtn fhpickbtn bcq-pick">📎 Photo / certificate<input type="file" class="bcq-file" accept="application/pdf,image/*"></label><button type="button" class="pillbtn bcq-st" data-v="${st === "pass" ? "" : "pass"}">${st === "pass" ? "Undo" : "✓ Done"}</button><button type="button" class="pillbtn bcq-st" data-v="${st === "na" ? "" : "na"}">${st === "na" ? "Needed" : "Not needed"}</button><button type="button" class="pillbtn bcq-due">Date</button>`
          }</div></div>`;
      }).join("")}</div></div>`;
  }
  function wire(site) {
    const box = document.querySelector(".bcq");
    if (!box) return;
    const upd = async (fn) => {
      const r = JSON.parse(JSON.stringify(recOf(site)));
      r.items = r.items || {};
      fn(r);
      try {
        await save(site, r);
        render();
      } catch (e) {
        toast("Couldn't save – check your signal");
      }
    };
    $("bcq-pw").onchange = (e) => upd((r) => (r.pw = e.target.checked));
    box.querySelectorAll(".bcq-row").forEach((row) => {
      const k = row.dataset.k;
      const it = ITEMS.find((x) => x.k === k);
      const set = (o) => upd((r) => (r.items[k] = Object.assign({}, r.items[k] || {}, o)));
      row.querySelectorAll(".bcq-st").forEach(
        (b) =>
          (b.onclick = () => {
            const v = b.dataset.v;
            if (v === "booked")
              return openSheet(
                `<h3 id="sheettitle">📅 ${esc(it.name)}</h3><label for="bcq-bd">Booked for<input id="bcq-bd" type="date" value="${esc(((recOf(site).items || {})[k] || {}).booked || dueOf(site, it).d || iso(new Date()))}"></label>${formFoot(false, "Save")}`,
                () => {
                  const d = $("bcq-bd").value;
                  closeForm();
                  set({ st: "booked", booked: d });
                },
                "bcq-bd",
              );
            set({ st: v, at: v === "pass" ? iso(new Date()) : "" });
          }),
      );
      const due = row.querySelector(".bcq-due");
      if (due)
        due.onclick = () =>
          openSheet(
            `<h3 id="sheettitle">${esc(it.name)}</h3><label for="bcq-dd">Due<input id="bcq-dd" type="date" value="${esc(dueOf(site, it).d || "")}"></label><div class="who">Leave it empty to work it out from the programme again.</div>${formFoot(false, "Save")}`,
            () => {
              const d = $("bcq-dd").value;
              closeForm();
              set({ due: d });
            },
            "bcq-dd",
          );
      const f = row.querySelector(".bcq-file");
      if (f)
        f.onchange = async () => {
          const file = f.files && f.files[0];
          f.value = "";
          if (!file) return;
          try {
            const blob = /^image\//.test(file.type) ? await shrinkImage(file, 2000) : file;
            const up = await uploadFile(blob, file.name);
            /* a building control step: kept as a passed report (so the client sees it like the others); a party
               wall step: just ticked, with the file on the step */
            if (it.bc) {
              const c = siteClient(site);
              await bcSave({
                site,
                date: iso(new Date()),
                stage: it.bc,
                result: "pass",
                note: "Added from the checklist",
                assetId: up.id,
                fileName: file.name,
                contentType: up.contentType || file.type || "application/pdf",
                toClient: !!(c && ptOnFor(c)),
              });
              await upd(
                (r) =>
                  (r.items[k] = Object.assign({}, r.items[k] || {}, {
                    st: "pass",
                    at: iso(new Date()),
                  })),
              );
            } else
              await upd(
                (r) =>
                  (r.items[k] = Object.assign({}, r.items[k] || {}, {
                    st: "pass",
                    at: iso(new Date()),
                    assetId: up.id,
                    fileName: file.name,
                    contentType: up.contentType || file.type,
                  })),
              );
            toast("Added – " + it.name + " ticked off");
          } catch (e) {
            toast(uploadErr(e));
          }
        };
    });
  }
  /* due in the next 3 working days, or overdue, and not booked or done – on every live site */
  function dueList() {
    const today = iso(new Date()),
      soon = wdAdd(today, 3);
    const out = [];
    projectSites()
      .filter((n) => !isArchivedSite(n))
      .forEach((site) => {
        rows(site).forEach(({ it, st, due }) => {
          if (st || !due.d || due.d > soon) return;
          out.push({ site, it, d: due.d, late: due.d < today });
        });
        /* 🧱 plastering or boarding coming up and no behind-the-walls photos yet (photos/photos.js, a photo's btw) */
        const pr = pgRec(site);
        if (pr && !pr.simple) {
          const dt = pgCalc(pr);
          const st = (pr.stages || []).find(
            (x) =>
              !x.done &&
              /plaster|board/i.test(x.name || "") &&
              dt[x.id] &&
              dt[x.id].from >= today &&
              dt[x.id].from <= soon,
          );
          if (st && !allTeam("photos").some((p) => p.btw && same(p.site, site)))
            out.push({
              site,
              it: {
                name: "🧱 Behind-the-walls photos before " + (st.name || "plastering"),
                btw: true,
              },
              d: dt[st.id].from,
              late: false,
            });
        }
      });
    return out.sort((a, b) => a.d.localeCompare(b.d));
  }
  function todayCard() {
    if (!S.owner) return "";
    const L = dueList();
    if (!L.length) return "";
    return `<div class="card bcq-today"><div class="cardbody"><b>🏛️ Building control and paperwork</b><div class="who">Inspections to book, paperwork to do and photos to take in the next few days.</div>${L.slice(
      0,
      8,
    )
      .map(
        (x) =>
          `<button type="button" class="incrow bcq-go" data-s="${esc(x.site)}" data-t="${x.it.btw ? "photos" : "bc"}"><span><b>${esc(x.it.name)}</b><br><span class="who">${esc(siteLabel(x.site))} · ${x.late ? "was due" : "due"} ${esc(shortDay(x.d))}</span></span>${x.late ? '<span class="tag bad">Overdue</span>' : `<span class="tag day">${x.it.btw ? "Take them" : x.it.insp ? "Book it" : "Do it"}</span>`}</button>`,
      )
      .join("")}</div></div>`;
  }
  function wireToday() {
    document.querySelectorAll(".bcq-go").forEach(
      (b) =>
        (b.onclick = () => {
          S.otab = "projects";
          S.f.projList = false;
          S.f.proj = b.dataset.s;
          S.f.pjtab = b.dataset.t || "bc";
          render();
          window.scrollTo(0, 0);
        }),
    );
  }
  return { html, wire, todayCard, wireToday, dueList, ITEMS };
})();
