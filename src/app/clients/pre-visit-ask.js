/* ================= ASK BEFORE THE VISIT: a ready-written message asking the client for photos and details ================= */
import { nmParts } from "./clients.js";
import { esc, iso, shortDay, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { coData } from "../owner/company-details.js";
import { dlgEsc } from "../survey/glass-colours.js";
export { PVQ };
/* James (Dec 2026, enquiry idea 4: "a link the client fills in before your visit"). A link they can open without
   signing in needs our own hosting (on the wait list for Jasper); until then 📲 Ask before the visit on the client's
   page writes the message for you – photos of the area, what they want, budget, when they're in, parking / pets /
   access – to send by text, WhatsApp or email. Their answers come back to your phone; noted on the client. */
const PVQ = (() => {
  const statusTxt = (c) => (c && c.preAskAt ? "asked " + shortDay(iso(new Date(c.preAskAt))) : "");
  function msg(c) {
    const co = coData();
    const fn = nmParts(c).first;
    const what = String(c.work || c.jobName || "")
      .trim()
      .toLowerCase();
    return `Hi${fn ? " " + fn : ""},

Thanks for getting in touch with ${co.name || "us"}${what ? " about your " + what : ""}. So I can make the most of my visit, could you reply with:

1. A few photos of the area(s) you'd like work done on
2. What you'd like done, in a few words
3. A rough budget, if you have one in mind
4. Which days and times you're in, for a visit
5. Anything I should know – parking, pets, access, keys

Thanks,
${[co.owner, co.name].filter(Boolean).join("\n")}`;
  }
  function open(c0) {
    const c = (S.clients || []).find((x) => x.id === c0.id) || c0;
    const d = document.createElement("div");
    d.className = "dimask pvq";
    d.style.zIndex = "160";
    d.innerHTML = `<div class="dimbox" role="dialog" aria-labelledby="pvq-h"><b id="pvq-h">📲 Ask ${esc(c.name || "them")} before the visit</b>
      <div class="who">They reply with photos and answers to your phone. Change the words if you like.</div>
      <textarea id="pvq-msg" class="pvq-msg" maxlength="3000" aria-label="Message">${esc(msg(c))}</textarea>
      <div class="pvq-go">${c.phone ? `<button type="button" class="btn primary" data-h="text">💬 Text</button><button type="button" class="btn" data-h="WhatsApp">🟢 WhatsApp</button>` : ""}${c.email ? `<button type="button" class="btn" data-h="email">✉ Email</button>` : ""}<button type="button" class="btn" data-h="copy">📋 Copy</button></div>
      <div class="dimbtns"><button type="button" class="btn pvq-x">Close</button></div></div>`;
    document.body.appendChild(d);
    dlgEsc(d);
    d.querySelector(".pvq-x").onclick = () => d.remove();
    const tel = String(c.phone || "").replace(/\s+/g, "");
    const go = (href) => {
      const a = document.createElement("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    d.querySelectorAll(".pvq-go button").forEach(
      (b) =>
        (b.onclick = async () => {
          const t = d.querySelector("#pvq-msg").value.trim();
          const how = b.dataset.h;
          if (how === "text") go(`sms:${tel}?&body=${encodeURIComponent(t)}`);
          else if (how === "WhatsApp")
            go(
              `https://wa.me/${tel.replace(/\D/g, "").replace(/^0/, "44")}?text=${encodeURIComponent(t)}`,
            );
          else if (how === "email")
            go(
              `mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent("Before my visit – " + (coData().name || ""))}&body=${encodeURIComponent(t)}`,
            );
          else {
            try {
              await navigator.clipboard.writeText(t);
              toast("Copied – paste it into a message");
            } catch (e) {
              toast("Couldn't copy");
            }
            return;
          }
          try {
            const at = Date.now();
            const notes = (c.notes || []).concat([
              { text: `Asked for photos and details before the visit (${how})`, at, auto: true },
            ]);
            await S.db.doc("todos/" + c.id).update({ preAskAt: at, notes, updated: at });
            c.preAskAt = at;
            c.notes = notes;
          } catch (e) {}
        }),
    );
  }
  return { open, statusTxt, msg };
})();
