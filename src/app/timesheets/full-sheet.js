/* ================= FULL TIMESHEET (trades): every day of the month in full – site, times, lunch, hours, notes – tap to change it ================= */
import { bossFirst } from "../core/company-names.js";
import { $, esc, hrs, iso, parse, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { submitJob } from "../files/outbox.js";
import { siteLabel } from "../sites/job-details.js";
import { myName } from "../survey/door-window-survey.js";
import { tsLeave } from "./monthly-sheet.js";
import { entrySub, openEntry, sumH, typeTag } from "./time.js";
export { tsFull, tsNoteEdit, tsNoteOf, wireTsFull };
/* James (Dec 2026): "the employees can't see the full timesheets … they should be able to edit them through it".
   ⏱️ Timesheets › 📋 Full timesheet: the same month as the 📅 Timesheet squares, but written out week by week, each day
   with every timesheet and job-time entry on it (site, start–finish, unpaid lunch, hours, notes, approved or not) and
   the week's total. Tapping an entry opens it to change (the same form as + Timesheet), unless James has approved it;
   an empty working day has ＋ Add. Month arrows are the 📅 Timesheet's own (S.f.tsm), so both views stay on the same
   month. */
function tsFull(ym, ents) {
  const [Y, M] = ym.split("-").map(Number);
  const first = new Date(Y, M - 1, 1),
    days = new Date(Y, M, 0).getDate();
  const today = iso(new Date());
  const name = first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  /* the weeks (Monday to Sunday) that have a day in this month */
  const weeks = [];
  let wk = null;
  for (let d = 1; d <= days; d++) {
    const dt = new Date(Y, M - 1, d);
    if (!wk || dt.getDay() === 1) {
      wk = [];
      weeks.push(wk);
    }
    wk.push(dt);
  }
  let totH = 0,
    totJ = 0;
  const body = weeks
    .map((w) => {
      let wh = 0;
      const rows = w
        .map((dt) => {
          const di = iso(dt);
          const we = dt.getDay() === 0 || dt.getDay() === 6;
          const list = ents
            .filter((e) => e.date === di)
            .sort(
              (a, b) =>
                (a.type === b.type ? 0 : a.type === "hours" ? -1 : 1) ||
                (a.start || "").localeCompare(b.start || ""),
            );
          const off = tsLeave(di);
          const h = sumH(list, (e) => e.type === "hours"),
            j = sumH(list, (e) => e.type === "job");
          wh += h;
          totH += h;
          totJ += j;
          const note = tsNoteOf(di);
          if (we && !list.length && !off && !note) return "";
          const lab = dt.toLocaleDateString("en-GB", {
            weekday: "short",
            day: "numeric",
            month: "short",
          });
          return `<div class="tsf-day ${di === today ? "tsf-today" : ""}"><div class="tsf-dh"><b>${esc(lab)}${di === today ? " · Today" : ""}</b><span>${h || j ? hrs(h || j) + " h" : ""}</span>${note ? "" : `<button type="button" class="pillbtn tsf-nadd" data-d="${di}" aria-label="Add a note for ${esc(lab)}">📝 Note</button>`}</div>
            ${off ? `<div class="tsf-off">🌴 ${esc(off.kind || "Time off")}${off.half ? " (half day)" : ""}${off.pending ? ` · asked, waiting for ${esc(bossFirst())}` : ""}</div>` : ""}
            ${list
              .map(
                (e) =>
                  `<button type="button" class="entry tsf-row" data-id="${esc(e.id)}"><div class="main"><div class="job">${typeTag(e)}${e.approved ? '<span class="tag ok">Approved ✓</span>' : ""}${esc(siteLabel(e.job) || "No site given")}</div><div class="sub">${entrySub(e)}</div></div><div class="amt">${hrs(e.hours)} h${e.approved || e.open ? "" : '<small class="tsf-ed">Change ›</small>'}</div></button>`,
              )
              .join("")}
            ${note ? `<button type="button" class="tsf-note" data-d="${di}"><span aria-hidden="true">📝</span><span>${esc(note.text)}</span></button>` : ""}
            ${list.length || off ? "" : `<div class="tsf-none"><span class="who">Nothing put in</span><button type="button" class="pillbtn tsf-add" data-d="${di}">＋ Add hours</button></div>`}</div>`;
        })
        .join("");
      const a = w[0],
        b = w[w.length - 1];
      const fmt = (x) => x.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      return `<div class="tsf-wk"><div class="tsf-wh"><span>Week ${esc(fmt(a))} – ${esc(fmt(b))}</span><b>${hrs(wh)} h</b></div>${rows}</div>`;
    })
    .join("");
  return `<div class="tspaper tsf"><div class="tshead"><button type="button" class="iconbtn ts-prev" aria-label="Previous month">‹</button><div><b>Full timesheet</b><span>${esc(name)} · ${esc(myName())}</span></div><button type="button" class="iconbtn ts-next" aria-label="Next month">›</button></div>
    ${ym !== today.slice(0, 7) ? `<div style="text-align:center;margin:-4px 0 6px"><button type="button" class="pillbtn ts-now">Back to this month</button></div>` : ""}
    ${body}
    <div class="tstots"><div><span>Timesheet hours</span><b>${hrs(totH)}</b></div><div><span>Job log hours</span><b>${hrs(totJ)}</b></div></div>
    <div class="who" style="margin-top:6px">📝 Note on any day is for you to look back on – what you did, materials, who was there. You can change it any time, even after it's approved. Tap a day's entry to change it. Once ${esc(bossFirst())} has approved it (✓) it's locked – ask ${esc(bossFirst())} if it needs changing.</div></div>`;
}
function wireTsFull(root) {
  root.querySelectorAll(".tsf-row").forEach(
    (b) =>
      (b.onclick = () => {
        const e = S.mine.entries.find((x) => x.id === b.dataset.id);
        if (!e) return;
        if (e.approved) {
          toast(`This has been approved. Ask ${bossFirst()} if it needs changing.`);
          return;
        }
        openEntry(e.type, e);
      }),
  );
  root
    .querySelectorAll(".tsf-nadd, .tsf-note")
    .forEach((b) => (b.onclick = () => tsNoteEdit(b.dataset.d)));
  root.querySelectorAll(".tsf-add").forEach(
    (b) =>
      (b.onclick = () => {
        S.entryDatePreset = b.dataset.d;
        openEntry("hours");
      }),
  );
}
/* 📝 my notes (James, Dec 2026: "in timesheets allow them to input notes for them to go back on"): one note per day
   for the trade to look back on, kept apart from the timesheet so it can be added to or changed after James has
   approved the day. sheets/{uid}/signoffs/dn-{date}: { type "daynote", date, text, updated }; saved through the
   outbox, so it works without signal. Clearing the text and saving removes it. */
const tsNoteOf = (di) =>
  (S.mine.signoffs || []).find((x) => x.type === "daynote" && x.date === di && x.text);
function tsNoteEdit(di) {
  const cur = tsNoteOf(di);
  const lab = parse(di).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  openSheet(
    `<h3 id="sheettitle">📝 My note · ${esc(lab)}</h3>
    <div class="who">For you to look back on – what you did, materials used, who was there, anything to remember. ${esc(bossFirst())} can see it too.</div>
    <label for="tn-text">Note<textarea id="tn-text" rows="7" maxlength="2000" placeholder="e.g. Boarded the loft, 12 sheets used. Waiting on the electrician for the lights.">${esc(cur ? cur.text : "")}</textarea></label>
    ${cur ? '<div class="who">To remove the note, clear it and save.</div>' : ""}${formFoot(false, "Save note")}`,
    async () => {
      const text = $("tn-text").value.trim();
      if (!text && !cur) return closeForm();
      const docId = "dn-" + di;
      const data = { type: "daynote", date: di, text, updated: Date.now() };
      S.mine.signoffs = (S.mine.signoffs || [])
        .filter((x) => x.id !== docId)
        .concat([Object.assign({ id: docId }, data)]);
      closeForm();
      render();
      try {
        await submitJob({ coll: "signoffs", docId, data });
        toast(text ? "Note saved" : "Note removed");
      } catch (e) {
        toast("Couldn't save the note");
      }
    },
    "tn-text",
  );
}
