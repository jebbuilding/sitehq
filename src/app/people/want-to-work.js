/* ================= WANT TO WORK FOR US: people who send their details in, kept by trade until you need them ================= */
import { $, esc, iso, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { uploadErr, uploadFile } from "../files/files.js";
import { openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { openDetails } from "./personal-details.js";
import { shrinkImage } from "../safety/training.js";
export { CND };
/* James, Dec 2026: "a way to keep the details of potential employees, subbies if they send their details in, in the
   category of the trade they are". People › 🙋 Want to work for us: + Add someone (name, trade, employee or subbie,
   phone, email, where they live, day rate, when they're free, how they got in touch, notes, and their CV or card as
   photos or a PDF). The list is grouped by trade, with a search and Keen / Maybe / Not for us / Taken on. 📞 and ✉️ to
   get hold of them; ✅ Take them on opens Add a trade with their details filled in, and once saved they show as Taken
   on. Owner-only: todos/cand-{id} (kind "candidate"): { name, trade, as: employee|sub|either, mobile, email, area,
   rate, from, how, notes, files: [{ id, name }], status: keen|maybe|no|taken, takenId, added }. Delete goes to
   Deleted items like every owner delete. */
const CND_TRADES = [
  "General builder",
  "Labourer",
  "Groundworker",
  "Bricklayer",
  "Carpenter / joiner",
  "Roofer",
  "Plasterer",
  "Dryliner",
  "Electrician",
  "Plumber / heating engineer",
  "Painter & decorator",
  "Tiler",
  "Kitchen & bathroom fitter",
  "Scaffolder",
  "Window fitter",
  "Driver / plant operator",
  "Site manager / foreman",
  "Apprentice",
  "Other",
];
const CND_AS = { employee: "Employee", sub: "Subcontractor", either: "Either" };
const CND_STATUS = { keen: "Keen", maybe: "Maybe", no: "Not for us", taken: "Taken on" };
const CND_HOW = [
  "Rang",
  "Text or WhatsApp",
  "Email",
  "Recommended",
  "Facebook or website",
  "Met on site",
  "Other",
];
const CND = (() => {
  const list = () => S.cands || [];
  /* once Take them on has been saved, they're on the team */
  const statusOf = (c) =>
    c.takenId && (S.offapp || []).some((o) => o.id === c.takenId) ? "taken" : c.status || "keen";
  const hay = (c) =>
    [c.name, c.trade, c.area, c.notes, c.mobile, c.email, c.how].join(" ").toLowerCase();
  const count = () => list().filter((c) => !["no", "taken"].includes(statusOf(c))).length;
  function html() {
    const st = S.f.cnds || "open";
    const L = list().filter((c) =>
      st === "open" ? !["no", "taken"].includes(statusOf(c)) : st === "all" || statusOf(c) === st,
    );
    const trades = [...new Set(L.map((c) => c.trade || "Other"))].sort(
      (a, b) =>
        (CND_TRADES.indexOf(a) + 1 || 99) - (CND_TRADES.indexOf(b) + 1 || 99) || a.localeCompare(b),
    );
    return `<div class="notice cnd-intro">🙋 People who've asked about work or sent their details in – kept here by trade so when you need a roofer or a labourer, you know who to ring. Only you can see this.</div>
    <div class="actions"><button type="button" class="btn primary" id="cnd-add">+ Add someone</button></div>
    <div class="cnd-bar"><input id="cnd-q" type="search" placeholder="Search by name, trade or area" value="${esc(S.f.cndq || "")}" aria-label="Search"><select id="cnd-st" aria-label="Show">${[
      ["open", "Keen and maybe"],
      ["keen", "Keen"],
      ["maybe", "Maybe"],
      ["taken", "Taken on"],
      ["no", "Not for us"],
      ["all", "Everyone"],
    ]
      .map(([k, l]) => `<option value="${k}" ${st === k ? "selected" : ""}>${l}</option>`)
      .join("")}</select></div>
    ${
      trades.length
        ? trades
            .map((t) => {
              const g = L.filter((c) => (c.trade || "Other") === t).sort((a, b) =>
                (a.name || "").localeCompare(b.name || ""),
              );
              return `<div class="day cnd-grp"><div class="dayh"><span>${esc(t)}</span><span class="sum">${g.length}</span></div>${g.map(card).join("")}</div>`;
            })
            .join("")
        : `<div class="empty">${list().length ? "No one matches." : "No one yet. When someone rings or sends their details asking for work, + Add them here."}</div>`
    }`;
  }
  function card(c) {
    const s = statusOf(c);
    const tel = String(c.mobile || "").replace(/[^0-9+]/g, "");
    return `<div class="card cnd-card" data-id="${esc(c.id)}"><div class="cardbody">
      <div class="cnd-top"><b>${esc(c.name || "No name")}</b><span class="tag cnd-st-${s}">${esc(CND_STATUS[s])}</span></div>
      <div class="who">${esc([CND_AS[c.as] || "", c.area, c.rate ? "£" + c.rate + " a day" : "", c.from ? "free from " + shortDay(c.from) : ""].filter(Boolean).join(" · "))}</div>
      ${c.notes ? `<div class="cnd-notes">${esc(c.notes)}</div>` : ""}
      <div class="who">Added ${esc(shortDay(iso(new Date(c.added || Date.now()))))}${c.how ? " · " + esc(c.how) : ""}</div>
      <div class="actions">${tel ? `<a class="btn" href="tel:${esc(tel)}">📞 ${esc(c.mobile)}</a>` : ""}${c.email ? `<a class="btn" href="mailto:${esc(c.email)}">✉️ Email</a>` : ""}${(c.files || []).map((f, i) => `<button type="button" class="btn cnd-file" data-i="${i}">📄 ${esc(f.name || "Their CV")}</button>`).join("")}</div>
      <div class="actions"><button type="button" class="btn cnd-edit">✏️ Edit</button>${s !== "taken" ? `<button type="button" class="btn primary cnd-take">✅ Take them on</button>` : ""}<button type="button" class="linkbtn cnd-del">Delete</button></div>
    </div></div>`;
  }
  function wire(redraw) {
    $("cnd-add").onclick = () => edit(null, redraw);
    /* the search hides cards in place, so typing is never interrupted */
    const find = () => {
      S.f.cndq = $("cnd-q").value;
      const q = S.f.cndq.toLowerCase().trim();
      document.querySelectorAll(".cnd-grp").forEach((g) => {
        let n = 0;
        g.querySelectorAll(".cnd-card").forEach((el) => {
          const c = list().find((x) => x.id === el.dataset.id);
          const hit = !q || (c && hay(c).includes(q));
          el.hidden = !hit;
          if (hit) n++;
        });
        g.hidden = !n;
        g.querySelector(".sum").textContent = n;
      });
    };
    $("cnd-q").oninput = find;
    find();
    $("cnd-st").onchange = () => {
      S.f.cnds = $("cnd-st").value;
      redraw();
    };
    document.querySelectorAll(".cnd-card").forEach((el) => {
      const c = list().find((x) => x.id === el.dataset.id);
      if (!c) return;
      el.querySelector(".cnd-edit").onclick = () => edit(c, redraw);
      const tk = el.querySelector(".cnd-take");
      if (tk) tk.onclick = () => takeOn(c);
      el.querySelectorAll(".cnd-file").forEach(
        (b) =>
          (b.onclick = () => {
            const f = (c.files || [])[+b.dataset.i];
            if (f) openFile(f.id, f.name);
          }),
      );
      const del = el.querySelector(".cnd-del");
      del.onclick = async () => {
        if (del.dataset.arm !== "1") {
          del.dataset.arm = "1";
          del.textContent = "Delete? Tap again";
          return;
        }
        try {
          await S.db.doc("todos/" + c.id).delete();
        } catch (e) {
          return toast("Couldn't delete – check your connection");
        }
        toast("Moved to Deleted items");
        redraw();
      };
    });
  }
  function edit(c, redraw) {
    const x = c || { as: "either", status: "keen" };
    const opt = (o, v) =>
      o.map((k) => `<option ${k === v ? "selected" : ""}>${esc(k)}</option>`).join("");
    openSheet(
      `<h3 id="sheettitle">${c ? "Edit " + esc(c.name || "") : "🙋 Someone who wants to work for us"}</h3>
      <label for="cnd-n">Name<input id="cnd-n" maxlength="80" value="${esc(x.name || "")}" autocomplete="off"></label>
      <div class="grid2"><label for="cnd-t">Trade<select id="cnd-t"><option value="">Pick their trade</option>${opt(CND_TRADES.concat(x.trade && !CND_TRADES.includes(x.trade) ? [x.trade] : []), x.trade)}</select></label>
      <label for="cnd-as">As<select id="cnd-as">${Object.entries(CND_AS)
        .map(([k, l]) => `<option value="${k}" ${x.as === k ? "selected" : ""}>${l}</option>`)
        .join("")}</select></label></div>
      <div class="grid2"><label for="cnd-m">Mobile<input id="cnd-m" type="tel" maxlength="30" value="${esc(x.mobile || "")}"></label><label for="cnd-e">Email<input id="cnd-e" type="email" maxlength="100" value="${esc(x.email || "")}"></label></div>
      <div class="grid2"><label for="cnd-a">Where they live<input id="cnd-a" maxlength="60" value="${esc(x.area || "")}" placeholder="e.g. Exmouth"></label><label for="cnd-r">Day rate (£)<input id="cnd-r" inputmode="decimal" maxlength="7" value="${esc(x.rate || "")}"></label></div>
      <div class="grid2"><label for="cnd-f">Free from<input id="cnd-f" type="date" value="${esc(x.from || "")}"></label><label for="cnd-h">How they got in touch<select id="cnd-h"><option value=""></option>${opt(CND_HOW, x.how)}</select></label></div>
      <label for="cnd-no">Notes<textarea id="cnd-no" rows="3" maxlength="1000" placeholder="e.g. Tickets: CSCS, SMSTS. Worked for… Recommended by…">${esc(x.notes || "")}</textarea></label>
      <label for="cnd-up">Their CV, card or tickets (photos or a PDF)<input id="cnd-up" type="file" accept="image/*,application/pdf,.doc,.docx" multiple></label>
      ${(x.files || []).length ? `<div class="who">On file: ${x.files.map((f) => esc(f.name || "file")).join(", ")}</div>` : ""}
      <label for="cnd-s">How keen are you<select id="cnd-s">${Object.entries(CND_STATUS)
        .filter(([k]) => k !== "taken" || x.status === "taken")
        .map(
          ([k, l]) =>
            `<option value="${k}" ${(x.status || "keen") === k ? "selected" : ""}>${l}</option>`,
        )
        .join("")}</select></label>
      ${formFoot(false, "Save")}`,
      async () => {
        const name = $("cnd-n").value.trim();
        if (!name) return showErr("Put their name.");
        if (!$("cnd-t").value) return showErr("Pick their trade.");
        const files = (x.files || []).slice();
        try {
          for (const f of [...($("cnd-up").files || [])]) {
            const img = /^image\//.test(f.type);
            const id = await uploadFile(img ? await shrinkImage(f) : f, f.name);
            files.push({ id, name: f.name });
          }
        } catch (e) {
          return showErr(uploadErr(e));
        }
        const id = x.id || "cand-" + newId();
        const rec = {
          kind: "candidate",
          name,
          trade: $("cnd-t").value,
          as: $("cnd-as").value,
          mobile: $("cnd-m").value.trim(),
          email: $("cnd-e").value.trim(),
          area: $("cnd-a").value.trim(),
          rate: String($("cnd-r").value).replace(/[^0-9.]/g, ""),
          from: $("cnd-f").value,
          how: $("cnd-h").value,
          notes: $("cnd-no").value.trim(),
          files,
          status: $("cnd-s").value,
          takenId: x.takenId || "",
          added: x.added || Date.now(),
        };
        try {
          await S.db.doc("todos/" + id).set(rec);
        } catch (e) {
          return showErr("Couldn't save – check your connection");
        }
        S.cands = list()
          .filter((y) => y.id !== id)
          .concat([Object.assign({ id }, rec)]);
        closeForm();
        toast("Saved");
        redraw();
      },
      "cnd-n",
    );
  }
  /* ✅ Take them on: Add a trade, with what we know filled in */
  async function takeOn(c) {
    const tid = c.takenId || "t-" + newId();
    if (!c.takenId) {
      try {
        await S.db.doc("todos/" + c.id).update({ takenId: tid });
      } catch (e) {}
      c.takenId = tid;
    }
    const role = c.as === "employee" ? "employee" : "sub";
    openDetails({
      off: true,
      rec: {
        id: tid,
        role,
        details: {
          fullName: c.name || "",
          mobile: c.mobile || "",
          email: c.email || "",
          trade: c.trade && c.trade !== "Other" ? c.trade : "",
          empType: role === "employee" ? "employed" : "",
        },
      },
    });
  }
  return { html, wire, count, statusOf };
})();
