/* ================= BUSINESS ADDRESS BOOK: the firms you deal with, for James and the trades ================= */
import { bossFirst } from "../core/company-names.js";
import { $, esc, toast } from "../core/helpers.js";
import { TR } from "../core/live-feed.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, ownerMode } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { newId } from "../files/outbox.js";
import { noBin } from "../owner/deleted-items.js";
import { nameOf, teamIds } from "../owner/owner.js";
import { mkCopies } from "./merchants.js";
import { scheduleSupSync, supMaster } from "./suppliers.js";
export { bbSegAdd, bbSync, bbView };
/* James (Dec 2026): "in materials and merchant and somewhere on my side should have business address book they can
   access and so can i". 📇 Address book sits beside 🏪 Merchants (James's side and the trades'), and on James's
   Today it's one tap away. It holds the businesses that aren't merchants – building control, architects, engineers,
   the council, utilities, hire and skip firms, insurers and the like (todos/bb-*, kind "bizbook", owner-only) – and,
   for James, his merchants and subcontractor companies too, all in one list he can search. Each business is seen by
   everyone (the default), chosen trades or only James; the trades get a copy of the ones they may see
   (sheets/{uid}/signoffs/bb-{id}, type "bizcard"), with the merchants James already shares with them. */
const BB_CATS = [
  "Building control",
  "Architect / designer",
  "Structural engineer",
  "Surveyor",
  "Council and planning",
  "Gas, water and power",
  "Subcontractor firm",
  "Plant and tool hire",
  "Skips and waste",
  "Scaffolding",
  "Insurance",
  "Accountant and bank",
  "Other",
];
const BB_FIELDS = [
  ["contact", "Contact name"],
  ["phone", "Phone", "tel"],
  ["mobile", "Mobile", "tel"],
  ["email", "Email", "email"],
  ["website", "Website"],
  ["address", "Address"],
  ["ref", "Our account or reference"],
  ["notes", "Notes"],
];
const bbMaster = () =>
  (S.bizBook || []).slice().sort((a, b) => (a.name || "").localeCompare(b.name || ""));
const bbCopies = (list) => (list || []).filter((x) => x.type === "bizcard");
const bbAllowed = (r, id) =>
  r.vis === "all" || r.vis == null
    ? true
    : r.vis === "some"
      ? (r.people || []).includes(id)
      : false;
function bbPayload(r) {
  const o = {
    type: "bizcard",
    bbId: r.id,
    name: r.name || "",
    cat: r.cat || "Other",
    updated: r.updated || 1,
  };
  BB_FIELDS.forEach(([k]) => {
    if (r[k]) o[k] = r[k];
  });
  return o;
}
/* the trades' copies: added, changed or taken away to match the book (runs with the merchants' sync) */
let bbSyncing = false;
/* a change made while a sync is running is picked up by running again straight after */
let bbAgain = false;
/* copies written by this device, so one can be taken back before the live feed has shown it */
const bbSent = {};
async function bbSync() {
  if (!S.owner || !S.suppliersLoaded) return;
  if (bbSyncing) {
    bbAgain = true;
    return;
  }
  bbSyncing = true;
  try {
    const M = bbMaster();
    for (const id of teamIds()) {
      if (TR.stamp[id] === undefined && !S.data.signoffs[id]) continue;
      const have = bbCopies(S.data.signoffs[id]);
      for (const r of M) {
        const c = have.find((x) => x.bbId === r.id);
        const key = id + "/" + r.id;
        if (bbAllowed(r, id)) {
          if (!c || (c.updated || 0) !== (r.updated || 1)) {
            if (bbSent[key] === (r.updated || 1)) continue;
            await S.db
              .doc("sheets/" + id + "/signoffs/bb-" + r.id)
              .set(bbPayload(r))
              .then(() => (bbSent[key] = r.updated || 1))
              .catch(() => {});
          }
        } else if (c || bbSent[key]) {
          delete bbSent[key];
          await noBin(() =>
            S.db
              .doc("sheets/" + id + "/signoffs/" + (c ? c.id : "bb-" + r.id))
              .delete()
              .catch(() => {}),
          );
        }
      }
      for (const c of have)
        if (!M.some((r) => r.id === c.bbId))
          await noBin(() =>
            S.db
              .doc("sheets/" + id + "/signoffs/" + c.id)
              .delete()
              .catch(() => {}),
          );
    }
  } finally {
    bbSyncing = false;
    if (bbAgain) {
      bbAgain = false;
      setTimeout(bbSync, 0);
    }
  }
}
/* everything in the book for whoever's looking: [{src: "bb"|"mer"|"firm", rec, name, cat, …}] */
function bbEntries() {
  const owner = ownerMode();
  const out = [];
  (owner ? bbMaster() : bbCopies(S.mine.signoffs)).forEach((r) =>
    out.push({ src: "bb", id: owner ? r.id : r.bbId, rec: r, name: r.name, cat: r.cat || "Other" }),
  );
  const mers = owner ? supMaster() : (S.mine.signoffs || []).filter((x) => x.type === "supplier");
  mers.forEach((sp) =>
    out.push({
      src: "mer",
      id: sp.id,
      name: sp.name + (sp.loc ? " · " + sp.loc : ""),
      cat: "Merchant – " + (sp.cat || "Other"),
      rec: {
        contact: sp.contact,
        phone: sp.phone,
        email: sp.email,
        website: sp.website,
        address: sp.branch,
        ref: owner ? sp.accountNo : "",
        notes: sp.hours && !sp.oh ? "Open " + sp.hours : "",
      },
    }),
  );
  if (owner)
    (S.firms || [])
      .filter((f) => f.name)
      .forEach((f) =>
        out.push({
          src: "firm",
          id: f.id,
          name: f.name,
          cat: "Subcontractor – " + (f.trades || "company"),
          rec: {
            contact: f.contact,
            phone: f.phone,
            email: f.email,
            website: f.website,
            address: f.address,
          },
        }),
      );
  return out.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
}
function bbCard(e, owner) {
  const r = e.rec || {};
  const tel = (t) => String(t || "").replace(/[^\d+]/g, "");
  const web = r.website ? (/^https?:/.test(r.website) ? r.website : "https://" + r.website) : "";
  const vis =
    owner && e.src === "bb"
      ? r.vis === "me"
        ? "Only you"
        : r.vis === "some"
          ? "Seen by " +
            ((r.people || [])
              .filter((id) => S.team[id])
              .map(nameOf)
              .join(", ") || "nobody yet")
          : "Everyone sees this"
      : "";
  return `<div class="card bb-card" data-src="${e.src}" data-id="${esc(e.id)}"><div class="cardbody">
    <div class="bb-h"><div><b>${esc(e.name)}</b><div class="who">${esc(e.cat)}${r.contact ? " · " + esc(r.contact) : ""}</div></div>${vis ? `<span class="tag">${esc(vis)}</span>` : ""}</div>
    ${r.address ? `<div class="who">${esc(r.address)}</div>` : ""}${r.ref ? `<div class="who">Ref: ${esc(r.ref)}</div>` : ""}${r.notes ? `<div class="who">${esc(r.notes)}</div>` : ""}
    <div class="actions">${r.phone ? `<a class="btn primary" href="tel:${esc(tel(r.phone))}">📞 ${esc(r.phone)}</a>` : ""}${r.mobile ? `<a class="btn" href="tel:${esc(tel(r.mobile))}">📱 ${esc(r.mobile)}</a>` : ""}${r.email ? `<a class="btn" href="mailto:${esc(r.email)}">✉ Email</a>` : ""}${r.address ? `<button class="btn maplink" type="button" data-addr="${esc(e.name + " " + r.address)}" data-label="${esc(e.name)}">📍 Map</button>` : ""}${web ? `<a class="btn" href="${esc(web)}" target="_blank" rel="noopener">Website ↗</a>` : ""}${owner && e.src === "bb" ? `<button type="button" class="btn bb-edit">Edit</button>` : ""}${owner && e.src !== "bb" ? `<button type="button" class="btn bb-go">${e.src === "mer" ? "Open in Merchants" : "Open in Companies"}</button>` : ""}</div>
  </div></div>`;
}
/* the tab buttons along the top of Merchants, with 📇 Address book */
function bbSegHtml(on) {
  const owner = ownerMode();
  const mk = owner || mkCopies(S.mine.signoffs).length;
  const b = (v, l) =>
    `<button type="button" class="mer-t" data-v="${v}" aria-pressed="${on === v}">${l}</button>`;
  return `<div class="seg bb-seg" style="margin-bottom:8px">${b("mer", "🏪 Merchants")}${mk ? b("makers", "🏭 Suppliers &amp; brochures") : ""}${owner ? b("prices", "💷 Price lists") : ""}${b("book", "📇 Address book")}</div>`;
}
/* Merchants' other tabs: add 📇 Address book to the row of tabs (or a row, for a trade without one) */
function bbSegAdd() {
  setTimeout(() => {
    const m = $("main");
    if (!m || S.f.merTab === "book" || m.querySelector('.mer-t[data-v="book"]')) return;
    const seg = m.querySelector(".seg .mer-t") ? m.querySelector(".mer-t").parentNode : null;
    if (seg)
      seg.insertAdjacentHTML(
        "beforeend",
        `<button type="button" class="mer-t" data-v="book" aria-pressed="false">📇 Address book</button>`,
      );
    else m.insertAdjacentHTML("afterbegin", bbSegHtml("mer"));
    m.querySelectorAll(".mer-t").forEach(
      (x) =>
        (x.onclick = () => {
          S.f.merTab = x.dataset.v;
          render();
        }),
    );
  }, 0);
}
function bbView() {
  const owner = ownerMode();
  const all = bbEntries();
  const q = (S.f.bbq || "").toLowerCase();
  const fc = S.f.bbc || "";
  const shown = all.filter(
    (e) =>
      (!fc ||
        (fc === "mer"
          ? e.src === "mer"
          : fc === "firm"
            ? e.src === "firm"
            : e.src === "bb" && e.cat === fc)) &&
      (!q ||
        [e.name, e.cat]
          .concat(BB_FIELDS.map(([k]) => (e.rec || {})[k]))
          .join(" ")
          .toLowerCase()
          .includes(q)),
  );
  const cats = [...new Set(all.filter((e) => e.src === "bb").map((e) => e.cat))].sort(
    (a, b) => BB_CATS.indexOf(a) - BB_CATS.indexOf(b),
  );
  /* A–Z, with a letter heading */
  let last = "";
  const rows = shown
    .map((e) => {
      const L = (e.name || "#").charAt(0).toUpperCase();
      const h = L !== last ? `<div class="bb-letter">${esc(L)}</div>` : "";
      last = L;
      return h + bbCard(e, owner);
    })
    .join("");
  $("main").innerHTML = `${bbSegHtml("book")}
    ${owner ? `<div class="actions"><button class="btn primary" id="bb-add" type="button">+ Add a business</button></div><div class="notice">Building control, architects, engineers, the council, utilities, hire firms, insurers – everyone you deal with. Your merchants and subcontractor companies are in here too. Choose who sees each one: the trades see what you share with them.</div>` : ""}
    <input id="bb-q" type="search" placeholder="Search the address book, e.g. building control" value="${esc(S.f.bbq || "")}" aria-label="Search the address book">
    <div class="bb-f"><select id="bb-c" aria-label="Show"><option value="">Everyone (${all.length})</option>${cats.map((c) => `<option value="${esc(c)}"${fc === c ? " selected" : ""}>${esc(c)}</option>`).join("")}${all.some((e) => e.src === "mer") ? `<option value="mer"${fc === "mer" ? " selected" : ""}>Merchants</option>` : ""}${all.some((e) => e.src === "firm") ? `<option value="firm"${fc === "firm" ? " selected" : ""}>Subcontractor companies</option>` : ""}</select></div>
    <div class="bb-list">${rows || (all.length ? `<div class="nothing">Nothing matches that.</div>` : `<div class="empty"><strong>No businesses yet</strong>${owner ? "Add the firms you deal with – they'll be here for you and the trades." : `${esc(bossFirst())} hasn't shared any yet.`}</div>`)}</div>`;
  $("main")
    .querySelectorAll(".mer-t")
    .forEach(
      (x) =>
        (x.onclick = () => {
          S.f.merTab = x.dataset.v;
          render();
        }),
    );
  if ($("bb-add")) $("bb-add").onclick = () => bbOpen(null);
  $("bb-c").onchange = (ev) => {
    S.f.bbc = ev.target.value;
    bbView();
  };
  $("bb-q").oninput = (ev) => {
    S.f.bbq = ev.target.value;
    const pos = ev.target.selectionStart;
    bbView();
    const n = $("bb-q");
    n.focus();
    try {
      n.setSelectionRange(pos, pos);
    } catch (x) {}
  };
  $("main")
    .querySelectorAll(".bb-card")
    .forEach((c) => {
      const ed = c.querySelector(".bb-edit");
      if (ed) ed.onclick = () => bbOpen(bbMaster().find((r) => r.id === c.dataset.id));
      const go = c.querySelector(".bb-go");
      if (go)
        go.onclick = () => {
          if (c.dataset.src === "mer") {
            S.f.merTab = "mer";
            S.open.add("sup" + c.dataset.id);
            render();
          } else {
            S.otab = "firms";
            render();
          }
          window.scrollTo(0, 0);
        };
    });
}
function bbOpen(r) {
  const ed = !!r;
  r = r || { vis: "all", cat: "Building control" };
  const team = teamIds();
  const F = (k, l, t) =>
    k === "notes" || k === "address"
      ? `<label for="bb-${k}">${esc(l)}<textarea id="bb-${k}" rows="2" maxlength="400">${esc(r[k] || "")}</textarea></label>`
      : `<label for="bb-${k}">${esc(l)}<input id="bb-${k}" type="${t || "text"}" maxlength="200" value="${esc(r[k] || "")}"></label>`;
  openSheet(
    `<h3 id="sheettitle">${ed ? "Edit" : "Add a"} business</h3>
    <label for="bb-name">Name<input id="bb-name" maxlength="120" value="${esc(r.name || "")}" placeholder="e.g. East Devon Building Control"></label>
    <label for="bb-cat">What they are<select id="bb-cat">${BB_CATS.map((c) => `<option${(r.cat || "Other") === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
    <div class="grid2">${BB_FIELDS.slice(0, 4)
      .map(([k, l, t]) => F(k, l, t))
      .join("")}</div>
    ${BB_FIELDS.slice(4)
      .map(([k, l, t]) => F(k, l, t))
      .join("")}
    <label for="bb-vis">Who can see it<select id="bb-vis"><option value="all"${r.vis === "all" || r.vis == null ? " selected" : ""}>Everyone</option><option value="some"${r.vis === "some" ? " selected" : ""}>Chosen trades</option><option value="me"${r.vis === "me" ? " selected" : ""}>Only me</option></select></label>
    <div id="bb-ppl"${r.vis === "some" ? "" : " hidden"}>${team.map((t) => `<label class="inl"><input type="checkbox" class="bb-p" value="${esc(t)}"${(r.people || []).includes(t) ? " checked" : ""}> ${esc(nameOf(t))}</label>`).join("") || '<span class="who">No trades yet.</span>'}</div>
    ${formFoot(ed, "Save")}`,
    async () => {
      const name = $("bb-name").value.trim();
      if (!name) return showErr("Give it a name.");
      const vis = $("bb-vis").value;
      const d = {
        kind: "bizbook",
        name,
        cat: $("bb-cat").value,
        vis,
        people:
          vis === "some" ? [...document.querySelectorAll(".bb-p:checked")].map((x) => x.value) : [],
        updated: Date.now(),
      };
      BB_FIELDS.forEach(([k]) => (d[k] = $("bb-" + k).value.trim()));
      const id = ed ? r.id : "bb-" + newId();
      try {
        await S.db.doc("todos/" + id).set(d);
        S.bizBook = (S.bizBook || []).filter((x) => x.id !== id).concat([Object.assign({ id }, d)]);
        closeForm();
        toast(ed ? "Saved" : "Added to the address book");
        scheduleSupSync();
        render();
      } catch (e) {
        showErr("Couldn't save. Check your connection.");
      }
    },
    "bb-name",
  );
  $("bb-vis").onchange = () => ($("bb-ppl").hidden = $("bb-vis").value !== "some");
  if (ed && $("f-del"))
    armDelete(async () => {
      await S.db.doc("todos/" + r.id).delete();
      S.bizBook = (S.bizBook || []).filter((x) => x.id !== r.id);
      closeForm();
      toast("Deleted – it's in Deleted items for 30 days");
      scheduleSupSync();
      render();
    });
}
