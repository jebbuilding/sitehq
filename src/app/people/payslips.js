/* ================= PAYSLIPS: each employee's payslips month by month – put there by the pay run, or uploaded ================= */
import { $, esc, gbp, iso, parse, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, sheetEnterNext, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { openViewer } from "../core/viewer.js";
import { uploadErr, uploadFile } from "../files/files.js";
import { openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { nameOf, sheetOf } from "../owner/owner.js";
import { pdocsOf } from "./personal-documents.js";
import { ukDate } from "../safety/rams-maker.js";
import { shrinkImage } from "../safety/training.js";
import { acPdfPicture } from "../sales/acct-receipts.js";
import { PYR } from "../sales/payroll.js";
import { sdTaxYear } from "../sales/sales-calc.js";
export { PSL };
/* James, Dec 2026: "in employee allow a way that it auto uploads their payslip from accounts or I can upload it with the
   right details for each month". 💷 Payslips on an employee's card in People: a tax year month by month, with what each
   payslip paid and a gap where there isn't one. Finishing a pay run in Accounts › 👛 Payroll puts each person's payslip
   in here by itself (Payroll › Settings turns that off); undoing the run takes them out. 📤 Upload is for one made
   somewhere else: the app reads the file and fills in the month, pay day and figures to check, and says so if the name
   on it is someone else's. They are personal documents like the rest (sheets/{id}/signoffs/pd-slip-*, type "persdoc",
   kind "payslip", with ym, payDate, gross, tax, ni, pension, net and run), so only that person and James see them. */
const PSL = (() => {
  const FIG = [
    ["gross", "Pay before tax £"],
    ["tax", "Income tax £"],
    ["ni", "National Insurance £"],
    ["pension", "Pension £"],
    ["net", "Take-home pay £"],
  ];
  const r2 = (n) => Math.round((+n || 0) * 100) / 100;
  const num = (t) => String(t == null ? "" : t).replace(/[£,\s]/g, "");
  const monName = (ym) =>
    parse(ym + "-01").toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const slips = (id) => pdocsOf(sheetOf("signoffs", id)).filter((x) => x.kind === "payslip");
  const path = (id, k) => `sheets/${id}/signoffs/${k}`;
  /* keep the page in step before the live update comes back */
  function local(id, k, rec) {
    const list = sheetOf("signoffs", id).filter((x) => x.id !== k);
    if (rec) list.push(Object.assign({ id: k, who: id }, rec));
    if (id === S.me) S.mine.signoffs = list;
    else if (S.data.signoffs) S.data.signoffs[id] = list;
  }
  const runId = (r) => "pd-slip-" + r.id;
  /* the month a run is for: a monthly run's own month, a weekly one's by its pay day */
  const runYm = (r) => (r.freq === "monthly" ? r.workFrom || r.from : r.payDate).slice(0, 7);
  /* one person's payslip from a finished pay run, into their documents */
  async function put(r, l) {
    const blob = await PYR.slipBlob(r, l);
    const ym = runYm(r);
    const label =
      r.freq === "monthly"
        ? "Payslip – " + monName(ym)
        : "Payslip – week to " + ukDate(r.workTo || r.to);
    const name = label.replace(" – ", " ").replace(/\//g, "-") + ".pdf";
    const a = await uploadFile(blob, name);
    const rec = {
      type: "persdoc",
      kind: "payslip",
      label,
      number: "",
      expires: "",
      note: "",
      ym,
      payDate: r.payDate,
      gross: r2(l.gross),
      tax: r2(l.tax),
      ni: r2(l.eeNI),
      pension: r2(l.eePen),
      net: r2(l.net),
      run: r.id,
      photos: [a.id],
      types: ["application/pdf"],
      names: [name],
      byOwner: true,
      created: Date.now(),
    };
    await S.db.doc(path(l.id, runId(r))).set(rec);
    local(l.id, runId(r), rec);
  }
  const has = (r, id) => slips(id).some((x) => x.run === r.id);
  /* everyone on a pay run who hasn't got theirs yet */
  async function fromRun(r) {
    let n = 0;
    const bad = [];
    for (const l of (r.lines || []).filter((x) => S.team[x.id] || x.id === S.me)) {
      if (has(r, l.id)) continue;
      try {
        await put(r, l);
        n++;
      } catch (e) {
        bad.push(l.name);
      }
    }
    if (bad.length)
      toast(
        `Couldn't put the payslip in for ${bad.join(", ")}. Try again from the pay run or their 💷 Payslips.`,
      );
    else if (n)
      toast(n === 1 ? "Payslip put in their documents" : n + " payslips put in their documents");
    render();
  }
  async function undoRun(r) {
    for (const l of r.lines || [])
      if (has(r, l.id)) {
        await S.db.doc(path(l.id, runId(r))).delete();
        local(l.id, runId(r), null);
      }
  }
  function open(id, ty0) {
    const now = iso(new Date());
    const ty = ty0 || sdTaxYear(now);
    const all = slips(id);
    const months = Array.from({ length: 12 }, (_, i) => iso(new Date(ty, 3 + i, 1)).slice(0, 7));
    const runs = (S.payRuns || []).filter(
      (r) => (r.lines || []).some((l) => l.id === id) && !has(r, id),
    );
    const row = (x) =>
      `<div class="psl-slip" data-p="${esc(x.id)}"><span><b>${esc(x.label && x.label !== "Payslip – " + monName(x.ym || now.slice(0, 7)) ? x.label.replace("Payslip – ", "") : x.payDate ? "Paid " + shortDay(x.payDate) : "Payslip")}</b><span class="who">${x.gross ? `${gbp(+x.gross)} before tax · ${gbp(+x.net || 0)} take-home` : "No figures put in"}${x.run ? " · from your pay run" : ""}</span></span><span class="psl-b"><button type="button" class="pillbtn psl-o">Open</button>${x.run ? "" : '<button type="button" class="pillbtn psl-e">✎ Change</button>'}<button type="button" class="linkdanger psl-d">Remove</button></span></div>`;
    const loose = all.filter((x) => !x.ym);
    const inYear = all.filter((x) => months.includes(x.ym));
    const T = (k) => gbp(inYear.reduce((a, x) => a + (+x[k] || 0), 0));
    openViewer(`<div class="psl"><h2>💷 ${esc(nameOf(id))} – payslips</h2>
      <div class="who">Finishing a pay run in Accounts › Payroll puts their payslip here by itself. Upload any made somewhere else. Only you and ${esc(nameOf(id))} can see them.</div>
      <div class="actions psl-yr"><button type="button" class="pillbtn" id="psl-prev" aria-label="Tax year before">◀</button><b>Tax year ${ty}/${String(ty + 1).slice(2)}</b><button type="button" class="pillbtn" id="psl-next" aria-label="Tax year after">▶</button><button type="button" class="btn primary" id="psl-up">📤 Upload a payslip</button></div>
      ${inYear.length ? `<div class="who">So far: ${T("gross")} before tax · ${T("tax")} tax · ${T("ni")} National Insurance · ${T("net")} take-home</div>` : ""}
      ${months
        .filter((ym) => ym <= now.slice(0, 7) || inYear.some((x) => x.ym === ym))
        .reverse()
        .map((ym) => {
          const L = inYear
            .filter((x) => x.ym === ym)
            .sort((a, b) => (a.payDate || "").localeCompare(b.payDate || ""));
          const R = runs.filter((r) => runYm(r) === ym);
          return `<div class="psl-m"><div class="psl-mh"><b>${esc(monName(ym))}</b>${L.length ? "" : '<span class="who">No payslip</span>'}</div>${L.map(row).join("")}${R.map((r) => `<button type="button" class="btn psl-run" data-r="${esc(r.id)}">💷 Put in the one from ${r.freq === "monthly" ? "the pay run" : "week " + r.n}</button>`).join("")}${L.length || R.length ? "" : `<button type="button" class="pillbtn psl-add" data-m="${ym}">📤 Upload it</button>`}</div>`;
        })
        .join("")}
      ${loose.length ? `<div class="psl-m"><div class="psl-mh"><b>No month put in</b></div>${loose.map(row).join("")}</div>` : ""}</div>`);
    const v = $("viewer-body");
    const again = () => open(id, ty);
    $("psl-prev").onclick = () => open(id, ty - 1);
    $("psl-next").onclick = () => open(id, ty + 1);
    $("psl-up").onclick = () => form(id, null, "", again);
    v.querySelectorAll(".psl-add").forEach(
      (b) => (b.onclick = () => form(id, null, b.dataset.m, again)),
    );
    v.querySelectorAll(".psl-run").forEach(
      (b) =>
        (b.onclick = async () => {
          b.disabled = true;
          b.textContent = "Making it…";
          const r = runs.find((x) => x.id === b.dataset.r);
          try {
            await put(
              r,
              r.lines.find((l) => l.id === id),
            );
          } catch (e) {
            toast("Couldn't put it in. Check your connection.");
          }
          again();
        }),
    );
    v.querySelectorAll(".psl-slip").forEach((el) => {
      const x = all.find((y) => y.id === el.dataset.p);
      el.querySelector(".psl-o").onclick = () =>
        (x.photos || []).length
          ? openFile(
              x.photos[0],
              (x.names || [])[0] || "Payslip",
              (x.types || [])[0] || "application/pdf",
            )
          : toast("There's no file on this one.");
      if (el.querySelector(".psl-e"))
        el.querySelector(".psl-e").onclick = () => form(id, x, x.ym, again);
      const d = el.querySelector(".psl-d");
      d.onclick = async () => {
        if (d.dataset.armed !== "1") {
          d.dataset.armed = "1";
          d.textContent = "Tap again to remove";
          return;
        }
        try {
          await S.db.doc(path(id, x.id)).delete();
          local(id, x.id, null);
          toast("Removed – it's in Deleted items for 30 days");
          again();
        } catch (e) {
          toast("Couldn't remove");
        }
      };
    });
  }
  /* what's on a payslip, read from the picture; null when it can't be */
  async function read(file) {
    try {
      const sample = await window.claude.use("sample");
      const lim = sample && (await sample.limits());
      if (!lim || !lim.images) return null;
      const img = /pdf/.test(file.type) ? await acPdfPicture(file) : await shrinkImage(file, 1800);
      const j = await sample.json(
        `This is a UK payslip. Read it and reply with JSON only, no other words:
{"name": the employee's name, "payDate": "YYYY-MM-DD", "month": the month the pay is for as "YYYY-MM", "gross": total gross pay this period, "tax": income tax this period, "ni": employee National Insurance this period, "pension": employee pension this period, "net": net or take-home pay this period}
Use this pay period's figures, never the year-to-date ones. Numbers without £ or commas. If something can't be read, use "". UK dates are day/month/year.`,
        { images: [img], modelTier: "default" },
      );
      return j && typeof j === "object" ? j : null;
    } catch (e) {
      return null;
    }
  }
  const words = (s) =>
    String(s || "")
      .toLowerCase()
      .split(/[^a-z']+/)
      .filter((w) => w.length > 1);
  function form(id, x0, ym0, after) {
    const x = x0 || {};
    const months = Array.from({ length: 24 }, (_, i) => {
      const n = new Date();
      return iso(new Date(n.getFullYear(), n.getMonth() + 1 - i, 1)).slice(0, 7);
    });
    if (ym0 && !months.includes(ym0)) months.push(ym0);
    openSheet(
      `<h3 id="sheettitle">${x0 ? "✎ Change" : "📤 Upload"} ${esc(nameOf(id))}'s payslip</h3>
      <label for="psl-file">${x0 ? "Swap the file (optional)" : "Payslip – PDF or photo"}<input id="psl-file" type="file" accept="application/pdf,image/*"></label>
      <div class="notice" id="psl-msg" hidden></div>
      <div class="grid2"><label for="psl-ym">Month it's for<select id="psl-ym"><option value="">Pick the month…</option>${months.map((m) => `<option value="${m}"${m === ym0 ? " selected" : ""}>${esc(monName(m))}</option>`).join("")}</select></label><label for="psl-pd">Pay day<input id="psl-pd" type="date" value="${esc(x.payDate || "")}"></label></div>
      <div class="grid2">${FIG.map(([k, l]) => `<label for="psl-${k}">${l}<input id="psl-${k}" inputmode="decimal" value="${x[k] ? esc((+x[k]).toFixed(2)) : ""}"></label>`).join("")}</div>
      <div class="who">${esc(nameOf(id))} will see this in their own documents in the app.</div>${formFoot(false, "Save")}`,
      async () => {
        const f = $("psl-file").files[0];
        const ym = $("psl-ym").value;
        if (!f && !x0) return showErr("Pick the payslip file.");
        if (!ym) return showErr("Pick the month it's for.");
        const fig = {};
        for (const [k, l] of FIG) {
          const t = num($("psl-" + k).value);
          if (t && !(+t >= 0)) return showErr(l.replace(" £", "") + " needs to be a number.");
          fig[k] = r2(t);
        }
        if (!fig.gross || !fig.net)
          return showErr("Put in the pay before tax and the take-home pay.");
        if (fig.net > fig.gross && msgOk !== "net") {
          msgOk = "net";
          return showErr(
            "The take-home is more than the pay before tax. Check it, or Save again if it's right.",
          );
        }
        const twin = slips(id).find((y) => y.id !== x.id && y.ym === ym && r2(y.net) === fig.net);
        if (twin && msgOk !== "twin") {
          msgOk = "twin";
          return showErr(
            "There's already a payslip for that month with the same take-home. Save again to keep both.",
          );
        }
        $("f-save").disabled = true;
        try {
          const rec = Object.assign(
            { number: "", expires: "", note: "", created: Date.now() },
            x,
            fig,
            {
              type: "persdoc",
              kind: "payslip",
              label: "Payslip – " + monName(ym),
              ym,
              payDate: $("psl-pd").value,
              byOwner: true,
            },
          );
          delete rec.id;
          delete rec.who;
          if (f) {
            const pic = /^image\//.test(f.type);
            const a = await uploadFile(pic ? await shrinkImage(f, 2000) : f, f.name);
            rec.photos = [a.id];
            rec.types = [pic ? "image/jpeg" : f.type || "application/pdf"];
            rec.names = [f.name];
          }
          const k = x.id || "pd-slip-" + newId();
          await S.db.doc(path(id, k)).set(rec);
          local(id, k, rec);
          closeForm();
          toast("Payslip saved for " + monName(ym));
          if (after) after();
          else render();
        } catch (e) {
          showErr(uploadErr(e));
          $("f-save").disabled = false;
        }
      },
      null,
    );
    let msgOk = "";
    let turn = 0;
    sheetEnterNext();
    const say = (t, warn) => {
      const m = $("psl-msg");
      if (!m) return;
      m.hidden = !t;
      m.className = "notice" + (warn ? " warn" : "");
      m.textContent = t;
    };
    $("psl-file").onchange = async () => {
      const f = $("psl-file").files[0];
      if (!f) return;
      const my = ++turn;
      say("Reading it…");
      const j = await read(f);
      if (my !== turn || !$("psl-file")) return;
      if (!j) return say("Couldn't read it. Type the details in below.");
      if (/^\d{4}-\d{2}-\d{2}$/.test(j.payDate || "")) $("psl-pd").value = j.payDate;
      const m = /^\d{4}-\d{2}$/.test(j.month || "") ? j.month : String(j.payDate || "").slice(0, 7);
      const other = ym0 && months.includes(m) && m !== ym0;
      if (!ym0 && months.includes(m)) $("psl-ym").value = m;
      FIG.forEach(([k]) => {
        const n = +num(j[k]);
        if (n > 0) $("psl-" + k).value = n.toFixed(2);
      });
      const mine = words(nameOf(id));
      const theirs = words(j.name);
      if (theirs.length && !theirs.includes(mine[mine.length - 1]))
        say(
          `⚠️ The name on this one is ${String(j.name).slice(0, 80)}, not ${nameOf(id)}. Check it's the right payslip before you save it.`,
          true,
        );
      else if (other)
        say(
          `⚠️ This one looks like it's for ${monName(m)}, not ${monName(ym0)}. Check the month.`,
          true,
        );
      else say("Filled in from the payslip. Check it against the file before you save.");
    };
  }
  return { open, fromRun, undoRun, has, count: (id) => slips(id).length };
})();
