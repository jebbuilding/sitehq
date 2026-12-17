/* ================= DELIVERY NOTES: trades send a photo of a materials delivery note, always against a job; it goes on that job's page, not with the receipts ================= */
import { bossFirst } from "../core/company-names.js";
import { lastOf, pickField, pickVal } from "../core/fields.js";
import { $, esc, iso, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, ownerMode, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { isImg, uploadErr } from "../files/files.js";
import { openFile } from "../files/in-app-files.js";
import { newId, submitJob } from "../files/outbox.js";
import { allTeam, nameOf } from "../owner/owner.js";
import { shrinkImage } from "../safety/training.js";
import { siteLabel } from "../sites/job-details.js";
import { same } from "../sites/project-pages.js";
export { DNT };
/* James, Dec 2026: "where they upload receipts allow them to upload a material/delivery note that stores it somewhere
   else but they have to state the job it was to." Next to + Add a receipt, trades get 📦 Add a delivery note: the photo
   and the job are needed, the date, who it came from and a note (anything short or damaged) are optional. Saved
   kept on the phone until there is signal, as sheets/{uid}/invoices/dn-* with kind "delnote" { site, date, supplier, notes, fileId, fileName,
   contentType, checked, created }: it never counts as a receipt or an invoice. James sees them on the site's page
   (📦 Delivery notes), with ✔ Checked for when he's matched it to the merchant's bill. */
const DNT = (() => {
  const notesOf = (list) => (list || []).filter((v) => v.kind === "delnote");
  const row = (r, owner, who) =>
    `<div class="entry dnt-row" data-r="${esc(r.id)}" data-w="${esc(who || "")}"><div class="main">
      <div class="job"><span class="tag">📦 Delivery note</span>${r.checked ? '<span class="tag ok">Checked</span>' : ""}${esc(r.supplier || "Delivery")}${owner ? ` <span class="who">· ${esc(nameOf(who))}</span>` : ""}</div>
      <div class="sub">${shortDay(r.date)}${r.site ? " · " + esc(siteLabel(r.site)) : ""}</div>
      ${r.notes ? `<div class="sub">${esc(r.notes)}</div>` : ""}
      <div class="filerow">${r.fileId ? `<button type="button" class="pillbtn dnt-open">Open delivery note</button>` : '<span class="who">Photo still sending</span>'}
        ${owner ? `<label class="inl"><input type="checkbox" class="dnt-chk" ${r.checked ? "checked" : ""}>Checked</label>` : !r.checked ? `<button type="button" class="linkdanger dnt-del">Delete</button>` : ""}</div></div></div>`;
  /* the trade's own list, under their receipts */
  function tradeHtml() {
    const L = notesOf(S.mine.invoices).sort(
      (a, b) => (b.date || "").localeCompare(a.date || "") || (b.created || 0) - (a.created || 0),
    );
    return `<div class="dayh dnt-h"><span>📦 Delivery notes you've sent</span><span class="sum">${L.length}</span></div>${
      L.length
        ? `<div class="day">${L.slice(0, 30)
            .map((r) => row(r, false))
            .join("")}</div>`
        : '<div class="who dnt-none">None yet. When materials are delivered, take a photo of the delivery note and add it here, with the job it was for.</div>'
    }`;
  }
  /* James: every delivery note for one site, newest first */
  function siteList(site) {
    return allTeam("invoices")
      .filter((v) => v.kind === "delnote" && same(v.site, site))
      .sort(
        (a, b) => (b.date || "").localeCompare(a.date || "") || (b.created || 0) - (a.created || 0),
      );
  }
  function siteHtml(site) {
    const L = siteList(site);
    return `<div class="day"><div class="dayh"><span>📦 Delivery notes for this job</span><span class="sum">${L.length}</span></div>${
      L.length
        ? L.map((r) => row(r, true, r.who)).join("")
        : '<div class="nothing">No delivery notes yet. Trades add them from Receipts › 📦 Add a delivery note.</div>'
    }</div>`;
  }
  function wire(root) {
    if (!root) return;
    const owner = ownerMode();
    const pool = owner
      ? allTeam("invoices")
      : (S.mine.invoices || []).map((x) => Object.assign({ who: S.me }, x));
    root.querySelectorAll(".dnt-row").forEach((el) => {
      const r = pool.find((x) => x.id === el.dataset.r && (!owner || x.who === el.dataset.w));
      if (!r) return;
      const path = "sheets/" + (owner ? r.who : S.me) + "/invoices/" + r.id;
      const o = el.querySelector(".dnt-open");
      if (o) o.onclick = () => openFile(r.fileId, r.fileName || "delivery note", r.contentType);
      const c = el.querySelector(".dnt-chk");
      if (c)
        c.onchange = async () => {
          try {
            await S.db.doc(path).update({ checked: c.checked });
          } catch (e) {
            c.checked = !c.checked;
            toast("Couldn't save");
          }
        };
      const d = el.querySelector(".dnt-del");
      if (d) {
        let armed = false;
        d.onclick = async () => {
          if (!armed) {
            armed = true;
            d.textContent = "Tap again to delete";
            return;
          }
          try {
            await S.db.doc(path).delete();
            toast("Deleted");
          } catch (e) {
            toast("Couldn't delete");
          }
        };
      }
    });
  }
  /* the trade's form: photo and job needed */
  function form() {
    openSheet(
      `<h3 id="sheettitle">📦 Add a delivery note</h3>
      <div class="who">For materials delivered to a job. It goes on that job for ${esc(bossFirst())}, not with your receipts.</div>
      <label for="dnt-file">Photo of the delivery note<input id="dnt-file" type="file" accept="image/*,application/pdf"></label>
      ${pickField(
        "dnt-site",
        "Which job was it delivered to?",
        siteNames(),
        lastOf(S.mine.entries, () => true, "job"),
        "e.g. 12 High Street",
        true,
      )}
      <div class="grid2"><label for="dnt-date">Date delivered<input id="dnt-date" type="date" required value="${iso(new Date())}"></label>
      <label for="dnt-sup">Who from (optional)<input id="dnt-sup" maxlength="80" list="dnt-sups" placeholder="e.g. Travis Perkins"><datalist id="dnt-sups">${["Travis Perkins", "Jewson", "Selco", "Screwfix", "Toolstation", "Wickes", "MKM", "Buildbase"].map((x) => `<option value="${x}">`).join("")}</datalist></label></div>
      <label for="dnt-notes">Anything short or damaged? (optional)<textarea id="dnt-notes" maxlength="300" placeholder="e.g. 2 bags of cement short"></textarea></label>
      ${formFoot(false, "Save delivery note")}`,
      async () => {
        const f = $("dnt-file").files[0];
        const site = pickVal("dnt-site");
        if (!f) return showErr("Add a photo of the delivery note.");
        if (!site) return showErr("Say which job it was delivered to.");
        if (!$("dnt-date").value) return showErr("Add the date it was delivered.");
        if (!S.assets)
          return showErr(
            `You don't have permission to upload. Ask ${bossFirst()} to make you an Editor on this page.`,
          );
        const data = {
          kind: "delnote",
          site,
          date: $("dnt-date").value,
          supplier: $("dnt-sup").value.trim(),
          notes: $("dnt-notes").value.trim(),
          fileName: f.name,
          contentType: isImg(f.type) ? "image/jpeg" : f.type,
          checked: false,
          sentAt: Date.now(),
          created: Date.now(),
        };
        $("f-save").disabled = true;
        try {
          const r = await submitJob({
            coll: "invoices",
            docId: "dn-" + newId(),
            data,
            files: [
              {
                blob: isImg(f.type) ? await shrinkImage(f) : f,
                name: f.name,
                field: "fileId",
                meta: true,
              },
            ],
            label: "Delivery note",
          });
          closeForm();
          toast(
            r === "queued"
              ? "Delivery note kept on this phone. It will send when you have signal."
              : "Delivery note saved on " + siteLabel(site),
          );
          render();
        } catch (e) {
          showErr(uploadErr(e));
          $("f-save").disabled = false;
        }
      },
      "dnt-file",
    );
  }
  return { tradeHtml, siteHtml, siteList, wire, form };
})();
