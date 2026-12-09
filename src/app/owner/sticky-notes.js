/* ================= STICKY NOTES: 📌 notes that stay in view on Today and on a site's page until torn off ================= */
import { bossFirst } from "../core/company-names.js";
import { $, esc, iso, shortDay, toast } from "../core/helpers.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { uploadErr } from "../files/files.js";
import { newId, submitJob } from "../files/outbox.js";
import { BIN_DAYS } from "./deleted-items.js";
import { allTeam, nameOf } from "./owner.js";
import { siteRec } from "../photos/photos.js";
import { siteLabel } from "../sites/job-details.js";
import { same } from "../sites/project-pages.js";
import { myName } from "../survey/door-window-survey.js";
export { STK, stkSync };
/* James (Dec 2026): "Could we do some sort of sticky notes type thing" – on his Today page and on a site, with an
   optional day. A sticky note is a short note in a colour (yellow, pink, green, blue) that stays on show until he
   tears it off (✓ – it goes to Deleted items for 30 days like any delete). On Today: his own notes, plus any site
   note whose day has come. On a site's page: that site's notes. A note with a day shows ⏰ and turns red on the day
   and after. A site note can be 👷 shown to the trades: it then also appears on the site's page in the trades' app.
   Owner-only records: todos/stk-* (kind "sticky": text, col, due, site, share, created, updated). The notes the
   trades may see are copied onto the site (sites/{id}.stickies [{ id, text, col, due }]), which they can already
   read; stkSync keeps that copy in step (also after a note is put back from Deleted items). */
/* James (Dec 2026): "allow the trades to send me a sticky note but they dont have sticky notes themselves". On a
   site's page in the trades' app: 📌 Send James a note (text and colour). It goes in their own sheet –
   sheets/{uid}/signoffs/stk-* (type "sticky": text, col, site, name, created), offline-safe – and shows on James's
   Today and that site's page as a note 👷 From them, until he tears it off (✓ – Deleted items, like his own). The
   trades only send: they have no board of their own. */
const STK_COLS = [
  ["y", "Yellow"],
  ["p", "Pink"],
  ["g", "Green"],
  ["b", "Blue"],
];
const STK = (() => {
  const own = () => S.stickies || [];
  /* notes the trades sent James (owner only) */
  const fromTrades = () =>
    S.owner
      ? allTeam("signoffs")
          .filter((x) => x.type === "sticky" && x.who !== S.me)
          .map((x) =>
            Object.assign({}, x, { id: "tr~" + x.who + "~" + x.id, from: x.who, docId: x.id }),
          )
      : [];
  const all = () => own().concat(fromTrades());
  const today = () => iso(new Date());
  /* where he has dragged them to (pos), else the ones with a day first */
  const order = (a, b) =>
    (a.pos == null ? -1e9 : a.pos) - (b.pos == null ? -1e9 : b.pos) ||
    (a.due || "9999").localeCompare(b.due || "9999") ||
    (b.created || 0) - (a.created || 0);
  const dueTag = (n) =>
    n.due
      ? `<span class="stk-due${n.due <= today() ? " stk-late" : ""}">⏰ ${n.due === today() ? "Today" : n.due < today() ? "Was " + esc(shortDay(n.due)) : esc(shortDay(n.due))}</span>`
      : "";
  function noteHtml(n, opts = {}) {
    return `<div class="stk-note stk-${esc(n.col || "y")}${n.due && n.due <= today() ? " stk-dueday" : ""}" data-id="${esc(n.id)}">
      ${opts.edit && !n.from ? `<button type="button" class="stk-body stk-ed" aria-label="Change this note">` : '<div class="stk-body">'}${n.from ? `<span class="stk-from">👷 From ${esc(n.name || nameOf(n.from))}</span>` : ""}${opts.site && n.site ? `<span class="stk-site">📍 ${esc(siteLabel(n.site))}</span>` : ""}<span class="stk-txt">${esc(n.text)}</span>${dueTag(n)}${opts.edit && n.site && n.share ? '<span class="stk-sh">👷 Trades see it</span>' : ""}${opts.edit && !n.from ? "</button>" : "</div>"}
      ${opts.edit ? `<button type="button" class="stk-off" aria-label="Tear off this note">✓</button>${n.from ? "" : '<button type="button" class="stk-mv" aria-label="Hold and drag to move this note">✥</button>'}` : ""}</div>`;
  }
  const boardHtml = (list, opts, empty) =>
    `<div class="stk-board">${list.map((n) => noteHtml(n, opts)).join("") || `<div class="who">${empty}</div>`}</div>`;
  /* Today: his own notes, and site notes whose day has come */
  function todayCard() {
    if (!S.owner) return "";
    const L = all()
      .filter((n) => n.from || !n.site || (n.due && n.due <= today()))
      .sort(order);
    return `<section class="nl-card stk-card" id="stk-today"><div class="nl-cardh"><h2>📌 Sticky notes</h2><button type="button" class="pillbtn stk-add">＋ Sticky note</button></div>${boardHtml(L, { edit: true, site: true }, "Nothing stuck up. ＋ Sticky note for anything you need to keep in sight.")}</section>`;
  }
  /* a site's page (owner) */
  function siteHtml(site) {
    if (!S.owner) return "";
    const L = all()
      .filter((n) => n.site && same(n.site, site))
      .sort(order);
    return `<div class="card stk-card stk-sitecard" data-site="${esc(site)}"><div class="cardbody"><div class="stk-h"><b>📌 Sticky notes</b><button type="button" class="pillbtn stk-add">＋ Sticky note</button></div>${boardHtml(L, { edit: true }, "None on this site.")}</div></div>`;
  }
  /* the trades' site page: only the notes James shared */
  function tradeHtml(site) {
    const L = ((siteRec(site) || {}).stickies || []).slice().sort(order);
    const send = `<button type="button" class="pillbtn stk-send" data-site="${esc(site)}">📌 Send ${esc(bossFirst())} a note</button>`;
    if (!L.length) return `<div class="stk-sendrow">${send}</div>`;
    return `<div class="card stk-card"><div class="cardbody"><div class="stk-h"><b>📌 Notes for this site</b>${send}</div>${boardHtml(L, {}, "")}</div></div>`;
  }
  function tradeWire(root) {
    (root || document)
      .querySelectorAll(".stk-send")
      .forEach((b) => (b.onclick = () => sendForm(b.dataset.site)));
  }
  function sendForm(site) {
    openSheet(
      `<h3 id="sheettitle">📌 Note for ${esc(bossFirst())}</h3>
      <div class="who">It sticks up on ${esc(bossFirst())}'s page as a note from you${site ? " about 📍 " + esc(siteLabel(site)) : ""}.</div>
      <label for="stk-t">Note<textarea id="stk-t" rows="4" maxlength="500" required placeholder="e.g. Need more plasterboard Thursday · Neighbour asked about the fence"></textarea></label>
      <div class="flabel">Colour</div><div class="stk-cols" role="radiogroup" aria-label="Colour">${STK_COLS.map(([k, l], i) => `<label class="stk-col stk-${k}"><input type="radio" name="stk-col" value="${k}"${i ? "" : " checked"}><span>${l}</span></label>`).join("")}</div>
      ${formFoot(false, "Send to " + bossFirst())}`,
      async () => {
        const text = $("stk-t").value.trim();
        if (!text) return showErr("Write the note");
        $("f-save").disabled = true;
        const data = {
          type: "sticky",
          text,
          col: (document.querySelector("input[name=stk-col]:checked") || {}).value || "y",
          site: site || "",
          name: myName(),
          created: Date.now(),
        };
        try {
          const r = await submitJob({ coll: "signoffs", docId: "stk-" + newId(), data, files: [] });
          closeForm();
          toast(
            r === "queued"
              ? "Saved. It will send when you have signal."
              : "📌 Sent to " + bossFirst(),
          );
          render();
        } catch (e) {
          showErr(uploadErr(e));
          $("f-save").disabled = false;
        }
      },
      "stk-t",
    );
  }
  function wire(root) {
    (root || document).querySelectorAll(".stk-card").forEach((c) => {
      const site = c.dataset.site || "";
      c.querySelectorAll(".stk-add").forEach((b) => (b.onclick = () => form(null, site)));
      c.querySelectorAll(".stk-note").forEach((el) => {
        const n = () => all().find((x) => x.id === el.dataset.id);
        const ed = el.querySelector(".stk-ed");
        if (ed) ed.onclick = () => n() && form(n(), site);
        const off = el.querySelector(".stk-off");
        if (off) off.onclick = () => n() && tearOff(n());
        const mv = el.querySelector(".stk-mv");
        if (mv) dragWire(mv, el, c.querySelector(".stk-board"));
      });
    });
  }
  /* James, Dec 2026: "can sticky notes be dragged around". Hold ✥ and drag (finger or mouse): the note follows, the
     others make room, and where it's let go is saved (pos on each note on that board). */
  function dragWire(handle, el, board) {
    handle.onpointerdown = (ev) => {
      if (ev.button > 0) return;
      ev.preventDefault();
      handle.setPointerCapture(ev.pointerId);
      let x0 = ev.clientX,
        y0 = ev.clientY,
        moved = false;
      el.classList.add("stk-drag");
      const follow = (e) => {
        el.style.transform = "";
        const r0 = el.getBoundingClientRect();
        /* the note under the finger: this one takes its place (moving up, it goes before it; moving down, after) */
        el.style.pointerEvents = "none";
        const under = document.elementFromPoint(e.clientX, e.clientY);
        el.style.pointerEvents = "";
        const t = under && under.closest(".stk-note");
        const r = t && t.getBoundingClientRect();
        const sib = [...board.children];
        const down = t && sib.indexOf(el) < sib.indexOf(t);
        /* past the other note's middle (across when they're side by side, else up/down) – so they don't flick back */
        const sameRow = r && Math.abs(r0.top - r.top) < r.height / 2;
        const past =
          r &&
          (sameRow
            ? down
              ? e.clientX > r.left + r.width / 2
              : e.clientX < r.left + r.width / 2
            : down
              ? e.clientY > r.top + r.height / 2
              : e.clientY < r.top + r.height / 2);
        /* the other note is the one moved in the page: taking this one out would let go of the finger */
        if (t && t !== el && t.parentNode === board && past) {
          board.insertBefore(t, down ? el : el.nextSibling);
          moved = true;
        }
        /* keep it under the finger wherever it now sits */
        const r1 = el.getBoundingClientRect();
        x0 += r1.left - r0.left;
        y0 += r1.top - r0.top;
        el.style.transform = `translate(${e.clientX - x0}px,${e.clientY - y0}px) rotate(2deg)`;
      };
      const onMove = (e) => {
        if (e.pointerId !== ev.pointerId) return;
        if (Math.abs(e.clientX - ev.clientX) + Math.abs(e.clientY - ev.clientY) > 3) moved = true;
        follow(e);
      };
      const onUp = async (e) => {
        if (e.pointerId !== ev.pointerId) return;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        el.classList.remove("stk-drag");
        el.style.transform = "";
        if (!moved) return;
        const ids = [...board.querySelectorAll(".stk-note")].map((x) => x.dataset.id);
        const touched = new Set();
        for (let i = 0; i < ids.length; i++) {
          const n = all().find((x) => x.id === ids[i]);
          if (!n || n.pos === i) continue;
          n.pos = i;
          if (n.site && n.share) touched.add(n.site);
          await S.db.doc("todos/" + n.id).update({ pos: i, updated: Date.now() });
        }
        for (const s of touched) await stkSync(s);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    };
  }
  async function tearOff(n) {
    if (n.from) {
      await S.db.doc("sheets/" + n.from + "/signoffs/" + n.docId).delete();
      toast("Torn off · in Setup › Deleted items for " + BIN_DAYS + " days");
      return render();
    }
    await S.db.doc("todos/" + n.id).delete();
    S.stickies = own().filter((x) => x.id !== n.id);
    if (n.site && n.share) await stkSync(n.site);
    toast("Torn off · in Setup › Deleted items for " + BIN_DAYS + " days");
    render();
  }
  function form(n, site0) {
    const e = n || { col: "y", site: site0 || "" };
    const sites = siteNames();
    openSheet(
      `<h3 id="sheettitle">📌 ${n ? "Sticky note" : "New sticky note"}</h3>
      <label for="stk-t">Note<textarea id="stk-t" rows="4" maxlength="500" required placeholder="e.g. Gate code 1234 · Skip due Thursday · Ring Dave about the lintel">${esc(e.text || "")}</textarea></label>
      <div class="flabel">Colour</div><div class="stk-cols" role="radiogroup" aria-label="Colour">${STK_COLS.map(([k, l]) => `<label class="stk-col stk-${k}"><input type="radio" name="stk-col" value="${k}"${(e.col || "y") === k ? " checked" : ""}><span>${l}</span></label>`).join("")}</div>
      <label for="stk-d">Remind me on (optional)<input type="date" id="stk-d" value="${esc(e.due || "")}"></label>
      <label for="stk-s">Stick it on<select id="stk-s"><option value="">My Today page</option>${sites.map((s) => `<option value="${esc(s)}"${same(s, e.site || "") ? " selected" : ""}>📍 ${esc(siteLabel(s))}</option>`).join("")}</select></label>
      <label class="tick stk-shbox" id="stk-shbox"${e.site ? "" : " hidden"}><input type="checkbox" id="stk-sh"${e.share ? " checked" : ""}> 👷 Let the trades see it on the site's page</label>
      ${formFoot(!!n, n ? "Save" : "Stick it up")}`,
      async () => {
        const text = $("stk-t").value.trim();
        if (!text) return showErr("Write the note");
        const site = $("stk-s").value;
        const d = {
          kind: "sticky",
          text,
          col: (document.querySelector("input[name=stk-col]:checked") || {}).value || "y",
          due: $("stk-d").value || "",
          site,
          share: !!site && $("stk-sh").checked,
          created: e.created || Date.now(),
          updated: Date.now(),
        };
        /* a changed note stays where it was dragged to; a new one goes first */
        const ps = all()
          .map((x) => x.pos)
          .filter((x) => x != null);
        if (e.pos != null) d.pos = e.pos;
        else if (!n && ps.length) d.pos = Math.min(...ps) - 1;
        const id = e.id || "stk-" + newId();
        await S.db.doc("todos/" + id).set(d);
        S.stickies = own()
          .filter((x) => x.id !== id)
          .concat([Object.assign({ id }, d)]);
        /* the site it was on and the site it's on now */
        for (const s of [...new Set([e.site, site].filter(Boolean))]) await stkSync(s);
        closeForm();
        toast(n ? "Note saved" : "📌 Stuck up");
        render();
      },
      "stk-t",
    );
    $("stk-s").onchange = () => ($("stk-shbox").hidden = !$("stk-s").value);
    if (n) armDelete(() => tearOff(n));
  }
  /* ＋ Add › 📌 Sticky note (James, Dec 2026) */
  const add = () => form(null, "");
  return { todayCard, siteHtml, tradeHtml, tradeWire, wire, add };
})();
/* keep the copy of a site's shared notes (what the trades read) the same as James's notes */
async function stkSync(site) {
  const r = siteRec(site);
  if (!r || !r.id || !S.owner) return;
  const want = (S.stickies || [])
    .filter((n) => n.site && n.share && same(n.site, site))
    .map((n) =>
      Object.assign(
        { id: n.id, text: n.text, col: n.col || "y", due: n.due || "" },
        n.pos != null ? { pos: n.pos } : {},
      ),
    )
    .sort((a, b) => a.id.localeCompare(b.id));
  const have = (r.stickies || []).slice().sort((a, b) => a.id.localeCompare(b.id));
  if (JSON.stringify(want) === JSON.stringify(have)) return;
  await S.db.doc("sites/" + r.id).update({ stickies: want });
  r.stickies = want;
}
