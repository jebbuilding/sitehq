/* ================= JOB NOTES: one big notepad for everything about a job, from the first visit on ================= */
import { $, esc, stamp, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
export { JBN };
/* James (Dec 2026): "I need somewhere in new enquiry to take all the notes of the job". 🗒️ Job notes on New enquiry
   (saves the enquiry first) and on the client's page opens a full-page notepad: type or 🎤 speak as much as you
   like, tap a heading (Client's wishes, Access, Structure, Electrics…) to start a section. It saves by itself as you
   go. Kept on the client record (todos/{client}: jobNotes { text, at }), owner only. The notes go in the 🏠 Room by
   room PDF and in 🧮 For estimating. */
const JBN = (() => {
  const HEADS = [
    "Client's wishes",
    "Access",
    "Structure",
    "Walls and floors",
    "Roof",
    "Electrics",
    "Plumbing and heating",
    "Windows and doors",
    "Finishes",
    "Budget",
    "Timescale",
    "To check",
  ];
  const textOf = (c) => String((c && c.jobNotes && c.jobNotes.text) || "");
  function statusTxt(c) {
    const t = textOf(c).trim();
    if (!t) return "";
    const w = t.split(/\s+/).length;
    return w + " word" + (w === 1 ? "" : "s");
  }
  function open(c0, onClose) {
    const c = (S.clients || []).find((x) => x.id === c0.id) || c0;
    let saved = textOf(c),
      timer = null;
    openViewer(`<h3 style="margin:0 0 4px">🗒️ Job notes – ${esc(c.name || "")}</h3>
      <div class="who">Everything about the job – as much as you like. Tap a heading to start a section, or 🎤 Speak. It saves as you go.</div>
      <div class="jbn-heads" role="group" aria-label="Start a section">${HEADS.map((h) => `<button type="button" class="pillbtn jbn-h">${esc(h)}</button>`).join("")}</div>
      <textarea id="jbn-text" class="jbn-text" maxlength="40000" aria-label="Job notes" placeholder="e.g. Wants the wall between kitchen and dining room out. Steel needed – check the chimney breast above.">${esc(saved)}</textarea>
      <div class="jbn-foot"><span class="who" id="jbn-st">${c.jobNotes && c.jobNotes.at ? "Saved " + esc(stamp(c.jobNotes.at)) : ""}</span><button type="button" class="btn primary" id="jbn-done">Done</button></div>`);
    const ta = $("jbn-text");
    const save = async () => {
      clearTimeout(timer);
      const text = ta.value;
      if (text === saved) return true;
      const jn = { text, at: Date.now() };
      try {
        await S.db.doc("todos/" + c.id).update({ jobNotes: jn, updated: Date.now() });
        saved = text;
        c.jobNotes = jn;
        const i = (S.clients || []).findIndex((x) => x.id === c.id);
        if (i >= 0) S.clients[i] = Object.assign({}, S.clients[i], { jobNotes: jn });
        if ($("jbn-st")) $("jbn-st").textContent = "Saved " + stamp(jn.at);
        return true;
      } catch (e) {
        if ($("jbn-st")) $("jbn-st").textContent = "Not saved – check your connection";
        return false;
      }
    };
    ta.onblur = () => save();
    ta.oninput = () => {
      clearTimeout(timer);
      if ($("jbn-st")) $("jbn-st").textContent = "Typing…";
      timer = setTimeout(save, 1500);
    };
    document.querySelectorAll(".jbn-h").forEach(
      (b) =>
        (b.onclick = () => {
          const v = ta.value;
          const at = ta.selectionStart != null ? ta.selectionStart : v.length;
          const before = v.slice(0, at).replace(/\s*$/, "");
          const ins = (before ? "\n\n" : "") + b.textContent + ":\n";
          ta.value = before + ins + v.slice(at).replace(/^\s*/, "");
          const pos = (before + ins).length;
          ta.focus();
          ta.setSelectionRange(pos, pos);
          ta.oninput();
        }),
    );
    $("jbn-done").onclick = async () => {
      if (!(await save())) return toast("Couldn't save. Check your connection.");
      closeViewer();
      toast("Job notes saved");
      if (onClose) onClose();
      else render();
    };
    if (!saved) ta.focus();
  }
  return { open, statusTxt, textOf };
})();
