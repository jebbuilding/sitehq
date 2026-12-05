/* ================= PROGRAMME: a job's stages in order, linked ("can't start until…"), with delay days; dates move when one slips ================= */
import { $, addDays, esc, iso, parse, shortDay, store, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { newId } from "../files/outbox.js";
import { nlGo } from "../owner/today.js";
import { LLD } from "./long-lead.js";
import { pgcColour, pgcHtml, pgcPdf, pgcTrade, pgcWire } from "./programme-chart.js";
import { pgxStageKeyHtml } from "./programme-clash.js";
import { STH } from "./stage-history.js";
import { siteLabel } from "../sites/job-details.js";
import { sdiSlug } from "../sites/site-diary.js";
import { siteClient } from "../sites/summary.js";
export { PG_BH, pgCalc, pgClientHtml, pgHtml, pgIsWork, pgOnWork, pgRec, pgWire, pgWorkBetween };
/* On a site's 📊 Programme tab James lists the stages (or starts from a typical extension, loft or kitchen), each with
   how many working days it takes, what it can't start until (an earlier stage finishing, or the same day as one), and
   any delay days. The dates work themselves out from the start date, Monday to Friday. When a stage runs over (its
   actual finish is later, or delay days are added) everything after it moves. Saving puts each stage on the planner
   (and moves them there), and – if he ticks it – shows the client the programme in their portal's Dates tab. Each
   stage keeps its first planned dates, so a stage that has moved shows how many working days late it is.
   Stored in todos/prog-{site slug} (kind "programme"); planner entries plan/prg-{id}-{stage}; the client's copy is
   portal/{uid}.programme. A stage can be kept from the client (its "Client sees" tick off, stage.hide): it still goes
   on the planner for the trades, but is left out of the client's copy (James, Nov 2026). */
const PG_PRESETS = {
  extension: [
    ["Set up site, welfare and skip", 1],
    ["Dig and pour foundations", 4],
    ["Drainage", 2],
    ["Brickwork to damp course and floor slab", 4],
    ["Brickwork / blockwork up to the roof", 8],
    ["Roof structure and covering", 6],
    ["Windows and doors", 2],
    ["First fix (electrics, plumbing, carpentry)", 4],
    ["Plaster", 4],
    ["Second fix", 4],
    ["Decorate", 4],
    ["Snag and clean", 2],
  ],
  loft: [
    ["Scaffold up", 1],
    ["Steels and floor joists", 4],
    ["Dormer and roof", 8],
    ["Stairs", 2],
    ["Windows", 2],
    ["First fix", 3],
    ["Insulation and plasterboard", 3],
    ["Plaster", 3],
    ["Second fix", 3],
    ["Decorate", 3],
    ["Scaffold down, snag and clean", 2],
  ],
  kitchen: [
    ["Strip out", 2],
    ["First fix (electrics and plumbing)", 2],
    ["Plaster and make good", 3],
    ["Fit units", 3],
    ["Worktops templated and fitted", 1],
    ["Tiling", 2],
    ["Second fix and appliances", 2],
    ["Decorate", 2],
    ["Snag and clean", 1],
  ],
};
/* the timer for redrawing the programme table after a change (below, where the table is wired up) */
let pgRedrawT = 0;
/* changes not saved yet (a stage removed, added, days changed…), by programme id. Kept apart from S.programmes, which
   is rebuilt from the database whenever anything in todos changes – keeping them there meant a removed stage came
   back a few seconds later (James, Nov 2026). Cleared by Save, Undo changes or deleting the programme. */
const pgDrafts = {};
const pgId = (site) => "prog-" + sdiSlug(site);
const pgRec = (site) => (S.programmes || []).find((p) => p.id === pgId(site)) || null;
/* what the table shows: the unsaved changes if there are any, else the saved programme */
const pgCur = (site) => (pgRec(site) && pgDrafts[pgId(site)]) || pgRec(site);
/* bank holidays in England and Wales (gov.uk). A programme with "Skip bank holidays" ticked (pr.bh – new ones
   have it) doesn't count them as working days (James, Dec 2026); pgCalc sets which applies for the counting that
   follows it */
const PG_BH = new Set([
  "2026-01-01",
  "2026-04-03",
  "2026-04-06",
  "2026-05-04",
  "2026-05-25",
  "2026-08-31",
  "2026-12-25",
  "2026-12-28",
  "2027-01-01",
  "2027-03-26",
  "2027-03-29",
  "2027-05-03",
  "2027-05-31",
  "2027-08-30",
  "2027-12-27",
  "2027-12-28",
  "2028-01-03",
  "2028-04-14",
  "2028-04-17",
  "2028-05-01",
  "2028-05-29",
  "2028-08-28",
  "2028-12-25",
  "2028-12-26",
]);
let PG_SKIPBH = false;
const pgIsWork = (d) => d.getDay() !== 0 && d.getDay() !== 6 && !(PG_SKIPBH && PG_BH.has(iso(d)));
/* the programme shown as the 📊 Chart or the 📋 Table (James, Dec 2026) – remembered on this device */
const pgChart = () => store.get("jeb.pgview", "tbl") === "chart";
/* the first working day on or after a date */
function pgOnWork(ds) {
  const d = parse(ds);
  while (!pgIsWork(d)) d.setDate(d.getDate() + 1);
  return iso(d);
}
/* n working days on from a working day (n = 0 is the same day) */
function pgAddWork(ds, n) {
  const d = parse(pgOnWork(ds));
  let k = n;
  while (k > 0) {
    d.setDate(d.getDate() + 1);
    if (pgIsWork(d)) k--;
  }
  return iso(d);
}
/* working days from a to b (0 if b is not after a) */
function pgWorkBetween(a, b) {
  if (!a || !b || b <= a) return 0;
  let n = 0;
  const d = parse(a);
  while (iso(d) < b) {
    d.setDate(d.getDate() + 1);
    if (pgIsWork(d)) n++;
  }
  return n;
}
/* each stage's dates: after a stage finishes (the next working day), the same day as it starts, or from the start */
function pgCalc(pr) {
  PG_SKIPBH = !!(pr && pr.bh);
  const out = {};
  const start = pgOnWork(pr.start || iso(new Date()));
  (pr.stages || []).forEach((s) => {
    const a = s.after && out[s.after];
    let from = !a ? start : s.link === "with" ? a.from : pgAddWork(a.to, 1);
    from = pgAddWork(from, Math.max(0, +s.lag || 0));
    if (s.fix && s.fix > from) from = pgOnWork(s.fix);
    if (s.actFrom) from = s.actFrom;
    const to = s.actTo || pgAddWork(from, Math.max(1, +s.days || 1) - 1);
    out[s.id] = { from, to };
  });
  return out;
}
function pgHtml(site) {
  const pr = pgCur(site);
  if (!pr)
    return `<div class="card pg-empty"><b>📊 No programme for this job yet</b><div class="who">List the stages in order, how long each takes and what it can't start until. The dates work themselves out and move when something slips; they go on the planner, and the client can see them.</div>
      <label for="pg-start">Start date<input id="pg-start" type="date" value="${esc(pgOnWork(iso(new Date())))}"></label>
      <div class="pg-simbox"><b>🟢 A simple job?</b><div class="who">No stages – just open the job, and close it when it's done. It goes on the planner from the start date.</div>
      <label for="pg-sfin">Expected to finish (optional)<input id="pg-sfin" type="date"></label>
      <div class="actions"><button type="button" class="btn primary" id="pg-simple">🟢 Open the job</button></div></div>
      <div class="flabel">Or a full programme</div>
      <div class="actions"><button type="button" class="btn primary pg-new" data-t="extension">Start from a typical extension</button><button type="button" class="btn pg-new" data-t="loft">… a loft conversion</button><button type="button" class="btn pg-new" data-t="kitchen">… a kitchen</button><button type="button" class="btn pg-new" data-t="">Start blank</button></div></div>`;
  if (pr.simple) return pgSimpleHtml(pr);
  const dt = pgCalc(pr);
  const st = pr.stages || [];
  const today = iso(new Date());
  const all = st.map((s) => dt[s.id]);
  const lo = all.length ? all.map((x) => x.from).sort()[0] : pr.start;
  const hi = all.length
    ? all
        .map((x) => x.to)
        .sort()
        .slice(-1)[0]
    : pr.start;
  const span = Math.max(1, Math.round((parse(hi) - parse(lo)) / 864e5) + 1);
  const pos = (d) => (Math.round((parse(d) - parse(lo)) / 864e5) / span) * 100;
  const late = (s) => (s.base ? pgWorkBetween(s.base.to, dt[s.id].to) : 0);
  const c = siteClient(site);
  const unsaved = !!pgDrafts[pgId(site)];
  return `<div class="pg">${unsaved ? `<div class="pg-unsaved" role="status"><b>Changes not saved yet</b><span class="who">Tap Save to keep them and move the planner.</span><span class="actions"><button type="button" class="btn primary" id="pg-save2">💾 Save</button><button type="button" class="btn" id="pg-undo">Undo changes</button></span></div>` : ""}<div class="pg-top"><label for="pg-start">Job starts<input id="pg-start" type="date" value="${esc(pr.start || "")}"></label><span class="who">Finishes <b>${esc(shortDay(hi))}</b> · ${pgWorkBetween(lo, hi) + 1} working days${st.some(late) ? ` · <span class="pg-late">${Math.max(...st.map(late))} days later than first planned</span>` : ""}</span></div>
    <label class="inl pg-bhw"><input type="checkbox" id="pg-bh"${pr.bh ? " checked" : ""}> Skip bank holidays (England & Wales) – they aren't counted as working days</label>
    <div class="seg pg-view" style="margin:8px 0"><button type="button" data-v="tbl" aria-pressed="${!pgChart()}">📋 Table</button><button type="button" data-v="chart" aria-pressed="${pgChart()}">📊 Chart</button></div>
    <div class="pgx-ptop">${pgxStageKeyHtml(st)}<button type="button" class="pillbtn" id="pgx-others">🧩 With the other jobs</button></div>
    ${pgChart() ? pgcHtml(site, pr, dt) : ""}
    <div class="pg-tblw"${pgChart() ? " hidden" : ""}>
    <div class="tablewrap"><table class="pg-tbl"><thead><tr><th>#</th><th>Stage</th><th>Days</th><th>Can't start until</th><th>Delay</th><th>Dates</th><th>Done</th><th>Client sees</th><th></th></tr></thead><tbody>${st
      .map((s, i) => {
        const d = dt[s.id];
        const lt = late(s);
        return `<tr data-i="${i}" class="pgx-tr${s.done ? " pg-done" : ""}" style="--pgx:${pgcColour(pgcTrade(s))}" title="${esc(pgcTrade(s) || "No trade set")}"><td>${i + 1}</td>
        <td><input class="pg-name" maxlength="80" value="${esc(s.name || "")}" aria-label="Stage ${i + 1}">${s.done ? "" : STH.hintHtml(s.name, s.days, site)}</td>
        <td><input class="pg-days" type="number" inputmode="numeric" min="1" max="200" value="${esc(s.days || 1)}" aria-label="Working days for stage ${i + 1}"></td>
        <td><select class="pg-after" aria-label="Stage ${i + 1} can't start until"><option value="">The job starts</option>${st
          .slice(0, i)
          .map(
            (o, j) =>
              `<option value="${esc(o.id)}|end"${s.after === o.id && s.link !== "with" ? " selected" : ""}>${j + 1}. ${esc((o.name || "").slice(0, 30))} finishes</option><option value="${esc(o.id)}|with"${s.after === o.id && s.link === "with" ? " selected" : ""}>${j + 1}. ${esc((o.name || "").slice(0, 30))} starts (at the same time)</option>`,
          )
          .join(
            "",
          )}</select>${i ? `<button type="button" class="pillbtn pg-par" aria-pressed="${s.after === st[i - 1].id && s.link === "with"}" title="Start at the same time as stage ${i}">⇉ Same time as ${i}</button>` : ""}</td>
        <td><input class="pg-lag" type="number" inputmode="numeric" min="0" max="200" value="${esc(s.lag || 0)}" aria-label="Delay days before stage ${i + 1}"></td>
        <td class="pg-dates">${esc(shortDay(d.from))}${d.to !== d.from ? " – " + esc(shortDay(d.to)) : ""}${lt ? ` <span class="tag bad">${lt} day${lt === 1 ? "" : "s"} late</span>` : ""}${!s.done && d.from <= today && d.to >= today ? ' <span class="tag day">Now</span>' : ""}</td>
        <td><button type="button" class="pillbtn pg-tick" aria-pressed="${!!s.done}" aria-label="Stage ${i + 1} done">${s.done ? "✓ " + esc(shortDay(s.actTo || d.to)) : "Done?"}</button></td>
        <td><label class="pg-clw"><input type="checkbox" class="pg-cl"${s.hide ? "" : " checked"} aria-label="The client sees stage ${i + 1}"><span>${s.hide ? "🔒 No" : "Yes"}</span></label></td>
        <td><button type="button" class="linkdanger pg-x" aria-label="Remove stage ${i + 1}">✕</button></td></tr>`;
      })
      .join("")}</tbody></table></div>
    </div>
    <div class="actions"><button type="button" class="btn" id="pg-add">+ Add a stage</button></div>
    <div class="pg-gantt" aria-label="Programme chart"${pgChart() ? " hidden" : ""}>${st
      .map((s, i) => {
        const d = dt[s.id];
        const l = pos(d.from),
          w = Math.max(1.2, pos(iso(addDays(parse(d.to), 1))) - l);
        return `<div class="pg-grow"><span class="pg-gl">${i + 1}. ${esc(s.name || "")}</span><span class="pg-gt"><span class="pg-bar${s.done ? " done" : late(s) ? " late" : " pgx-bar"}" style="left:${l}%;width:${w}%;--pc:${pgcColour(pgcTrade(s))}"></span>${today >= lo && today <= hi ? `<span class="pg-today" style="left:${pos(today)}%"></span>` : ""}</span></div>`;
      })
      .join("")}</div>
    <label class="inl"><input type="checkbox" id="pg-client"${pr.toClient ? " checked" : ""}${c && c.portalUid ? "" : " disabled"}> ${c ? `${esc(c.name)} can see the programme in their portal` : "No client linked to this site"}${c && !c.portalUid ? " (once they join the portal)" : ""} – only the stages ticked "Client sees"; untick one to keep it to you and the trades</label>
    <div class="actions"><button type="button" class="btn primary" id="pg-save">Save and put on the planner</button><button type="button" class="btn" id="pg-pdf">📄 Programme PDF (A3)</button><button type="button" class="btn" id="pg-hist">📈 How long stages really take</button><button type="button" class="linkdanger" id="pg-del">Delete the programme</button></div>
    <div class="who">Change a stage's days, what it waits for, or add delay days – the dates after it move. Tap Done when a stage finishes; if it finished late, put the real date and everything after it moves.</div></div>
    ${LLD.html(site)}`;
}
/* read the table back into the record (keeping ids, done and first-planned dates) */
function pgRead(pr) {
  const rows = [...document.querySelectorAll(".pg-tbl tbody tr")];
  const stages = rows.map((r) => {
    const s = Object.assign({}, pr.stages[+r.dataset.i]);
    s.name = r.querySelector(".pg-name").value.trim();
    s.days = Math.max(1, Math.min(200, Math.round(+r.querySelector(".pg-days").value || 1)));
    const [a, link] = (r.querySelector(".pg-after").value || "").split("|");
    s.after = a || "";
    s.link = a ? link || "end" : "";
    s.lag = Math.max(0, Math.min(200, Math.round(+r.querySelector(".pg-lag").value || 0)));
    s.hide = !r.querySelector(".pg-cl").checked;
    return s;
  });
  return Object.assign({}, pr, {
    start: $("pg-start").value || pr.start,
    stages,
    toClient: !!($("pg-client") && $("pg-client").checked),
  });
}
async function pgSave(site, pr, quiet) {
  const dt = pgCalc(pr);
  pr.stages.forEach((s) => {
    if (!s.base) s.base = dt[s.id];
  });
  const rec = Object.assign({}, pr, { kind: "programme", site, updated: Date.now() });
  delete rec.id;
  await S.db.doc("todos/" + pgId(site)).set(rec);
  const r2 = Object.assign({ id: pgId(site) }, rec);
  S.programmes = (S.programmes || []).filter((x) => x.id !== r2.id).concat([r2]);
  delete pgDrafts[r2.id];
  /* the planner: one entry a stage, moved when the dates move; gone stages taken off */
  const keep = new Set();
  for (const s of pr.stages) {
    const pid = "prg-" + sdiSlug(site) + "-" + s.id;
    if (s.kind === "wait") continue;
    keep.add(pid);
    const d = dt[s.id];
    const ex = (S.plan || []).find((p) => p.id === pid);
    if (
      ex &&
      ex.from === d.from &&
      ex.to === d.to &&
      ex.title === s.name + " – " + site &&
      !!ex.done === !!s.done
    )
      continue;
    await S.db.doc("plan/" + pid).set(
      Object.assign({}, ex || {}, {
        from: d.from,
        to: d.to,
        type: "work",
        title: s.name + " – " + site,
        site,
        people: (ex && ex.people) || [],
        vis: (ex && ex.vis) || "all",
        notes: (ex && ex.notes) || "",
        progId: pgId(site),
        stageId: s.id,
        done: !!s.done,
        created: (ex && ex.created) || Date.now(),
        updated: Date.now(),
      }),
    );
  }
  for (const p of (S.plan || []).filter((p) => p.progId === pgId(site) && !keep.has(p.id)))
    try {
      await S.db.doc("plan/" + p.id).delete();
    } catch (e) {}
  /* the client's copy */
  const c = siteClient(site);
  if (c && c.portalUid)
    try {
      await S.db.doc("portal/" + c.portalUid).update({
        programme: pr.toClient
          ? {
              site,
              stages: pr.stages
                .filter((s) => !s.hide)
                .map((s) => ({
                  name: s.name,
                  from: dt[s.id].from,
                  to: dt[s.id].to,
                  done: !!s.done,
                })),
              updated: Date.now(),
            }
          : null,
      });
    } catch (e) {}
  if (!quiet) toast("Saved. The planner has the new dates");
}
function pgWire(site) {
  if ($("pg-simple"))
    $("pg-simple").onclick = async () => {
      const start = pgOnWork($("pg-start").value || iso(new Date()));
      const fin = $("pg-sfin").value;
      const c = siteClient(site);
      try {
        await pgSave(site, {
          simple: true,
          start,
          expFin: fin || "",
          stages: [
            {
              id: newId(),
              name: "The job",
              days: fin && fin > start ? pgWorkBetween(start, fin) + 1 : 1,
              after: "",
              link: "",
              lag: 0,
            },
          ],
          toClient: !!(c && c.portalUid),
        });
        toast("Job open");
        render();
      } catch (e) {
        toast("Couldn't save – check your connection");
      }
    };
  document.querySelectorAll(".pg-new").forEach(
    (b) =>
      (b.onclick = async () => {
        const rows = PG_PRESETS[b.dataset.t] || [["First stage", 1]];
        const stages = [];
        rows.forEach(([name, days], i) => {
          const id = newId();
          stages.push({
            id,
            name,
            days,
            after: i ? stages[i - 1].id : "",
            link: i ? "end" : "",
            lag: 0,
          });
        });
        const c = siteClient(site);
        try {
          await pgSave(site, {
            start: pgOnWork($("pg-start").value || iso(new Date())),
            bh: true,
            stages,
            toClient: !!(c && c.portalUid),
          });
          render();
        } catch (e) {
          toast("Couldn't save – check your connection");
        }
      }),
  );
  const pr = pgRec(site);
  if (!pr) return;
  if (pr.simple) pgSimpleWire(site);
  const redo = (fn) => {
    const p2 = pgRead(pgCur(site));
    fn(p2);
    pgDrafts[pgId(site)] = p2;
    render();
  };
  if ($("pgx-others"))
    $("pgx-others").onclick = () => {
      const pr = pgCur(site) || {};
      const today = iso(new Date());
      S.f.pmode = "stages";
      S.f.pbsOnly = [];
      S.week = parse(pr.start && pr.start > today ? pr.start : today);
      nlGo("planner");
    };
  if ($("pg-add"))
    $("pg-add").onclick = () =>
      redo((p) => {
        const dt0 = pgCalc(p);
        const last = p.stages.reduce(
          (m, x) => (!m || (dt0[x.id] && dt0[m.id] && dt0[x.id].to >= dt0[m.id].to) ? x : m),
          null,
        );
        p.stages.push({
          id: newId(),
          name: "",
          days: 1,
          after: last ? last.id : "",
          link: last ? "end" : "",
          lag: 0,
        });
      });
  document.querySelectorAll(".pg-par").forEach(
    (b) =>
      (b.onclick = () =>
        redo((p) => {
          const i = +b.closest("tr").dataset.i;
          const s = p.stages[i],
            prev = p.stages[i - 1];
          if (!s || !prev) return;
          const on = s.after === prev.id && s.link === "with";
          s.after = prev.id;
          s.link = on ? "end" : "with";
        })),
  );
  document.querySelectorAll(".pg-x").forEach(
    (b) =>
      (b.onclick = () =>
        redo((p) => {
          const i = +b.closest("tr").dataset.i;
          const gone = p.stages[i];
          p.stages.splice(i, 1);
          /* whatever waited for it now waits for what it waited for */
          p.stages.forEach((s) => {
            if (s.after === gone.id) {
              s.after = gone.after || "";
              s.link = gone.after ? gone.link || "end" : "";
            }
          });
        })),
  );
  /* any change to the table redraws the dates straight away (not saved until Save). The redraw waits a moment and
     is skipped when a button is being pressed: typing a number then tapping Save straight away fires the change as
     the box loses focus, and redrawing then would swallow the tap on Save (the button's own action reads the table) */
  document.querySelectorAll(".pg-tbl input, .pg-tbl select, #pg-start").forEach(
    (el) =>
      (el.onchange = () => {
        clearTimeout(pgRedrawT);
        pgRedrawT = setTimeout(() => redo(() => {}), 250);
      }),
  );
  $("main")
    .querySelectorAll("button")
    .forEach((b) => b.addEventListener("pointerdown", () => clearTimeout(pgRedrawT)));
  document.querySelectorAll(".pg-tick").forEach(
    (b) =>
      (b.onclick = () => {
        const i = +b.closest("tr").dataset.i;
        const p = pgRead(pgCur(site));
        const s = p.stages[i];
        if (s.done) {
          redo((q) => {
            q.stages[i].done = false;
            delete q.stages[i].actTo;
          });
          return;
        }
        const d = pgCalc(p)[s.id];
        openSheet(
          `<h3 id="sheettitle">✓ ${esc(s.name || "Stage " + (i + 1))} done</h3>
          <label for="pg-act">Finished on<input id="pg-act" type="date" value="${esc(d.to <= iso(new Date()) ? d.to : iso(new Date()))}"></label>
          <div class="who">Planned to finish ${esc(shortDay(d.to))}. If it finished later, the stages after it move on.</div>
          ${formFoot(false, "Save")}`,
          async () => {
            const act = $("pg-act").value || d.to;
            p.stages[i] = Object.assign({}, s, {
              done: true,
              actFrom: d.from,
              actTo: act < d.from ? d.from : act,
            });
            closeForm();
            try {
              await pgSave(site, p, true);
              toast(
                act > d.to
                  ? `Done ${pgWorkBetween(d.to, act)} days late – the stages after it have moved`
                  : "Done",
              );
              render();
            } catch (e) {
              toast("Couldn't save");
            }
          },
          "pg-act",
        );
      }),
  );
  ["pg-save", "pg-save2"].forEach((id) => {
    if ($(id))
      $(id).onclick = async () => {
        try {
          await pgSave(site, pgRead(pgCur(site)));
          render();
        } catch (e) {
          toast("Couldn't save – check your connection");
        }
      };
  });
  if ($("pg-undo"))
    $("pg-undo").onclick = () => {
      delete pgDrafts[pgId(site)];
      toast("Changes undone");
      render();
    };
  /* 📋 Table / 📊 Chart (remembered on this device), the chart's dragging, and the A3 PDF (planner/programme-chart.js) */
  document.querySelectorAll(".pg-view button").forEach(
    (b) =>
      (b.onclick = () => {
        store.set("jeb.pgview", b.dataset.v);
        render();
      }),
  );
  if ($("pg-bh")) $("pg-bh").onchange = (e) => redo((p) => (p.bh = e.target.checked));
  if (pgChart()) pgcWire(site, () => pgRead(pgCur(site)), redo);
  if ($("pg-pdf"))
    $("pg-pdf").onclick = async () => {
      try {
        const blob = await pgcPdf(site, pgRead(pgCur(site)));
        await S.dl.save({ filename: "Programme – " + siteLabel(site) + ".pdf", data: blob });
      } catch (e) {
        toast("Couldn't make the PDF");
      }
    };
  /* how long each kind of stage really took on past jobs (planner/stage-history.js) */
  if ($("pg-hist")) $("pg-hist").onclick = () => STH.report();
  LLD.wire(site);
  if ($("pg-del"))
    $("pg-del").onclick = async (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== "1") {
        b.dataset.armed = "1";
        b.textContent = "Tap again to delete the programme";
        return;
      }
      try {
        for (const p of (S.plan || []).filter((p) => p.progId === pgId(site)))
          await S.db.doc("plan/" + p.id).delete();
        await S.db.doc("todos/" + pgId(site)).delete();
        S.programmes = (S.programmes || []).filter((x) => x.id !== pgId(site));
        delete pgDrafts[pgId(site)];
        const c = siteClient(site);
        if (c && c.portalUid) await S.db.doc("portal/" + c.portalUid).update({ programme: null });
        toast("Programme deleted");
        render();
      } catch (er) {
        toast("Couldn't delete");
      }
    };
}
/* the client's portal: their job programme, at the top of the Dates tab */
function pgClientHtml(C) {
  const pg = C && C.programme;
  if (!pg || !(pg.stages || []).length) return "";
  const today = iso(new Date());
  return `<div class="card pg-client"><b>📊 Your job programme</b><div class="who">The stages of your job and when we plan to do them. If something moves, this updates.</div>${pg.stages
    .map(
      (s) =>
        `<div class="pg-crow${s.done ? " pg-done" : ""}"><span>${s.done ? "✓ " : !s.done && s.from <= today && s.to >= today ? "▶ " : ""}${esc(s.name)}</span><span class="who">${esc(shortDay(s.from))}${s.to !== s.from ? " – " + esc(shortDay(s.to)) : ""}</span></div>`,
    )
    .join("")}</div>`;
}
/* a simple job (James, Nov 2026: "allow just open job and then close job for simple jobs that dont require a full
   programme"): one stage, "The job", from the day it opens; closing it marks it done today, so the planner shows
   the days it really took. It can be turned into a full programme at any time. */
function pgSimpleHtml(pr) {
  const s = (pr.stages || [])[0] || {};
  const d = pgCalc(pr)[s.id] || { from: pr.start, to: pr.start };
  return `<div class="card pg-sim"><div class="cardbody" style="border:0">
    ${
      s.done
        ? `<div class="pg-simst done">✅ Job closed <b>${esc(shortDay(s.actTo || d.to))}</b></div><div class="who">Opened ${esc(shortDay(pr.start))} · ${pgWorkBetween(pr.start, s.actTo || d.to) + 1} working day${pgWorkBetween(pr.start, s.actTo || d.to) ? "s" : ""}</div>
      <div class="actions"><button type="button" class="btn" id="pg-sreopen">↺ Reopen the job</button></div>`
        : `<div class="pg-simst">🟢 Job open since <b>${esc(shortDay(pr.start))}</b></div>
      <div class="grid2"><label for="pg-sstart">Opened<input id="pg-sstart" type="date" value="${esc(pr.start || "")}"></label><label for="pg-sfin2">Expected to finish<input id="pg-sfin2" type="date" value="${esc(s.days > 1 || pr.expFin ? d.to : "")}"></label></div>
      <div class="actions"><button type="button" class="btn primary" id="pg-sclose">✅ Close the job</button></div>`
    }
    <div class="actions"><button type="button" class="btn" id="pg-sfull">📊 Turn it into a full programme</button><button type="button" class="btn danger" id="pg-del">Delete</button></div>
  </div></div>`;
}
function pgSimpleWire(site) {
  const save = async (fn, msg) => {
    /* a copy of the saved one (the simple card has no stage table for pgRead to read) */
    const p = JSON.parse(JSON.stringify(pgRec(site)));
    fn(p, p.stages[0]);
    try {
      await pgSave(site, p, true);
      if (msg) toast(msg);
      render();
    } catch (e) {
      toast("Couldn't save – check your connection");
    }
  };
  const today = iso(new Date());
  if ($("pg-sclose"))
    $("pg-sclose").onclick = () =>
      save((p, s) => {
        const st = pgOnWork(p.start || today);
        s.done = true;
        s.actFrom = st;
        s.actTo = today < st ? st : today;
      }, "Job closed");
  if ($("pg-sreopen"))
    $("pg-sreopen").onclick = () =>
      save((p, s) => {
        s.done = false;
        delete s.actFrom;
        delete s.actTo;
      }, "Job open again");
  if ($("pg-sstart"))
    $("pg-sstart").onchange = (e) =>
      save((p) => {
        p.start = pgOnWork(e.target.value || today);
      });
  if ($("pg-sfin2"))
    $("pg-sfin2").onchange = (e) =>
      save((p, s) => {
        const f = e.target.value;
        p.expFin = f || "";
        s.days = f && f > p.start ? pgWorkBetween(p.start, f) + 1 : 1;
      });
  if ($("pg-sfull"))
    $("pg-sfull").onclick = () =>
      save((p) => {
        p.simple = false;
      }, "Now a full programme – add the stages");
}
