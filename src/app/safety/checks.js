/* ================= CHECKS ================= */
import { bossFirst } from "../core/company-names.js";
import { lastOf, pickField, pickVal } from "../core/fields.js";
import { $, esc, iso, monday, parse, shortDay, toast } from "../core/helpers.js";
import {
  armDelete,
  closeForm,
  editing,
  formFoot,
  myDoc,
  openSheet,
  setEditing,
  setFormType,
  showErr,
} from "../core/sheet.js";
import { S, equipOf, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { blobUrl, uploadErr } from "../files/files.js";
import { newId, submitJob } from "../files/outbox.js";
import { nameOf, roleShort } from "../owner/owner.js";
import { VID_MAX, exifDate, readExif, stampPhoto, vidExt } from "../photos/photos.js";
import { KINDS, ck, defectsOf, hasProblem } from "./checklists.js";
import { hicFields, hicMore, hicRead, hicSub, hicTag, hicVideo, hicWire } from "./hire-check.js";
import { KPH } from "./kit-photo.js";
import { sigPad } from "./site-inductions.js";
export { checkCard, openCheck };
function checkCard(c0, owner, who) {
  const c = ck(c0),
    d = defectsOf(c),
    K = KINDS[c.kind] || KINDS.vehicle;
  const st =
    c.safe === false
      ? '<span class="tag bad">Not safe to use</span>'
      : d.length
        ? '<span class="tag day">Defects</span>'
        : '<span class="tag ok">All OK</span>';
  return `<div class="entry chk" ${owner ? "" : `role="button" tabindex="0"`} data-c="${esc(c.id)}" data-w="${esc(who || "")}"><div class="main">
    <div class="job"><span class="tag">${esc(K.name)}</span>${c.kind === "hire" ? hicTag(c) : ""}${st}${c.fixed ? '<span class="tag ok">Fixed</span>' : ""}${esc(c.asset || "Not named")}${owner ? ` <span class="who">· ${esc(nameOf(who) + roleShort(who))}</span>` : ""}</div>
    <div class="sub">${shortDay(c.date)}${c.reading ? ` · ${K.reading || "Reading"} ${esc(c.reading)}` : ""}${d.length ? ` · ${esc(d.join(", "))}` : ""}${c.photos && c.photos.length ? ` · ${c.photos.length} photo${c.photos.length === 1 ? "" : "s"}` : ""}</div>
    ${c.kind === "hire" && hicSub(c) ? `<div class="sub">${hicSub(c)}</div>` : ""}${c.notes ? `<div class="sub">${esc(c.notes)}</div>` : ""}</div>
    ${owner && hasProblem(c) ? `<label class="inl"><input type="checkbox" class="fix" ${c.fixed ? "checked" : ""}>Fixed</label>` : ""}</div>`;
}
let checkVals = {};
let ckSig = null;
/* the questions for this one: the kind's, less any James has unticked on it in Setup (equipment off: [keys]) */
function ckItemsFor(kind, asset) {
  const K = KINDS[kind];
  const a = String(asset || "")
    .trim()
    .toLowerCase();
  const eq = (S.equipment || []).find(
    (e) => e.kind === kind && (e.name || "").trim().toLowerCase() === a,
  );
  const off = (eq && eq.off) || [];
  return K.items.filter(([k]) => !off.includes(k));
}
/* the questions James has set to N/A for this one in Setup – they start as N/A on a new check */
function ckNaFor(kind, asset) {
  const a = String(asset || "")
    .trim()
    .toLowerCase();
  const eq = (S.equipment || []).find(
    (e) => e.kind === kind && (e.name || "").trim().toLowerCase() === a,
  );
  return (eq && eq.na) || [];
}
const ckItemsHtml = (list) =>
  list
    .map(
      ([k, l]) => `<div class="citem"><span>${esc(l)}</span>
      <span class="seg ck-seg" data-k="${k}"><button type="button" data-v="ok" aria-label="OK">✓</button><button type="button" data-v="defect">Defect</button><button type="button" data-v="na">N/A</button></span></div>`,
    )
    .join("");
function openCheck(kind, c0, presetAsset) {
  const c = c0 ? ck(c0) : null,
    K = KINDS[kind];
  setEditing(c0 || null);
  setFormType("check");
  checkVals = Object.assign({}, (c && c.items) || {});
  /* James (Nov 2026): "I need to be able to tick or tick N/A" – ✓ or N/A on each question, ✓ or N/A for the rest */
  if (!c)
    ckNaFor(
      kind,
      presetAsset || lastOf(S.mine.checks.map(ck), (x) => x.kind === kind, "asset"),
    ).forEach((k) => (checkVals[k] = "na"));
  const last = presetAsset || lastOf(S.mine.checks.map(ck), (x) => x.kind === kind, "asset");
  openSheet(
    `<h3 id="sheettitle">${esc(K.name)} ${K.inspect ? "inspection" : "check"}</h3>
    <div class="grid2"><label for="c-date">Date<input id="c-date" type="date" required value="${esc(c ? c.date : iso(new Date()))}"></label>
    ${K.reading ? `<label for="c-read">${K.reading}<input id="c-read" type="number" inputmode="decimal" min="0" step="any" placeholder="${kind === "digger" ? "e.g. 2450" : "Odometer"}" value="${esc(c ? c.reading : "")}"></label>` : "<span></span>"}</div>
    ${pickField("c-asset", K.asset || (kind === "vehicle" ? "Vehicle" : kind === "digger" ? "Digger" : kind === "trailer" ? "Trailer" : "Machine"), [...new Set(equipOf(kind).concat(K.sites ? siteNames() : []))], c ? c.asset : last, K.ph)}
    ${KPH.formHtml(kind, c ? c.asset : last)}
    ${K.hire ? hicFields(c) : ""}
    <div class="checkhead"><span class="flabel" style="margin:0">Checks</span><span class="ck-all"><button type="button" class="pillbtn" id="c-allok">✓ Tick the rest</button><button type="button" class="pillbtn" id="c-allna">N/A the rest</button></span></div>
    <div id="c-items">${ckItemsHtml(ckItemsFor(kind, c ? c.asset : last))}</div>
    <label for="c-notes">${K.hire ? "Damage or faults – describe every mark, dent or fault you can see" : "Defects or damage (describe anything marked Defect)"}<textarea id="c-notes" maxlength="${K.hire ? 1500 : 500}">${esc(c ? c.notes : "")}</textarea></label>
    ${c && c.photos && c.photos.length ? `<div><div class="flabel">Photos already added</div><div class="thumbs">${c.photos.map((id) => `<img src="${blobUrl(id)}" alt="Defect photo">`).join("")}</div></div>` : ""}
    <label for="c-photos">${K.hire ? "📷 Photos all round – front, back, both sides and close-ups of any damage" : "Photos of the defect (optional)"}<input id="c-photos" type="file" accept="image/*" multiple></label>
    ${K.hire ? hicMore(c) : ""}
    <label for="c-signame">Checked by<input id="c-signame" maxlength="80" value="${esc(c && c.sigName ? c.sigName : nameOf(S.me))}"></label>
    <div><div class="checkhead"><span class="flabel" style="margin:0">✍️ Sign with your finger</span><button type="button" class="pillbtn" id="c-sigclr">Clear</button></div>${c && c.sig ? `<div class="who">Signed before – sign again only to change it.</div><img class="ck-sigimg" src="${esc(c.sig)}" alt="Signature">` : ""}<canvas id="c-sig" class="sigpad" aria-label="Signature box"></canvas></div>
    <div><div class="flabel">Is it safe to use?</div>
      <div class="seg" id="c-safe"><button type="button" data-v="yes" aria-pressed="${c ? c.safe !== false : true}">Yes</button><button type="button" data-v="no" aria-pressed="${c ? c.safe === false : false}">No, don't use it</button></div></div>
    ${formFoot(!!c, "Submit check")}`,
    () => saveCheck(kind),
    "c-asset",
  );
  const paint = () =>
    $("form")
      .querySelectorAll("#c-items .seg")
      .forEach((sg) =>
        sg.querySelectorAll("button").forEach((b) => {
          const on = checkVals[sg.dataset.k] === b.dataset.v;
          b.setAttribute("aria-pressed", String(on));
          b.classList.toggle("isdefect", on && b.dataset.v === "defect");
        }),
      );
  $("form")
    .querySelectorAll("#c-items .seg")
    .forEach((sg) =>
      sg.querySelectorAll("button").forEach(
        (b) =>
          (b.onclick = () => {
            checkVals[sg.dataset.k] = b.dataset.v;
            paint();
          }),
      ),
    );
  /* a different scaffold or van may have different questions ticked */
  const assetEl = $("c-asset");
  if (assetEl)
    assetEl.addEventListener("change", () => {
      if (!c)
        ckNaFor(kind, pickVal("c-asset")).forEach((k) => checkVals[k] || (checkVals[k] = "na"));
      KPH.formSync(kind, pickVal("c-asset"));
      $("c-items").innerHTML = ckItemsHtml(ckItemsFor(kind, pickVal("c-asset")));
      $("form")
        .querySelectorAll("#c-items .seg")
        .forEach((sg) =>
          sg.querySelectorAll("button").forEach(
            (b) =>
              (b.onclick = () => {
                checkVals[sg.dataset.k] = b.dataset.v;
                paint();
              }),
          ),
        );
      paint();
    });
  ckSig = sigPad($("c-sig"));
  $("c-sigclr").onclick = () => ckSig.clear();
  $("c-allok").onclick = () => {
    ckItemsFor(kind, pickVal("c-asset")).forEach(([k]) => {
      if (!checkVals[k]) checkVals[k] = "ok";
    });
    paint();
  };
  $("c-allna").onclick = () => {
    ckItemsFor(kind, pickVal("c-asset")).forEach(([k]) => {
      if (!checkVals[k]) checkVals[k] = "na";
    });
    paint();
  };
  $("c-safe")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () =>
          $("c-safe")
            .querySelectorAll("button")
            .forEach((x) => x.setAttribute("aria-pressed", String(x === b)))),
    );
  paint();
  if (K.hire) hicWire(c);
  armDelete(() => myDoc("checks", editing.id).delete());
}
async function saveCheck(kind) {
  const K = KINDS[kind];
  const list = ckItemsFor(kind, pickVal("c-asset"));
  const missing = list.filter(([k]) => !checkVals[k]);
  const data = {
    kind,
    date: $("c-date").value,
    asset: pickVal("c-asset"),
    reading: K.reading ? $("c-read").value : "",
    items: Object.fromEntries(list.filter(([k]) => checkVals[k]).map(([k]) => [k, checkVals[k]])),
    notes: $("c-notes").value.trim(),
    safe: $("c-safe").querySelector('[aria-pressed="true"]').dataset.v === "yes",
    updated: Date.now(),
    fixed: false,
  };
  if (K.hire) Object.assign(data, hicRead());
  if (kind === "vehicle")
    data.asset = data.asset.toUpperCase().startsWith(data.asset.slice(0, 1).toUpperCase())
      ? data.asset
      : data.asset;
  if (!data.date || !data.asset) {
    showErr("Add the date and which " + K.name.toLowerCase() + " it is.");
    return;
  }
  if (missing.length) {
    showErr("Mark every item OK, Defect or N/A (" + missing.length + " left).");
    return;
  }
  /* signed by the person doing it (James, Nov 2026) */
  data.sigName = $("c-signame").value.trim();
  if (!data.sigName) {
    showErr("Put the name of who did the check.");
    return;
  }
  if (!(ckSig && ckSig.drawn) && !(editing && editing.sig)) {
    showErr("Sign it with your finger to say you did the check.");
    return;
  }
  data.sig = ckSig && ckSig.drawn ? ckSig.data() : editing.sig;
  data.sigAt = ckSig && ckSig.drawn ? Date.now() : editing.sigAt || Date.now();
  if (defectsOf(data).length && !data.notes) {
    showErr(`Describe the defect so ${bossFirst()} knows what to fix.`);
    return;
  }
  const pics = [...($("c-photos").files || [])];
  const vid = K.hire ? hicVideo() : null;
  if (K.hire && !pics.length && !((editing && editing.photos) || []).length) {
    showErr("Take photos all round it – they show what state it was in.");
    return;
  }
  if (K.hire && data.preDamage === "yes" && !data.notes) {
    showErr("Say what damage was already on it, so the hire firm can't charge for it.");
    return;
  }
  if (vid && vid.size > VID_MAX) {
    showErr(
      `That video is too big (${(vid.size / 1048576).toFixed(0)} MB). Keep it to about 20 seconds.`,
    );
    return;
  }
  if (pics.length && !S.assets) {
    showErr(
      `You don't have permission to upload photos. Ask ${bossFirst()} to make you an Editor on this page.`,
    );
    return;
  }
  $("f-save").disabled = true;
  $("f-save").textContent = pics.length ? "Preparing photos…" : "Submitting…";
  try {
    const files = [];
    for (const f of pics) {
      const ex = readExif(await f.slice(0, 262144).arrayBuffer());
      const takenAt = exifDate(ex.date) || f.lastModified || Date.now();
      try {
        files.push({
          blob: await stampPhoto(f, {
            site: K.hire
              ? data.asset +
                " – hire check, " +
                (data.stage === "after" ? "after use" : "before use")
              : data.asset + " – " + K.name.toLowerCase() + " defect",
            takenAt,
            lat: ex.lat ?? null,
            lon: ex.lon ?? null,
            name: S.myProfile.name,
          }),
          name: "defect.jpg",
          field: "photos",
        });
      } catch (e) {
        showErr(
          'One photo couldn\'t be opened. Set your camera to save photos as JPG ("Most Compatible" on iPhone).',
        );
        $("f-save").disabled = false;
        $("f-save").textContent = "Submit check";
        return;
      }
    }
    data.photos = (editing && editing.photos) || [];
    if (K.hire) data.video = (editing && editing.video) || "";
    if (vid) files.push({ blob: vid, name: "hire-check." + vidExt(vid.type), field: "video" });
    const r = await submitJob({
      coll: "checks",
      docId: editing ? editing.id : newId(),
      data: Object.assign({ created: (editing && editing.created) || Date.now() }, data),
      files,
    });
    S.week = monday(parse(data.date));
    closeForm();
    toast(
      r === "queued"
        ? "Check kept on this phone. It will send when you have signal."
        : hasProblem(data)
          ? `Check submitted. ${bossFirst()} can see the defect.`
          : "Check submitted",
    );
    render();
  } catch (err) {
    showErr(uploadErr(err));
    $("f-save").disabled = false;
    $("f-save").textContent = "Submit check";
  }
}
