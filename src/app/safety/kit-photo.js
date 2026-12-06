/* ================= KIT PHOTO: a photo of each van, digger, trailer and machine, shown with its checks ================= */
import { $, esc, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { blobUrl, uploadErr, uploadFile } from "../files/files.js";
import { shrinkImage } from "./training.js";
export { KPH };
/* James, Dec 2026: "Van, digger, tool photo to go with report/survey". In Setup each van, digger, trailer, machine or
   scaffold on the lists has a 📷 Photo button: take or choose one photo of it. That photo then shows at the top of
   every check or inspection of it – on the form while it's filled in (so whoever does it knows they have the right
   one) and when the check is opened afterwards. Kept on the equipment record as photo (an asset id). */
const KPH = (() => {
  function find(kind, asset) {
    const a = String(asset || "")
      .trim()
      .toLowerCase();
    if (!a) return null;
    return (
      (S.equipment || []).find(
        (e) => e.kind === kind && (e.name || "").trim().toLowerCase() === a,
      ) || null
    );
  }
  function of(kind, asset) {
    const e = find(kind, asset);
    return (e && e.photo) || "";
  }
  /* the picture itself, for a form or a check */
  function pic(kind, asset) {
    const id = of(kind, asset);
    return id
      ? `<figure class="kph-pic"><img src="${blobUrl(id)}" alt="Photo of ${esc(asset)}"><figcaption>${esc(asset)}</figcaption></figure>`
      : "";
  }
  function formHtml(kind, asset) {
    return `<div id="c-kph">${pic(kind, asset)}</div>`;
  }
  function formSync(kind, asset) {
    const el = $("c-kph");
    if (el) el.innerHTML = pic(kind, asset);
  }
  /* the button on each one in Setup */
  function btn(x) {
    return `<button type="button" class="pillbtn kph-btn" data-id="${esc(x.id)}" aria-label="Photo of ${esc(x.name)}">${x.photo ? `<img class="kph-th" src="${blobUrl(x.photo)}" alt="">` : "📷"} Photo</button>`;
  }
  function wire(root) {
    (root || document)
      .querySelectorAll(".kph-btn")
      .forEach((b) => (b.onclick = () => open(b.dataset.id)));
  }
  async function put(id, photo) {
    await S.db.doc("equipment/" + id).update({ photo });
    const e = (S.equipment || []).find((x) => x.id === id);
    if (e) e.photo = photo;
  }
  function open(id) {
    const e = (S.equipment || []).find((x) => x.id === id);
    if (!e) return;
    const d = document.createElement("div");
    d.className = "dimask";
    const draw = () => {
      d.innerHTML = `<div class="dimbox kph-box" role="dialog" aria-label="Photo of ${esc(e.name)}">
        <h3>📷 ${esc(e.name)}</h3>
        <div class="who">This photo shows on every check and inspection of it, so whoever does it knows it's the right one.</div>
        ${e.photo ? `<img class="kph-big" src="${blobUrl(e.photo)}" alt="Photo of ${esc(e.name)}">` : '<div class="nothing">No photo yet.</div>'}
        <div class="actions"><label class="btn primary kph-up">📷 ${e.photo ? "Change the photo" : "Take or choose a photo"}<input type="file" accept="image/*" class="kph-file"></label>
        ${e.photo ? '<button type="button" class="linkdanger kph-del">Remove photo</button>' : ""}
        <button type="button" class="btn kph-x">Close</button></div></div>`;
      d.querySelector(".kph-x").onclick = () => d.remove();
      const del = d.querySelector(".kph-del");
      if (del)
        del.onclick = async () => {
          try {
            await put(e.id, "");
            e.photo = "";
            draw();
            render();
            toast("Photo removed");
          } catch (x) {
            toast("Couldn't save");
          }
        };
      const fi = d.querySelector(".kph-file");
      fi.onchange = async () => {
        const f = fi.files && fi.files[0];
        fi.value = "";
        if (!f) return;
        if (!S.assets) return toast(uploadErr({ code: "not_granted" }));
        toast("Saving the photo…");
        try {
          let b = f;
          try {
            b = await shrinkImage(f, 1600);
          } catch (x) {}
          const a = await uploadFile(b, e.name + ".jpg");
          await put(e.id, a.id);
          e.photo = a.id;
          draw();
          render();
          toast("Photo saved");
        } catch (x) {
          toast(uploadErr(x));
        }
      };
    };
    draw();
    d.onclick = (ev) => {
      if (ev.target === d) d.remove();
    };
    document.body.appendChild(d);
  }
  return { of, pic, formHtml, formSync, btn, wire };
})();
