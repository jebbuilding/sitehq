/* ================= ADDRESS PARTS: an address as house number or name, street, second line, town and county ================= */
import { $, esc } from "../core/helpers.js";
export { apHtml, apRead, apWire };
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
