/* ================= PROFILE PHOTOS ================= */
import { initials, openDM } from "../chat/chat.js";
import { bossFirst } from "../core/company-names.js";
import { $, dayLine, esc, iso, shortDay, stamp, toast } from "../core/helpers.js";
import { privacyBlock } from "../core/privacy-notice.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { personPhotoDlg, personPhotoSet } from "../files/cut-outs.js";
import { blobUrl, csvSave, uploadErr, uploadFile } from "../files/files.js";
import { openFile } from "../files/in-app-files.js";
import { companyOf, nameOf, roleOf, roleTag, startPreview, teamIds } from "../owner/owner.js";
import { AWY } from "./away.js";
import { EMF } from "./employee-folder.js";
import { EMP_TYPES } from "./employment-types.js";
import { canInvite } from "./invite.js";
import { accessNotice, leaversBlock, openLeaver, wireLeavers } from "./leavers.js";
import { lghCanUse, lghOpen } from "./login-help.js";
import { PSL } from "./payslips.js";
import { DET_SECTIONS, detailsDone, myDetails, openDetails } from "./personal-details.js";
import { PDOC_TYPES, myPdocsBlock, openPdoc, pdocsOf, wireMyPdocs } from "./personal-documents.js";
import { openPromptSender, remindersPanel, wireReminders } from "./reminders.js";
import { SUBAG } from "./subcontractor-agreement.js";
import { tmpOpen } from "./team-map.js";
import { CND } from "./want-to-work.js";
import { loadImage } from "../photos/photos.js";
import { holTeamHtml, holTeamWire } from "../planner/holidays.js";
import { sdSigCard, sdWireSig } from "../sales/sig-setup.js";
import { empTypeOf } from "../sites/job-details.js";
import { myName } from "../survey/door-window-survey.js";
import { openPersonMonth } from "../timesheets/monthly-sheet.js";
import { dayFor, openMyDay, wdWeekHrs } from "../timesheets/working-day.js";
export { avatarHtml, myDetailsView, peopleView, personPhoto, ppShow };
const personPhoto = (id) => {
  const t = (S.team || {})[id];
  if (t && t.photo) return t.photo;
  if (id === S.me && S.myProfile && S.myProfile.photo) return S.myProfile.photo;
  return "";
};
function avatarHtml(id, size, name) {
  size = size || 40;
  const p = personPhoto(id);
  const n = name || nameOf(id);
  return p
    ? `<img class="pav" src="${blobUrl(p)}" alt="${esc(n)}" style="width:${size}px;height:${size}px" loading="lazy">`
    : `<span class="pav pavi" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.38)}px" aria-hidden="true">${esc(initials(n))}</span>`;
}
function profilePhotoCard() {
  const p = personPhoto(S.me);
  return `<div class="card ppcard"><div class="pphead">${avatarHtml(S.me, 84, myName())}<div><b style="font-size:18px">${esc(myName())}</b><div class="who">${p ? `This is the photo ${bossFirst()} and the team see.` : `Add a photo of yourself so ${bossFirst()} and the team know who's who.`}</div>
    <div class="actions" style="margin-top:6px"><label class="btn primary fhpickbtn">📷 ${p ? "Change my photo" : "Add my photo"}<input type="file" id="pp-photo" accept="image/*"></label>${p ? `<button type="button" class="linkdanger" id="pp-photox">Remove</button>` : ""}</div></div></div></div>`;
}
function wireProfilePhoto() {
  const inp = $("pp-photo");
  if (inp)
    inp.onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      if (!S.assets) {
        toast(uploadErr({ code: "not_granted" }));
        return;
      }
      let b = null;
      try {
        const im = await loadImage(f);
        const sz = Math.min(im.naturalWidth, im.naturalHeight);
        const cv = document.createElement("canvas");
        cv.width = cv.height = Math.min(600, sz);
        cv.getContext("2d").drawImage(
          im,
          (im.naturalWidth - sz) / 2,
          (im.naturalHeight - sz) / 2,
          sz,
          sz,
          0,
          0,
          cv.width,
          cv.height,
        );
        b = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.88));
      } catch (x) {}
      if (!b) {
        toast("That photo couldn't be opened. On iPhone set Camera › Formats to Most Compatible.");
        return;
      }
      toast("Saving your photo…");
      try {
        const a = await uploadFile(b, "me.jpg");
        await S.db.doc("sheets/" + S.me).update({ photo: a.id, updated: Date.now() });
        S.myProfile = Object.assign({}, S.myProfile || {}, { photo: a.id });
        toast("Photo saved");
        render();
      } catch (x) {
        toast(uploadErr(x));
      }
    };
  const x = $("pp-photox");
  if (x)
    x.onclick = async () => {
      if (x.dataset.armed !== "1") {
        x.dataset.armed = "1";
        x.textContent = "Tap again to remove";
        return;
      }
      try {
        await S.db.doc("sheets/" + S.me).update({ photo: "", updated: Date.now() });
        S.myProfile = Object.assign({}, S.myProfile || {}, { photo: "" });
        toast("Photo removed");
        render();
      } catch (e) {
        toast("Couldn't save. Check your connection.");
      }
    };
}
/* someone given Manager in Setup › People & access › Office access */
const ppIsManager = (uid) =>
  ((((S.settings || {}).access || {}).office || {}).people || {})[uid] === "manager";
function myDetailsView() {
  const d = myDetails() || {};
  $("main").innerHTML =
    `${profilePhotoCard()}<div class="actions"><button class="btn primary" id="dt-edit" type="button">Update my details</button></div>
    ${DET_SECTIONS.map(([title, fields]) => `<div class="day"><div class="dayh"><span>${esc(title)}</span></div><div class="details">${fields.map(([k, l]) => `<div class="drow"><span>${esc(l)}</span><span>${esc(k === "empType" ? EMP_TYPES[d[k]] || "" : d[k] || "–")}</span></div>`).join("")}</div></div>`).join("")}
    <div class="who">Last confirmed ${d.confirmedAt ? stamp(d.confirmedAt) : "never"}.</div>${ppIsManager(S.me) ? sdSigCard() : ""}`;
  $("main").insertAdjacentHTML("afterbegin", myPdocsBlock());
  wireMyPdocs();
  $("main").insertAdjacentHTML("beforeend", privacyBlock(false));
  $("dt-edit").onclick = () => openDetails();
  sdWireSig();
  wireProfilePhoto();
}
/* "Works for us as": the employment type, and which page that puts them on (People / Self-employed trades / Companies) */
const PP_ROLE_OF = {
  employed: "employee",
  cis: "sub",
  selfemp: "sub",
  company: "company",
  agency: "company",
  other: "employee",
};
function ppEmpOf(id) {
  const t = S.team[id] || {};
  const e = t.details && t.details.empType;
  if (e && (!t.role || PP_ROLE_OF[e] === t.role)) return e;
  return t.role === "sub"
    ? "cis"
    : t.role === "company"
      ? "company"
      : t.role === "employee"
        ? "employed"
        : e || "";
}
/* one place for each person (James, Dec 2026: "i have self employed trades and self employed in employees. I only need
   one"): the self-employed and companies' people are on 🧑‍🔧 Self-employed trades and 🏢 Companies, everyone else is an
   employee here. What their details say they are comes first, so nobody is on both. */
const ppKind = (id) =>
  String(id).startsWith("off:") ? roleOf(id) : PP_ROLE_OF[empTypeOf(id)] || roleOf(id);
/* someone's whole card (documents, working day, messages, "They've left"…), opened from the other two pages */
function ppShow(id) {
  S.f.ppOne = id;
  S.f.ppBack = S.otab;
  S.otab = "people";
  S.open.add("__p" + id);
  render();
  window.scrollTo(0, 0);
}
function ppSeg(ids, rf) {
  return `<div class="seg" id="pp-rf">${[
    ["", "Everyone"],
    [
      "employee",
      "Employees (" +
        (ids.filter((i) => ppKind(i) === "employee").length +
          S.offapp.filter((o) => o.role === "employee").length) +
        ")",
    ],
    ["cand", "🙋 Want to work for us (" + CND.count() + ")"],
  ]
    .map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${rf === k}">${l}</button>`)
    .join(
      "",
    )}</div><div class="who pp-where">Self-employed people and companies have their own pages: 🧑‍🔧 Self-employed trades and 🏢 Companies.</div>`;
}
function wirePpSeg() {
  $("pp-rf")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          S.f.prole = b.dataset.v;
          render();
        }),
    );
}
function peopleView() {
  const ids = teamIds();
  const f = S.f.ppl || "";
  /* People is the employees, unless another filter is picked (companies and the self-employed have their own pages) */
  const rf = S.f.prole == null ? "employee" : S.f.prole;
  /* people who have sent their details in, by trade (James, Dec 2026) */
  if (rf === "cand") {
    $("main").innerHTML = ppSeg(ids, rf) + CND.html();
    wirePpSeg();
    CND.wire(render);
    return;
  }
  const one = S.f.ppOne && ids.includes(S.f.ppOne) ? S.f.ppOne : "";
  const rows = ids
    .filter((id) => (one ? id === one : !rf || ppKind(id) === rf))
    .map((id) => ({ id, d: (S.team[id] && S.team[id].details) || null }))
    .concat(
      S.offapp
        .filter((o) => !one && (!rf || (o.role || "sub") === rf))
        .map((o) => ({ id: "off:" + o.id, off: o, d: o.details || null })),
    );
  /* the account holder is in People like everyone else (James, Nov 2026) – under Everyone and Employees */
  if (S.owner && S.me && !one && (!rf || rf === "employee"))
    rows.unshift({ id: S.me, d: myDetails(), me: true });
  const missing = rows.filter((r) => !r.off && !r.me && !detailsDone(r.d));
  $("main").innerHTML =
    `<div class="actions"><button class="btn primary" id="pp-add" type="button">${canInvite() ? "+ Add a trade" : "+ Add a trade not on the app"}</button><button class="btn pr-send" type="button">Send a reminder</button>${missing.length ? `<button class="btn" id="pp-askdet" type="button">Ask everyone missing details</button>` : ""}</div>${remindersPanel()}
    <div class="actions"><button class="btn" id="pp-map" type="button">🗺️ Map of where everyone lives</button><button class="btn" id="pp-ec" type="button">Download emergency contacts (CSV)</button><button class="btn" id="pp-all" type="button">Download all details (CSV)</button></div>
    ${missing.length ? `<div class="notice warn"><b>Not filled in yet:</b> ${missing.map((r) => esc(nameOf(r.id))).join(", ")}. They'll be asked next time they open the app.</div>` : ""}
    ${one ? `<div class="actions"><button type="button" class="btn primary" id="pp-back">‹ Back to ${S.f.ppBack === "firms" ? "Companies" : "Self-employed trades"}</button></div>` : ppSeg(ids, rf)}
    <div class="day"><div class="dayh"><span>Emergency contacts</span><span class="sum">${rows.length}</span></div>
    ${
      rows.length
        ? `<div class="card"><div class="tablewrap"><table><thead><tr><th>Name</th><th>Type</th><th>Mobile</th><th>Next of kin</th><th>Their phone</th></tr></thead><tbody>
      ${rows.map(({ id, d }) => `<tr><td><button type="button" class="linkbtn pp-jump" data-w="${esc(id)}"><b>${esc(nameOf(id))}</b> ›</button></td><td>${roleTag(id)}</td><td>${esc((d && d.mobile) || "–")}</td><td>${d ? esc(d.nokName + (d.nokRel ? " (" + d.nokRel + ")" : "")) : "–"}</td><td>${esc((d && d.nokPhone) || "–")}${d && d.nokPhone2 ? "<br>" + esc(d.nokPhone2) : ""}</td></tr>`).join("")}</tbody></table></div></div>`
        : '<div class="nothing">No employees yet.</div>'
    }</div>
    ${rows
      .map(
        ({
          id,
          d,
        }) => `<details class="card" data-id="__p${esc(id)}" ${S.open.has("__p" + id) ? "open" : ""}><summary>${String(id).startsWith("off:") || id === S.me ? "" : `<button type="button" class="pmav pmav-s pp-avbtn" data-w="${esc(id)}" title="Change photo" aria-label="Change or remove ${esc(nameOf(id))}'s photo">${avatarHtml(id, 44)}<span class="pmavcam" aria-hidden="true">📷</span></button>`}<div class="nm">${esc(nameOf(id))} ${roleTag(id)}<small>${d ? esc([d.trade, EMP_TYPES[d.empType]].filter(Boolean).join(" · ")) + (d.confirmedAt ? " · confirmed " + stamp(d.confirmedAt) : " · not checked by them yet") : "Details not filled in yet"}</small><span class="pphint">Tap to see all their details</span></div>${String(id).startsWith("off:") ? "" : `<button type="button" class="btn pp-ts" data-w="${esc(id)}">⏱️ Timesheets</button>`}<span class="ppchev" aria-hidden="true">›</span></summary>
      <div class="cardbody">${
        String(id).startsWith("off:")
          ? `<div class="actions"><button type="button" class="btn primary pp-edit" data-w="${esc(id)}">Edit details</button>${canInvite() ? `<button type="button" class="btn pp-inv" data-w="${esc(id)}">📧 Invite to the app</button>` : ""}</div>`
          : id === S.me
            ? `<div class="actions"><button type="button" class="btn primary" id="pp-me">${d ? "✎ Edit my details" : "Fill in my details"}</button><button type="button" class="btn op-me" data-t="time">⏱️ My timesheet</button><button type="button" class="btn op-me" data-t="mydw">🧱 My day sheet</button></div>${sdSigCard()}`
            : `<div class="actions" style="align-items:center"><button type="button" class="btn primary pp-edit" data-w="${esc(id)}">${d ? "Edit details" : "Fill in details for them"}</button><label for="pp-role-${esc(id)}" class="inl" style="font-size:14px;color:var(--ink)">Works for us as<select id="pp-role-${esc(id)}" class="pp-role" data-w="${esc(id)}" style="width:auto;margin-left:6px">${(() => {
                /* one choice keeps their details and the page they're on in step (James, Nov 2026) */
                const cur = ppEmpOf(id);
                return (
                  (cur ? "" : `<option value="" selected>Choose…</option>`) +
                  Object.entries(EMP_TYPES)
                    .map(
                      ([k, l]) =>
                        `<option value="${k}"${k === cur ? " selected" : ""}>${esc(l)}</option>`,
                    )
                    .join("")
                );
              })()}</select></label>${roleOf(id) === "company" || roleOf(id) === "sub" ? `<label class="inl pp-coL">Company<input class="pp-co" data-w="${esc(id)}" maxlength="80" value="${esc(companyOf(id))}" placeholder="Company they're from" style="width:auto;min-width:160px"></label>` : ""}
        <button type="button" class="pillbtn pr-send" data-w="${esc(id)}">Send ${esc(nameOf(id))} a reminder</button></div>`
      }${
        d
          ? DET_SECTIONS.map(
              ([title, fields]) =>
                `<div class="flabel" style="margin:0">${esc(title)}</div><div class="details">${
                  fields
                    .filter(([k]) => d[k])
                    .map(
                      ([k, l]) =>
                        `<div class="drow"><span>${esc(l)}</span><span>${esc(k === "empType" ? EMP_TYPES[d[k]] || d[k] : d[k])}</span></div>`,
                    )
                    .join("") || '<div class="drow"><span>–</span><span></span></div>'
                }</div>`,
            ).join("")
          : '<div class="nothing">Nothing yet.</div>'
      }</div></details>`,
      )
      .join("")}`;
  $("main")
    .querySelectorAll("details.card")
    .forEach((dt) =>
      dt.addEventListener("toggle", () => {
        dt.open ? S.open.add(dt.dataset.id) : S.open.delete(dt.dataset.id);
      }),
    );
  wireReminders();
  $("main")
    .querySelectorAll(".pp-jump")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const dt = $("main").querySelector(
            `details.card[data-id="__p${CSS.escape(b.dataset.w)}"]`,
          );
          if (!dt) return;
          dt.open = true;
          S.open.add(dt.dataset.id);
          dt.scrollIntoView({ behavior: "smooth", block: "start" });
        }),
    );
  $("main")
    .querySelectorAll(".pp-avbtn")
    .forEach((b) => {
      b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        personPhotoDlg(b.dataset.w, () => render());
      };
    });
  $("main")
    .querySelectorAll(".pp-avpick")
    .forEach((inp) => {
      inp.onclick = (e) => e.stopPropagation();
      inp.onchange = async (e) => {
        const f = e.target.files && e.target.files[0];
        e.target.value = "";
        if (await personPhotoSet(inp.dataset.w, f)) render();
      };
    });
  /* James (Dec 2026): "in employees and on an employee i need a tab to take me to their timesheets" – always on the
     person's heading, open or shut */
  $("main")
    .querySelectorAll(".pp-ts")
    .forEach(
      (b) =>
        (b.onclick = (e) => {
          e.preventDefault();
          S.f.tsmo = iso(new Date()).slice(0, 7);
          openPersonMonth(b.dataset.w);
        }),
    );
  if ($("pp-map")) $("pp-map").onclick = tmpOpen;
  $("pp-add").onclick = () => openDetails({ off: true });
  $("main")
    .querySelectorAll(".pp-edit")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const w = b.dataset.w;
          if (w.startsWith("off:")) {
            const o = S.offapp.find((x) => "off:" + x.id === w);
            openDetails({ off: true, rec: o });
          } else openDetails({ id: w });
        }),
    );
  /* James (Nov 2026): "I need it for subcontractors and companies as well" – someone not on the app yet (an employee,
     a subcontractor or another company's worker) is invited from their card: their details open with Invite ticked */
  $("main")
    .querySelectorAll(".pp-inv")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const o = S.offapp.find((x) => "off:" + x.id === b.dataset.w);
          if (o) openDetails({ off: true, rec: o, invite: true });
        }),
    );
  if (one)
    $("pp-back").onclick = () => {
      S.f.ppOne = "";
      S.otab = S.f.ppBack === "firms" ? "firms" : "selfemp";
      render();
      window.scrollTo(0, 0);
    };
  else wirePpSeg();
  $("main").insertAdjacentHTML("afterbegin", accessNotice());
  $("main").insertAdjacentHTML("beforeend", leaversBlock() + privacyBlock(false));
  wireLeavers();
  $("main")
    .querySelectorAll("details.card[data-id^='__p']")
    .forEach((dt) => {
      const id = dt.dataset.id.slice(3);
      if (id.startsWith("off:") || !S.team[id]) return;
      const a = dt.querySelector(".cardbody .actions");
      if (a) {
        const fm = !!S.team[id].foreman;
        a.insertAdjacentHTML(
          "afterbegin",
          `<button type="button" class="btn pp-msg" data-w="${esc(id)}">💬 Message</button><button type="button" class="btn pp-day" data-w="${esc(id)}" title="${esc(dayLine(dayFor(id)))}">⏰ Working day${dayFor(id).own ? " (" + esc(dayFor(id).s) + "–" + esc(dayFor(id).e) + " · " + wdWeekHrs(id) + " h a week)" : ""}</button>${roleOf(id) === "employee" ? `<button type="button" class="btn pp-slips">💷 Payslips${PSL.count(id) ? ` (${PSL.count(id)})` : ""}</button>` : ""}${lghCanUse() ? `<button type="button" class="btn pp-login" data-w="${esc(id)}">🔑 Login</button>` : ""}`,
        );
        if (a.querySelector(".pp-login")) a.querySelector(".pp-login").onclick = () => lghOpen(id);
        if (a.querySelector(".pp-slips")) a.querySelector(".pp-slips").onclick = () => PSL.open(id);
        a.querySelector(".pp-msg").onclick = () => openDM(id);
        a.querySelector(".pp-day").onclick = () => openMyDay(id);
        a.insertAdjacentHTML("beforebegin", AWY.cardHtml(id));
        AWY.wire(dt);
        a.insertAdjacentHTML(
          "beforeend",
          `<button type="button" class="pillbtn fm-tog" data-w="${esc(id)}">${fm ? "Remove foreman" : "Make foreman"}</button><button type="button" class="pillbtn lv-go" data-w="${esc(id)}" style="color:var(--danger)">They've left</button>`,
        );
        a.querySelector(".lv-go").onclick = () => openLeaver(id);
        a.querySelector(".fm-tog").onclick = async () => {
          const cur = Object.assign({}, S.team[id]);
          if (fm) delete cur.foreman;
          else cur.foreman = true;
          try {
            await S.db.doc("sheets/" + id).set(cur);
            toast(
              fm
                ? nameOf(id) + " is no longer a foreman"
                : nameOf(id) +
                    " is now a foreman. They'll see a Foreman tab next time they open the app.",
            );
          } catch (e) {
            toast("Couldn't save");
          }
        };
      }
    });
  $("main")
    .querySelectorAll("details.card[data-id^='__p']")
    .forEach((dt) => {
      const id = dt.dataset.id.slice(3);
      if (id.startsWith("off:") || !S.team[id]) return;
      const list = pdocsOf(S.data.signoffs[id]);
      const det = (S.team[id] && S.team[id].details) || {};
      {
        const rl = roleOf(id);
        const ck = rl === "employee" ? "contract" : rl === "sub" ? "subagree" : "";
        if (ck) {
          const has = list
            .filter((x) => x.kind === ck)
            .sort((a, b) => (b.created || 0) - (a.created || 0))[0];
          dt.querySelector(".cardbody").insertAdjacentHTML(
            "beforeend",
            `<div class="ctbox ${has ? "" : "missing"}"><b>📝 ${esc(PDOC_TYPES[ck])}</b><div class="who">${has ? "✓ On file, added " + esc(stamp(has.created)) + (has.expires ? " · ends " + esc(shortDay(has.expires)) : "") + ". " + esc(nameOf(id)) + " can see it in their documents." : "Nothing on file yet."}</div><div class="actions" style="margin:6px 0 0">${ck === "subagree" ? `<button type="button" class="btn ${has ? "" : "primary"} ct-make">✍️ ${has ? "Make a new one" : "Make one in the app"}</button>` : ""}<button type="button" class="btn ${has || ck === "subagree" ? "" : "primary"} ct-add">${has ? "Upload a new version" : "+ Upload their " + (ck === "contract" ? "employment contract" : "subcontractor agreement")}</button>${has ? '<button type="button" class="btn ct-open">Open</button>' : ""}</div></div>`,
          );
          const bx = dt.querySelector(".ctbox");
          bx.querySelector(".ct-add").onclick = () => openPdoc(ck, id);
          if (bx.querySelector(".ct-make"))
            bx.querySelector(".ct-make").onclick = () => SUBAG.open(id);
          if (has)
            bx.querySelector(".ct-open").onclick = () => {
              const p0 = (has.photos || [])[0];
              if (p0)
                openFile(
                  p0,
                  (has.names || [])[0] || PDOC_TYPES[ck],
                  (has.types || [])[0] || "application/pdf",
                );
            };
        }
      }
      /* their documents, letters to make and what should be on file: in their 📁 folder, so the card stays clear */
      const miss = EMF.checklist(id, list).filter((c) => !c[2]).length;
      dt.querySelector(".cardbody").insertAdjacentHTML(
        "beforeend",
        `<div class="actions emf-row">${EMF.btnHtml(id, list.length)}${miss ? `<span class="who emf-missn">${miss} thing${miss === 1 ? "" : "s"} missing from it</span>` : ""}</div>
      ${det.driving === "Yes" && !list.some((x) => x.kind === "licence") ? '<div class="sub" style="color:var(--danger)">Says they drive, but no driving licence added.</div>' : ""}`,
      );
      dt.querySelector(".emf-open").onclick = () => EMF.open(id);
    });
  $("main")
    .querySelectorAll(".pp-role")
    .forEach(
      (sel) =>
        (sel.onchange = async () => {
          const w = sel.dataset.w;
          sel.blur();
          try {
            const v = sel.value;
            if (!v) return;
            const cur = Object.assign({}, S.team[w] || {});
            const role = PP_ROLE_OF[v] || "employee";
            cur.role = role;
            cur.details = Object.assign({}, cur.details || {}, { empType: v });
            await S.db.doc("sheets/" + w).set(cur);
            S.team[w] = cur;
            const page =
              role === "sub"
                ? "Self-employed trades"
                : role === "company"
                  ? "Other companies"
                  : "Employees";
            toast(
              nameOf(w) +
                " is now " +
                EMP_TYPES[v] +
                (role === "company" ? ". Type the company they're from." : "") +
                " · they're under " +
                page +
                " at the top of this page",
            );
            render();
          } catch (e) {
            toast("Couldn't save");
          }
        }),
    );
  $("main")
    .querySelectorAll(".pp-co")
    .forEach(
      (inp) =>
        (inp.onchange = async () => {
          const w = inp.dataset.w;
          try {
            const cur = Object.assign({}, S.team[w] || {});
            cur.roleCompany = inp.value.trim();
            await S.db.doc("sheets/" + w).set(cur);
            toast("Company saved");
          } catch (e) {
            toast("Couldn't save");
          }
        }),
    );
  if ($("pp-askdet"))
    $("pp-askdet").onclick = () =>
      openPromptSender(
        missing.map((r) => r.id),
        { form: "details" },
      );
  if ($("pp-me")) $("pp-me").onclick = () => openDetails();
  sdWireSig();
  /* the account holder's own timesheet and day sheet, filled in like the trades' (moved here from Setup, Nov 2026) */
  document.querySelectorAll(".op-me").forEach(
    (b) =>
      (b.onclick = () => {
        S.tab = b.dataset.t;
        startPreview();
        window.scrollTo(0, 0);
      }),
  );
  $("pp-ec").onclick = () => {
    const r = [
      [
        "Name",
        "Mobile",
        "Next of kin",
        "Relationship",
        "Next of kin phone",
        "Other phone",
        "Medical / allergies",
      ],
    ];
    rows.forEach(({ id, d }) =>
      r.push([
        nameOf(id) +
          " (" +
          ({
            sub: "Subcontractor",
            employee: "Employee",
            owner: "Owner",
            company: "From " + (companyOf(id) || "another company"),
          }[roleOf(id)] || "not set") +
          ")",
        d && d.mobile,
        d && d.nokName,
        d && d.nokRel,
        d && d.nokPhone,
        d && d.nokPhone2,
        d && d.medical,
      ]),
    );
    csvSave("Emergency contacts.csv", r);
  };
  $("pp-all").onclick = () => {
    const keys = DET_SECTIONS.flatMap(([, f]) => f);
    const r = [keys.map(([, l]) => l).concat(["Last confirmed"])];
    rows.forEach(({ id, d }) =>
      r.push(
        keys
          .map(([k]) =>
            d
              ? k === "empType"
                ? EMP_TYPES[d[k]] || d[k]
                : d[k]
              : k === "fullName"
                ? nameOf(id)
                : "",
          )
          .concat([d ? stamp(d.confirmedAt) : ""]),
      ),
    );
    csvSave("Team details.csv", r);
  };
  /* holiday requests waiting for an answer, and everyone's holidays */
  $("main").insertAdjacentHTML("afterbegin", holTeamHtml(true));
  holTeamWire();
}
