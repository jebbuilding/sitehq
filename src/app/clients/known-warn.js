/* ================= KNOWN CLIENT WARNING: New enquiry says when the person is already in the address book ================= */
import { clNewJobFor, clStage } from "./clients.js";
import { $, esc } from "../core/helpers.js";
import { closeForm } from "../core/sheet.js";
import { S } from "../core/state.js";
export { CKW };
/* James (Dec 2026): as you type a new person's name, phone, email or address, a box says "Already in your address
   book: Sue Jones" with what's known about them, and 👤 Use their record starts the enquiry on that record instead,
   so nobody is in twice by mistake. ➕ Add separately anyway hides it for that person and the save goes ahead as a
   new client – the same phone and email are allowed (James, Dec 2026: his business and his private work). */
const CKW = (() => {
  const digits = (s) => String(s || "").replace(/\D/g, "");
  const low = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  const pc = (s) =>
    String(s || "")
      .replace(/\s/g, "")
      .toUpperCase();
  const boxHtml = () => `<div class="ckw" id="ckw" role="status" aria-live="polite" hidden></div>`;
  /* who in the address book matches what's typed, and why */
  function matches(v) {
    const ph = digits(v.phone).slice(-9);
    const em = low(v.email);
    const nm = v.first && v.last ? low(v.first + " " + v.last) : "";
    const ad = v.no && v.street ? low(v.no + " " + v.street) : "";
    const out = [];
    (S.clients || []).forEach((c) => {
      const why = [];
      if (
        ph.length >= 9 &&
        [c.phone]
          .concat((c.contacts || []).map((x) => x.phone))
          .some((p) => digits(p).slice(-9) === ph)
      )
        why.push("same phone");
      if (em && em.includes("@") && low(c.email) === em) why.push("same email");
      if (nm && low(c.name).replace(/^(mr|mrs|ms|miss|dr)\.? /, "") === nm) why.push("same name");
      if (
        ad &&
        (low(c.address).startsWith(ad) || low(c.address).startsWith(ad.replace(" ", ", "))) &&
        (!v.pc || !c.postcode || pc(c.postcode) === pc(v.pc))
      )
        why.push("same address");
      else if (
        v.pc &&
        pc(v.pc).length >= 5 &&
        pc(c.postcode) === pc(v.pc) &&
        v.no &&
        low(c.address).startsWith(low(v.no) + " ")
      )
        why.push("same address");
      if (why.length) out.push({ c, why });
    });
    return out.sort((a, b) => b.why.length - a.why.length).slice(0, 3);
  }
  function wire() {
    const box = $("ckw");
    if (!box) return;
    const no = new Set();
    const val = (id) => ($(id) ? $(id).value : "");
    const read = () => {
      const m = $("cf-main");
      return {
        first: m.querySelector(".cfm-f").value,
        last: m.querySelector(".cfm-l").value,
        phone: val("cf-phone"),
        email: val("cf-email"),
        no: val("cf-ano"),
        street: val("cf-astreet"),
        pc: val("cf-pc"),
      };
    };
    const draw = () => {
      /* the form may have closed since the last key */
      if (!$("cf-main") || !box.isConnected) return;
      const L = matches(read()).filter((x) => !no.has(x.c.id));
      box.hidden = !L.length;
      box.innerHTML = L.map(
        ({
          c,
          why,
        }) => `<div class="ckw-row"><div><b>⚠️ Already in your address book: ${esc(c.name || "")}</b>
          <div class="who">${esc(why.join(", "))} · ${esc([c.phone, String(c.address || "").replace(/\s*\n\s*/g, ", ")].filter(Boolean).join(" · "))}</div>
          <div class="who">You can still save this as a separate client – e.g. their business and their own home.</div><div class="who">${esc(clStage(c.stage))}${c.work ? " · last job: " + esc(c.work) : ""}${c.created ? " · first added " + esc(new Date(c.created).toLocaleDateString("en-GB", { month: "short", year: "numeric" })) : ""}</div></div>
          <div class="ckw-btns"><button type="button" class="btn primary ckw-use" data-id="${esc(c.id)}">👤 Use their record</button><button type="button" class="btn ckw-no" data-id="${esc(c.id)}">➕ Add separately anyway</button></div></div>`,
      ).join("");
      box.querySelectorAll(".ckw-use").forEach(
        (b) =>
          (b.onclick = () => {
            const c = (S.clients || []).find((x) => x.id === b.dataset.id);
            if (!c) return;
            closeForm();
            setTimeout(() => clNewJobFor(c), 120);
          }),
      );
      box.querySelectorAll(".ckw-no").forEach(
        (b) =>
          (b.onclick = () => {
            no.add(b.dataset.id);
            draw();
          }),
      );
    };
    let t = null;
    const later = () => {
      clearTimeout(t);
      t = setTimeout(draw, 400);
    };
    [
      $("cf-main").querySelector(".cfm-f"),
      $("cf-main").querySelector(".cfm-l"),
      $("cf-phone"),
      $("cf-email"),
      $("cf-ano"),
      $("cf-astreet"),
      $("cf-pc"),
    ]
      .filter(Boolean)
      .forEach((el) => el.addEventListener("input", later));
  }
  return { boxHtml, wire, matches };
})();
