/* ================= SITE SIGN-INS: a job's own sign-in log – everyone who's been there, day by day ================= */
import { $, esc, hrs, iso, shortDay, toMin } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { nameOf } from "../owner/owner.js";
import { same } from "./project-pages.js";
import { SIGNIN } from "./sign-in-book.js";
import { sqiTag } from "./site-qr-in.js";
export { SLG };
/* James, Dec 2026: "for each job I need to see the sign in logs". 📍 Sign-ins on a job (sites/project-pages.js): who's
   there now, everyone who's been with their days and time on site, then every day with who came, in and out – newest
   first. The same records as the 📍 Sign-in book (sites/sign-in-book.js): checking in, the site's QR, visitors, and
   people who have since left. A day whose hours were typed in, not signed in for, says so. Dates and one person can be
   picked; the register comes out as a PDF for those. Owner only. */
const SLG = (() => {
  const SHOW = 14;
  const mins = (r) =>
    r.in && r.out && toMin(r.out) > toMin(r.in) ? toMin(r.out) - toMin(r.in) : 0;
  const long = (m) =>
    m && m < 60 ? m + " min" : m ? hrs(Math.round((m / 60) * 100) / 100) + " h" : "";
  const all = (site) => SIGNIN.log((r) => same(r.site, site));
  const co = (r) => SIGNIN.comp(r);
  /* what's picked, kept per job */
  const pick = (site) => {
    const f =
      S.f.slg && S.f.slg.site === site ? S.f.slg : { site, from: "", to: "", who: "", n: SHOW };
    S.f.slg = f;
    return f;
  };
  const chosen = (site) => {
    const f = pick(site);
    return all(site).filter(
      (r) =>
        (!f.from || r.date >= f.from) && (!f.to || r.date <= f.to) && (!f.who || r.who === f.who),
    );
  };
  function sub(site) {
    const L = all(site);
    const t = iso(new Date());
    const on = L.filter((r) => r.open && r.date === t).length;
    return on ? on + " on site now" : L.length ? "last " + shortDay(L[0].date) : "None yet";
  }
  function row(r, i, today) {
    const typed = r.src === "timesheet" && !r.signed;
    const how = typed
      ? '<span class="tag day">Hours typed in, no sign-in</span>'
      : r.guest
        ? '<span class="tag day">Visitor</span>'
        : "";
    const late = r.open && r.date < today;
    return `<div class="citem slg-r"><span><b>${esc(nameOf(r.who))}</b>${co(r) ? ` <span class="who">· ${esc(co(r))}</span>` : ""} ${how}${r.by && r.by !== nameOf(r.who) ? ` <span class="who">signed in by ${esc(r.by)}</span>` : ""}${r.phone ? ` <a href="tel:${esc(r.phone.replace(/\s+/g, ""))}">${esc(r.phone)}</a>` : ""}${sqiTag(r)}</span>
      <span class="slg-t">in <b>${esc(r.in || "?")}</b>${r.open ? (late ? ' <span class="tag bad">Never signed out</span>' : ' <span class="tag ok">On site</span>') : ` · out <b>${esc(r.out || "?")}</b>${mins(r) ? ` <span class="who">${long(mins(r))}</span>` : ""}`}<button type="button" class="iconbtn slg-ed" data-i="${i}" aria-label="Change ${esc(nameOf(r.who))}'s sign-in">✎</button></span></div>`;
  }
  function html(site) {
    const f = pick(site);
    const every = all(site);
    const L = chosen(site);
    const today = iso(new Date());
    const names = [...new Map(every.map((r) => [r.who, nameOf(r.who)])).entries()].sort((a, b) =>
      a[1].localeCompare(b[1]),
    );
    const now = every.filter((r) => r.open && r.date === today);
    const by = new Map();
    L.forEach((r, i) => {
      if (!by.has(r.date)) by.set(r.date, []);
      by.get(r.date).push([r, i]);
    });
    const days = [...by.entries()];
    const P = new Map();
    L.forEach((r) => {
      const p = P.get(r.who) || { r, days: new Set(), m: 0, last: r.date };
      p.days.add(r.date);
      p.m += mins(r);
      P.set(r.who, p);
    });
    const people = [...P.values()].sort((a, b) => b.days.size - a.days.size);
    return `<div class="slg"><div class="actions"><button type="button" class="btn primary" id="slg-add">+ Sign someone in</button><button type="button" class="btn" id="slg-pdf"${L.length ? "" : " disabled"}>📄 Register as a PDF</button></div>
    ${now.length ? `<div class="notice ok">📍 On site now: ${now.map((r) => `${esc(nameOf(r.who))} (since ${esc(r.in)})`).join(", ")}</div>` : ""}
    ${
      every.length
        ? `<div class="slg-f"><label>From<input type="date" id="slg-from" value="${esc(f.from)}"></label><label>To<input type="date" id="slg-to" value="${esc(f.to)}"></label><label>Who<select id="slg-who"><option value="">Everyone</option>${names.map(([k, n]) => `<option value="${esc(k)}"${k === f.who ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>${f.from || f.to || f.who ? '<button type="button" class="pillbtn" id="slg-clear">Show all</button>' : ""}</div>`
        : ""
    }
    ${
      L.length
        ? `<div class="day"><div class="dayh"><span>👷 Who's been here</span><span class="sum">${people.length} ${people.length === 1 ? "person" : "people"} · ${days.length} day${days.length === 1 ? "" : "s"}</span></div>${people
            .map(
              (p) =>
                `<div class="citem slg-r"><span><b>${esc(nameOf(p.r.who))}</b>${co(p.r) ? ` <span class="who">· ${esc(co(p.r))}</span>` : ""}</span><span class="who">${p.days.size} day${p.days.size === 1 ? "" : "s"}${p.m ? ` · ${long(p.m)} on site` : ""} · last ${esc(shortDay(p.last))}</span></div>`,
            )
            .join("")}</div>
    ${days
      .slice(0, f.n)
      .map(
        ([d, R]) =>
          `<div class="day slg-d" data-d="${d}"><div class="dayh"><span>${esc(shortDay(d))} ${d.slice(0, 4)}</span><span class="sum">${new Set(R.map(([r]) => r.who)).size} on site</span></div>${R.map(([r, i]) => row(r, i, today)).join("")}</div>`,
      )
      .join("")}
    ${days.length > f.n ? `<button type="button" class="btn slg-more" id="slg-more">Show earlier days (${days.length - f.n} more)</button>` : ""}`
        : `<div class="empty"><strong>${every.length ? "Nobody signed in for those dates" : "Nobody has signed in here yet"}</strong>${every.length ? "" : "Sign-ins from the app, the site's QR code and visitors all show here."}</div>`
    }</div>`;
  }
  function wire(site) {
    const f = pick(site);
    const L = chosen(site);
    const set = (k) => (e) => {
      f[k] = e.target.value;
      f.n = SHOW;
      /* the page isn't redrawn while a box is being typed in */
      e.target.blur();
      render();
    };
    /* the page's own Period buttons aren't for this: the log has its own dates */
    if ($("pj-range")) $("pj-range").parentElement.hidden = true;
    $("slg-add").onclick = () => SIGNIN.addDlg(site);
    $("slg-pdf").onclick = (e) =>
      SIGNIN.pdf("", site, e.currentTarget, {
        /* oldest first on paper */
        list: chosen(site).sort((a, b) => a.date.localeCompare(b.date) || a.in.localeCompare(b.in)),
        who: f.who ? nameOf(f.who) : "",
      });
    if ($("slg-from")) $("slg-from").onchange = set("from");
    if ($("slg-to")) $("slg-to").onchange = set("to");
    if ($("slg-who")) $("slg-who").onchange = set("who");
    if ($("slg-clear"))
      $("slg-clear").onclick = () => {
        S.f.slg = null;
        render();
      };
    if ($("slg-more"))
      $("slg-more").onclick = () => {
        f.n += 30;
        render();
      };
    document
      .querySelectorAll(".slg-ed")
      .forEach((b) => (b.onclick = () => SIGNIN.edit(L[+b.dataset.i])));
  }
  return { html, wire, sub };
})();
