/* ================= LOGIN HELP: resend someone's sign-in email, or reset their login, from their card ================= */
import { esc, toast } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { dlgEsc } from "../survey/glass-colours.js";
export { lghCanUse, lghOpen };
/* James (Nov 2026): "I need a button on each profile to be able to resend or reset their login". Our own hosting
   only (S.invites, server/core/people.mjs › resend): the address has to be the one their sign-in account has.
   Reset signs them out on every phone and tablet, switches the account back on, then emails them how to sign in. */
const lghErr = (e) => {
  const c = e && e.code;
  if (c === "not_found")
    return "That email address isn't set up to sign in. Check it – or, if they've never been on the app, use Invite on their details.";
  if (c === "other_person")
    return "That email address signs in as a different person in the app. Check it's theirs – this needs Jasper to match the two up.";
  if (c === "invalid_argument")
    return "That email address doesn't look right. Check it and try again.";
  if (c === "forbidden") return "Only the owner can do this.";
  return "Couldn't send it. Check your connection and try again.";
};
function lghCanUse() {
  return !!(S.invites && S.invites.resend && ownerMode());
}
function lghOpen(id) {
  const t = S.team[id] || {},
    em = String((t.details && t.details.email) || t.email || "");
  const d = document.createElement("div");
  d.className = "dimask";
  d.innerHTML = `<div class="dimbox lgh-box" role="dialog" aria-labelledby="lgh-h"><b id="lgh-h">🔑 ${esc(nameOf(id))}'s login</b>
    <label for="lgh-em">The email address they sign in with<input id="lgh-em" type="email" required maxlength="254" value="${esc(em)}" autocomplete="off"></label>
    <div class="lgh-err err" id="lgh-err" hidden></div>
    <button type="button" class="btn primary lgh-b" id="lgh-send">📧 Send the sign-in email again<small>If they've lost it or can't find the link</small></button>
    <button type="button" class="btn lgh-b" id="lgh-reset">🔄 Reset their login<small>Signs them out on every phone and tablet, then emails them to sign in again – for when it's stuck or a phone was lost</small></button>
    <div class="dimbtns"><button type="button" class="btn" id="lgh-x">Close</button></div></div>`;
  document.body.appendChild(d);
  dlgEsc(d);
  const close = () => d.remove();
  d.querySelector("#lgh-x").onclick = close;
  d.onclick = (e) => e.target === d && close();
  const go = async (reset) => {
    const err = d.querySelector("#lgh-err"),
      email = d.querySelector("#lgh-em").value.trim().toLowerCase();
    err.hidden = true;
    const bs = d.querySelectorAll(".lgh-b");
    bs.forEach((b) => (b.disabled = true));
    try {
      const co = coData();
      const r = await S.invites.resend({ id, email, reset, company: co.name, ownerName: co.owner });
      close();
      toast(
        (reset ? nameOf(id) + "'s login is reset. " : "") +
          (r && r.emailed === false
            ? "The email didn't go – send them the app link another way."
            : "Sign-in email sent to " + email),
      );
    } catch (e) {
      err.textContent = lghErr(e);
      err.hidden = false;
      bs.forEach((b) => (b.disabled = false));
    }
  };
  d.querySelector("#lgh-send").onclick = () => go(false);
  d.querySelector("#lgh-reset").onclick = () => go(true);
}
