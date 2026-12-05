/* ================= PROGRAMMES TOGETHER: every job's programme on the calendar's job timeline, by trade colour, with the clashes ================= */
import { addDays, esc, iso, parse, shortDay } from "../core/helpers.js";
import { S } from "../core/state.js";
import { nameOf } from "../owner/owner.js";
import { pbSiteOf, pbSiteShort } from "./board.js";
import { plClashes } from "./planner-extras.js";
import { pgcColour, pgcTrade } from "./programme-chart.js";
export {
  pgxClashes,
  pgxKeyHtml,
  pgxListHtml,
  pgxPick,
  pgxPickHtml,
  pgxRowsHtml,
  pgxStageKeyHtml,
  pgxStyle,
  pgxTrade,
  pgxWirePick,
};
/* James, Dec 2026: "in the programme for each site each category should be colour coded. also a programme should be
   able to lay into the calendar to see problems with other things going on as well as some way to overlay multi
   programmes to see conflicts". 📅 Calendar › 🧱 Job timeline (and 🧩 With the other jobs on a site's programme)
   shows each job's programme stages coloured by trade (the same colours as the programme chart), with a key; pick
   which jobs to compare; a ⚠ Clashes line marks the days with a problem, and the list says what: someone booked on
   two jobs or booked while they're off (from the planner), the same firm or person on two jobs' stages at once, and
   the same trade wanted on two jobs at once (worth a look – you may only have one roofer). 🏖 Time off shows who's off
   in those weeks. Nothing new is stored: the programmes (todos/prog-*) and the planner (plan/*) as they are. */
/* the programme stage behind a planner entry */
function pgxStage(p) {
  if (!p || !p.progId || !p.stageId) return null;
  const pr = (S.programmes || []).find((x) => x.id === p.progId);
  return pr ? (pr.stages || []).find((s) => s.id === p.stageId) || null : null;
}
const pgxTrade = (p) => {
  const s = pgxStage(p);
  return s ? pgcTrade(s) : "";
};
/* a programme stage's bar takes its trade's colour */
function pgxStyle(p) {
  const t = pgxTrade(p);
  return t ? `;--pc:${pgcColour(t)}` : "";
}
function pgxKeyHtml(list) {
  const ts = [...new Set(list.map(pgxTrade).filter(Boolean))].sort();
  if (!ts.length) return "";
  return `<div class="pgx-key" aria-label="Colour for each trade">${ts.map((t) => `<span><i style="background:${pgcColour(t)}"></i>${esc(t)}</span>`).join("")}</div>`;
}
/* which jobs to compare: all, or the ones ticked */
function pgxPick(sites) {
  const on = (S.f.pbsOnly || []).filter((s) => sites.includes(s));
  return on.length ? sites.filter((s) => on.includes(s)) : sites;
}
function pgxPickHtml(sites) {
  if (sites.length < 2) return "";
  const on = (S.f.pbsOnly || []).filter((s) => sites.includes(s));
  return `<div class="pgx-pick" role="group" aria-label="Jobs to compare"><span class="who">Jobs to compare:</span><button type="button" class="pillbtn pgx-all" aria-pressed="${!on.length}">All jobs</button>${sites
    .map(
      (s) =>
        `<button type="button" class="pillbtn pgx-s" data-s="${esc(s)}" aria-pressed="${on.includes(s)}">${esc(pbSiteShort(s))}</button>`,
    )
    .join("")}</div>`;
}
function pgxWirePick(redraw) {
  document.querySelectorAll("#main .pgx-all").forEach(
    (b) =>
      (b.onclick = () => {
        S.f.pbsOnly = [];
        redraw();
      }),
  );
  document.querySelectorAll("#main .pgx-s").forEach(
    (b) =>
      (b.onclick = () => {
        const f = new Set(S.f.pbsOnly || []);
        if (f.has(b.dataset.s)) f.delete(b.dataset.s);
        else f.add(b.dataset.s);
        S.f.pbsOnly = [...f];
        redraw();
      }),
  );
}
/* the days with a problem, over the days shown: [{ day, bad, msg }] */
function pgxClashes(list, start, days) {
  const out = [];
  const D = Array.from({ length: days }, (_, i) => addDays(start, i)).filter(
    (d) => d.getDay() !== 0 && d.getDay() !== 6,
  );
  const sites = new Set(list.map(pbSiteOf));
  /* people: double-booked or off (the planner's own check), on the jobs being compared */
  const inRange = (S.plan || []).filter(
    (p) => parse(p.to || p.from) >= start && parse(p.from) < addDays(start, days),
  );
  plClashes(inRange, D).forEach((c) => {
    const mine = inRange.some(
      (p) =>
        sites.has(pbSiteOf(p)) &&
        (p.people || []).includes(c.who) &&
        p.from <= c.day &&
        (p.to || p.from) >= c.day,
    );
    if (mine)
      out.push({ day: c.day, bad: true, key: "p|" + c.who, msg: c.msg.replace(/ on \w+ \d+/, "") });
  });
  /* programme stages: the same firm or person, or the same trade, on two jobs at once */
  const st = list
    .map((p) => ({ p, s: pgxStage(p), site: pbSiteOf(p) }))
    .filter((x) => x.s && x.s.kind !== "wait" && x.s.kind !== "mile" && !x.s.done);
  D.forEach((d) => {
    const di = iso(d);
    const on = st.filter((x) => x.p.from <= di && (x.p.to || x.p.from) >= di);
    const by = (f) => {
      const m = {};
      on.forEach((x) => {
        const k = f(x);
        if (k) (m[k] = m[k] || new Set()).add(x.site);
      });
      return m;
    };
    const w = by((x) =>
      String(x.s.who || "")
        .trim()
        .toLowerCase(),
    );
    Object.entries(w).forEach(([k, ss]) => {
      if (ss.size < 2) return;
      const nm = on.find(
        (x) =>
          String(x.s.who || "")
            .trim()
            .toLowerCase() === k,
      ).s.who;
      out.push({
        day: di,
        bad: true,
        key: "w|" + k,
        msg: `${nm} is down for ${ss.size} jobs at once: ${[...ss].map(pbSiteShort).join(" and ")}`,
      });
    });
    const t = by((x) => pgcTrade(x.s));
    Object.entries(t).forEach(([k, ss]) => {
      if (ss.size < 2) return;
      out.push({
        day: di,
        bad: false,
        key: "t|" + k + "|" + [...ss].sort().join("|"),
        msg: `${k} on ${ss.size} jobs at once: ${[...ss].map(pbSiteShort).join(" and ")}`,
      });
    });
  });
  return out;
}
/* one line for each problem, with the days it runs */
function pgxSum(cl) {
  const g = {};
  cl.forEach((c) => {
    const x = (g[c.key] = g[c.key] || { bad: c.bad, msg: c.msg, days: [] });
    if (!x.days.includes(c.day)) x.days.push(c.day);
  });
  return Object.values(g)
    .map((x) => {
      x.days.sort();
      const a = x.days[0],
        b = x.days[x.days.length - 1];
      x.when =
        shortDay(a) +
        (b !== a ? " – " + shortDay(b) : "") +
        ` (${x.days.length} working day${x.days.length === 1 ? "" : "s"})`;
      return x;
    })
    .sort((a, b) => b.bad - a.bad || a.days[0].localeCompare(b.days[0]));
}
function pgxListHtml(cl) {
  const L = pgxSum(cl);
  if (!L.length)
    return `<div class="notice ok pgx-none">✓ No clashes between these jobs in these weeks.</div>`;
  const bad = L.filter((x) => x.bad),
    look = L.filter((x) => !x.bad);
  return `<div class="notice ${bad.length ? "warn" : ""} pgx-list">${bad.length ? `<b>⚠ ${bad.length} clash${bad.length === 1 ? "" : "es"}</b>${bad.map((x) => `<div class="pgx-bad">${esc(x.msg)} · <span class="who">${esc(x.when)}</span></div>`).join("")}` : ""}${
    look.length
      ? `<b>👀 Worth a look</b>${look
          .slice(0, 10)
          .map((x) => `<div>${esc(x.msg)} · <span class="who">${esc(x.when)}</span></div>`)
          .join(
            "",
          )}${look.length > 10 ? `<div class="who">…and ${look.length - 10} more</div>` : ""}`
      : ""
  }</div>`;
}
/* the ⚠ Clashes line and the 🏖 Time off lines, under the weeks */
function pgxRowsHtml(cl, shown, start, days, colW) {
  const dx = (d) => Math.round((parse(d) - start) / 864e5);
  const byDay = {};
  cl.forEach((c) => {
    byDay[c.day] = byDay[c.day] || { bad: false, msgs: [] };
    byDay[c.day].bad = byDay[c.day].bad || c.bad;
    byDay[c.day].msgs.push(c.msg);
  });
  const marks = Object.entries(byDay)
    .map(
      ([d, x]) =>
        `<i class="pgx-c${x.bad ? " bad" : ""}" style="left:${dx(d) * colW}px;width:${colW}px" title="${esc([...new Set(x.msgs)].join("\n"))}"></i>`,
    )
    .join("");
  const end = addDays(start, days);
  const offs = shown.filter(
    (p) => p.type === "holiday" && parse(p.to || p.from) >= start && parse(p.from) < end,
  );
  const who = [...new Set(offs.flatMap((p) => p.people || []))];
  const offRows = who
    .map((w) => {
      const bars = offs
        .filter((p) => (p.people || []).includes(w))
        .map((p) => {
          const x0 = Math.max(0, dx(p.from)),
            x1 = Math.min(days, dx(p.to || p.from) + 1);
          return `<span class="pgx-off" style="left:${x0 * colW}px;width:${Math.max(colW, (x1 - x0) * colW - 2)}px" title="${esc(nameOf(w) + " off " + shortDay(p.from) + (p.to && p.to !== p.from ? " – " + shortDay(p.to) : ""))}">🏖</span>`;
        })
        .join("");
      return `<div class="pbs-row pgx-orow"><div class="pbs-name"><span class="pbs-sn">🏖 ${esc(nameOf(w))}</span><small>Off</small></div><div class="pbs-lane" style="width:${days * colW}px">${bars}</div></div>`;
    })
    .join("");
  return `<div class="pbs-row pgx-crow"><div class="pbs-name"><b>⚠ Clashes</b><small>${cl.some((c) => c.bad) ? "Red days – see the list" : "None"}</small></div><div class="pbs-lane" style="width:${days * colW}px">${marks}</div></div>${offRows}`;
}
/* the key on a site's own programme: one colour per trade in its stages */
function pgxStageKeyHtml(st) {
  const ts = [...new Set((st || []).map(pgcTrade).filter(Boolean))].sort();
  if (!ts.length) return "<span></span>";
  return `<div class="pgx-key" aria-label="Colour for each trade">${ts.map((t) => `<span><i style="background:${pgcColour(t)}"></i>${esc(t)}</span>`).join("")}</div>`;
}
