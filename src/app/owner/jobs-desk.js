/* ================= JOBS DESK: Jobs & clients as in the layout picture – the jobs down the side, the chosen job beside ================= */
import { openClientChat } from "../chat/chat.js";
import { clShowBook, clShowToSee } from "../clients/address-book.js";
import { mjHas } from "../clients/more-jobs.js";
import { ptOf } from "../clients/portal.js";
import { viewClient } from "../clients/quick-enquiry.js";
import { soNewSheet } from "../clients/sign-offs.js";
import { $, addDays, esc, gbp, iso, shortDay, store, toast } from "../core/helpers.js";
import { hmOn } from "../core/hide-money.js";
import { S, isArchivedSite, ownerMode } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { scfDesign } from "../drawing/scaffold-jobs.js";
import { wtdForSite } from "../drawing/worktop-designer.js";
import { blobUrl } from "../files/files.js";
import { allTeam, nameOf, teamIds } from "./owner.js";
import { nlGo, nlOpenTab, nlSectionView } from "./today.js";
import { EMP_TYPES } from "../people/employment-types.js";
import { siteRec } from "../photos/photos.js";
import { cpsAll, cpsView } from "../sales/cost-plus-statement.js";
import { cshForSite } from "../sales/costing-sheet.js";
import { jcData, jcJob, jcSave } from "../sales/job-costs.js";
import { qcsForSite } from "../sales/quick-costing.js";
import { sdR2 } from "../sales/sales-calc.js";
import { goSite } from "../sites/go-site.js";
import { empTypeOf, jobNameOf, siteLabel } from "../sites/job-details.js";
import { projectSites, same } from "../sites/project-pages.js";
import { onSiteNow } from "../sites/roll-call.js";
import { stgEdit, stgSign } from "../sites/stage-signoff.js";
import { siteClient } from "../sites/summary.js";
export { jbJobHtml, jbMoneyHidden, jbMoneyHtml, jbView, jbWireJob };
/* Tabs: Jobs, Clients, Enquiries, Planner, More (everything else in the section). Jobs: the live jobs on the left
   (stage and who's on site), the chosen one on the right – its client and dates, Message client, Sign-off to the
   client, the stages (tap one to move the job on; ✎ to change the list), Money on this job (only James: spent so
   far against the price, materials / labour / subbies), the latest photos, who's on it, and its paperwork (RAMS,
   plans and drawings, day work this week), with Open the full site page. On a phone the list sits above the job.
   A job's stages are kept on its site record: sites/<id> { stages: [...], stage: n }. */
const JB_STAGES = ["Groundworks", "Shell", "First fix", "Plastering", "Second fix", "Finishing"];
const jbStagesOf = (sr) =>
  sr && Array.isArray(sr.stages) && sr.stages.length ? sr.stages : JB_STAGES;
function jbView() {
  const t = S.f.jbt || "jobs";
  const enq = (S.clients || []).filter((c) => mjHas(c, "enquiry")).length;
  const tabs = [
    /* every tab with its emoji (James, Nov 2026) */
    ["jobs", "🏗️ Jobs"],
    ["clients", "👥 Clients"],
    ["enq", "📬 Enquiries" + (enq ? " " + enq : "")],
    ["book", "📒 Address book"],
    ["planner", "🗓️ Planner"],
    /* Health & safety (CDM and RAMS) along the top of Jobs (James, Nov 2026) */
    ["hs", "🦺 Health & safety"],
    ["more", "➕ More"],
  ];
  const seg = `<div class="jb-tabs" role="tablist" aria-label="Show">${tabs.map(([k, l]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${t === k}">${esc(l)}</button>`).join("")}</div>`;
  if (t === "more") {
    nlSectionView("jobs", seg);
    jbWireTabs();
    return;
  }
  const live = projectSites().filter((n) => !isArchivedSite(n));
  const on = onSiteNow();
  const today = iso(new Date());
  const list = live
    .map((n) => {
      const sr = siteRec(n) || {};
      const st = jbStagesOf(sr);
      const k = on.filter((r) => same(r.job, n)).length;
      const j = sr.job || {};
      const sub =
        sr.stage != null && st[sr.stage]
          ? st[sr.stage]
          : j.start && j.start > today
            ? "Starts " + shortDay(j.start)
            : (siteClient(n) || {}).name || "";
      return {
        n,
        k,
        hold: !!sr.hold,
        sub: [sub, k ? k + " on site" : ""].filter(Boolean).join(" · "),
      };
    })
    .sort((a, b) => a.hold - b.hold || b.k - a.k || a.n.localeCompare(b.n));
  const sel = list.find((x) => x.n === S.f.jbSel) ? S.f.jbSel : list.length ? list[0].n : "";
  $("main").innerHTML = `<div class="jb-page">${seg}
    ${
      list.length
        ? `<div class="jb-two"><section class="jb-list jb-full" aria-label="Jobs">${list
            .map(
              (x) =>
                `<button type="button" class="jb-item${x.hold ? " jb-held" : ""}" data-s="${esc(x.n)}"${x.n === sel ? ' aria-current="true"' : ""}><b>${esc(siteLabel(x.n))}</b>${(siteRec(x.n) || {}).jobDesc ? `<small class="st-desc">${esc(siteRec(x.n).jobDesc)}</small>` : ""}<small>${x.hold ? '<span class="tag">🙈 Hidden for now</span> ' : ""}${esc([jobNameOf(x.n) ? x.n : "", x.sub].filter(Boolean).join(" · "))}</small></button>`,
            )
            .join("")}</section></div>`
        : `<div class="empty"><strong>No live jobs</strong>Add a site in Setup, or make an enquiry into a site.</div>`
    }</div>`;
  jbWireTabs();
  /* a job opens the one site page, like a site tapped anywhere else (sites/go-site.js) */
  document
    .querySelectorAll("#main .jb-item")
    .forEach((b) => (b.onclick = () => goSite(b.dataset.s)));
}
function jbWireTabs() {
  document.querySelectorAll("#main .jb-tabs button").forEach(
    (b) =>
      (b.onclick = () => {
        const v = b.dataset.v;
        /* the address book has its own tab (James, Nov 2026): the Clients page on its 📒 Address book list */
        if (v === "book") {
          clShowBook(true);
          return nlGo("clients");
        }
        if (v === "clients") {
          clShowBook(false);
          return nlOpenTab("clients");
        }
        if (v === "planner") return nlOpenTab("planner");
        if (v === "hs") return nlOpenTab("hs");
        /* opening the Clients tab puts it on Active site, so pick the enquiries after (James, Nov 2026: it showed
           Active sites) */
        if (v === "enq") {
          nlOpenTab("clients");
          clShowToSee();
          return render();
        }
        S.f.jbt = v;
        render();
      }),
  );
}
/* the chosen job */
function jbJobHtml(n, embed) {
  const sr = siteRec(n) || {};
  const j = sr.job || {};
  const c = siteClient(n);
  const st = jbStagesOf(sr);
  const cur = sr.stage != null ? +sr.stage : -1;
  const photos = allTeam("photos")
    .filter((p) => same(p.site, n) && p.assetId && !/^video/.test(p.contentType || ""))
    .sort((a, b) => (b.takenAt || 0) - (a.takenAt || 0))
    .slice(0, 6);
  const m0 = iso(addDays(new Date(), -30));
  const ents = allTeam("entries").filter((e) => same(e.job, n));
  const people = [...new Set(ents.filter((e) => e.date >= m0).map((e) => e.who))];
  const docs = (S.docs || []).filter((x) => same(x.site, n));
  const rams = docs.filter((x) => x.cat === "rams");
  const ramsMissing = rams.reduce(
    (a, x) =>
      a +
      teamIds().filter((id) => !(S.data.signoffs[id] || []).some((y) => y.docId === x.id)).length,
    0,
  );
  const plans = docs.filter((x) => (x.cat || "other") === "plans").length;
  const wk0 = iso(addDays(new Date(), -6));
  const dw = ents.filter((e) => e.type === "job" && e.kind === "extra" && e.date >= wk0).length;
  const dates = [
    c ? c.name : "",
    j.start ? (j.start > iso(new Date()) ? "starts " : "started ") + shortDay(j.start) : "",
    j.finish ? "due to finish " + shortDay(j.finish) : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return `<section class="jb-job" aria-label="${esc(n)}">
    <div class="jb-card"><div class="jb-head"><div>${embed ? "" : `<h2>${esc(n)}</h2>`}<span class="who">${esc(dates || "No client or dates yet")}</span><label class="jb-hide"><input type="checkbox" id="jb-hide"${sr.hold ? " checked" : ""}> <span><b>Hide for now</b> – nobody else sees this job (trades, the planner, sign-in) until you untick it</span></label></div>
      <div class="jb-acts">${ownerMode() ? `<button type="button" class="btn" id="jb-scaf">🏗️ Design scaffold</button><button type="button" class="btn" id="jb-wtd">🪨 Worktops</button><button type="button" class="btn" id="jb-qcs">🧮 Quick costing</button><button type="button" class="btn" id="jb-csh">📊 Costing sheet</button>` : ""}${c ? `<button type="button" class="btn" id="jb-msg">Message client</button>` : ""}<button type="button" class="btn primary" id="jb-sign">✍️ Sign-off sheet for the client</button>${embed ? "" : `<button type="button" class="btn" id="jb-open">Open the site page</button>`}</div></div>
      <div class="jb-stages" role="group" aria-label="Stages – tap one to sign it off">${st
        .map(
          (s, i) =>
            `<button type="button" class="jb-st${i <= cur ? " done" : ""}${i === cur ? " now" : ""}" data-i="${i}" aria-pressed="${i === cur}"><span></span>${esc(s)}</button>`,
        )
        .join(
          "",
        )}<button type="button" class="iconbtn jb-sted" id="jb-sted" aria-label="Change the stages">✎</button></div>
    </div>
    ${embed ? "" : jbMoneyHtml(n)}
    <div class="jb-three">
      ${embed ? "" : `<div class="jb-card"><h3>Latest photos</h3>${photos.length ? `<div class="jb-ph">${photos.map((p) => `<img src="${esc(blobUrl(p.assetId))}" alt="${esc(p.caption || "Site photo")}" loading="lazy">`).join("")}</div>` : '<div class="who">No photos yet.</div>'}<button type="button" class="linkbtn" id="jb-photos">All photos ›</button></div>`}
      <div class="jb-card"><h3>On this job</h3>${people.length ? people.map((w) => `<div>${esc(nameOf(w))} <span class="who">${esc(((S.team[w] || {}).details || {}).trade || EMP_TYPES[empTypeOf(w)] || "")}</span></div>`).join("") : '<div class="who">Nobody in the last 30 days.</div>'}</div>
      <div class="jb-card"><h3>Paperwork</h3>
        <div>RAMS <span class="${rams.length && !ramsMissing ? "jb-ok" : "who"}">· ${rams.length ? (ramsMissing ? ramsMissing + " signatures missing" : "signed") : "none yet"}</span></div>
        <div>Plans and drawings <span class="who">· ${plans}</span></div>
        <div>Day work sheets <span class="who">· ${dw} this week</span></div>
      </div>
    </div>
  </section>`;
}
/* Money on this job, on its own so the site page can put it near the top; 🙈 Hide folds it to one button (James,
   Dec 2026: "Money on this job button also allow a hide button for money") – remembered on this device */
/* 🙈 Hide money at the top (core/hide-money.js) hides it as well */
const jbMoneyHidden = () =>
  hmOn() || (S.f.jbMoneyHid != null ? S.f.jbMoneyHid : store.get("jbMoneyHid", false));
function jbMoneyHtml(n) {
  if (hmOn()) return "";
  if (jbMoneyHidden())
    return `<section class="jb-msec"><button type="button" class="btn jb-mshow" id="jb-mshow" aria-expanded="false">💷 Money on this job</button></section>`;
  const d = jcData(n);
  const pct = d.price ? Math.min(100, Math.round((d.cost / d.price) * 100)) : 0;
  const sum = (k) => sdR2(d.items.filter((i) => i.kind === k).reduce((a, i) => a + i.cost, 0));
  return `<section class="jb-msec">
    <div class="jb-card"><div class="jb-h3"><h3>Money on this job</h3><span class="nl-only">🔒 Only you can see this</span><button type="button" class="btn jb-mhide" id="jb-mhide" aria-label="Hide the money">🙈 Hide</button></div>
      <div class="seg jb-mode" id="jb-mode" role="group" aria-label="How this job is charged"><button type="button" data-v="fixed" aria-pressed="${!d.cp}">Fixed price</button><button type="button" data-v="costplus" aria-pressed="${d.cp}">Cost plus</button></div>
      <div class="jb-money"><b>${gbp(d.cost)}</b><span class="who">spent of ${d.price ? gbp(d.price) + (d.cp ? " to charge (cost plus)" : " quoted") : "– no accepted estimate yet"}</span></div>
      ${d.price ? `<div class="jb-bar" role="img" aria-label="${pct}% of the price spent"><span style="width:${pct}%"${pct > 90 ? ' class="bad"' : ""}></span></div>` : ""}
      <div class="jb-split"><span>Materials and hire <b>${gbp(sum("mat"))}</b></span><span>Labour <b>${gbp(sum("lab"))}</b></span><span>Subcontractors <b>${gbp(sum("sub"))}</b></span><span>Invoiced <b>${gbp(d.invoiced)}</b></span></div>
      <div class="actions"><button type="button" class="btn" id="jb-costs">💷 Job costs</button>${d.cp ? `<button type="button" class="btn" id="jb-cps">📋 Cost plus statements${cpsAll(n).length ? " (" + cpsAll(n).length + ")" : ""}</button>` : ""}</div>
    </div>
  </section>`;
}
function jbWireJob(n) {
  const sr = siteRec(n) || {};
  const c = siteClient(n);
  const openSite = (tab) => goSite(n, tab);
  if ($("jb-open")) $("jb-open").onclick = () => openSite();
  $("jb-hide").onchange = async (e) => {
    if (!sr.id) return toast("Save this site in Setup first.");
    const on = e.target.checked;
    await S.db.doc("sites/" + sr.id).update({ hold: on, holdAt: on ? Date.now() : null });
    toast(
      on ? "Hidden for now – only you can see this job" : "Everyone on it can see this job again",
    );
  };
  if ($("jb-photos")) $("jb-photos").onclick = () => openSite("photos");
  const mHide = (on) => {
    S.f.jbMoneyHid = on;
    store.set("jbMoneyHid", on);
    render();
  };
  if ($("jb-mhide")) $("jb-mhide").onclick = () => mHide(true);
  if ($("jb-mshow")) $("jb-mshow").onclick = () => mHide(false);
  /* fixed price or cost plus: the same setting as on the Job costs page (sales/job-costs.js) */
  document.querySelectorAll("#jb-mode button").forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          await jcSave(Object.assign({}, jcJob(n), { mode: b.dataset.v }));
          toast(
            b.dataset.v === "costplus"
              ? "This job is cost plus now"
              : "This job is fixed price now",
          );
          render();
        } catch (e) {
          toast("Couldn't save. Check your connection.");
        }
      }),
  );
  if ($("jb-cps")) $("jb-cps").onclick = () => cpsView(n);
  if ($("jb-costs"))
    $("jb-costs").onclick = () => {
      S.f.act = "jobs";
      S.f.jcs = n;
      nlGo("accounts");
    };
  if ($("jb-msg")) $("jb-msg").onclick = () => (ptOf(c) ? openClientChat(c) : viewClient(c));
  if ($("jb-sign")) $("jb-sign").onclick = () => soNewSheet(n, () => render());
  /* James's scaffold designer, with this job's own design (drawing/scaffold-jobs.js) */
  if ($("jb-scaf")) $("jb-scaf").onclick = () => scfDesign(n);
  if ($("jb-wtd")) $("jb-wtd").onclick = () => wtdForSite(n);
  if ($("jb-qcs")) $("jb-qcs").onclick = () => qcsForSite(n);
  if ($("jb-csh")) $("jb-csh").onclick = () => cshForSite(n);
  /* stages are signed off, with a record kept (sites/stage-signoff.js) */
  document
    .querySelectorAll("#main .jb-st")
    .forEach((b) => (b.onclick = () => stgSign(n, +b.dataset.i)));
  $("jb-sted").onclick = () => stgEdit(n);
}
