/* ================= GROUP EMAIL: one email (a newsletter, news, saved wording) to a chosen list – everyone in BCC ================= */
import { $, esc, stamp, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { newId } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
export { GML };
/* James (Dec 2026): "send custom or saved pre made emails to a mailing list of either clients, active site or any others
   I want to include or not include … to multi clients at once or a news letter. But I dont want each client to see the
   email address of the last client". Jobs & clients › 📧 Group email: tick the groups (active sites, accepted, enquiries
   & estimates, completed, rejected, address book, suppliers, the team), untick anyone, add other addresses; write it
   or pick a saved one (💾 Save to use again); 📧 Open in my email puts everyone in BCC – no one sees anyone else's
   address – and it goes To: the company email. Big lists go in batches of 50 so the email app takes them; 📋 Copy is
   there for pasting by hand. 🚫 Never on someone leaves them out of every group email (they asked not to get them).
   Owner-only records: todos/gmltpl-* (kind "gmltpl": name, subject, body), todos/gmlsent-* (kind "gmlsent": subject,
   count, groups, at), todos/gmlout (kind "gmlout": emails). */
const GML_GROUPS = [
  ["onsite", "🏗 Active sites"],
  ["won", "✅ Accepted"],
  ["open", "📬 Enquiries & estimates"],
  ["done", "🏁 Completed"],
  ["lost", "❌ Rejected"],
  ["contact", "📒 Address book"],
  ["sup", "🏪 Suppliers"],
  ["team", "👷 The team"],
];
const GML_BATCH = 50;
const GML = (() => {
  const st = {
    groups: new Set(["onsite"]),
    off: new Set(),
    extra: "",
    tpl: "",
    subject: "",
    body: "",
    q: "",
  };
  const okMail = (e) => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(e);
  const low = (e) =>
    String(e || "")
      .trim()
      .toLowerCase();
  const never = () => new Set(((S.gmlOut || {}).emails || []).map(low));
  /* everyone in a group, with an email: [{ email, name, why }] */
  function groupPeople(g) {
    const out = [];
    const cl = (c) => {
      const why = (GML_GROUPS.find((x) => x[0] === g) || [, ""])[1];
      [{ email: c.email, name: c.name }]
        .concat(
          (c.contacts || []).map((x) => ({
            email: x.email,
            name: x.name + (c.name ? " (" + c.name + ")" : ""),
          })),
        )
        .forEach((x) => x.email && out.push({ email: x.email, name: x.name || c.name || "", why }));
    };
    const stage = (c) => c.stage || "enquiry";
    if (["onsite", "won", "done", "lost", "contact"].includes(g))
      (S.clients || []).filter((c) => stage(c) === g).forEach(cl);
    if (g === "open")
      (S.clients || []).filter((c) => ["enquiry", "visit", "quote"].includes(stage(c))).forEach(cl);
    if (g === "sup")
      (S.suppliers || []).forEach((sp) => {
        if (sp.email) out.push({ email: sp.email, name: sp.name || "", why: "🏪 Suppliers" });
        (sp.branches || []).forEach(
          (b) =>
            b.email &&
            out.push({
              email: b.email,
              name: (sp.name || "") + (b.name ? " – " + b.name : ""),
              why: "🏪 Suppliers",
            }),
        );
      });
    if (g === "team")
      Object.keys(S.team || {}).forEach((id) => {
        const t = S.team[id] || {};
        const e = (t.details && t.details.email) || t.email;
        if (e && !t.left && id !== S.me)
          out.push({ email: e, name: nameOf(id), why: "👷 The team" });
      });
    return out;
  }
  /* the list from the ticked groups plus the typed addresses, each address once */
  function people() {
    const seen = new Map();
    st.groups.forEach((g) =>
      groupPeople(g).forEach((p) => {
        const k = low(p.email);
        if (okMail(k) && !seen.has(k)) seen.set(k, Object.assign({}, p, { email: p.email.trim() }));
      }),
    );
    st.extra
      .split(/[\s,;]+/)
      .map((e) => e.trim())
      .filter(okMail)
      .forEach(
        (e) => !seen.has(low(e)) && seen.set(low(e), { email: e, name: "", why: "Added by you" }),
      );
    const nv = never();
    return [...seen.values()].map((p) => Object.assign(p, { never: nv.has(low(p.email)) }));
  }
  const sending = () => people().filter((p) => !p.never && !st.off.has(low(p.email)));
  const tpls = () =>
    (S.gmlTpls || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  function listHtml() {
    const all = people();
    const q = st.q.trim().toLowerCase();
    const L = all.filter((p) => !q || (p.name + " " + p.email).toLowerCase().includes(q));
    const n = sending().length;
    return `<div class="gml-count"><b>${n}</b> ${n === 1 ? "person" : "people"} will get it${all.length > n ? ` · ${all.length - n} left out` : ""}</div>
      ${
        L.map((p) => {
          const k = low(p.email);
          return `<div class="gml-row${p.never ? " gml-never" : ""}"><label class="gml-tick"><input type="checkbox" class="gml-on" data-e="${esc(k)}"${!p.never && !st.off.has(k) ? " checked" : ""}${p.never ? " disabled" : ""}><span><b>${esc(p.name || p.email)}</b><span class="who">${p.name ? esc(p.email) + " · " : ""}${esc(p.why)}</span></span></label>${p.never ? `<button type="button" class="pillbtn gml-back" data-e="${esc(k)}">↩ Put back</button>` : `<button type="button" class="pillbtn gml-nv" data-e="${esc(k)}" aria-label="Never send ${esc(p.name || p.email)} group emails">🚫 Never</button>`}</div>`;
        }).join("") ||
        `<div class="nothing">${all.length ? "No one matches that." : "No one with an email in those groups yet."}</div>`
      }`;
  }
  function open() {
    openViewer(`<div class="gml"><div class="vhead"><b>📧 Group email</b></div>
      <div class="who">One email to lots of people at once – news, a newsletter, closing dates. Everyone goes in <b>BCC</b>, so no one sees anyone else's email address.</div>
      <div class="flabel">1. Who gets it</div>
      <div class="gml-groups">${GML_GROUPS.map(([k, l]) => `<button type="button" class="pillbtn gml-g" data-g="${k}" aria-pressed="${st.groups.has(k)}">${l} <span class="who">${groupPeople(k).filter((p) => okMail(low(p.email))).length}</span></button>`).join("")}</div>
      <label for="gml-extra">Anyone else (email addresses, one per line or with commas)<textarea id="gml-extra" rows="2" placeholder="e.g. jo@example.com, sam@example.co.uk">${esc(st.extra)}</textarea></label>
      <label for="gml-q">Find someone in the list<input id="gml-q" type="search" autocomplete="off" value="${esc(st.q)}" placeholder="Name or email"></label>
      <div id="gml-list">${listHtml()}</div>
      <div class="flabel">2. The email</div>
      <label for="gml-tpl">Start from<select id="gml-tpl"><option value="">A new email</option>${tpls()
        .map(
          (t) =>
            `<option value="${esc(t.id)}"${st.tpl === t.id ? " selected" : ""}>💾 ${esc(t.name)}</option>`,
        )
        .join("")}</select></label>
      <label for="gml-sub">Subject<input id="gml-sub" maxlength="200" value="${esc(st.subject)}" placeholder="e.g. News from ${esc(coData().name || "us")} – winter 2026"></label>
      <label for="gml-msg">Message<textarea id="gml-msg" rows="10" placeholder="Hello,&#10;&#10;…">${esc(st.body)}</textarea></label>
      <div class="who">It's one email to everyone, so it can't say each person's name – start with "Hello" or "Dear all". It helps to end with a line like "If you'd rather not get these, just reply and say."</div>
      <div class="actions"><button type="button" class="btn" id="gml-save">💾 ${st.tpl ? "Save changes to this one" : "Save to use again"}</button>${st.tpl ? '<button type="button" class="btn" id="gml-saveas">💾 Save as a new one</button><button type="button" class="pillbtn" id="gml-del" style="color:var(--danger)">🗑 Delete this saved one</button>' : ""}</div>
      <div class="flabel">3. Send it</div>
      <div id="gml-send"></div>
      ${sentHtml()}</div>`);
    wire();
    drawSend();
  }
  function sentHtml() {
    const L = (S.gmlSent || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    if (!L.length) return "";
    return `<details class="gml-hist"><summary>Sent before (${L.length})</summary>${L.slice(0, 30)
      .map(
        (x) =>
          `<div class="gml-hrow"><b>${esc(x.subject || "(no subject)")}</b><span class="who">${esc(stamp(x.at))} · ${x.count} ${x.count === 1 ? "person" : "people"}${x.groups && x.groups.length ? " · " + esc(x.groups.join(", ")) : ""}</span></div>`,
      )
      .join("")}</details>`;
  }
  /* the send buttons: one per batch of 50 */
  function drawSend() {
    const box = $("gml-send");
    if (!box) return;
    const L = sending().map((p) => p.email);
    const to = coData().email || "";
    const batches = [];
    for (let i = 0; i < L.length; i += GML_BATCH) batches.push(L.slice(i, i + GML_BATCH));
    box.innerHTML = !L.length
      ? '<div class="nothing">Tick who it goes to first.</div>'
      : `<div class="who">It goes <b>To:</b> ${to ? esc(to) + " (you)" : "nobody (add your company email in Setup › Company details)"}, and everyone else in BCC.${batches.length > 1 ? ` ${L.length} people is a lot for one email, so it's in ${batches.length} batches of up to ${GML_BATCH} – send each one.` : ""}</div>
        <div class="actions">${batches.map((b, i) => `<button type="button" class="btn primary gml-go" data-i="${i}">📧 Open in my email${batches.length > 1 ? ` – batch ${i + 1} of ${batches.length} (${b.length})` : ` (${b.length})`}</button>`).join("")}</div>
        <div class="actions"><button type="button" class="btn gml-copy" data-w="addr">📋 Copy the addresses</button><button type="button" class="btn gml-copy" data-w="msg">📋 Copy the message</button></div>`;
    box.querySelectorAll(".gml-go").forEach(
      (b) =>
        (b.onclick = async () => {
          if (!readMsg()) return;
          const bt = batches[+b.dataset.i];
          location.href = `mailto:${encodeURIComponent(to)}?bcc=${encodeURIComponent(bt.join(","))}&subject=${encodeURIComponent(st.subject)}&body=${encodeURIComponent(st.body)}`;
          b.textContent = "✓ Opened – " + b.textContent.replace(/^📧 /, "");
          /* one record for the send (the first batch), not one a batch */
          if (+b.dataset.i === 0) await logSent(L.length);
        }),
    );
    box.querySelectorAll(".gml-copy").forEach(
      (b) =>
        (b.onclick = async () => {
          readMsg(true);
          const txt = b.dataset.w === "addr" ? L.join(", ") : st.subject + "\n\n" + st.body;
          try {
            await navigator.clipboard.writeText(txt);
            toast(
              b.dataset.w === "addr"
                ? `${L.length} addresses copied – paste them into BCC`
                : "Message copied",
            );
          } catch (e) {
            toast("Couldn't copy on this device");
          }
        }),
    );
  }
  function readMsg(quiet) {
    st.subject = $("gml-sub").value.trim();
    st.body = $("gml-msg").value;
    if (quiet) return true;
    if (!st.subject || !st.body.trim()) {
      toast("Write a subject and a message first");
      return false;
    }
    return true;
  }
  async function logSent(count) {
    const rec = {
      kind: "gmlsent",
      subject: st.subject,
      count,
      groups: GML_GROUPS.filter(([k]) => st.groups.has(k)).map(([, l]) => l.replace(/^\S+\s/, "")),
      at: Date.now(),
    };
    const id = "gmlsent-" + newId();
    await S.db.doc("todos/" + id).set(rec);
    S.gmlSent = (S.gmlSent || []).concat([Object.assign({ id }, rec)]);
  }
  async function setNever(e, on) {
    const cur = new Set(((S.gmlOut || {}).emails || []).map(low));
    if (on) cur.add(e);
    else cur.delete(e);
    const rec = { kind: "gmlout", emails: [...cur], updated: Date.now() };
    await S.db.doc("todos/gmlout").set(rec);
    S.gmlOut = Object.assign({ id: "gmlout" }, rec);
    redrawList();
  }
  function redrawList() {
    $("gml-list").innerHTML = listHtml();
    wireList();
    drawSend();
  }
  function wireList() {
    const box = $("gml-list");
    box.querySelectorAll(".gml-on").forEach(
      (cb) =>
        (cb.onchange = () => {
          if (cb.checked) st.off.delete(cb.dataset.e);
          else st.off.add(cb.dataset.e);
          box.querySelector(".gml-count").outerHTML = listHtml().match(
            /^<div class="gml-count">[\s\S]*?<\/div>/,
          )[0];
          drawSend();
        }),
    );
    box.querySelectorAll(".gml-nv").forEach((b) => (b.onclick = () => setNever(b.dataset.e, true)));
    box
      .querySelectorAll(".gml-back")
      .forEach((b) => (b.onclick = () => setNever(b.dataset.e, false)));
  }
  async function saveTpl(asNew) {
    readMsg(true);
    if (!st.subject && !st.body.trim()) return toast("Write the email first");
    const cur = !asNew && tpls().find((t) => t.id === st.tpl);
    if (cur) return storeTpl(cur, cur.name);
    openSheet(
      `<h3 id="sheettitle">💾 Save this email</h3>
      <label for="gml-nm">Name it, so you can find it again<input id="gml-nm" maxlength="80" required value="${esc(st.subject || "")}" placeholder="e.g. Christmas closing"></label>
      ${formFoot(false, "Save")}`,
      async () => {
        const name = $("gml-nm").value.trim();
        if (!name) return showErr("Give it a name");
        closeForm();
        await storeTpl(null, name);
      },
      "gml-nm",
    );
  }
  async function storeTpl(cur, name) {
    const id = cur ? cur.id : "gmltpl-" + newId();
    const rec = {
      kind: "gmltpl",
      name,
      subject: st.subject,
      body: st.body,
      created: (cur && cur.created) || Date.now(),
      updated: Date.now(),
    };
    await S.db.doc("todos/" + id).set(rec);
    S.gmlTpls = (S.gmlTpls || []).filter((t) => t.id !== id).concat([Object.assign({ id }, rec)]);
    st.tpl = id;
    toast("💾 Saved – pick it from Start from next time");
    open();
  }
  function wire() {
    document.querySelectorAll(".gml-g").forEach(
      (b) =>
        (b.onclick = () => {
          const g = b.dataset.g;
          if (st.groups.has(g)) st.groups.delete(g);
          else st.groups.add(g);
          b.setAttribute("aria-pressed", String(st.groups.has(g)));
          redrawList();
        }),
    );
    $("gml-extra").oninput = () => {
      st.extra = $("gml-extra").value;
      redrawList();
    };
    $("gml-q").oninput = () => {
      st.q = $("gml-q").value;
      $("gml-list").innerHTML = listHtml();
      wireList();
    };
    $("gml-sub").oninput = () => (st.subject = $("gml-sub").value);
    $("gml-msg").oninput = () => (st.body = $("gml-msg").value);
    $("gml-tpl").onchange = () => {
      const t = tpls().find((x) => x.id === $("gml-tpl").value);
      st.tpl = t ? t.id : "";
      if (t) {
        st.subject = t.subject || "";
        st.body = t.body || "";
      }
      open();
    };
    $("gml-save").onclick = () => saveTpl(false);
    if ($("gml-saveas")) $("gml-saveas").onclick = () => saveTpl(true);
    if ($("gml-del"))
      $("gml-del").onclick = async () => {
        const t = tpls().find((x) => x.id === st.tpl);
        if (!t) return;
        const b = $("gml-del");
        if (!b.dataset.armed) {
          b.dataset.armed = "1";
          b.textContent = "Tap again to delete – it goes to Deleted items";
          return;
        }
        await S.db.doc("todos/" + t.id).delete();
        S.gmlTpls = (S.gmlTpls || []).filter((x) => x.id !== t.id);
        st.tpl = "";
        open();
      };
    wireList();
  }
  return { open };
})();
