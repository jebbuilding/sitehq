/* ================= AWAY: a self-employed person not working for James for a while (a week, a month, until he says) ================= */
import { $, addDays, esc, iso, parse, shortDay, toast } from "../core/helpers.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { newId } from "../files/outbox.js";
import { nameOf } from "../owner/owner.js";
import { empTypeOf } from "../sites/job-details.js";
export { AWY };
/* James (Dec 2026): "i need away to mark self employed off from working if they arent working for me like for a week
   but also maybe longer". On a self-employed (or another company's, or agency) person's card in People, and on their
   row in ⏰ No hours: ⏸ Not working for us – from a day, for a week, two weeks, a month, to a day, or until he says.
   It is a planner entry only James sees (planprivate/away-*: type "holiday", away: true, people [id], from, to, open
   when there's no end, note), so they aren't chased for hours, Book trades warns they're away, and the planner shows
   it. "Until I say" runs a year ahead and is moved on whenever their card is shown; ▶ Back working ends it the day
   before today (or takes it off if it hadn't started). Not counted as holiday. */
const AWY = (() => {
  const SELF = ["cis", "selfemp", "company", "agency"];
  const isSelf = (id) => SELF.includes(empTypeOf(id));
  const today = () => iso(new Date());
  const yearOn = (d) => iso(addDays(parse(d), 364));
  /* their away spell that's on now or still to come */
  const current = (id) =>
    (S.planPrivate || [])
      .filter(
        (p) =>
          p.away && Array.isArray(p.people) && p.people.includes(id) && (p.to || p.from) >= today(),
      )
      .sort((a, b) => a.from.localeCompare(b.from))[0];
  const when = (p) =>
    (p.from > today() ? "from " + shortDay(p.from) + " " : "") +
    (p.open ? "until you say" : "until " + shortDay(p.to));
  /* the line and buttons on their card in People */
  function cardHtml(id) {
    if (!S.owner || !isSelf(id)) return "";
    const p = current(id);
    return p
      ? `<div class="notice warn awy-line">⏸ Not working for us ${esc(when(p))}${p.note ? " · " + esc(p.note) : ""} <button type="button" class="pillbtn awy-ch" data-w="${esc(id)}">✎ Change</button><button type="button" class="pillbtn awy-back" data-w="${esc(id)}">▶ Back working</button></div>`
      : `<button type="button" class="btn awy-set" data-w="${esc(id)}">⏸ Not working for us</button>`;
  }
  function wire(root) {
    root.querySelectorAll(".awy-set,.awy-ch").forEach((b) => (b.onclick = () => form(b.dataset.w)));
    root.querySelectorAll(".awy-back").forEach((b) => (b.onclick = () => back(b.dataset.w)));
    /* keep "until I say" a year ahead */
    root.querySelectorAll(".awy-line .awy-back").forEach((b) => {
      const p = current(b.dataset.w);
      if (p && p.open && p.to < iso(addDays(new Date(), 300)))
        S.db
          .doc("planprivate/" + p.id)
          .update({ to: yearOn(today()), updated: Date.now() })
          .catch(() => {});
    });
  }
  async function back(id) {
    const p = current(id);
    if (!p) return;
    const ref = S.db.doc("planprivate/" + p.id);
    const y = iso(addDays(new Date(), -1));
    if (p.from > y) await ref.delete();
    else await ref.update({ to: y, open: false, updated: Date.now() });
    toast(nameOf(id) + " is back working");
    render();
  }
  function form(id, from0) {
    const p = current(id);
    const from = (p && p.from) || from0 || today();
    const LENS = [
      ["1w", "A week", 6],
      ["2w", "Two weeks", 13],
      ["1m", "A month", 30],
      ["date", "To a day", 0],
      ["open", "Until I say", 0],
    ];
    const len0 = p ? (p.open ? "open" : "date") : "1w";
    openSheet(
      `<h3 id="sheettitle">⏸ ${esc(nameOf(id))} – not working for us</h3>
      <div class="who">They won't be chased for hours, and Book trades warns you if you book them. Only you see it.</div>
      <label for="awy-from">From<input type="date" id="awy-from" required value="${esc(from)}"></label>
      <div class="flabel">For how long</div><div class="seg" id="awy-len">${LENS.map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${k === len0}">${l}</button>`).join("")}</div>
      <label for="awy-to" id="awy-tol"${len0 === "date" ? "" : ' style="display:none"'}>Last day<input type="date" id="awy-to" value="${esc(p && !p.open ? p.to : "")}"></label>
      <label for="awy-note">Note (optional)<input id="awy-note" maxlength="200" placeholder="e.g. On another firm's job · Injured" value="${esc((p && p.note) || "")}"></label>
      ${formFoot(!!p, "Save")}`,
      async () => {
        const f = $("awy-from").value;
        if (!f) return showErr("Pick the first day");
        const len = $("awy-len").querySelector('[aria-pressed="true"]').dataset.v;
        const L = LENS.find((x) => x[0] === len);
        const open = len === "open";
        const to = open
          ? yearOn(f)
          : len === "date"
            ? $("awy-to").value
            : iso(addDays(parse(f), L[2]));
        if (!to || to < f) return showErr("The last day must be on or after the first day");
        const now = Date.now();
        const d = {
          type: "holiday",
          away: true,
          title: nameOf(id) + " – not working for us",
          people: [id],
          from: f,
          to,
          open,
          note: $("awy-note").value.trim(),
          vis: "me",
          created: (p && p.created) || now,
          updated: now,
        };
        await S.db.doc("planprivate/" + ((p && p.id) || "away-" + newId())).set(d);
        closeForm();
        toast(
          "⏸ " +
            nameOf(id) +
            " – not working for us " +
            (open ? "until you say" : "until " + shortDay(to)),
        );
        render();
      },
      "awy-from",
    );
    $("awy-len")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            $("awy-len")
              .querySelectorAll("button")
              .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
            $("awy-tol").style.display = b.dataset.v === "date" ? "" : "none";
          }),
      );
    if (p)
      armDelete(() =>
        S.db
          .doc("planprivate/" + p.id)
          .delete()
          .then(render),
      );
  }
  return { cardHtml, wire, form, isSelf };
})();
