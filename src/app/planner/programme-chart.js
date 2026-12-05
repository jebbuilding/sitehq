/* ================= PROGRAMME CHART: a job's programme as a bar chart by trade – drag to move, stretch to lengthen, print A3 ================= */
import { $, addDays, esc, iso, parse, shortDay, store, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { coData } from "../owner/company-details.js";
import { allIds, nameOf } from "../owner/owner.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { LLD } from "./long-lead.js";
import { PG_BH, pgCalc, pgIsWork, pgOnWork, pgWorkBetween } from "./programme.js";
import { wpDays, wpKind } from "./weather-plan.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { lhFrame } from "../sales/letterhead-setup.js";
import { siteLabel } from "../sites/job-details.js";
import { siteClient } from "../sites/summary.js";
export { pgcColour, pgcHtml, pgcPdf, pgcTrade, pgcWire };
/* James (Dec 2026, after seeing an architect's Gantt programme app): "I like it and simple, could we do something
   similar for the sites scheduling". On a site's 📊 Programme, 📊 Chart shows the same stages as the table as bars on
   a calendar – weeks across the top, weekends and bank holidays shaded, today's line – each bar the colour of its trade.
   A stage can be work (a bar), drying / waiting (a hatched bar – nobody on site, so it isn't put on the planner) or a
   key date (a ◆, e.g. building control). Tap a bar to set its trade, who's doing it, its days and delay; drag it to
   move it (it adds or takes off delay days, never starting before what it waits for); drag its right-hand end to
   make it longer or shorter. The long-lead orders (📦) show as their own rows: the order-by date and a line to the
   stage that needs them. "By trade" groups the bars under each trade. 📄 A3 PDF prints the chart on the letterhead.
   Stage fields added: trade, who, kind (work | wait | mile). Nothing here is copied from that app – a bar chart of a
   programme is the usual way any builder draws one. Bank holidays are England and Wales (gov.uk). */

const PGC_TRADES = [
  "Groundworks",
  "Drainage",
  "Bricklaying",
  "Scaffolding",
  "Steelwork",
  "Carpentry",
  "Roofing",
  "Windows & doors",
  "Electrical",
  "Plumbing & heating",
  "Plastering",
  "Insulation",
  "Kitchen fitting",
  "Tiling",
  "Flooring",
  "Decorating",
  "Cleaning",
  "Site set-up",
];
/* a trade guessed from the stage's name, for stages that haven't been given one */
const PGC_GUESS = [
  [/brick|block/i, "Bricklaying"],
  [/found|dig|excavat|slab|concrete|ground/i, "Groundworks"],
  [/drain/i, "Drainage"],
  [/scaffold/i, "Scaffolding"],
  [/steel/i, "Steelwork"],
  [/roof|dormer/i, "Roofing"],
  [/window|door|bi-?fold|glaz/i, "Windows & doors"],
  [/joist|stair|carpent|stud/i, "Carpentry"],
  [/electric/i, "Electrical"],
  [/plumb|heating|boiler/i, "Plumbing & heating"],
  [/first fix|second fix/i, "Electrical"],
  [/plaster|make good|board/i, "Plastering"],
  [/insulat/i, "Insulation"],
  [/unit|kitchen|worktop/i, "Kitchen fitting"],
  [/til/i, "Tiling"],
  [/floor/i, "Flooring"],
  [/decorat|paint/i, "Decorating"],
  [/clean|snag/i, "Cleaning"],
  [/set up|welfare|skip|strip/i, "Site set-up"],
];
const PGC_COLS = [
  "#c0392b",
  "#2e7bc4",
  "#d4880f",
  "#2f9e5b",
  "#8e44ad",
  "#16a2b8",
  "#a0522d",
  "#e05a9a",
  "#5d6d7e",
  "#7cae2f",
  "#c9a227",
  "#3f51b5",
  "#1b5e20",
  "#ff7043",
  "#4e342e",
  "#9e9d24",
  "#ad1457",
  "#00695c",
];
const PGC_DW = 28; /* pixels a day on screen */
const pgcTrade = (s) =>
  (s.trade || "").trim() || (PGC_GUESS.find(([re]) => re.test(s.name || "")) || [])[1] || "";
function pgcColour(trade) {
  if (!trade) return "#7a7a7a";
  const k = PGC_TRADES.indexOf(trade);
  if (k >= 0) return PGC_COLS[k % PGC_COLS.length];
  let h = 0;
  for (const ch of trade.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PGC_COLS[h % PGC_COLS.length];
}
const pgcKind = (s) => (s.kind === "wait" || s.kind === "mile" ? s.kind : "work");
/* the days the chart covers: Monday before the first thing to Sunday after the last, at least four weeks */
function pgcRange(pr, dt, orders) {
  const ds = (pr.stages || [])
    .map((s) => dt[s.id])
    .filter(Boolean)
    .flatMap((d) => [d.from, d.to])
    .concat(orders.map((o) => o.ob).filter(Boolean))
    .sort();
  const a = parse(ds[0] || pr.start || iso(new Date()));
  a.setDate(a.getDate() - ((a.getDay() + 6) % 7));
  const b = parse(ds[ds.length - 1] || iso(a));
  b.setDate(b.getDate() + ((7 - b.getDay()) % 7));
  let n = Math.round((b - a) / 864e5) + 1;
  if (n < 28) n = 28;
  return { lo: iso(a), n };
}
const pgcIdx = (lo, d) => Math.round((parse(d) - parse(lo)) / 864e5);
/* the long-lead orders for the site, with their order-by dates */
function pgcOrders(site, pr) {
  const rec = (S.longLeads || []).find((x) => x.site === site);
  return ((rec && rec.items) || [])
    .filter((it) => it.stage && (pr.stages || []).some((s) => s.id === it.stage))
    .map((it) => ({ it, ob: LLD.orderBy(site, it) }))
    .filter((o) => o.ob);
}
/* the rows in order, or grouped under each trade (in the order each trade first comes) */
function pgcRows(pr, byTrade) {
  const st = pr.stages || [];
  const rows = st.map((s, i) => ({ s, i }));
  if (!byTrade) return rows.map((r) => Object.assign({ type: "stage" }, r));
  const order = [];
  rows.forEach((r) => {
    const t = pgcTrade(r.s) || "Other";
    if (!order.includes(t)) order.push(t);
  });
  return order.flatMap((t) => [
    { type: "group", t },
    ...rows
      .filter((r) => (pgcTrade(r.s) || "Other") === t)
      .map((r) => Object.assign({ type: "stage" }, r)),
  ]);
}
/* the days in the forecast the weather is wrong for each stage's work (James, Dec 2026: "flag days when rain or frost
   would stop roofing, rendering, concrete or brickwork, so you can shuffle the week before the lads turn up") – the
   same rules as the planner's weather warnings, read from the stage's name and trade */
function pgcWeather(site, pr, dt) {
  const fc = wpDays(site);
  if (!fc) return { place: "", bad: {}, list: [] };
  const today = iso(new Date());
  const bad = {},
    list = [];
  (pr.stages || []).forEach((s, i) => {
    const d = dt[s.id];
    if (!d || s.done || pgcKind(s) !== "work") return;
    const kind = wpKind({ title: [s.name, s.trade, pgcTrade(s)].filter(Boolean).join(" ") });
    if (!kind) return;
    for (let x = parse(d.from); iso(x) <= d.to; x.setDate(x.getDate() + 1)) {
      const di = iso(x);
      const w = fc.by[di];
      if (di < today || !w || !pgIsWork(x)) continue;
      const why = kind.bad(w);
      if (!why) continue;
      (bad[i] = bad[i] || []).push({ di, why });
      list.push({ i, s, di, why, kind: kind.name });
    }
  });
  return { place: fc.place, bad, list };
}
const pgcWxIcon = (why) => (/frost|cold/.test(why) ? "❄️" : /gust/.test(why) ? "💨" : "🌧️");
function pgcHtml(site, pr, dt) {
  const byTrade = !!store.get("jeb.pgcTrade", false);
  const orders = pgcOrders(site, pr);
  const { lo, n } = pgcRange(pr, dt, orders);
  const DW = PGC_DW;
  const today = iso(new Date());
  const ti = pgcIdx(lo, today);
  /* the calendar across the top: week commencing, then each day */
  let weeks = "",
    days = "";
  for (let k = 0; k < n; k++) {
    const d = addDays(parse(lo), k);
    const di = iso(d);
    if (k % 7 === 0)
      weeks += `<div class="pgc-wk" style="left:${k * DW}px;width:${7 * DW}px">w/c ${esc(d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }))}</div>`;
    const we = d.getDay() === 0 || d.getDay() === 6;
    days += `<div class="pgc-d${we ? " pgc-we" : ""}${PG_BH.has(di) ? " pgc-bh" : ""}${di === today ? " pgc-td" : ""}" style="left:${k * DW}px;width:${DW}px" title="${esc(d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) + (PG_BH.has(di) ? " – bank holiday" : ""))}">${"MTWTFSS"[(d.getDay() + 6) % 7]}<b>${d.getDate()}</b></div>`;
  }
  /* bank holidays shaded down every row */
  const bh = [...Array(n).keys()]
    .filter((k) => PG_BH.has(iso(addDays(parse(lo), k))))
    .map((k) => `<i class="pgc-bhcol" style="left:${k * DW}px;width:${DW}px"></i>`)
    .join("");
  const tline =
    ti >= 0 && ti < n ? `<i class="pgc-now" style="left:${ti * DW + DW / 2}px"></i>` : "";
  const W = n * DW;
  const late = (s) => (s.base ? pgWorkBetween(s.base.to, dt[s.id].to) : 0);
  const wx = pgcWeather(site, pr, dt);
  const rowsHtml = pgcRows(pr, byTrade)
    .map((r) => {
      if (r.type === "group")
        return `<div class="pgc-grp"><span class="pgc-dot" style="background:${pgcColour(r.t === "Other" ? "" : r.t)}"></span>${esc(r.t)}</div>`;
      const s = r.s,
        d = dt[s.id];
      if (!d) return "";
      const x = pgcIdx(lo, d.from) * DW,
        w = (pgcIdx(lo, d.to) - pgcIdx(lo, d.from) + 1) * DW;
      const tr = pgcTrade(s),
        col = pgcColour(tr),
        k = pgcKind(s);
      const lt = late(s);
      const nm = s.name || "Stage " + (r.i + 1);
      const days = Math.max(1, +s.days || 1);
      const bar =
        k === "mile"
          ? `<button type="button" class="pgc-ms" data-i="${r.i}" style="left:${x + DW / 2 - 11}px;--c:${col}" aria-label="${esc(nm)}, ${esc(shortDay(d.from))}">◆</button><span class="pgc-out" style="left:${x + DW + 6}px">${esc(nm)} · ${esc(shortDay(d.from))}</span>`
          : `${(wx.bad[r.i] || []).map((b) => `<span class="pgc-wx" style="left:${pgcIdx(lo, b.di) * DW + DW / 2 - 9}px" title="${esc(shortDay(b.di) + ": " + b.why)}">${pgcWxIcon(b.why)}</span>`).join("")}<button type="button" class="pgc-bar pgc-${k}${s.done ? " pgc-done" : ""}${lt ? " pgc-late" : ""}${wx.bad[r.i] ? " pgc-wxbad" : ""}" data-i="${r.i}" style="left:${x + 1}px;width:${w - 2}px;--c:${col}" aria-label="${esc(nm)}, ${esc(shortDay(d.from))} to ${esc(shortDay(d.to))}">${s.done ? "" : `<i class="pgc-hs" data-i="${r.i}" aria-hidden="true"></i>`}<span class="pgc-bl">${s.done ? "✓ " : ""}${esc(nm)}</span>${s.done ? "" : `<i class="pgc-hd" data-i="${r.i}" aria-hidden="true"></i>`}</button>${w < 150 ? `<span class="pgc-out" style="left:${x + w + 6}px">${esc(nm)}</span>` : ""}`;
      return `<div class="pgc-row${s.done ? " pgc-rdone" : ""}" data-i="${r.i}"><div class="pgc-lab">${byTrade ? "" : `<button type="button" class="pgc-mv" data-i="${r.i}" aria-label="Drag to move stage ${r.i + 1} up or down" title="Drag up or down to reorder">≡</button>`}<b>${r.i + 1}. ${esc(nm)}</b><small>${esc([tr, s.who].filter(Boolean).join(" · ") || "Tap the bar to say who")}${k === "wait" ? " · drying / waiting" : ""} · ${k === "mile" ? "key date" : days + " day" + (days === 1 ? "" : "s")}${lt ? ` · <span class="pgc-lt">${lt} late</span>` : ""}</small></div><div class="pgc-trk" style="width:${W}px">${bh}${tline}${bar}</div></div>`;
    })
    .join("");
  const ordHtml = orders
    .map(({ it, ob }) => {
      const st = pr.stages.find((s) => s.id === it.stage);
      const d = dt[st.id];
      const a = pgcIdx(lo, ob) * DW + DW / 2,
        b = pgcIdx(lo, d.from) * DW;
      const overdue = !it.ordered && ob < today;
      return `<div class="pgc-row pgc-ord"><div class="pgc-lab"><b>🛒 ${esc(it.what || "Order")}</b><small>${esc(String(+it.weeks || 0))} wk${+it.weeks === 1 ? "" : "s"} · for ${esc(st.name || "")} · ${it.ordered ? "✓ ordered" : (overdue ? "⚠ order now – " : "order by ") + esc(shortDay(ob))}</small></div><div class="pgc-trk" style="width:${W}px">${bh}${tline}<i class="pgc-oline" style="left:${Math.min(a, b)}px;width:${Math.max(2, Math.abs(b - a))}px"></i><span class="pgc-ob${it.ordered ? " pgc-obok" : overdue ? " pgc-obl" : ""}" style="left:${a - 8}px" title="Order by ${esc(shortDay(ob))}">${it.ordered ? "✓" : "🛒"}</span></div></div>`;
    })
    .join("");
  const used = [];
  (pr.stages || []).forEach((s) => {
    const t = pgcTrade(s);
    if (t && !used.includes(t)) used.push(t);
  });
  /* one line a stage: its bad days, and why on the first */
  const wxBy = [];
  wx.list.forEach((x) => {
    const g = wxBy.find((y) => y.i === x.i);
    if (g) g.days.push(x.di);
    else wxBy.push({ i: x.i, s: x.s, days: [x.di], why: x.why, kind: x.kind });
  });
  const dayShort = (di) =>
    parse(di).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
  const wxHtml = wxBy.length
    ? `<div class="notice warn pgc-wxl"><b>🌦️ Weather to watch</b> <span class="who">(forecast for ${esc(wx.place || "the site")})</span>${wxBy
        .slice(0, 8)
        .map(
          (x) =>
            `<div>${pgcWxIcon(x.why)} <b>${esc(x.s.name || "Stage " + (x.i + 1))}</b> (${esc(x.kind.toLowerCase())}) – ${esc(x.days.map(dayShort).join(", "))} ${esc(parse(x.days[x.days.length - 1]).toLocaleDateString("en-GB", { month: "short" }))}: ${esc(x.why)}</div>`,
        )
        .join(
          "",
        )}<div class="who">Drag the bar on a day or two, or swap it with indoor work, before the lads turn up.</div></div>`
    : "";
  return `<div class="pgc" data-dw="${DW}" data-lo="${esc(lo)}">${wxHtml}
    <div class="pgc-tools"><div class="seg pgc-grpseg"><button type="button" data-v="0" aria-pressed="${!byTrade}">In order</button><button type="button" data-v="1" aria-pressed="${byTrade}">By trade</button></div>
      <div class="pgc-key">${used.map((t) => `<span><i style="background:${pgcColour(t)}"></i>${esc(t)}</span>`).join("")}<span><i class="pgc-kw"></i>Drying / waiting</span><span>◆ Key date</span><span>🛒 Order by</span><span><i class="pgc-kb"></i>Bank holiday</span></div></div>
    <div class="pgc-scroll"><div class="pgc-grid" style="width:${W + 210}px">
      <div class="pgc-head"><div class="pgc-lab pgc-lh">Stage · trade · who</div><div class="pgc-cal" style="width:${W}px"><div class="pgc-wks">${weeks}</div><div class="pgc-days">${days}</div></div></div>
      ${rowsHtml}${ordHtml}
    </div></div>
    <div class="who">Tap a bar to say the trade, who's doing it, what it waits for, and whether it's work, drying or a key date. Drag a bar to move it (the stages after it move too); drag either end to start it earlier or later, or finish it sooner or later. Drag ≡ up or down to put the stages in a different order. Changes aren't kept until you Save.</div></div>`;
}
/* the trades' and firms' names, for "who's doing it" */
function pgcWhoList() {
  const out = [];
  const add = (n) => {
    n = String(n || "").trim();
    if (n && !out.includes(n)) out.push(n);
  };
  allIds().forEach((id) => add(nameOf(id)));
  (S.firms || []).forEach((f) => add(f.name));
  (S.offapp || []).forEach((o) => add(o.name || (o.details && o.details.fullName)));
  return out.sort((a, b) => a.localeCompare(b));
}
/* tap a bar: its trade, who, kind, days and delay */
function pgcStageSheet(pr, i, redo) {
  const s = pr.stages[i];
  if (!s) return;
  const k = pgcKind(s);
  openSheet(
    `<h3 id="sheettitle">${esc(s.name || "Stage " + (i + 1))}</h3>
    <label for="pgc-nm">Stage<input id="pgc-nm" maxlength="80" value="${esc(s.name || "")}"></label>
    <label for="pgc-k">What it is<select id="pgc-k"><option value="work"${k === "work" ? " selected" : ""}>Work on site</option><option value="wait"${k === "wait" ? " selected" : ""}>Drying / waiting (nobody on site)</option><option value="mile"${k === "mile" ? " selected" : ""}>Key date (e.g. building control, handover)</option></select></label>
    <div class="grid2"><label for="pgc-tr">Trade<input id="pgc-tr" list="pgc-trl" maxlength="40" value="${esc(s.trade || "")}" placeholder="${esc(pgcTrade(s) || "e.g. Bricklaying")}"><datalist id="pgc-trl">${PGC_TRADES.map((t) => `<option value="${esc(t)}">`).join("")}</datalist></label>
    <label for="pgc-who">Who's doing it<input id="pgc-who" list="pgc-wl" maxlength="60" value="${esc(s.who || "")}" placeholder="A person or a company"><datalist id="pgc-wl">${pgcWhoList()
      .map((t) => `<option value="${esc(t)}">`)
      .join("")}</datalist></label></div>
    <div class="grid2"><label for="pgc-days">Working days<input id="pgc-days" type="number" inputmode="numeric" min="1" max="200" value="${esc(s.days || 1)}"></label>
    <label for="pgc-lag">Delay days before it<input id="pgc-lag" type="number" inputmode="numeric" min="0" max="200" value="${esc(s.lag || 0)}"></label></div>
    <label for="pgc-af">Can't start until<select id="pgc-af"><option value="">The job starts</option>${pr.stages
      .slice(0, i)
      .map(
        (o, j) =>
          `<option value="${esc(o.id)}|end"${s.after === o.id && s.link !== "with" ? " selected" : ""}>${j + 1}. ${esc((o.name || "").slice(0, 40))} finishes</option><option value="${esc(o.id)}|with"${s.after === o.id && s.link === "with" ? " selected" : ""}>${j + 1}. ${esc((o.name || "").slice(0, 40))} starts (at the same time)</option>`,
      )
      .join("")}</select></label>
    <label class="inl"><input type="checkbox" id="pgc-cl"${s.hide ? "" : " checked"}> The client sees this stage</label>
    <div class="actions"><button type="button" class="btn" id="pgc-up"${i ? "" : " disabled"}>↑ Move up</button><button type="button" class="btn" id="pgc-dn"${i < pr.stages.length - 1 ? "" : " disabled"}>↓ Move down</button></div>
    ${formFoot(false, "OK")}`,
    () => {
      const kind = $("pgc-k").value;
      redo((p) => {
        const q = p.stages[i];
        q.name = $("pgc-nm").value.trim() || q.name;
        q.kind = kind === "work" ? "" : kind;
        q.trade = $("pgc-tr").value.trim();
        q.who = $("pgc-who").value.trim();
        q.days =
          kind === "mile" ? 1 : Math.max(1, Math.min(200, Math.round(+$("pgc-days").value || 1)));
        q.lag = Math.max(0, Math.min(200, Math.round(+$("pgc-lag").value || 0)));
        q.hide = !$("pgc-cl").checked;
        const [af, link] = ($("pgc-af").value || "").split("|");
        q.after = af || "";
        q.link = af ? link || "end" : "";
      });
      closeForm();
    },
    "pgc-tr",
  );
  [
    ["pgc-up", -1],
    ["pgc-dn", 1],
  ].forEach(([id, dir]) => {
    if ($(id))
      $(id).onclick = () => {
        closeForm();
        redo((p) => pgcMove(p, i, i + dir));
      };
  });
}
/* a stage moved to another place in the order; anything left waiting for a stage that now comes after it waits for
   the stage just before it instead (the table only lets a stage wait for an earlier one) */
function pgcMove(p, from, to) {
  const st = p.stages;
  if (to < 0 || to >= st.length || to === from) return;
  const [s] = st.splice(from, 1);
  st.splice(to, 0, s);
  let fixed = 0;
  st.forEach((x, k) => {
    if (!x.after) return;
    const j = st.findIndex((y) => y.id === x.after);
    if (j < 0 || j >= k) {
      x.after = k ? st[k - 1].id : "";
      x.link = k ? "end" : "";
      fixed++;
    }
  });
  if (fixed)
    toast(
      fixed === 1
        ? "One stage now waits for the stage before it – check it in the table"
        : fixed + " stages now wait for the stage before them – check them in the table",
    );
}
/* dragging: a bar moves (delay days on or off), its end stretches (days); a tap with no move opens the stage */
function pgcWire(site, getPr, redo) {
  const root = document.querySelector(".pgc");
  if (!root) return;
  root.querySelectorAll(".pgc-grpseg button").forEach(
    (b) =>
      (b.onclick = () => {
        store.set("jeb.pgcTrade", b.dataset.v === "1");
        render();
      }),
  );
  const DW = +root.dataset.dw || PGC_DW;
  root
    .querySelectorAll(".pgc-ms")
    .forEach((b) => (b.onclick = () => pgcStageSheet(getPr(), +b.dataset.i, redo)));
  root.querySelectorAll(".pgc-bar").forEach((bar) => {
    let x0 = 0,
      mode = "",
      moved = 0,
      left0 = 0,
      w0 = 0;
    bar.onpointerdown = (e) => {
      if (e.button) return;
      x0 = e.clientX;
      moved = 0;
      mode = e.target.classList.contains("pgc-hd")
        ? "end"
        : e.target.classList.contains("pgc-hs")
          ? "start"
          : "move";
      left0 = parseFloat(bar.style.left);
      w0 = parseFloat(bar.style.width);
      try {
        bar.setPointerCapture(e.pointerId);
      } catch (er) {}
      bar.classList.add("pgc-drag");
      pgcFollow(
        (ev) => bar.onpointermove(ev),
        (ev) => end(ev),
      );
    };
    bar.onpointermove = (e) => {
      if (!bar.classList.contains("pgc-drag")) return;
      const dx = e.clientX - x0;
      moved = Math.max(moved, Math.abs(dx));
      if (mode === "move") bar.style.left = left0 + dx + "px";
      else if (mode === "start") {
        const ddx = Math.min(dx, w0 - DW + 2);
        bar.style.left = left0 + ddx + "px";
        bar.style.width = w0 - ddx + "px";
      } else bar.style.width = Math.max(DW - 2, w0 + dx) + "px";
    };
    const end = (e) => {
      if (!bar.classList.contains("pgc-drag")) return;
      bar.classList.remove("pgc-drag");
      const i = +bar.dataset.i;
      const pr = getPr();
      const s = pr.stages[i];
      const dd = Math.round((e.clientX - x0) / DW);
      if (moved < 6 || !dd) {
        bar.style.left = left0 + "px";
        bar.style.width = w0 + "px";
        if (S.pending) render();
        if (moved < 6) pgcStageSheet(pr, i, redo);
        return;
      }
      if (s.done) {
        toast("That stage is done – tap Done? in the table to change it");
        return redo(() => {});
      }
      const d = pgCalc(pr)[s.id];
      /* a day dropped on a weekend goes to the Monday after (dragged on) or the Friday before (dragged back) */
      const snap = (ds) => {
        const x = parse(ds);
        while (!pgIsWork(x)) x.setDate(x.getDate() + (dd > 0 ? 1 : -1));
        return iso(x);
      };
      const wdiff = (a, b) => (b > a ? pgWorkBetween(a, b) : -pgWorkBetween(b, a));
      if (mode === "start") {
        /* the start moves, the finish stays: delay days on or off, and the days the other way */
        let from = snap(iso(addDays(parse(d.from), dd)));
        if (from > d.to) from = d.to;
        const lag = Math.max(0, (+s.lag || 0) + wdiff(d.from, from));
        const shift = lag - (+s.lag || 0);
        if ((+s.lag || 0) + wdiff(d.from, from) < 0)
          toast(
            s.after
              ? "It can't start before the stage it waits for – tap the bar to change what it waits for"
              : "It can't start before the job's start date – change the start date",
          );
        return redo((p) => {
          p.stages[i].lag = Math.min(200, lag);
          p.stages[i].days = Math.max(1, Math.min(200, (+s.days || 1) - shift));
        });
      }
      if (mode === "end") {
        const to = snap(iso(addDays(parse(d.to), dd)));
        const days = to <= d.from ? 1 : pgWorkBetween(d.from, to) + 1;
        return redo((p) => (p.stages[i].days = Math.max(1, Math.min(200, days))));
      }
      const target = snap(iso(addDays(parse(d.from), dd)));
      const wd = wdiff(d.from, target);
      const lag = (+s.lag || 0) + wd;
      if (lag < 0)
        toast(
          s.after
            ? "It can't start before the stage it waits for – tap the bar to change what it waits for"
            : "It can't start before the job's start date – change the start date",
        );
      redo((p) => (p.stages[i].lag = Math.max(0, Math.min(200, lag))));
    };
  });
  root.querySelectorAll(".pgc-mv").forEach((h) => {
    const row = h.closest(".pgc-row");
    let y0 = 0,
      on = false;
    h.onpointerdown = (e) => {
      if (e.button) return;
      y0 = e.clientY;
      on = true;
      try {
        h.setPointerCapture(e.pointerId);
      } catch (er) {}
      row.classList.add("pgc-rowdrag");
      pgcFollow(
        (ev) => h.onpointermove(ev),
        (ev) => end(ev),
      );
    };
    h.onpointermove = (e) => {
      if (on) row.style.transform = "translateY(" + (e.clientY - y0) + "px)";
    };
    const end = (e) => {
      if (!on) return;
      on = false;
      row.classList.remove("pgc-rowdrag");
      row.style.transform = "";
      const rh = row.getBoundingClientRect().height || 46;
      const i = +h.dataset.i;
      const to = i + Math.round((e.clientY - y0) / rh);
      if (to !== i) redo((p) => pgcMove(p, i, Math.max(0, Math.min(p.stages.length - 1, to))));
      else if (S.pending) render();
    };
  });
}
/* a drag followed on the whole page until it's let go (the chart can be redrawn while a finger is on it) */
function pgcFollow(move, up) {
  const mv = (e) => move(e);
  const fin = (e) => {
    removeEventListener("pointermove", mv);
    removeEventListener("pointerup", fin);
    removeEventListener("pointercancel", fin);
    up(e);
  };
  addEventListener("pointermove", mv);
  addEventListener("pointerup", fin);
  addEventListener("pointercancel", fin);
}
/* 📄 the chart on A3 landscape: the letterhead's top, the job, the bars by trade, the orders and a key */
async function pgcPdf(site, pr) {
  await loadJsPdf();
  const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a3", orientation: "landscape" });
  const PW = 420,
    PH = 297,
    M = 12;
  const dt = pgCalc(pr);
  const orders = pgcOrders(site, pr);
  const { lo, n } = pgcRange(pr, dt, orders);
  const co = coData();
  const LH = await lhFrame();
  const clean = (t) =>
    String(t == null ? "" : t)
      .replace(/[–—]/g, "-")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[^\x20-\x7E£°·]/g, "");
  const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const c = siteClient(site);
  const dts = (pr.stages || []).map((s) => dt[s.id]).filter(Boolean);
  const fin = dts
    .map((d) => d.to)
    .sort()
    .slice(-1)[0];
  const head = async () => {
    let hh = 0;
    if (LH.pics && LH.pics.top) {
      const t = LH.pics.top;
      const h = Math.min(26, t.h);
      doc.addImage(t.u, t.f, M, 6, (210 * h) / t.h, h, "lhtop", "FAST");
      hh = h + 6;
    } else {
      try {
        await pdfLogo(doc, M + 40, 8, 40, 18);
      } catch (e) {}
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...BRGB());
      doc.text(clean(co.name || ""), M + 44, 14);
      hh = 26;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...BRGB());
    doc.text(clean("Programme - " + siteLabel(site)), PW - M, 14, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(60, 60, 60);
    doc.text(
      clean(
        [
          c && c.name ? "Client: " + c.name : "",
          pr.start ? "Start: " + shortDay(pgOnWork(pr.start)) : "",
          fin ? "Finish: " + shortDay(fin) : "",
          "Printed " + new Date().toLocaleDateString("en-GB"),
        ]
          .filter(Boolean)
          .join("   "),
      ),
      PW - M,
      21,
      { align: "right" },
    );
    return Math.max(hh, 26) + 4;
  };
  const LW = 78;
  const CW = PW - 2 * M - LW;
  const dw = CW / n;
  const RH = 7;
  const today = iso(new Date());
  let y = await head();
  const calTop = () => {
    const x0 = M + LW;
    doc.setFontSize(7);
    doc.setTextColor(60, 60, 60);
    for (let k = 0; k < n; k++) {
      const d = addDays(parse(lo), k);
      const di = iso(d);
      const we = d.getDay() === 0 || d.getDay() === 6;
      if (k % 7 === 0) {
        doc.setFont("helvetica", "bold");
        doc.text(
          clean("w/c " + d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })),
          x0 + k * dw + 0.8,
          y + 4,
        );
        doc.setDrawColor(150, 150, 150);
        doc.setLineWidth(0.2);
        doc.line(x0 + k * dw, y, x0 + k * dw, y + 11);
      }
      if (we || PG_BH.has(di)) {
        doc.setFillColor(...(PG_BH.has(di) ? [252, 228, 214] : [236, 236, 236]));
        doc.rect(x0 + k * dw, y + 6, dw, 5, "F");
      }
      if (dw >= 3.2) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(Math.min(6.5, dw * 1.7));
        doc.text(String(d.getDate()), x0 + k * dw + dw / 2, y + 9.6, { align: "center" });
      }
      if (di === today) {
        doc.setFillColor(200, 30, 40);
        doc.rect(x0 + k * dw, y + 10.4, dw, 0.6, "F");
      }
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("Stage · trade · who", M + 1, y + 9.6);
    doc.setDrawColor(...BRGB());
    doc.setLineWidth(0.5);
    doc.line(M, y + 11.5, PW - M, y + 11.5);
    y += 13;
  };
  calTop();
  const bottom = PH - 22;
  const rowBg = () => {
    const x0 = M + LW;
    for (let k = 0; k < n; k++) {
      const d = addDays(parse(lo), k);
      const di = iso(d);
      if (d.getDay() === 0 || d.getDay() === 6 || PG_BH.has(di)) {
        doc.setFillColor(...(PG_BH.has(di) ? [252, 236, 226] : [244, 244, 244]));
        doc.rect(x0 + k * dw, y, dw, RH, "F");
      }
      if (k % 7 === 0) {
        doc.setDrawColor(215, 215, 215);
        doc.setLineWidth(0.15);
        doc.line(x0 + k * dw, y, x0 + k * dw, y + RH);
      }
    }
    const ti = pgcIdx(lo, today);
    if (ti >= 0 && ti < n) {
      doc.setDrawColor(200, 30, 40);
      doc.setLineWidth(0.35);
      doc.line(x0 + ti * dw + dw / 2, y, x0 + ti * dw + dw / 2, y + RH);
    }
  };
  const nextRow = async () => {
    y += RH;
    if (y + RH > bottom) {
      doc.addPage("a3", "landscape");
      y = await head();
      calTop();
    }
  };
  const byTrade = !!store.get("jeb.pgcTrade", false);
  for (const r of pgcRows(pr, byTrade)) {
    if (r.type === "group") {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...hex(pgcColour(r.t === "Other" ? "" : r.t)));
      doc.text(clean(r.t), M + 1, y + 5);
      await nextRow();
      continue;
    }
    const s = r.s,
      d = dt[s.id];
    if (!d) continue;
    rowBg();
    const tr = pgcTrade(s),
      k = pgcKind(s);
    const col = hex(pgcColour(tr));
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(17, 17, 17);
    doc.text(doc.splitTextToSize(clean(`${r.i + 1}. ${s.name || ""}`), LW - 2)[0], M + 1, y + 3.2);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      doc.splitTextToSize(
        clean(
          [tr, s.who, k === "wait" ? "drying / waiting" : "", s.done ? "done" : ""]
            .filter(Boolean)
            .join(" · "),
        ),
        LW - 2,
      )[0] || "",
      M + 1,
      y + 6.2,
    );
    const x = M + LW + pgcIdx(lo, d.from) * dw,
      w = (pgcIdx(lo, d.to) - pgcIdx(lo, d.from) + 1) * dw;
    if (k === "mile") {
      const cx = x + dw / 2,
        cy = y + RH / 2;
      doc.setFillColor(...col);
      doc.lines(
        [
          [2.2, 2.2],
          [-2.2, 2.2],
          [-2.2, -2.2],
          [2.2, -2.2],
        ],
        cx,
        cy - 2.2,
        [1, 1],
        "F",
        true,
      );
      doc.setFontSize(7);
      doc.setTextColor(17, 17, 17);
      doc.text(clean(shortDay(d.from)), cx + 3.5, cy + 1.2);
    } else {
      doc.setFillColor(...(s.done ? col.map((v) => Math.round(v + (255 - v) * 0.55)) : col));
      doc.roundedRect(x + 0.2, y + 1.2, Math.max(0.8, w - 0.4), RH - 2.4, 0.8, 0.8, "F");
      if (k === "wait") {
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.3);
        for (let hx = x + 1; hx < x + w - 0.5; hx += 1.8)
          doc.line(hx, y + RH - 1.4, Math.min(hx + 3, x + w - 0.3), y + 1.4);
      }
      const label = clean((s.done ? "Done - " : "") + (s.name || ""));
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.8);
      const tw = doc.getTextWidth(label);
      if (tw + 2 < w) {
        doc.setTextColor(255, 255, 255);
        doc.text(label, x + 1, y + 4.6);
      } else {
        doc.setTextColor(40, 40, 40);
        doc.text(label, x + w + 1, y + 4.6);
      }
    }
    await nextRow();
  }
  for (const { it, ob } of orders) {
    rowBg();
    const st = pr.stages.find((s) => s.id === it.stage);
    const d = dt[st.id];
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(17, 17, 17);
    doc.text(doc.splitTextToSize(clean("Order: " + (it.what || "")), LW - 2)[0], M + 1, y + 3.2);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      clean(
        `${+it.weeks || 0} weeks · for ${st.name || ""} · ${it.ordered ? "ordered" : "order by " + shortDay(ob)}`,
      ),
      M + 1,
      y + 6.2,
    );
    const a = M + LW + pgcIdx(lo, ob) * dw + dw / 2,
      b = M + LW + pgcIdx(lo, d.from) * dw;
    doc.setDrawColor(120, 120, 120);
    doc.setLineWidth(0.3);
    doc.setLineDashPattern([0.8, 0.6], 0);
    doc.line(a, y + RH / 2, b, y + RH / 2);
    doc.setLineDashPattern([], 0);
    doc.setFillColor(...(it.ordered ? [47, 158, 91] : [212, 136, 15]));
    doc.circle(a, y + RH / 2, 1.6, "F");
    await nextRow();
  }
  /* the key */
  y = Math.max(y + 4, bottom + 4);
  let kx = M;
  doc.setFontSize(8);
  const used = [];
  (pr.stages || []).forEach((s) => {
    const t = pgcTrade(s);
    if (t && !used.includes(t)) used.push(t);
  });
  used.forEach((t) => {
    doc.setFillColor(...hex(pgcColour(t)));
    doc.roundedRect(kx, y - 2.8, 6, 3.2, 0.6, 0.6, "F");
    doc.setTextColor(60, 60, 60);
    doc.text(clean(t), kx + 7.5, y);
    kx += 12 + doc.getTextWidth(clean(t));
  });
  doc.text(
    clean(
      clean(
        `Hatched = drying / waiting.  Diamond = key date.  Dot = order by (green once ordered).  Shaded = weekend, pink = bank holiday, red line = today.  Working days are Monday to Friday${pr.bh ? ", not bank holidays" : ""}.`,
      ),
    ),
    M,
    y + 6,
  );
  return doc.output("blob");
}
