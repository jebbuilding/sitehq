/* ================= WORKING DAY: each person's usual start, finish and lunch, or the standard day if they haven't set one ================= */
import { bossFirst } from "../core/company-names.js";
import { $, dayLine, esc, toMin, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { nameOf } from "../owner/owner.js";
export { WE, WS, dayFor, openMyDay, wdWeekHrs, wdWorks };
const WS = () => S.settings.workStart || "08:00",
  WE = () => S.settings.workEnd || "16:30";
/* each person's usual day: their own start, finish and lunch, or your standard day if they haven't set one */
function dayFor(id) {
  const t = (id && id === S.me ? S.myProfile : (S.team || {})[id]) || {};
  const d = t.day || {};
  return {
    s: d.start || WS(),
    e: d.finish || WE(),
    la: d.lunchAt || "13:00",
    lm: d.lunchMin != null ? +d.lunchMin : 30,
    days: Array.isArray(d.days) && d.days.length ? d.days : WD_WEEK,
    wk: d.weekHrs != null && d.weekHrs !== "" ? +d.weekHrs : null,
    own: !!(
      t.day &&
      (t.day.start ||
        t.day.finish ||
        t.day.lunchAt ||
        t.day.lunchMin != null ||
        t.day.days ||
        t.day.weekHrs != null)
    ),
  };
}
/* James (Dec 2026): "i need to adjust the normal amount of hours per week a employee works as some do different".
   ⏰ Working day also has the days they work (Mon–Fri unless set) and their normal hours a week – worked out from the
   days and times unless typed in (day.days [0 Sun … 6 Sat], day.weekHrs). They aren't chased for hours on a day they
   don't work, and ✅ Close the week shows each person's normal week and anything over it. */
const WD_WEEK = [1, 2, 3, 4, 5];
const WD_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const wdDayHrs = (D) => Math.max(0, (toMin(D.e) - toMin(D.s) - (+D.lm || 0)) / 60);
/* their normal hours a week */
function wdWeekHrs(id) {
  const D = dayFor(id);
  return D.wk != null ? D.wk : Math.round(D.days.length * wdDayHrs(D) * 100) / 100;
}
/* do they normally work on that day (YYYY-MM-DD)? */
const wdWorks = (id, d) => dayFor(id).days.includes(new Date(d + "T12:00").getDay());
function openMyDay(id) {
  const D = dayFor(id);
  const mine = id === S.me;
  openSheet(
    `<h3 id="sheettitle">⏰ ${mine ? "My usual working day" : esc(nameOf(id)) + "'s usual working day"}</h3>
    <div class="who">${mine ? `Fills in your start, finish and lunch each day, and sets the times you're paid from when you check in and out. You can still change any single day by hand. ${bossFirst()} can see and change this too.` : "Their check-in, check-out and new days use these times. They can see and change it too. Leave it on the standard day if they work your normal hours."}</div>
    <div class="grid2"><label for="md-s">Start<input id="md-s" type="time" value="${esc(D.s)}"></label><label for="md-e">Finish<input id="md-e" type="time" value="${esc(D.e)}"></label></div>
    <div class="grid2"><label for="md-la">Unpaid lunch starts<input id="md-la" type="time" value="${esc(D.la)}"></label><label for="md-lm">Lunch length<select id="md-lm">${[0, 15, 20, 30, 45, 60].map((m) => `<option value="${m}" ${D.lm === m ? "selected" : ""}>${m ? m + " min" : "No unpaid lunch"}</option>`).join("")}</select></label></div>
    <div class="who">Standard day: ${esc(dayLine({ s: WS(), e: WE(), la: "13:00", lm: 30 }))}.</div>
    <div class="flabel">Days ${mine ? "you" : "they"} work</div><div class="seg wd-days" id="md-days">${[1, 2, 3, 4, 5, 6, 0].map((n) => `<button type="button" data-d="${n}" aria-pressed="${D.days.includes(n)}">${WD_NAMES[n]}</button>`).join("")}</div>
    <label for="md-wk">Normal hours a week<input id="md-wk" type="number" inputmode="decimal" min="0" max="80" step="0.25" value="${D.wk != null ? esc(String(D.wk)) : ""}"></label>
    <div class="who" id="md-auto"></div>
    <div class="actions">${D.own ? `<button type="button" class="btn" id="md-reset">Use the standard day</button>` : ""}</div>
    ${formFoot(false, "Save")}`,
    async () => {
      const st = $("md-s").value,
        fi = $("md-e").value;
      if (!st || !fi || toMin(fi) <= toMin(st)) {
        showErr("The finish must be after the start.");
        return;
      }
      const days = [...$("md-days").querySelectorAll('[aria-pressed="true"]')].map(
        (b) => +b.dataset.d,
      );
      if (!days.length) return showErr("Pick at least one day.");
      const wk = $("md-wk").value.trim();
      const day = {
        start: st,
        finish: fi,
        lunchAt: $("md-la").value || "13:00",
        lunchMin: +$("md-lm").value,
        days: days.sort(),
        weekHrs: wk === "" ? null : +wk,
        by: mine ? "self" : "owner",
        at: Date.now(),
      };
      try {
        await S.db.doc("sheets/" + id).update({ day });
        if (mine) S.myProfile = Object.assign({}, S.myProfile || {}, { day });
        else S.team[id] = Object.assign({}, S.team[id] || {}, { day });
        closeForm();
        toast("Working day saved");
        render();
      } catch (e) {
        showErr("Couldn't save. Check your connection.");
      }
    },
    null,
  );
  /* the hours a week from the days and times, unless they type a number */
  const auto = () => {
    const n = $("md-days").querySelectorAll('[aria-pressed="true"]').length;
    const h = wdDayHrs({ s: $("md-s").value, e: $("md-e").value, lm: +$("md-lm").value });
    const a = Math.round(n * h * 100) / 100;
    $("md-wk").placeholder = String(a);
    $("md-auto").textContent = $("md-wk").value.trim()
      ? `Typed in. From the days and times it would be ${a} hours (${n} day${n === 1 ? "" : "s"} × ${Math.round(h * 100) / 100} h). Clear it to use that.`
      : `${n} day${n === 1 ? "" : "s"} × ${Math.round(h * 100) / 100} h = ${a} hours a week. Type a number if it's different (e.g. shorter Fridays).`;
  };
  $("md-days")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
          auto();
        }),
    );
  ["md-s", "md-e", "md-lm", "md-wk"].forEach((k) => ($(k).oninput = $(k).onchange = auto));
  auto();
  if ($("md-reset"))
    $("md-reset").onclick = async () => {
      try {
        await S.db.doc("sheets/" + id).update({ day: null });
        if (mine) S.myProfile = Object.assign({}, S.myProfile || {}, { day: null });
        else S.team[id] = Object.assign({}, S.team[id] || {}, { day: null });
        closeForm();
        toast("Back to the standard day");
        render();
      } catch (e) {
        toast("Couldn't save");
      }
    };
}
