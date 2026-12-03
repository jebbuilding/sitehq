/* ================= ENQUIRY DRAFT: a new enquiry keeps itself as you type, and 📖 Brochures / 🏪 Merchants open over it ================= */
import { $, esc, stamp, store, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { setViewerBackTo } from "../core/viewer.js";
import { openFile } from "../files/in-app-files.js";
import { makersAll } from "../purchasing/makers.js";
export { EDR };
/* James (Dec 2026): "in new enquiry where colour samples are I should be able to access broucures and suppliers. If i
   click on these it shouldnt get rid of the inputs into the forms and I should be able to click back to it. maybe auto
   save is needed for enquiryies".
   - 📖 Brochures & suppliers and 🏪 Merchants, beside the colours, open in a pop-up over the enquiry (the makers and
     their brochures from Merchants › Suppliers & brochures, and the merchants), so nothing typed is lost; ✕ Close goes
     back to it. A brochure opens in the file viewer and its Back comes back here too. ➕ adds the name to What they
     want done.
   - A brand-new enquiry is kept on this phone or iPad as it's typed (jeb.enqDraft, every box with an id); if the form
     is closed without saving – a slip, the phone ringing, the app closing – the next 📝 New enquiry offers to carry on
     with it. Saving the enquiry clears it. */
const EDR = (() => {
  const KEY = "jeb.enqDraft";
  const DAYS = 14;
  let armed = false,
    hooked = false,
    iv = null,
    tm = null;
  const onIn = (e) => {
    if (!armed || !e.target || !e.target.closest || !e.target.closest("#sheet")) return;
    clearTimeout(tm);
    tm = setTimeout(snap, 600);
  };
  const get = () => {
    const d = store.get(KEY, null);
    return d && d.at && Date.now() - d.at < DAYS * 864e5 && d.f ? d : null;
  };
  const clear = () => store.set(KEY, null);
  function snap() {
    const sh = $("sheet");
    if (!armed || !sh || sh.hidden || !$("cf-main")) return;
    const f = {};
    sh.querySelectorAll("input[id],select[id],textarea[id]").forEach((el) => {
      if (el.type === "file" || el.type === "hidden" || el.type === "password") return;
      f[el.id] = el.type === "checkbox" || el.type === "radio" ? !!el.checked : el.value;
    });
    /* the name boxes have no ids */
    ["t", "f", "l"].forEach((k) => {
      const el = $("cf-main").querySelector(".cfm-" + k);
      if (el) f["@" + k] = el.value;
    });
    const nm = [f["@f"], f["@l"]].filter(Boolean).join(" ").trim();
    const any = Object.entries(f).some(
      ([k, v]) => typeof v === "string" && v.trim() && !/^(cf-stage|cf-src|cf-follow)$/.test(k),
    );
    if (!any) return;
    store.set(KEY, { at: Date.now(), name: nm, f });
  }
  /* called when a brand-new enquiry form opens */
  function arm() {
    armed = true;
    /* and every few seconds, for anything filled in without typing (a colour picked, a photo, a date) */
    clearInterval(iv);
    iv = setInterval(
      () => (armed && $("cf-main") && !$("sheet").hidden ? snap() : clearInterval(iv)),
      4000,
    );
    if (!hooked) {
      hooked = true;
      document.addEventListener("input", onIn, true);
      document.addEventListener("change", onIn, true);
    }
    const d = get();
    if (d && $("cf-main")) {
      $("cf-main").insertAdjacentHTML(
        "beforebegin",
        `<div class="notice edr-offer" id="edr-offer">📝 You didn't finish an enquiry${d.name ? " for <b>" + esc(d.name) + "</b>" : ""} (${esc(stamp(d.at))}). <span class="edr-btns"><button type="button" class="btn primary" id="edr-go">↩ Carry on with it</button><button type="button" class="btn" id="edr-no">Start fresh</button></span></div>`,
      );
      $("edr-go").onclick = () => {
        restore(d);
        $("edr-offer").remove();
        toast("Carried on where you left off");
      };
      $("edr-no").onclick = () => {
        clear();
        $("edr-offer").remove();
      };
    }
  }
  function restore(d) {
    Object.entries(d.f || {}).forEach(([id, v]) => {
      const el = id[0] === "@" ? $("cf-main").querySelector(".cfm-" + id.slice(1)) : $(id);
      if (!el || el.type === "file") return;
      if (el.type === "checkbox" || el.type === "radio") el.checked = !!v;
      else el.value = v;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  /* the enquiry was saved (or isn't new any more) */
  function done() {
    armed = false;
    clearTimeout(tm);
    clear();
  }
  /* the form closed without saving: stop watching, keep the draft */
  function disarm() {
    armed = false;
    clearTimeout(tm);
  }
  /* 📖 Brochures & suppliers, 🏪 Merchants – a pop-up over the enquiry */
  function lib(kind, add) {
    const d = document.createElement("div");
    d.className = "dimask edr-lib";
    d.style.zIndex = "110";
    const tel = (p) => String(p || "").replace(/\s+/g, "");
    const web = (w) => (w ? (/^https?:/.test(w) ? w : "https://" + w) : "");
    const row = (name, sub, phone, email, site, extra) =>
      `<details class="card edr-it"><summary><div class="nm">${esc(name)}<small>${esc(sub || "")}</small></div></summary><div class="cardbody"><div class="actions">${tel(phone) ? `<a class="btn primary" href="tel:${esc(tel(phone))}">📞 Call</a>` : ""}${email ? `<a class="btn" href="mailto:${esc(email)}">✉ Email</a>` : ""}${web(site) ? `<a class="btn" href="${esc(web(site))}" target="_blank" rel="noopener">Website ↗</a>` : ""}<button type="button" class="btn edr-add" data-n="${esc(name)}">➕ Add to the enquiry</button></div>${extra || ""}</div></details>`;
    let body = "";
    if (kind === "mk") {
      const A = makersAll();
      const L = Object.values(A)
        .filter((M) => M.key !== "other" || (S.brochures || []).some((b) => b.maker === "other"))
        .sort((a, b) => String(a.m).localeCompare(String(b.m)));
      body = L.map((M) => {
        const r = M.rec || {};
        const br = (S.brochures || []).filter((b) => b.maker === M.key);
        return row(
          M.m,
          [M.cat, br.length ? "📖 " + br.length + " brochure" + (br.length === 1 ? "" : "s") : ""]
            .filter(Boolean)
            .join(" · "),
          r.phone,
          r.email,
          r.website,
          (br.length
            ? br
                .map(
                  (b) =>
                    `<button type="button" class="incrow edr-bro" data-id="${esc(b.id)}"><span>📄 ${esc(b.title || b.fileName || "Brochure")}</span><span>›</span></button>`,
                )
                .join("")
            : "") +
            (M.l || [])
              .map(
                ([t, u]) =>
                  `<div class="dwsrow"><a href="${esc(u)}" target="_blank" rel="noopener">🌐 ${esc(t)}</a></div>`,
              )
              .join(""),
        );
      }).join("");
    } else {
      body = (S.suppliers || [])
        .slice()
        .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
        .map((sp) =>
          row(
            sp.name || "Merchant",
            [sp.cat, sp.branch].filter(Boolean).join(" · "),
            sp.phone,
            sp.email,
            sp.website,
            sp.branch ? `<div class="who">📍 ${esc(sp.branch)}</div>` : "",
          ),
        )
        .join("");
    }
    d.innerHTML = `<div class="dimbox edr-box" role="dialog" aria-labelledby="edr-h"><div class="edr-head"><b id="edr-h">${kind === "mk" ? "📖 Brochures &amp; suppliers" : "🏪 Merchants"}</b><button type="button" class="btn" id="edr-x">✕ Close – back to the enquiry</button></div>
      <input type="search" id="edr-q" placeholder="Search" aria-label="Search" autocomplete="off">
      <div id="edr-list">${body || `<div class="who">None saved yet – add them in Merchants.</div>`}</div></div>`;
    document.body.appendChild(d);
    const close = () => d.remove();
    d.querySelector("#edr-x").onclick = close;
    d.onclick = (e) => e.target === d && close();
    d.querySelector("#edr-q").oninput = () => {
      const q = d.querySelector("#edr-q").value.trim().toLowerCase();
      d.querySelectorAll(".edr-it").forEach(
        (x) => (x.style.display = !q || x.textContent.toLowerCase().includes(q) ? "" : "none"),
      );
    };
    d.querySelectorAll(".edr-add").forEach(
      (b) =>
        (b.onclick = () => {
          add((kind === "mk" ? "Supplier: " : "Merchant: ") + b.dataset.n);
          close();
        }),
    );
    d.querySelectorAll(".edr-bro").forEach(
      (b) =>
        (b.onclick = () => {
          const x = (S.brochures || []).find((y) => y.id === b.dataset.id);
          if (!x) return;
          close();
          openFile(x.assetId, x.fileName || x.title, x.contentType);
          setTimeout(() => setViewerBackTo(() => lib(kind, add)), 50);
        }),
    );
  }
  return { arm, done, disarm, lib, get, clear };
})();
