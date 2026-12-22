/* ================= PERSONAL DETAILS & NEXT OF KIN ================= */
import { bossFirst, bossName, coName, coShort } from "../core/company-names.js";
import { $, esc, toast } from "../core/helpers.js";
import { privacyBlock } from "../core/privacy-notice.js";
import { armDelete, closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S, ownerMode } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { newId, submitJob } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { nameOf } from "../owner/owner.js";
import { EMP_TYPES } from "./employment-types.js";
import { canInvite, inviteBoxHtml, invitePerson, inviteTicked } from "./invite.js";
import { autoClearPrompts, markPrompt, promptsOf } from "./reminders.js";
import { cisKeep } from "../sales/cis-returns.js";
export { DET_SECTIONS, detailsDone, meBtn, meInfo, myDetails, openDetails, renderDetailsNeeded };
const DET_SECTIONS = [
  [
    "About you",
    [
      ["fullName", "Full name", 1],
      ["dob", "Date of birth", 1, "date"],
      ["mobile", "Mobile number", 1, "tel"],
      ["email", "Email address", 0, "email"],
      ["address", "Home address", 1, "area"],
      ["postcode", "Postcode", 1],
    ],
  ],
  [
    "Work",
    [
      ["empType", "Employed or self-employed", 1, "emptype"],
      ["trade", "Trade", 1],
      ["company", "Company name (if self-employed or from another company)", 0],
      ["ni", "National Insurance number", 0],
      ["utr", "UTR (if self-employed)", 0],
      ["cscs", "CSCS card number", 0],
      ["driving", "Do you hold a UK driving licence?", 0, "yesno"],
    ],
  ],
  [
    "Your business (if you're self-employed or a company – leave blank if employed)",
    [
      ["tradingName", "Trading name", 0],
      ["companyNo", "Company number (if a limited company)", 0],
      ["vatNo", "VAT number (if VAT registered)", 0],
      ["plInsurer", "Public liability insurer", 0],
      ["plCover", "Public liability cover (e.g. £5,000,000)", 0],
      ["plExpiry", "Public liability insurance runs out on", 0, "date"],
      ["accred", "Qualifications and schemes (e.g. Gas Safe 123456, NICEIC, CSCS)", 0, "area"],
      ["dayRate", "Day rate £ (optional)", 0],
    ],
  ],
  /* CIS: a trade says they are paid under CIS and gives what HMRC needs to verify them (James, Nov 2026: "a way to add
     the trades in when they say they come under cis and then take all the details … and what cis status they are");
     the office sees them in CIS › Subcontractors › To verify with HMRC */
  [
    "CIS – only if you're paid under the Construction Industry Scheme",
    [
      ["cisStatus", "Your CIS status with HMRC", 0, "cisstat"],
      ["cisBiz", "How you're set up with HMRC", 0, "cisbiz"],
      ["cisName", "Your name or business name exactly as HMRC has it", 0],
      ["cisPutr", "Partnership UTR (partnerships only – your own UTR goes above)", 0],
    ],
  ],
  [
    "Next of kin (emergency contact)",
    [
      ["nokName", "Name", 1],
      ["nokRel", "Relationship to you", 1],
      ["nokPhone", "Phone number", 1, "tel"],
      ["nokPhone2", "Other phone (optional)", 0, "tel"],
      ["nokAddress", "Their address (optional)", 0, "area"],
    ],
  ],
  [
    "Health (optional)",
    [
      [
        "medical",
        "Medical conditions, allergies or medication we should know about in an emergency",
        0,
        "area",
      ],
    ],
  ],
];
/* drop-down choices for detail fields */
const DT_PICKS = {
  cisstat: {
    reg: "Registered for CIS – 20% taken off",
    gross: "Gross payment status – nothing taken off",
    none: "Not registered – 30% taken off",
    unsure: "Not sure",
    no: "I'm not paid under CIS",
  },
  cisbiz: {
    sole: "Sole trader",
    partnership: "Partnership",
    company: "Limited company",
    trust: "Trust",
  },
};
const myDetails = () => (S.myProfile && S.myProfile.details) || S.detailsLocal || null;
/* everything we know about the person using the app, for filling in forms automatically */
const meInfo = () => {
  const d = myDetails() || {};
  const own = ownerMode();
  return {
    name: d.fullName || (S.myProfile && S.myProfile.name) || (own ? S.ownerName || "" : ""),
    company: d.company || (own || ["employed", ""].includes(d.empType || "") ? coData().name : ""),
    trade: d.trade || "",
    mobile: d.mobile || "",
    email: d.email || "",
    cscs: d.cscs || "",
    nokName: d.nokName || "",
    nokPhone: d.nokPhone || "",
    medical: d.medical || "",
  };
};
const meBtn = (id, label) =>
  `<button type="button" class="pillbtn mefill" id="${id}">👤 ${esc(label || "That's me")}</button>`;
function saveErrMsg(e) {
  const c = e && e.code;
  if (c === "invalid_argument" || c === "not_granted" || c === "revoked")
    return (
      `This phone isn't allowed to save. Ask ${bossFirst()} to check you're an Editor on the app, then close and reopen it. (Code: ` +
      c +
      ")"
    );
  if (c === "quota_exceeded")
    return `The app's storage is full. Tell ${bossFirst()}. (Code: quota_exceeded)`;
  return (
    "Couldn't save" +
    (c ? " (code: " + c + ")" : "") +
    `. Close the app, open it again and try once more. If it keeps happening, send ${bossFirst()} a screenshot of this message.`
  );
}
function detailsDone(d) {
  return !!(d && d.confirmedAt);
}
function detField([k, l, req, type], d, noReq) {
  if (noReq) req = 0;
  const v = esc(d[k] || "");
  if (type === "area")
    return `<label for="dt-${k}">${esc(l)}<textarea id="dt-${k}" ${req ? "required" : ""} maxlength="500">${v}</textarea></label>`;
  if (type === "emptype")
    return `<label for="dt-${k}">${esc(l)}<select id="dt-${k}" ${req ? "required" : ""}><option value="" ${d[k] ? "" : "selected"} disabled>Choose…</option>${Object.entries(
      EMP_TYPES,
    )
      .map(([a, b]) => `<option value="${a}" ${d[k] === a ? "selected" : ""}>${b}</option>`)
      .join("")}</select></label>`;
  if (DT_PICKS[type])
    return `<label for="dt-${k}">${esc(l)}<select id="dt-${k}"><option value="">Choose…</option>${Object.entries(
      DT_PICKS[type],
    )
      .map(([a, b]) => `<option value="${a}" ${d[k] === a ? "selected" : ""}>${esc(b)}</option>`)
      .join("")}</select></label>`;
  if (type === "yesno")
    return `<label for="dt-${k}">${esc(l)}<select id="dt-${k}"><option value="">Choose…</option><option ${d[k] === "Yes" ? "selected" : ""}>Yes</option><option ${d[k] === "No" ? "selected" : ""}>No</option></select></label>`;
  return `<label for="dt-${k}">${esc(l)}<input id="dt-${k}" ${req ? "required" : ""} maxlength="120" type="${type || "text"}" value="${v}" ${k === "postcode" ? 'style="text-transform:uppercase"' : ""}></label>`;
}
/* James's own details (Nov 2026): he's the owner – no employment type, UTR, CIS company or business section; his
   empType is "owner" so nothing treats him as a subcontractor */
const OWNER_SKIP = ["empType", "utr", "company"];
function openDetails(target) {
  if (target && !target.id && !target.off) target = undefined; // a click event is not a person
  // target: undefined = my own; {id} = a trade on the app (owner editing); {off:true,rec} = trade not on the app
  const forOther = !!target;
  const meOwner = !target && ownerMode();
  const cur = !target
    ? myDetails() || {}
    : target.off
      ? (target.rec || {}).details || {}
      : (S.team[target.id] || {}).details || {};
  const nm = !target ? S.myProfile && S.myProfile.name : target.off ? "" : nameOf(target.id);
  const d = Object.assign({ fullName: nm || "" }, cur);
  openSheet(
    `<h3 id="sheettitle">${!target ? "My details" : target.off && !target.rec ? (canInvite() ? "Add a trade" : "Add a trade not on the app") : "Details for " + esc(d.fullName || "trade")}</h3>
    <div class="who">${forOther ? "You're filling this in for them. " + (target.off ? (canInvite() ? "They won't have access to the app unless you invite them." : "They won't have access to the app.") : "They can still check and update it themselves.") : `Only you and ${bossFirst()} can see these. Keep them up to date, especially your next of kin.`}</div>
    ${target && target.off ? `<label for="dt-role">Employee or subcontractor<select id="dt-role"><option value="sub" ${(target.rec || {}).role !== "employee" ? "selected" : ""}>Subcontractor</option><option value="employee" ${(target.rec || {}).role === "employee" ? "selected" : ""}>Employee</option><option value="company" ${(target.rec || {}).role === "company" ? "selected" : ""}>From another company</option></select></label><label for="dt-rco">Company they're from (if a subcontractor or another company)<input id="dt-rco" maxlength="80" value="${esc((target.rec || {}).roleCompany || "")}"></label>${inviteBoxHtml(target.rec, target.invite)}` : ""}
    ${meOwner ? `<div class="notice" style="margin:0">You're the owner, so you're not set up for CIS. Fill in what forms need – your timesheet and day sheet are under Setup › My own details.</div>` : ""}
    ${DET_SECTIONS.filter(([title]) => !(meOwner && /^Your business/.test(title)))
      .map(
        ([title, fields]) =>
          `<div class="flabel" style="margin:6px 0 -4px;font-size:14px;color:var(--accent)">${esc(title)}</div>${fields
            .filter(([k]) => !(meOwner && OWNER_SKIP.includes(k)))
            .map((f) => detField(f, d, forOther))
            .join("")}`,
      )
      .join("")}
    <label class="inl" style="font-size:15px;color:var(--ink);font-weight:500;white-space:normal"><input type="checkbox" id="dt-ok" ${detailsDone(cur) ? "checked" : ""}> ${forOther ? `I've checked these details with them, and they've been told how ${coShort()} uses their information.` : `These details are correct, and I've read how ${coName()} uses my information (below).`}</label>
    ${forOther ? `<div class="who">Not checked with them yet? Leave it unticked – you can save with just their name or email${target.off ? "" : ", and they'll be asked to check and confirm their details themselves when they next open the app"}.</div>` : ""}
    ${privacyBlock(false)}
    ${formFoot(!!(target && target.off && target.rec), forOther ? "Save details" : "Save my details")}`,
    async () => {
      const out = {};
      let missing = null;
      DET_SECTIONS.forEach(([, fields]) =>
        fields.forEach(([k, l, req]) => {
          const el = $("dt-" + k);
          /* a field not on the form (the owner's has no CIS or business fields) keeps what was there */
          if (!el) {
            out[k] = String(cur[k] || "");
            return;
          }
          out[k] = (el.value || "").trim();
          if (req && !out[k] && !missing) missing = l;
        }),
      );
      /* James adding someone (Nov 2026): just a name or an email is enough to save; the rest can follow */
      if (forOther && !out.fullName && !out.email) {
        showErr("Put in at least their name or their email address.");
        return;
      }
      if (missing && !forOther) {
        showErr(`Please fill in: ${missing}.`);
        return;
      }
      const okd = $("dt-ok").checked;
      if (!okd && !forOther) {
        showErr(
          forOther
            ? "Tick the box to confirm you've checked the details with them."
            : "Tick the box to confirm your details are correct.",
        );
        return;
      }
      if (meOwner) out.empType = "owner";
      out.postcode = out.postcode.toUpperCase();
      out.ni = out.ni.toUpperCase().replace(/\s+/g, " ");
      /* unticked for someone else: saved, but not confirmed – they're asked to check it themselves */
      if (okd) out.confirmedAt = Date.now();
      if (forOther) out.enteredBy = bossName();
      $("f-save").disabled = true;
      if (forOther && target.off && inviteTicked()) {
        if (!(await invitePerson(out, target.rec, $("dt-role").value, $("dt-rco").value.trim())))
          $("f-save").disabled = false;
        return;
      }
      if (forOther) {
        try {
          if (target.off) {
            const id = target.rec ? target.rec.id : "t-" + newId();
            await S.db.doc("offapp/" + id).set({
              details: out,
              role: $("dt-role").value,
              roleCompany: $("dt-rco").value.trim(),
              ...((target.rec || {}).working == null ? {} : { working: target.rec.working }),
              created: (target.rec || {}).created || Date.now(),
              updated: Date.now(),
            });
          } else {
            const p = Object.assign({}, S.team[target.id] || {}, {
              details: out,
              name: out.fullName || nameOf(target.id),
              updated: Date.now(),
            });
            await S.db.doc("sheets/" + target.id).set(p);
            promptsOf(S.data.signoffs[target.id])
              .filter((p) => okd && p.status === "open" && p.form === "details")
              .forEach((p) => markPrompt(Object.assign({ who: target.id }, p), "done"));
          }
          closeForm();
          toast("Details saved");
          render();
        } catch (e) {
          showErr("Couldn't save. Check your connection and try again.");
          $("f-save").disabled = false;
        }
        return;
      }
      try {
        const before = S.myProfile;
        const prof = JSON.parse(
          JSON.stringify(
            Object.assign({}, S.myProfile || {}, {
              details: out,
              name: out.fullName || (S.myProfile || {}).name,
              updated: Date.now(),
            }),
          ),
        );
        delete prof.deliveredAt;
        let r;
        try {
          r = await submitJob({ path: "sheets", coll: "profile", docId: S.me, data: prof });
        } catch (e) {
          S.myProfile = before;
          showErr(saveErrMsg(e));
          $("f-save").disabled = false;
          return;
        }
        S.myProfile = prof;
        S.detailsLocal = prof.details;
        autoClearPrompts("details");
        closeForm();
        toast(
          r === "queued"
            ? "Details kept on this phone. They'll send when you have signal."
            : "Details saved",
        );
        try {
          render();
        } catch (e) {}
      } catch (e) {
        showErr(saveErrMsg(e));
        $("f-save").disabled = false;
      }
    },
    forOther ? "dt-fullName" : "dt-dob",
  );
  if (target && target.off && target.rec)
    armDelete(async () => {
      await cisKeep("off:" + target.rec.id);
      await S.db.doc("offapp/" + target.rec.id).delete();
    });
}
function renderDetailsNeeded() {
  $("h1").textContent = "Your details";
  $("main").innerHTML =
    `<div class="card" style="padding:16px;display:flex;flex-direction:column;gap:12px">
    <b style="font-family:var(--f-display);font-size:19px">One more step</b>
    <div>Before you start, fill in your details and your <b>next of kin</b>, so ${esc(bossFirst())} knows who to contact in an emergency. It takes about two minutes.</div>
    <button class="btn primary" id="dt-start" type="button">Fill in my details</button></div>`;
  $("dt-start").onclick = () => openDetails();
}
