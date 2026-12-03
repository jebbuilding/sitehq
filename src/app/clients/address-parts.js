/* ================= ADDRESS PARTS: an address as house number or name, street, second line, town and county ================= */
import { $, esc } from "../core/helpers.js";
export { apField, apHtml, apRead, apWire, initAddressParts };
/* James (Dec 2026): "the address details need breaking down into its different parts. same in quick enquiry". New
   enquiry and ⚡ Quick enquiry ask for House number or name, Street, Second line (optional), Town and County (optional)
   beside the postcode. The parts are kept on the client (addr { no, street, line2, town, county }) and joined into the
   one-line address everything else uses (address: "12 High Street, Exmouth"); a hidden input with the form's old id
   (cf-addr, qe-addr) keeps that line up to date, so the rest of each form works as before. An address saved before is
   split into the parts when it's opened. */
const AP_COUNTIES =
  /^(devon|cornwall|somerset|dorset|wiltshire|gloucestershire|hampshire|avon|bristol|kent|surrey|essex|sussex|east sussex|west sussex|norfolk|suffolk|yorkshire|north yorkshire|west yorkshire|south yorkshire|lancashire|cheshire|cumbria|derbyshire|nottinghamshire|lincolnshire|leicestershire|staffordshire|shropshire|herefordshire|worcestershire|warwickshire|oxfordshire|berkshire|buckinghamshire|hertfordshire|bedfordshire|cambridgeshire|northamptonshire|middlesex|greater london|london|isle of wight|channel islands|wales|scotland)$/i;
const AP_PC = /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i;
/* a number like 12, 12a, 12-14 or "Flat 2" goes before the street on one line; a house name gets its own */
const apIsNo = (s) =>
  /^(flat|unit|apartment)?\s*\d+[a-z]?(\s*-\s*\d+[a-z]?)?$/i.test(String(s || "").trim());
function apSplit(c) {
  if (c && c.addr && typeof c.addr === "object")
    return Object.assign({ no: "", street: "", line2: "", town: "", county: "" }, c.addr);
  const out = { no: "", street: "", line2: "", town: "", county: "" };
  const parts = String((c && c.address) || "")
    .replace(AP_PC, "")
    .split(/\s*[,\n]\s*/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (!parts.length) return out;
  if (parts.length > 1 && AP_COUNTIES.test(parts[parts.length - 1])) out.county = parts.pop();
  if (parts.length > 1) out.town = parts.pop();
  let first = parts.shift() || "";
  const m = first.match(/^((?:flat|unit|apartment)?\s*\d+[a-z]?(?:\s*-\s*\d+[a-z]?)?)\s+(.+)$/i);
  if (m) {
    out.no = m[1].trim();
    out.street = m[2].trim();
  } else if (apIsNo(first)) {
    out.no = first;
    out.street = parts.shift() || "";
  } else if (parts.length && !/\d/.test(first)) {
    /* "Rose Cottage, High Street" */
    out.no = first;
    out.street = parts.shift() || "";
  } else out.street = first;
  out.line2 = parts.join(", ");
  return out;
}
function apLine(p) {
  const head =
    p.no && p.street
      ? apIsNo(p.no)
        ? p.no + " " + p.street
        : p.no + ", " + p.street
      : p.no || p.street;
  return [head, p.line2, p.town, p.county]
    .map((x) => String(x || "").trim())
    .filter(Boolean)
    .join(", ");
}
/* the boxes; px is the form's prefix (cf, qe); the hidden #px-addr keeps the one-line address */
function apHtml(px, c) {
  const p = apSplit(c);
  const f = (k, l, ph, ac, extra) =>
    `<label for="${px}-a${k}"${extra || ""}>${l}<input id="${px}-a${k}" class="ap-in" maxlength="120" autocomplete="${ac}" value="${esc(p[k] || "")}" placeholder="${esc(ph)}"></label>`;
  return `<div class="ap-box" id="${px}-ap">
    <div class="ap-row ap-r1">${f("no", "House number or name", "e.g. 12 or Rose Cottage", "address-line1", ' class="ap-no"')}${f("street", "Street", "e.g. High Street", "address-line2", ' class="ap-st"')}</div>
    ${f("line2", "Second line (optional)", "e.g. Littleham", "address-line3")}
    <div class="ap-row">${f("town", "Town", "e.g. Exmouth", "address-level2")}${f("county", "County (optional)", "e.g. Devon", "address-level1")}</div>
    <input type="hidden" id="${px}-addr" value="${esc(apLine(p))}"></div>`;
}
function apRead(px) {
  const v = (k) => (($(px + "-a" + k) || {}).value || "").trim().replace(/\s+/g, " ");
  return {
    no: v("no"),
    street: v("street"),
    line2: v("line2"),
    town: v("town"),
    county: v("county"),
  };
}
function apWire(px) {
  const box = $(px + "-ap");
  if (!box) return;
  const upd = () => {
    $(px + "-addr").value = apLine(apRead(px));
    $(px + "-addr").dispatchEvent(new Event("input", { bubbles: true }));
  };
  box.querySelectorAll(".ap-in").forEach((i) => i.addEventListener("input", upd));
}
/* James (Dec 2026): "In address do a box for each part of the address – do this for everywhere in the app". Every other
   address in the app (estimates and invoices, letterhead, business details, suppliers and makers, companies, waste
   notes, sign-offs, sites, witnesses…) uses apField: the same boxes, plus Postcode, in place of the one box it had. A
   hidden input keeps the form's old id / class / data- attribute and the whole address as one value (lines, or
   commas), so each form reads and saves it as before. Code that fills the old box (e.g. picking a client) still works:
   the hidden input's value is watched and splits into the boxes. */
const AP_K = ["no", "street", "line2", "town", "county", "pc"];
function apParts(v, pc) {
  const s = String(v || "");
  const m = s.match(AP_PC);
  const p = apSplit({ address: s });
  p.pc = m ? m[0].toUpperCase().replace(/\s+/g, " ") : "";
  if (!pc && p.pc) p.line2 = [p.line2, p.pc].filter(Boolean).join(", ");
  return p;
}
function apJoin(p, sep) {
  const head =
    p.no && p.street
      ? /^\d/.test(p.no)
        ? p.no + " " + p.street
        : sep === "\n"
          ? p.no + "\n" + p.street
          : p.no + ", " + p.street
      : p.no || p.street;
  return [head, p.line2, p.town, p.county, String(p.pc || "").toUpperCase()]
    .map((x) => String(x || "").trim())
    .filter(Boolean)
    .join(sep);
}
/* o: { id, cls, attr (extra attributes for the value input, e.g. 'data-cf="cAddr"'), sep ("\n" for lines),
   pc (false when the form has its own postcode box), dis (e.g. "disabled"), wrap (class), style } */
function apField(label, value, o = {}) {
  const pc = o.pc !== false;
  const p = apParts(value, pc);
  const sep = o.sep || ", ";
  const f = (k, l, ph, ac) =>
    `<label class="ap-f ap-f-${k}">${l}<input class="ap-in" data-ap="${k}" maxlength="${k === "pc" ? 10 : 120}" autocomplete="${ac}" value="${esc(p[k] || "")}" placeholder="${esc(ph)}"${k === "pc" ? ' style="text-transform:uppercase"' : ""} ${o.dis || ""}></label>`;
  return `<div class="ap-box ap-full${o.wrap ? " " + o.wrap : ""}"${o.style ? ` style="${o.style}"` : ""}${o.wa ? " " + o.wa : ""} data-sep="${sep === "\n" ? "n" : "c"}" data-pc="${pc ? 1 : 0}">${label ? `<span class="ap-lbl">${label}</span>` : ""}
    <div class="ap-row ap-r1">${f("no", "House number or name", "e.g. 12 or Rose Cottage", "address-line1")}${f("street", "Street", "e.g. High Street", "address-line2")}</div>
    ${f("line2", "Second line (optional)", "e.g. Littleham", "address-line3")}
    <div class="ap-row">${f("town", "Town", "e.g. Exmouth", "address-level2")}${f("county", "County (optional)", "e.g. Devon", "address-level1")}</div>
    ${pc ? `<div class="ap-row">${f("pc", "Postcode", "AB1 2CD", "postal-code")}<span></span></div>` : ""}
    <input type="hidden" class="ap-val${o.cls ? " " + o.cls : ""}"${o.id ? ` id="${o.id}"` : ""} ${o.attr || ""} value="${esc(apJoin(p, sep))}"></div>`;
}
const AP_VAL = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
/* the value input of a box: setting it (from code) fills the boxes */
function apHook(box) {
  const h = box.querySelector(".ap-val");
  if (!h || h.__ap) return;
  h.__ap = 1;
  const fill = (v) => {
    const p = apParts(v, box.dataset.pc === "1");
    box.querySelectorAll(".ap-in").forEach((i) => (i.value = p[i.dataset.ap] || ""));
  };
  Object.defineProperty(h, "value", {
    configurable: true,
    get: () => AP_VAL.get.call(h),
    set: (v) => {
      AP_VAL.set.call(h, v);
      fill(v);
    },
  });
  fill(AP_VAL.get.call(h));
  AP_VAL.set.call(h, apJoin(apReadBox(box), box.dataset.sep === "n" ? "\n" : ", "));
}
function apReadBox(box) {
  const p = {};
  box
    .querySelectorAll(".ap-in")
    .forEach((i) => (p[i.dataset.ap] = i.value.trim().replace(/\s+/g, " ")));
  AP_K.forEach((k) => (p[k] = p[k] || ""));
  return p;
}
function initAddressParts() {
  document.addEventListener(
    "input",
    (e) => {
      const i = e.target;
      if (!i || !i.classList || !i.classList.contains("ap-in")) return;
      const box = i.closest(".ap-full");
      if (!box) return;
      apHook(box);
      const h = box.querySelector(".ap-val");
      AP_VAL.set.call(h, apJoin(apReadBox(box), box.dataset.sep === "n" ? "\n" : ", "));
      h.dispatchEvent(new Event("input", { bubbles: true }));
      h.dispatchEvent(new Event("change", { bubbles: true }));
    },
    true,
  );
  new MutationObserver(() =>
    document.querySelectorAll(".ap-full").forEach((b) => apHook(b)),
  ).observe(document.body, { childList: true, subtree: true });
}
