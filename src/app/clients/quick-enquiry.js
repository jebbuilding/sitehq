/* ===== quick enquiry: a few details + the visit time, into the planner, with a reminder an hour before ===== */
import { openClientChat } from "../chat/chat.js";
import { CJOBS } from "./address-book-jobs.js";
import {
  clContactsHtml,
  clInvHtml,
  clMainHtml,
  clientSites,
  histHtml,
  wireHist,
} from "./address-book.js";
import { apHtml, apRead, apWire } from "./address-parts.js";
import { BAF } from "./before-after.js";
import { CBK } from "./callbacks.js";
import { CARD } from "./card-send.js";
import { cmyHtml, cmyWire } from "./client-money.js";
import { CL_STAGES, clStage, openClientForm, saveClient } from "./clients.js";
import { clDocsHtml, wireClDocs } from "./documents.js";
import { EHS } from "./enquiry-house.js";
import { clGdprHtml, wireClGdpr } from "./gdpr-consent.js";
import { HOV } from "./handover.js";
import { JBN } from "./job-notes.js";
import { jtHtml, jtRead, jtWire } from "./job-top.js";
import { KEY } from "./keys-log.js";
import { mjEdit } from "./more-jobs.js";
import { NBR } from "./neighbours.js";
import { ptCl, ptClientBlock, wirePtClientBlock } from "./portal.js";
import { PVQ } from "./pre-visit-ask.js";
import { PROP } from "./property-info.js";
import { clientPdf } from "./record-pdf.js";
import { RFL } from "./referrals.js";
import { REVIEWS } from "./reviews.js";
import { RMS } from "./room-survey.js";
import { SCHK } from "./site-check.js";
import { clMediaHtml, wireClMedia } from "./sketches.js";
import {
  clAddPlan,
  clAddr,
  clAddrLines,
  clPlanListHtml,
  clStepsHtml,
  wireClSteps,
} from "./stages-planner.js";
import { TRP } from "./test-report.js";
import { vdWire } from "./visit-diary.js";
import { webEnqFiled } from "./web-enquiries.js";
import { WKU } from "./weekly-update.js";
import { $, addDays, esc, gbp, iso, shortDay, stamp, toast } from "../core/helpers.js";
import { quietNow } from "../core/quiet-hours.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { RAW, S, ownerMode, siteNames } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { blobUrl, saveAsset, uploadErr, uploadFile } from "../files/files.js";
import { openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { deleteClientFlow } from "../owner/delete-client-site.js";
import { BIN_DAYS, binDelete } from "../owner/deleted-items.js";
import { openPlanEditor } from "../planner/board.js";
import { toHM } from "../planner/diary.js";
import { prmStart } from "../planner/plan-remind.js";
import { openPlanDetail } from "../planner/views.js";
import { SAMPLES } from "../purchasing/samples.js";
import { shrinkImage } from "../safety/training.js";
import { cshForClient } from "../sales/costing-sheet.js";
import { jfOpenClient } from "../sales/job-file.js";
import { jprOpen } from "../sales/job-pricing.js";
import { JRV } from "../sales/job-review.js";
import { qcsForClient } from "../sales/quick-costing.js";
import { sbsOpen } from "../sales/side-by-side.js";
import { goSite } from "../sites/go-site.js";
import { editSiteJob, siteLabel, syncSiteJobs } from "../sites/job-details.js";
import { dropPin, miniMap } from "../sites/maps-pins.js";
import { same } from "../sites/project-pages.js";
import { DWS } from "../survey/door-window-survey.js";
import { GLO } from "../survey/glass-order.js";
export {
  VISIT_REMIND_MIN,
  cfVisitBook,
  cfVisitRead,
  initQuickEnquiry,
  quickEnquiry,
  viewClient,
  viewClientAs,
  visitToPhone,
};
const VISIT_REMIND_MIN = 60;
function icsFor(o) {
  const p = (n) => String(n).padStart(2, "0");
  const dt = (d, t) => {
    const [y, mo, da] = d.split("-");
    const [h, mi] = (t || "10:00").split(":");
    return `${y}${mo}${da}T${p(h)}${p(mi)}00`;
  };
  const escI = (t) =>
    String(t || "")
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/([,;])/g, "\\$1");
  const now = new Date(),
    stampU =
      now.getUTCFullYear() +
      p(now.getUTCMonth() + 1) +
      p(now.getUTCDate()) +
      "T" +
      p(now.getUTCHours()) +
      p(now.getUTCMinutes()) +
      "00Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SiteHQ//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + (o.uid || newId()) + "@sitehq",
    "DTSTAMP:" + stampU,
    "DTSTART:" + dt(o.date, o.time),
    "DTEND:" + dt(o.date, o.end || o.time),
    "SUMMARY:" + escI(o.title),
    o.location ? "LOCATION:" + escI(o.location) : "",
    "DESCRIPTION:" + escI(o.notes || ""),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + escI(o.title),
    "TRIGGER:-PT" + (o.remind || VISIT_REMIND_MIN) + "M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}
async function visitToPhone(o) {
  const fn =
    (o.fname || "Visit - " + (o.who || "client")).replace(/[^\w\s&-]/g, "").trim() + ".ics";
  const blob = new Blob([icsFor(o)], { type: "text/calendar" });
  if (S.dl) {
    try {
      await S.dl.save({ filename: fn, data: blob });
      toast("Open the downloaded file to add it to your phone's calendar");
    } catch (e) {
      if (!(e && e.code === "declined")) toast("Couldn't save the calendar file");
    }
  } else {
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = fn;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
}
/* pre: filled in already (an enquiry from the website: pre.web is it, filed in the job file once saved) */
function quickEnquiry(pre = {}) {
  const tm = iso(addDays(new Date(), 1));
  openSheet(
    `<h3 id="sheettitle">⚡ Quick enquiry</h3><div class="who">Just the basics and when you're going to see them. It goes in your planner with a reminder ${VISIT_REMIND_MIN / 60} hour before. Fill in the full client form when you're there.</div>
    ${pre.web ? `<div class="notice">🌐 From your website – check it, then book the visit.</div>` : ""}
    ${jtHtml("qe", { jobName: pre.jobName || "", work: pre.work || "", clientType: pre.clientType || "" })}
    <label for="qe-name">Name<input id="qe-name" required maxlength="80" autocomplete="off" placeholder="e.g. Mrs Sarah Jones" value="${esc(pre.name || "")}"></label>
    <div class="grid2"><label for="qe-phone">Phone<input id="qe-phone" type="tel" maxlength="40" placeholder="07…" value="${esc(pre.phone || "")}"></label><label for="qe-pc">Postcode<input id="qe-pc" maxlength="10" autocapitalize="characters" value="${esc(((pre.address || "").match(/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/i) || [""])[0].toUpperCase())}"></label></div>
    ${pre.email ? `<label for="qe-email">Email<input id="qe-email" type="email" maxlength="120" value="${esc(pre.email)}"></label>` : ""}
    ${apHtml("qe", { address: pre.address || "" })}
    <label for="qe-what">What it's about (the short description that goes with the job)<textarea id="qe-what" maxlength="600" style="min-height:64px" placeholder="e.g. Wants a quote for a garden room, saw the van">${esc(pre.what || "")}</textarea></label>
    <div class="grid2"><label for="qe-d">Visit date<input id="qe-d" type="date" value="${tm}" required></label><label for="qe-t">Time<input id="qe-t" type="time" value="10:00" required></label></div>
    <label for="qe-len">How long<select id="qe-len"><option value="30">30 minutes</option><option value="60" selected>1 hour</option><option value="90">1½ hours</option><option value="120">2 hours</option></select></label>
    <div class="vd-box" id="qe-diary" aria-live="polite"></div>
    <label class="tick"><input type="checkbox" id="qe-ics" checked> <span>Also add it to my phone's calendar (reminds me ${VISIT_REMIND_MIN / 60} hour before, even when SiteHQ is closed)</span></label>
    ${formFoot(false, "Save and book the visit")}`,
    async () => {
      const v = (id) => ($(id).value || "").trim();
      const name = v("qe-name");
      if (!name) {
        showErr("Add their name.");
        return;
      }
      const d = v("qe-d"),
        t = v("qe-t");
      if (!d || !t) {
        showErr("Pick the visit date and time.");
        return;
      }
      $("f-save").disabled = true;
      try {
        const [h, m] = t.split(":").map(Number);
        const len = +v("qe-len") || 60;
        const end = toHM(Math.min(23 * 60 + 59, h * 60 + m + len));
        const c0 = {
          id: "cl-" + newId(),
          name,
          phone: v("qe-phone"),
          address: v("qe-addr"),
          addr: apRead("qe"),
          postcode: v("qe-pc").toUpperCase(),
          desc: v("qe-what"),
          jobName: jtRead("qe").jobName,
          work: jtRead("qe").work,
          clientType: jtRead("qe").clientType,
          stage: "enquiry",
          source: pre.source || "",
          email: $("qe-email") ? v("qe-email") : "",
          quick: true,
          follow: d,
          visit: { date: d, time: t, end },
          notes: [
            {
              text: `${pre.web ? "🌐 Enquiry from the website. " : "⚡ Quick enquiry. "}Visit booked ${shortDay(d)} ${t}.`,
              at: Date.now(),
              auto: true,
            },
          ],
          created: Date.now(),
        };
        const rec = await saveClient(c0);
        if (pre.web) await webEnqFiled(pre.web, rec);
        const work = v("qe-what").split("\n")[0].slice(0, 60);
        await clAddPlan(rec, {
          title: "Visit: " + name + (work ? " (" + work + ")" : ""),
          type: "meeting",
          from: d,
          time: t,
          endTime: end,
          remind: VISIT_REMIND_MIN,
          notes: [clAddr(rec), rec.phone, v("qe-what")].filter(Boolean).join("\n"),
        });
        const ics = $("qe-ics").checked;
        closeForm();
        toast("Saved. Visit booked " + shortDay(d) + " " + t);
        if ("Notification" in window && Notification.permission === "default") {
          try {
            Notification.requestPermission();
          } catch (e) {}
        }
        if (ics)
          visitToPhone({
            uid: rec.id,
            date: d,
            time: t,
            end,
            title: "Visit: " + name,
            location: clAddr(rec),
            notes: [rec.phone && "Tel " + rec.phone, v("qe-what")].filter(Boolean).join("\n"),
            who: name,
          });
        viewClient(rec);
        render();
      } catch (e) {
        showErr("Couldn't save. Check your connection.");
        $("f-save").disabled = false;
      }
    },
    "qe-name",
  );
  vdWire($("qe-diary"), "qe-d", "qe-t", "qe-len");
  apWire("qe");
  jtWire("qe");
}
/* while the app is open, pop up a reminder an hour before any planner entry that asks for one */
/* (any entry with a reminder: James gets all of them, a trade the ones they're named on – planner/plan-remind.js) */
function visitWatch() {
  if (S.client || !S.me || quietNow()) return;
  const own = ownerMode();
  const now = Date.now();
  const all = (own ? RAW.planPrivate || [] : [])
    .concat(RAW.plan || [])
    .filter((p) => p.remind && p.from && (own || (p.people || []).includes(S.me)));
  for (const p of all) {
    const st = prmStart(p);
    if (isNaN(st)) continue;
    const at = st - p.remind * 60000;
    if (now < at || now > st + 15 * 60000) continue;
    const key = "jeb.visitrem." + p.id + "." + p.from + (p.time || "") + "." + p.remind;
    let seen = false;
    try {
      seen = !!localStorage.getItem(key);
    } catch (e) {}
    if (seen || (window.__visShown || {})[key]) continue;
    (window.__visShown = window.__visShown || {})[key] = 1;
    try {
      localStorage.setItem(key, "1");
    } catch (e) {}
    const c = own ? (S.clients || []).find((x) => x.id === p.clientId) : null;
    const mins = Math.max(0, Math.round((st - now) / 60000));
    const when = !mins
      ? "Now"
      : mins >= 720
        ? "Tomorrow"
        : mins >= 90
          ? "In about " + Math.round(mins / 60) + " hours"
          : mins >= 50
            ? "In about an hour"
            : "In " + mins + " minutes";
    const addr = c ? clAddr(c) : p.site || "";
    try {
      if ("Notification" in window && Notification.permission === "granted")
        new Notification("SiteHQ: " + p.title, {
          body: `${when}${p.time ? " at " + p.time : ""}${addr ? " · " + addr : ""}`,
        });
    } catch (e) {}
    const d = document.createElement("div");
    d.className = "dimask";
    d.style.zIndex = "130";
    d.innerHTML = `<div class="dimbox" role="alertdialog" aria-label="Reminder"><b>⏰ ${esc(p.title)}</b><div style="margin:6px 0">${esc(when)}${p.time ? `, at <b>${esc(p.time)}</b>` : mins >= 720 ? " (" + esc(shortDay(p.from)) + ")" : ""}</div>${addr ? `<div class="who">${esc(addr)}${c && c.phone ? " · " + esc(c.phone) : ""}</div>` : ""}
      <div class="dimbtns" style="flex-wrap:wrap">${addr ? `<button type="button" class="btn maplink" data-addr="${esc(addr)}" data-label="${esc(c ? c.name : p.title)}" ${c ? `data-client="${esc(c.id)}"` : ""}>📍 Directions</button>` : ""}${c && c.phone ? `<a class="btn" href="tel:${esc(String(c.phone).replace(/s+/g, ""))}" style="text-decoration:none;color:var(--ink)">📞 Call</a>` : ""}${c ? `<button type="button" class="btn vr-open">Open client</button>` : `<button type="button" class="btn vr-see">Open it</button>`}<button type="button" class="btn primary vr-x">OK</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector(".vr-x").onclick = () => d.remove();
    const o = d.querySelector(".vr-open");
    if (o)
      o.onclick = () => {
        d.remove();
        viewClient(c);
      };
    const o2 = d.querySelector(".vr-see");
    if (o2)
      o2.onclick = () => {
        d.remove();
        openPlanDetail(p);
      };
    break;
  }
}
/* the client's own details at the top of their page, apart from the job: name, phone, email (written out, tap to
   email) and the address on separate lines (James, Nov 2026) */
function clDetailsBox(c) {
  const tel = String(c.phone || "").replace(/\s+/g, "");
  const lines = clAddrLines(c);
  return `<div class="card cldet"><div class="flabel" style="margin:0 0 6px">👤 Client details</div>
    ${c.business ? `<div class="cldet-row"><span class="who">Business</span><b>🏢 ${esc(c.business)}</b></div>` : ""}
    <div class="cldet-row"><span class="who">Name</span><b>${esc(c.name || "")}</b></div>
    ${c.contactRole ? `<div class="cldet-row"><span class="who">Position</span><span>${esc(c.contactRole)}</span></div>` : ""}
    <div class="cldet-row"><span class="who">Phone</span>${tel ? `<a href="tel:${esc(tel)}">📞 ${esc(c.phone)}</a>` : '<span class="who">Not added</span>'}</div>
    <div class="cldet-row"><span class="who">Email</span>${c.email ? `<a href="mailto:${esc(c.email)}" class="cldet-mail">✉ ${esc(c.email)}</a>` : '<span class="who">Not added</span>'}</div>
    <div class="cldet-row"><span class="who">Address</span>${lines.length ? `<span class="cldet-addr">${lines.map(esc).join("<br>")}</span>` : '<span class="who">Not added</span>'}</div></div>`;
}
/* James (Nov 2026): the Address book and Job to see brought up the same page. Opened from the 📒 Address book it shows
   the person – their details, address, keys, invoice address and the work done for them; opened from a job list (Job to
   see, Job to cost…) it shows the job – what they want, the stage, visit, photos, documents, estimate – with their
   name, phone and address at the top. Their jobs (with ＋ Another job) and what they owe show on both. Each has a
   button to the other; opened from anywhere else it shows everything.
   Parts are hidden, not left out, so every button on the page still works. */
let cvMode = { id: "", m: "" };
function viewClientAs(c, m) {
  cvMode = { id: (c && c.id) || "", m: m || "" };
  viewClient(c);
}
function viewClient(c) {
  const vm = cvMode.id && c && cvMode.id === c.id ? cvMode.m : "";
  const J = vm === "person" ? " hidden" : "",
    P = vm === "job" ? " hidden" : "";
  const newEnq = ["contact", "done", "lost"].includes(c.stage);
  const tel = (c.phone || "").replace(/\s+/g, "");
  const addr = [c.address, c.postcode].filter(Boolean).join(", ");
  const rows = [
    ["Work", c.work],
    ["Budget", c.budget],
    ["Timescale", c.timescale],
    ["Found you through", c.source],
    ["Planning / drawings", c.planning],
    ["Quote", c.quote ? gbp(+c.quote) : ""],
    ["Follow up", c.follow ? shortDay(c.follow) : ""],
    ["Site in the app", c.site],
    ["Added", c.created ? stamp(c.created) : ""],
    /* who owns it, the house, who is in it (clients/enquiry-house.js) */
    ...EHS.rows(c),
  ].filter((r) => r[1]);
  setTimeout(() => {
    document.querySelectorAll(".cv-sj").forEach(
      (x) =>
        (x.onclick = () => {
          closeViewer();
          editSiteJob(x.dataset.s);
        }),
    );
  }, 0);
  setTimeout(() => {
    document.querySelectorAll(".cv-fhin").forEach(
      (inp) =>
        (inp.onchange = async (e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = "";
          if (!f) return;
          if (!S.assets) {
            toast(uploadErr({ code: "not_granted" }));
            return;
          }
          let b = null;
          try {
            b = await shrinkImage(f, 1600);
          } catch (x) {
            if (/^image\/(jpe?g|png|webp)$/.test(f.type || "")) b = f;
          }
          if (!b) {
            toast(
              "That photo couldn't be opened. On iPhone set Camera › Formats to Most Compatible.",
            );
            return;
          }
          toast("Saving the photo…");
          try {
            const a = await uploadFile(b, "front.jpg");
            const rec = await saveClient(Object.assign({}, c, { frontPhoto: a.id }));
            toast("Front photo saved");
            syncSiteJobs();
            viewClient(rec);
          } catch (x) {
            toast(uploadErr(x));
          }
        }),
    );
  }, 0);
  setTimeout(() => {
    document.querySelectorAll(".cv-show").forEach(
      (b) =>
        (b.onclick = () => {
          const el = b.previousElementSibling;
          const on = b.textContent === "Show";
          el.textContent = on ? el.dataset.c : "••••";
          b.textContent = on ? "Hide" : "Show";
        }),
    );
  }, 0);
  setTimeout(() => wireClGdpr(c), 0);
  setTimeout(() => wireClDocs(c), 0);
  setTimeout(() => {
    document.querySelectorAll(".cv-rpo").forEach(
      (b) =>
        (b.onclick = () => {
          const r = (c.recordPdfs || [])[+b.dataset.i];
          if (r) openFile(r.assetId, r.name, "application/pdf");
        }),
    );
    document.querySelectorAll(".cv-rpd").forEach(
      (b) =>
        (b.onclick = () => {
          const r = (c.recordPdfs || [])[+b.dataset.i];
          if (r) saveAsset(r.assetId, r.name);
        }),
    );
    document.querySelectorAll(".cv-rpx").forEach(
      (b) =>
        (b.onclick = async () => {
          if (b.dataset.armed !== "1") {
            b.dataset.armed = "1";
            b.textContent = "Sure?";
            b.style.width = "auto";
            b.style.padding = "0 8px";
            toast("Tap again to delete this PDF");
            return;
          }
          const r = (c.recordPdfs || [])[+b.dataset.i];
          if (!r) return;
          try {
            if (
              await binDelete({
                assets: [r.assetId],
                title: r.name,
                sub: "Client PDFs · " + c.name,
                type: "application/pdf",
              })
            )
              toast("PDF deleted · in Setup › Deleted items for " + BIN_DAYS + " days");
            viewClient(ptCl(c));
          } catch (e) {
            toast("Couldn't delete");
          }
        }),
    );
  }, 0);
  setTimeout(() => {
    const b = $("cv-fh");
    if (b)
      b.onclick = () =>
        openFile(c.frontPhoto, "Front of " + (c.name || "property") + ".jpg", "image/jpeg");
  }, 0);
  openViewer(`<span class="tag">${esc(clStage(c.stage))}</span><h3 style="font-family:var(--f-display);font-size:24px;margin:6px 0 8px;color:var(--accent);text-transform:uppercase">${esc(c.name)}</h3>
    <div class="actions cv-topedit"><button class="btn" id="cv-edit2" type="button"${vm === "job" ? " hidden" : ""}>✎ Edit client details</button><button class="btn" id="cv-enq2" type="button"${vm === "person" && !newEnq ? " hidden" : ""}>${newEnq ? "📝 New enquiry" : "✎ Edit enquiry"}</button>${vm === "job" ? `<button class="btn" id="cv-toper" type="button">👤 Client details &amp; past work</button>` : ""}${vm === "person" && !newEnq ? `<button class="btn primary" id="cv-tojob" type="button">🔨 Open their current job</button>` : ""}${vm !== "person" && ["visit", "quote", "won", "onsite", "done"].includes(c.stage) ? `<button class="btn primary" id="cv-jpdf" type="button">📄 Job PDF</button>` : ""}</div>
    ${!c.frontPhoto ? `<div class="fhaddrow"><span class="who">🏠 Photo of the front of the house</span><label class="btn primary fhpickbtn">📷 Take photo<input type="file" class="cv-fhin" accept="image/*" capture="environment"></label><label class="btn fhpickbtn">🖼 Choose<input type="file" class="cv-fhin" id="cv-fhadd" accept="image/*"></label></div>` : ""}
    ${c.frontPhoto ? `<button type="button" class="fhhero" id="cv-fh"><img src="${blobUrl(c.frontPhoto)}" alt="Front of the property">${addr ? `<span>📍 ${esc(addr)}</span>` : ""}</button>` : ""}
    <div class="actions cv-acts">${tel ? `<a class="btn primary" href="tel:${esc(tel)}" style="text-decoration:none">📞 Call</a><a class="btn" href="sms:${esc(tel)}" style="text-decoration:none;color:var(--ink)">💬 Text</a>` : ""}${c.email ? `<a class="btn" href="mailto:${esc(c.email)}" style="text-decoration:none;color:var(--ink)">✉ Email</a>` : ""}${addr || c.lat != null ? `<button class="btn maplink" type="button" data-addr="${esc(addr)}" data-label="${esc(c.name)}" data-client="${esc(c.id)}">📍 Map</button>` : ""}<button class="btn" id="cv-msg" type="button">💬 Message in app</button></div>
    <div class="cvp-j"${J}><div class="actions">${c.site ? `<button class="btn primary" id="cv-gosite" type="button">🏗️ Open the site</button>` : `<button class="btn primary" id="cv-site" type="button">🏗️ Make it a site</button><span class="who">Moves them to Active site</span>`}</div></div>
    ${clDetailsBox(c)}
    <div class="cvp-j"${J}>
    ${c.visit && c.visit.date >= iso(new Date()) ? `<div class="notice" style="margin-top:10px">📅 Visit booked <b>${esc(shortDay(c.visit.date))} ${esc(c.visit.time || "")}</b> · reminder ${VISIT_REMIND_MIN / 60} hour before <button type="button" class="linkbtn" id="cv-ics">📲 Add to phone calendar</button> <button type="button" class="linkbtn" id="cv-vchg">✎ Change</button></div>` : c.stage === "enquiry" ? `<div class="actions" style="margin-top:10px"><button type="button" class="btn primary" id="cv-vbook">📅 Book the visit to see the job</button></div>` : ""}
    ${c.quick ? `<div class="notice warn" style="margin-top:10px">⚡ Quick enquiry: only the basics so far. <button type="button" class="btn primary" id="cv-full" style="margin-left:6px">Fill in the full form</button></div>` : ""}
    ${clStepsHtml(c)}
    <div class="flabel" style="margin-top:12px">🔨 This job</div>
    <label for="cv-stage" style="max-width:320px">Stage<select id="cv-stage">${CL_STAGES.map(([k, l]) => `<option value="${k}" ${k === c.stage ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <div class="details" style="margin-top:10px">${rows.map(([l, v]) => `<div class="drow"><span>${esc(l)}</span><span>${esc(v)}</span></div>`).join("")}</div>
    </div><div class="cvp-p"${P}>${clMainHtml(c)}${clContactsHtml(c)}${
      c.keyLoc || c.keyCode || c.alarmLoc || c.alarmCode
        ? `<div class="card" style="margin-top:10px;padding:10px 12px"><b>🔑 Keys &amp; alarm</b> <span class="who">only you see this</span><div class="details" style="margin-top:6px">${[
            ["House key", c.keyLoc, c.keyCode, "Key safe code"],
            ["Alarm", c.alarmLoc, c.alarmCode, "Alarm code"],
          ]
            .filter((r) => r[1] || r[2])
            .map(
              ([l, loc, code, cl]) =>
                `<div class="drow"><span>${l}</span><span>${esc(loc || "")}${code ? `${loc ? "<br>" : ""}${cl}: <b class="cv-code" data-c="${esc(code)}" style="font-family:var(--f-mono)">••••</b> <button type="button" class="linkbtn cv-show">Show</button>` : ""}</span></div>`,
            )
            .join("")}</div></div>`
        : ""
    }${PROP.viewHtml(c)}${clInvHtml(c)}
    ${clGdprHtml(c)}</div>
    <div class="cvp-j"${J}>${
      clientSites(c).length
        ? `<div class="actions" style="margin-top:8px">${clientSites(c)
            .map(
              (n) =>
                `<button type="button" class="btn sjbig cv-sj" data-s="${esc(n)}">👁 ${esc(siteLabel(n))}: job details &amp; who sees what ›</button>`,
            )
            .join("")}</div>`
        : `<div class="who" style="margin-top:8px">When this job is accepted it becomes a site, and you choose who sees each part of the details.</div>`
    }</div>
    ${c.lat != null ? `<div class="mmwrap">${miniMap(c.lat, c.lon, { addr, label: c.name, cid: c.id })}</div>` : ""}
    <div class="clpin">${c.lat != null ? `📍 <b>Pin saved</b> <span class="who">${(+c.lat).toFixed(5)}, ${(+c.lon).toFixed(5)}${(c.pins || []).length > 1 ? " · " + c.pins.length + " pins" : ""}</span> <button type="button" class="linkbtn maplink" data-addr="${esc(addr)}" data-label="${esc(c.name)}" data-client="${esc(c.id)}">Open / send</button>` : `<span class="who">No pin on the property yet.</span>`} <button type="button" class="pillbtn" id="cv-pin">📍 ${c.lat != null ? "Add another pin" : "Drop a pin"}</button></div>
    <div class="cvp-both"><div class="flabel" style="margin-top:12px">🔨 Jobs${CJOBS.jobsOf(c).length ? " (" + CJOBS.jobsOf(c).length + ")" : ""}</div>${CJOBS.rowJobs(c).replace('<div class="abjobs">', '<div class="abjobs cvjobs">')}<div class="actions"><button type="button" class="btn" id="cv-more">＋ Another job</button><button type="button" class="btn" id="cv-morefull">📝 Another job – full details</button></div>
    ${cmyHtml(c)}
    ${c.stage === "contact" ? `<div class="notice" style="margin-top:12px">📒 In your address book – no job on at the moment. Tap <b>📝 New enquiry</b> when they ask for something.</div>` : ""}</div>
    <div class="cvp-j"${J}>${c.desc ? `<div class="flabel" style="margin-top:12px">What they want</div><div class="talkbody pnotes">${esc(c.desc)}</div>` : ""}</div>
    <div class="cvp-p"${P}>${
      (c.pastJobs || []).length
        ? `<details class="pmdet" style="margin-top:10px"><summary>Earlier enquiries / jobs (${c.pastJobs.length})</summary>${c.pastJobs
            .slice()
            .reverse()
            .map(
              (j) =>
                `<div class="dwsrow"><span><b>${esc(j.work || "Job")}</b>${j.quote ? " · " + gbp(+j.quote) : ""}<br><span class="who">${esc(clStage(j.stage))} · ${esc(shortDay(iso(new Date(j.at))))}${j.desc ? " · " + esc(j.desc.slice(0, 120)) : ""}</span></span></div>`,
            )
            .join("")}</details>`
        : ""
    }</div>
        <div class="cvp-j"${J}>${clPlanListHtml(c)}</div>
        <div class="cvp-p"${P}>${histHtml(c)}</div>
    <div class="cvp-j"${J}>${ptClientBlock(c)}
${clMediaHtml(c)}
    ${DWS.clientHtml(c)}${GLO.clientHtml(c)}${CBK.clientHtml(c)}${RFL.clientHtml(c)}${KEY.clientHtml(c)}${SAMPLES.clientHtml(c)}${REVIEWS.clientHtml(c)}</div>
    <div class="flabel" style="margin-top:12px">Notes and calls</div>
    <div style="display:flex;gap:8px"><textarea id="cv-note" maxlength="1000" placeholder="e.g. Visited, measured up. Sending quote Friday." style="flex:1;min-height:48px"></textarea><button type="button" class="btn primary" id="cv-addnote">Add</button></div>
    <div class="clnotes">${
      (c.notes || [])
        .slice()
        .reverse()
        .map(
          (n) =>
            `<div class="clnote ${n.auto ? "auto" : ""}"><span class="who">${esc(stamp(n.at))}</span><div>${esc(n.text)}</div></div>`,
        )
        .join("") || '<div class="nothing">No notes yet.</div>'
    }</div>
    <div class="cvp-j"${J}><div class="actions" style="margin-top:12px"><button class="btn primary" id="cv-price" type="button">💷 Price this job</button><button class="btn primary" id="cv-jf" type="button">📁 Job file${(() => {
      const j = (S.jobFiles || []).find((x) => x.clientId === c.id);
      return j && (j.items || []).length ? " (" + j.items.length + ")" : "";
    })()}</button><button class="btn" id="cv-wku" type="button">📰 Weekly update</button><button class="btn" id="cv-qcs" type="button">🧮 Quick costing</button><button class="btn" id="cv-csh" type="button">📊 Costing sheet</button><button class="btn" id="cv-sbs" type="button">◧ Keep beside</button><button class="btn" id="cv-hov" type="button">📦 Handover pack${HOV.statusTxt(c) ? " · " + esc(HOV.statusTxt(c)) : ""}</button>${["won", "onsite", "done"].includes(c.stage) && c.site ? `<button class="btn" id="cv-jrv" type="button">📝 Job review${JRV.statusTxt(c) ? " · " + esc(JRV.statusTxt(c)) : ""}</button>` : ""}<button class="btn" id="cv-card" type="button">✉️ Thank you &amp; card</button>${["enquiry", "visit"].includes(c.stage) ? `<button class="btn" id="cv-pvq" type="button">📲 Ask before the visit${PVQ.statusTxt(c) ? " · " + esc(PVQ.statusTxt(c)) : ""}</button>` : ""}<button class="btn" id="cv-jbn" type="button">🗒️ Job notes${JBN.statusTxt(c) ? " · " + esc(JBN.statusTxt(c)) : ""}</button><button class="btn" id="cv-rms" type="button">🏠 Room by room${RMS.statusTxt(c) ? " · " + esc(RMS.statusTxt(c)) : ""}</button>${RMS.statusTxt(c) ? `<button class="btn" id="cv-rest" type="button">🧮 For estimating</button>` : ""}<button class="btn" id="cv-schk" type="button">📋 Site checklist${SCHK.statusTxt(c) ? " · " + esc(SCHK.statusTxt(c)) : ""}</button><button class="btn" id="cv-baf" type="button">📸 Before &amp; after${BAF.statusTxt(c) ? " · " + esc(BAF.statusTxt(c)) : ""}</button><button class="btn" id="cv-trp" type="button">🚦 Test reports${TRP.statusTxt(c) ? " · " + esc(TRP.statusTxt(c)) : ""}</button><button class="btn" id="cv-nbr" type="button">🏘 Neighbours${NBR.statusTxt(c) ? " · " + esc(NBR.statusTxt(c)) : ""}</button><button class="btn" id="cv-pdf" type="button">📄 Make PDF</button><button class="btn" id="cv-edit" type="button">✎ Edit client details</button><button class="btn ${["contact", "done", "lost"].includes(c.stage) ? "primary" : ""}" id="cv-enq" type="button">${["contact", "done", "lost"].includes(c.stage) ? "📝 New enquiry" : "✎ Edit enquiry"}</button><button class="btn" id="cv-visit" type="button">Book a visit in the planner</button></div>
    ${clDocsHtml(c)}
    ${(c.recordPdfs || []).length ? `<div class="card" style="margin-top:12px;padding:10px 12px"><b>📄 Client PDFs saved to this job</b>${c.recordPdfs.map((r, i) => `<div class="attrow"><button type="button" class="incrow cv-rpo" data-i="${i}"><span class="attic" aria-hidden="true">📄</span><span><b>${esc(r.name)}</b><br><span class="who">${esc(stamp(r.at))}${r.pages ? " · " + r.pages + " page" + (r.pages === 1 ? "" : "s") : ""}</span></span></button><button type="button" class="iconbtn cv-rpd" data-i="${i}" aria-label="Download" title="Download">⬇</button><button type="button" class="iconbtn cv-rpx" data-i="${i}" aria-label="Delete" title="Delete" style="color:var(--danger)">🗑</button></div>`).join("")}</div>` : ""}
    </div><div class="cvp-p"${P}><div class="actions" style="margin-top:18px;justify-content:flex-end"><button class="btn delbtn" id="cv-delete" type="button">🗑 Delete client</button></div></div>`);
  setTimeout(() => {
    const d = $("cv-delete");
    if (d) d.onclick = () => deleteClientFlow(c);
  }, 0);
  cmyWire(c);
  $("cv-stage").onchange = async (e) => {
    const s = e.target.value;
    try {
      const rec = await saveClient(
        Object.assign({}, c, {
          stage: s,
          notes: (c.notes || []).concat([
            { text: "Stage: " + clStage(s), at: Date.now(), auto: true },
          ]),
        }),
      );
      toast("Moved to " + clStage(s));
      viewClient(rec);
      render();
    } catch (err) {
      toast("Couldn't save");
    }
  };
  $("cv-addnote").onclick = async () => {
    const t = $("cv-note").value.trim();
    if (!t) return;
    try {
      const rec = await saveClient(
        Object.assign({}, c, { notes: (c.notes || []).concat([{ text: t, at: Date.now() }]) }),
      );
      viewClient(rec);
      render();
    } catch (e) {
      toast("Couldn't save");
    }
  };
  $("cv-edit").onclick = () => {
    closeViewer();
    openClientForm(c, "contact");
  };
  $("cv-enq").onclick = () => {
    closeViewer();
    openClientForm(c, "enquiry");
  };
  /* the same Edit at the top of the page too (James, Nov 2026) */
  $("cv-edit2").onclick = $("cv-edit").onclick;
  $("cv-enq2").onclick = $("cv-enq").onclick;
  if ($("cv-toper")) $("cv-toper").onclick = () => viewClientAs(c, "person");
  if ($("cv-tojob")) $("cv-tojob").onclick = () => viewClientAs(c, "job");
  if ($("cv-jpdf")) $("cv-jpdf").onclick = () => RMS.jobPdf(c);
  PROP.wireView();
  if ($("cv-full"))
    $("cv-full").onclick = () => {
      closeViewer();
      openClientForm(c);
    };
  if ($("cv-ics"))
    $("cv-ics").onclick = () =>
      visitToPhone({
        uid: c.id,
        date: c.visit.date,
        time: c.visit.time,
        end: c.visit.end,
        title: "Visit: " + c.name,
        location: clAddr(c),
        notes: [c.phone && "Tel " + c.phone, c.desc].filter(Boolean).join("\n"),
        who: c.name,
      });
  $("cv-pin").onclick = () => dropPin({ client: c, addr });
  wirePtClientBlock(c);
  wireHist(c);
  wireClSteps(c);
  $("cv-jf").onclick = () => jfOpenClient(c);
  if ($("cv-price")) $("cv-price").onclick = () => jprOpen(c);
  $("cv-pdf").onclick = (e) => clientPdf(c, e.currentTarget);
  if ($("cv-msg")) $("cv-msg").onclick = () => openClientChat(c);
  wireClMedia(c);
  document
    .querySelectorAll(".cvjobs .abjob")
    .forEach((b) => (b.onclick = () => CJOBS.view(c, b.dataset.j)));
  if ($("cv-more")) $("cv-more").onclick = () => mjEdit(c, null, false);
  if ($("cv-morefull")) $("cv-morefull").onclick = () => mjEdit(c, null, true);
  DWS.wireClient(c);
  GLO.wireClient(c);
  CBK.wireClient(c);
  RFL.wireClient();
  KEY.wire(() => {
    closeViewer();
    viewClient((S.clients || []).find((x) => x.id === c.id) || c);
  });
  SAMPLES.wireClient(c, () => viewClient((S.clients || []).find((x) => x.id === c.id) || c));
  REVIEWS.wireClient(c, () => viewClient((S.clients || []).find((x) => x.id === c.id) || c));
  $("cv-visit").onclick = () => {
    closeViewer();
    if (!["contact", "done", "lost"].includes(c.stage)) {
      openClientForm(c, "enquiry");
      setTimeout(() => {
        const h = $("cf-vhead");
        if (h) h.scrollIntoView({ block: "start" });
        if ($("cf-vd")) $("cf-vd").focus();
      }, 250);
      return;
    }
    openPlanEditor(null, iso(addDays(new Date(), 1)), {
      title: "Site visit: " + c.name,
      type: "meeting",
      site: c.site || "",
      contact: c.name,
      phone: c.phone || "",
      notes: [addr, c.work, c.desc].filter(Boolean).join("\n").slice(0, 1500),
      vis: "me",
    });
  };
  /* the visit notice: change it, or book one (the same visit box as Edit enquiry) */
  ["cv-vchg", "cv-vbook"].forEach((id) => {
    if ($(id)) $(id).onclick = () => $("cv-visit").onclick();
  });
  /* everything for the end of the job (clients/handover.js) */
  /* this week's update to the client (clients/weekly-update.js) */
  if ($("cv-wku"))
    $("cv-wku").onclick = () => {
      closeViewer();
      WKU.open(c);
    };
  /* letters to the neighbours and party wall notices (clients/neighbours.js) */
  /* pairs of photos side by side (clients/before-after.js) */
  /* money made against the estimate, and what went well or badly (sales/job-review.js) */
  if ($("cv-jrv"))
    $("cv-jrv").onclick = () => {
      closeViewer();
      JRV.open(c);
    };
  if ($("cv-card")) $("cv-card").onclick = () => CARD.open(c);
  if ($("cv-rest")) $("cv-rest").onclick = () => RMS.estView(c);
  if ($("cv-schk"))
    $("cv-schk").onclick = () => {
      closeViewer();
      SCHK.open(c);
    };
  if ($("cv-pvq")) $("cv-pvq").onclick = () => PVQ.open(c);
  if ($("cv-jbn"))
    $("cv-jbn").onclick = () => {
      closeViewer();
      JBN.open(c, () => viewClient((S.clients || []).find((x) => x.id === c.id) || c));
    };
  if ($("cv-rms"))
    $("cv-rms").onclick = () => {
      closeViewer();
      RMS.open(c);
    };
  if ($("cv-baf"))
    $("cv-baf").onclick = () => {
      closeViewer();
      BAF.open(c);
    };
  if ($("cv-trp"))
    $("cv-trp").onclick = () => {
      closeViewer();
      TRP.open(c);
    };
  if ($("cv-nbr"))
    $("cv-nbr").onclick = () => {
      closeViewer();
      NBR.open(c);
    };
  if ($("cv-qcs"))
    $("cv-qcs").onclick = () => {
      closeViewer();
      qcsForClient(c);
    };
  if ($("cv-csh")) $("cv-sbs").onclick = () => sbsOpen(c.id);
  $("cv-csh").onclick = () => {
    closeViewer();
    cshForClient(c);
  };
  if ($("cv-hov"))
    $("cv-hov").onclick = () => {
      closeViewer();
      HOV.open(c);
    };
  if ($("cv-site"))
    $("cv-site").onclick = async () => {
      const name = (
        (c.address
          ? c.address
              .split(/\n|,/)
              .map((x) => x.trim())
              .filter(Boolean)
              .join(", ")
          : c.name) + (c.postcode ? " " + c.postcode : "")
      ).trim();
      if (siteNames().some((n) => same(n, name))) {
        toast("That site already exists");
        return;
      }
      try {
        await S.db
          .collection("sites")
          .add(
            Object.assign(
              { name, project: c.work || "", client: c.name, created: Date.now() },
              c.lat != null ? { lat: c.lat, lon: c.lon, pins: c.pins || [] } : {},
              c.w3w ? { w3w: c.w3w } : {},
            ),
          );
        const rec = await saveClient(
          Object.assign({}, c, {
            site: name,
            /* a site means work is on: they move to On site (James, Nov 2026) */
            stage: ["enquiry", "visit", "quote", "won", "contact"].includes(c.stage)
              ? "onsite"
              : c.stage,
            notes: (c.notes || []).concat([
              { text: "Added as a site: " + name, at: Date.now(), auto: true },
            ]),
          }),
        );
        toast("Site added: " + name);
        viewClient(rec);
        render();
      } catch (e) {
        toast("Couldn't add the site");
      }
    };
  if ($("cv-gosite"))
    $("cv-gosite").onclick = () => {
      goSite(c.site);
    };
}

/* Runs once when the app starts, called from core/boot.js. Nothing else in this file runs at load. */
function initQuickEnquiry() {
  if (!window.__visitTimer)
    window.__visitTimer = setInterval(() => {
      try {
        visitWatch();
      } catch (e) {}
    }, 30000);
}
/* 📝 New enquiry can book the visit too (James, Nov 2026: "in new enquiry i need to add visit date like you have in
   quick enquiry"): the same date, time, how long, diary check and phone-calendar tick; saved the same way – on the
   client (visit, follow-up date, a note) and in the planner with a reminder an hour before. */
function cfVisitRead(d) {
  const date = $("cf-vd").value,
    t = $("cf-vt").value;
  if (!date || !t) return null;
  const [h, m] = t.split(":").map(Number);
  const end = toHM(Math.min(23 * 60 + 59, h * 60 + m + (+$("cf-vlen").value || 60)));
  d.visit = { date, time: t, end };
  if (!d.follow) d.follow = date;
  (d.notes = (d.notes || []).slice()).push({
    text: `Visit booked ${shortDay(date)} ${t}.`,
    at: Date.now(),
    auto: true,
  });
  return { date, time: t, end, ics: $("cf-vics").checked };
}
async function cfVisitBook(rec, v) {
  const work = String(rec.work || rec.desc || "")
    .split("\n")[0]
    .slice(0, 60);
  const today = iso(new Date());
  const old = (S.planPrivate || []).find(
    (p) => p.clientId === rec.id && /^Visit: /.test(p.title || "") && (p.from || "") >= today,
  );
  if (old) {
    await S.db.doc("planprivate/" + old.id).update({
      title: "Visit: " + rec.name + (work ? " (" + work + ")" : ""),
      from: v.date,
      to: v.date,
      time: v.time,
      endTime: v.end,
      remind: VISIT_REMIND_MIN,
      updated: Date.now(),
    });
  } else
    await clAddPlan(rec, {
      title: "Visit: " + rec.name + (work ? " (" + work + ")" : ""),
      type: "meeting",
      from: v.date,
      time: v.time,
      endTime: v.end,
      remind: VISIT_REMIND_MIN,
      notes: [clAddr(rec), rec.phone, rec.work || rec.desc].filter(Boolean).join("\n"),
    });
  if (v.ics)
    visitToPhone({
      uid: rec.id,
      date: v.date,
      time: v.time,
      end: v.end,
      title: "Visit: " + rec.name,
      location: clAddr(rec),
      notes: [rec.phone && "Tel " + rec.phone, rec.work || rec.desc].filter(Boolean).join("\n"),
      who: rec.name,
    });
}
