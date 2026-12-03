/* ================= ENQUIRY HOUSE: who owns it, what the house is, and who's in it – asked on every enquiry ================= */
import { $, esc } from "../core/helpers.js";
export { EHS };
/* James (Dec 2026), from the list of what the enquiry was missing – "1,2,5":
   1. 🔑 Who owns it and who decides: they own it, joint owners, renting (the landlord's name and phone, and whether
      the landlord has agreed), a landlord or a business – and who signs, if it's someone else.
   2. 🏠 The house: what type, roughly when it was built (before 2000 = a reminder about asbestos), and whether it's
      listed or in a conservation area (planning, materials).
   5. 👪 Who's in the house: elderly or vulnerable, children, pets, someone working from home, someone who needs a clear
      way in and out – and anything else to know (e.g. "dog in the garden", "baby sleeps 1–3").
   Kept on the client as house: { own, landlord, llPhone, llOk, signs, type, built, listed, occ: [], occNote }.
   Shown on the client page and in the 📄 Job PDF. Every box has an id, so an unfinished enquiry's draft keeps them. */
const EHS = (() => {
  const OWN = [
    ["", "Not asked yet"],
    ["own", "They own it"],
    ["joint", "Joint owners"],
    ["tenant", "Renting – they're the tenant"],
    ["landlord", "They're the landlord (someone else lives there)"],
    ["business", "A business or organisation"],
  ];
  const TYPES = [
    "",
    "Detached",
    "Semi-detached",
    "Terraced",
    "End of terrace",
    "Bungalow",
    "Flat or maisonette",
    "Cottage",
    "Barn or farm building",
    "Commercial building",
    "Other",
  ];
  const BUILT = [
    ["", "Don't know"],
    ["pre1900", "Before 1900"],
    ["1900", "1900–1918"],
    ["1919", "1919–1945"],
    ["1946", "1946–1964"],
    ["1965", "1965–1980"],
    ["1981", "1981–1999"],
    ["2000", "2000 or newer"],
  ];
  const LISTED = [
    ["", "Don't know"],
    ["no", "No"],
    ["listed", "Listed building"],
    ["cons", "In a conservation area"],
    ["both", "Listed, in a conservation area"],
  ];
  const OCC = [
    ["vuln", "🧓 Elderly or vulnerable"],
    ["kids", "🧒 Children"],
    ["pets", "🐕 Pets"],
    ["wfh", "💻 Works from home"],
    ["access", "♿ Needs a clear way in and out"],
  ];
  const opt = (L, v) =>
    L.map((x) => {
      const [k, l] = Array.isArray(x) ? x : [x, x || "Not sure"];
      return `<option value="${esc(k)}"${k === (v || "") ? " selected" : ""}>${esc(l)}</option>`;
    }).join("");
  const preAsb = (b) => !!b && b !== "2000";
  function formHtml(c) {
    const h = (c && c.house) || {};
    const occ = new Set(h.occ || []);
    return `<div class="ehs" id="ehs">
    <div class="flabel" style="margin-top:6px">🔑 Who owns it</div>
    <div class="grid2"><label for="ehs-own">Who owns the property<select id="ehs-own">${opt(OWN, h.own)}</select></label>
      <label for="ehs-signs">Who decides and signs (if not them)<input id="ehs-signs" maxlength="80" value="${esc(h.signs || "")}" placeholder="e.g. Her son, Mark"></label></div>
    <div class="ehs-ll" id="ehs-ll"${h.own === "tenant" ? "" : " hidden"}><div class="grid2"><label for="ehs-llname">Landlord's name<input id="ehs-llname" maxlength="80" value="${esc(h.landlord || "")}"></label><label for="ehs-llphone">Landlord's phone<input id="ehs-llphone" type="tel" maxlength="30" value="${esc(h.llPhone || "")}"></label></div>
      <label for="ehs-llok">Has the landlord agreed to the work?<select id="ehs-llok">${opt(
        [
          ["", "Not asked yet"],
          ["yes", "Yes"],
          ["no", "No"],
          ["waiting", "Waiting to hear"],
        ],
        h.llOk,
      )}</select></label></div>
    <div class="flabel" style="margin-top:6px">🏠 The house</div>
    <div class="grid2"><label for="ehs-type">Type<select id="ehs-type">${opt(TYPES, h.type)}</select></label>
      <label for="ehs-built">Roughly built<select id="ehs-built">${opt(BUILT, h.built)}</select></label></div>
    <div class="notice warn ehs-asb" id="ehs-asb"${preAsb(h.built) ? "" : " hidden"}>⚠️ Built before 2000 – it may have asbestos. Check before drilling, cutting or stripping out (📋 Site checklist).</div>
    <label for="ehs-listed">Listed or conservation area?<select id="ehs-listed">${opt(LISTED, h.listed)}</select></label>
    <div class="flabel" style="margin-top:6px">👪 Who's in the house</div>
    <div class="ehs-occ">${OCC.map(([k, l]) => `<label class="inl"><input type="checkbox" id="ehs-o-${k}"${occ.has(k) ? " checked" : ""}> ${l}</label>`).join("")}</div>
    <label for="ehs-onote">Anything we should know (optional)<input id="ehs-onote" maxlength="200" value="${esc(h.occNote || "")}" placeholder="e.g. Dog in the garden, baby sleeps 1–3"></label>
    </div>`;
  }
  function wire() {
    if (!$("ehs-own")) return;
    $("ehs-own").addEventListener(
      "change",
      () => ($("ehs-ll").hidden = $("ehs-own").value !== "tenant"),
    );
    $("ehs-built").addEventListener(
      "change",
      () => ($("ehs-asb").hidden = !preAsb($("ehs-built").value)),
    );
  }
  function read(prev) {
    if (!$("ehs-own")) return (prev && prev.house) || {};
    const v = (id) => ($(id).value || "").trim();
    const own = v("ehs-own");
    return {
      own,
      signs: v("ehs-signs"),
      landlord: own === "tenant" ? v("ehs-llname") : "",
      llPhone: own === "tenant" ? v("ehs-llphone") : "",
      llOk: own === "tenant" ? v("ehs-llok") : "",
      type: v("ehs-type"),
      built: v("ehs-built"),
      listed: v("ehs-listed"),
      occ: OCC.map(([k]) => k).filter((k) => $("ehs-o-" + k).checked),
      occNote: v("ehs-onote"),
    };
  }
  const lab = (L, k) => (L.find((x) => x[0] === k) || [])[1] || "";
  /* [label, words] rows for the client page and the PDF */
  function rows(c) {
    const h = (c && c.house) || {};
    const own = h.own ? lab(OWN, h.own) : "";
    return [
      ["Owner", own],
      [
        "Landlord",
        [
          h.landlord,
          h.llPhone,
          h.llOk
            ? "agreed: " +
              lab(
                [
                  ["yes", "yes"],
                  ["no", "no"],
                  ["waiting", "waiting to hear"],
                ],
                h.llOk,
              )
            : "",
        ]
          .filter(Boolean)
          .join(" · "),
      ],
      ["Decides and signs", h.signs],
      [
        "House",
        [h.type, h.built ? "built " + lab(BUILT, h.built).toLowerCase() : ""]
          .filter(Boolean)
          .join(", "),
      ],
      [
        "Listed / conservation",
        h.listed && h.listed !== "no" ? lab(LISTED, h.listed) : h.listed === "no" ? "No" : "",
      ],
      ["Asbestos", preAsb(h.built) ? "Built before 2000 – check before cutting" : ""],
      [
        "In the house",
        [(h.occ || []).map((k) => lab(OCC, k).replace(/^\S+\s/, "")).join(", "), h.occNote]
          .filter(Boolean)
          .join(" – "),
      ],
    ].filter((r) => r[1]);
  }
  return { formHtml, wire, read, rows };
})();
