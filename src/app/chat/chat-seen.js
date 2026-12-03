/* ================= CHAT SEEN: who has seen your chat messages – ✓ sent, ✓✓ seen, "Seen by …" under your last one ================= */
import { CH, personName } from "./chat.js";
import { $, esc, iso } from "../core/helpers.js";
import { S } from "../core/state.js";
export { CHS };
/* James (Dec 2026): "in chat allow me to know if they have seen it or not". When someone has a chat open on their
   screen, the time is noted on the chat itself (chats/{id}: seen_{uid}: time), once per new message from someone
   else. Your own messages then show ✓ (sent) or ✓✓ in colour (seen by someone), and under your last message
   "Seen 14:32" in a chat between two people, or "Seen by Dave, Sam" in a group. Nothing is noted while the app is
   in the background, so a chat left open in a pocket doesn't count as seen. */
const CHS = (() => {
  /* [{ id, at }] of everyone but me who has seen the chat */
  const seenList = (c) =>
    Object.keys(c || {})
      .filter((k) => /^seen_/.test(k))
      .map((k) => ({ id: k.slice(5), at: +c[k] || 0 }))
      .filter((x) => x.id && x.id !== S.me && x.at);
  /* note that I've seen this chat, if there's something new from someone else */
  function mark(id) {
    if (document.visibilityState === "hidden" || !S.db || !S.me || CH.open !== id) return;
    const c = (S.chats || []).find((x) => x.id === id);
    if (!c) return;
    const newest = Math.max(
      c.lastBy && c.lastBy !== S.me ? +c.lastAt || 0 : 0,
      ...CH.msgs.filter((m) => m.by !== S.me).map((m) => +m.at || 0),
    );
    if (!newest || newest <= (+c["seen_" + S.me] || 0)) return;
    const now = Date.now();
    c["seen_" + S.me] = now;
    S.db
      .doc("chats/" + id)
      .update({ ["seen_" + S.me]: now })
      .catch(() => {});
  }
  /* the ticks on my messages and "Seen by" under my last one, drawn into the open chat */
  function paint() {
    const box = $("chat-msgs");
    const c = (S.chats || []).find((x) => x.id === CH.open);
    if (!box || !c) return;
    const seen = seenList(c);
    const mine = [...box.querySelectorAll(".msg.me[data-at]")];
    mine.forEach((el) => {
      const t = el.querySelector(".mtick");
      if (!t) return;
      const at = +el.dataset.at;
      const n = el.dataset.pending ? 0 : seen.filter((x) => x.at >= at).length;
      t.textContent = el.dataset.pending ? "" : n ? " ✓✓" : " ✓";
      t.classList.toggle("on", !!n);
      t.setAttribute("aria-label", el.dataset.pending ? "" : n ? "Seen" : "Sent");
    });
    box.querySelectorAll(".mseenby").forEach((x) => x.remove());
    const last = mine[mine.length - 1];
    if (!last || last.dataset.pending) return;
    const who = seen.filter((x) => x.at >= +last.dataset.at).sort((a, b) => a.at - b.at);
    if (!who.length) return;
    const txt =
      c.kind === "dm"
        ? "Seen " + chsWhen(who[who.length - 1].at)
        : "Seen by " + who.map((x) => personName(x.id).replace(/ \(client\)$/, "")).join(", ");
    last.insertAdjacentHTML("beforeend", `<div class="mseenby">${esc(txt)}</div>`);
  }
  return { mark, paint };
})();
/* a time today ("14:32"), else the day and time ("Tue 14:32") */
function chsWhen(t) {
  const d = new Date(t);
  const hm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return iso(d) === iso(new Date())
    ? hm
    : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) +
        " " +
        hm;
}
