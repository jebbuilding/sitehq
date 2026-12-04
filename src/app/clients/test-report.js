/* ================= TEST REPORT: plumbing or electrical testing – what was found, traffic lights, recommendations, a PDF ================= */
import { ptOf, ptOnFor, ptSrc } from "./portal.js";
import { $, esc, gbp, iso, shortDay, stamp, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { closeViewer, openViewer } from "../core/viewer.js";
import { blobUrl, uploadAnyFile, uploadErr, uploadFile } from "../files/files.js";
import { getFileBlob, openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { coData } from "../owner/company-details.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { shrinkImage } from "../safety/training.js";
import { lhFinish, lhFrame } from "../sales/letterhead-setup.js";
import { siteFull, siteLabel } from "../sites/job-details.js";
import { myName } from "../survey/door-window-survey.js";
export { TRP };
/* James (Dec 2026): "could you make a report I can use and input details from plumbing or electrical testing for
   recommendations for things need fixing or upgrading. Could also have a traffic light system also". On a client's page,
   🚦 Test reports: + New report (⚡ Electrical, 🔧 Plumbing / heating, 🔥 Gas, 📋 Other), the date, who tested, the
   readings or tests done, then each thing found – where, what's wrong, a traffic light (🔴 Fix now – unsafe,
   🟠 Fix soon, 🟢 OK / upgrade worth doing), what we recommend, an optional price and photo – and a summary.
   📄 Make the PDF puts it on the letterhead with the red/amber/green count at the top, the items worst first, and a
   line saying it records what was found on the day and isn't a certificate (EICR, Gas Safe etc.).
   📤 Put it in their portal adds it to the client's Documents. Owner-only: todos/trp-* (kind "testrep", clientId). */
const TRP_LIGHTS = [
  ["red", "🔴", "Fix now", "Unsafe – needs fixing straight away", [200, 40, 40]],
  ["amber", "🟠", "Fix soon", "Not dangerous now but needs fixing", [230, 140, 20]],
  [
    "green",
    "🟢",
    "OK / upgrade",
    "Working – an upgrade is worth doing, or nothing needed",
    [40, 150, 70],
  ],
];
const TRP_TYPES = [
  ["elec", "⚡ Electrical"],
  ["plumb", "🔧 Plumbing / heating"],
  ["gas", "🔥 Gas"],
  ["other", "📋 Other"],
];
const TRP = (() => {
  const typeLbl = (k) => (TRP_TYPES.find((t) => t[0] === k) || TRP_TYPES[3])[1];
  const typeWord = (k) => typeLbl(k).replace(/^\S+\s/, "");
  const light = (k) => TRP_LIGHTS.find((l) => l[0] === k) || null;
  const forClient = (c) =>
    (S.testReps || [])
      .filter((r) => r.clientId === c.id)
      .sort(
        (a, b) =>
          String(b.date || "").localeCompare(String(a.date || "")) ||
          (b.created || 0) - (a.created || 0),
      );
  const counts = (r) => {
    const n = { red: 0, amber: 0, green: 0 };
    (r.items || []).forEach((x) => {
      if (n[x.light] != null) n[x.light]++;
    });
    return n;
  };
  const countTxt = (r) => {
    const n = counts(r);
    return TRP_LIGHTS.filter((l) => n[l[0]])
      .map((l) => l[1] + " " + n[l[0]])
      .join(" ");
  };
  function statusTxt(c) {
    const L = forClient(c);
    return L.length ? L.length + "" : "";
  }
  /* the list of reports for a client */
  function open(c) {
    const L = forClient(c);
    openViewer(`<h3 style="margin:0">🚦 Test reports – ${esc(c.name || "")}</h3>
      <div class="who">Plumbing, electrical or gas testing: what you found, a traffic light for each thing, what you recommend, and a PDF on your letterhead for the client.</div>
      <div class="actions">${TRP_TYPES.map(([k, l]) => `<button type="button" class="btn ${k === "elec" ? "primary" : ""} trp-new" data-t="${k}">＋ ${esc(l)}</button>`).join("")}</div>
      ${
        L.length
          ? `<div class="trp-list">${L.map(
              (r) =>
                `<button type="button" class="trp-row" data-id="${esc(r.id)}"><b>${esc(typeLbl(r.type))}</b><span class="who">${esc(r.date ? shortDay(r.date) : "")}${r.site ? " · " + esc(siteLabel(r.site)) : ""}${(r.items || []).length ? " · " + (r.items || []).length + " thing" + ((r.items || []).length === 1 ? "" : "s") + " found" : ""}</span><span class="trp-n">${esc(countTxt(r))}</span></button>`,
            ).join("")}</div>`
          : `<div class="empty"><strong>No test reports yet</strong>Tap a type above to start one.</div>`
      }`);
    document.querySelectorAll(".trp-new").forEach(
      (b) =>
        (b.onclick = () => {
          closeViewer();
          edit(
            c,
            {
              id: "trp-" + newId(),
              kind: "testrep",
              clientId: c.id,
              client: c.name || "",
              site: c.site || "",
              type: b.dataset.t,
              date: iso(new Date()),
              by: myName() || "",
              tests: "",
              summary: "",
              items: [],
            },
            true,
          );
        }),
    );
    document.querySelectorAll(".trp-row").forEach(
      (b) =>
        (b.onclick = () => {
          const r = L.find((x) => x.id === b.dataset.id);
          if (!r) return;
          closeViewer();
          edit(c, JSON.parse(JSON.stringify(r)), false);
        }),
    );
  }
  /* one report */
  function edit(c, R, isNew) {
    const read = () => {
      R.date = $("trp-date").value || R.date;
      R.by = $("trp-by").value.trim();
      R.site = $("trp-site").value.trim();
      R.tests = $("trp-tests").value.trim();
      R.summary = $("trp-sum").value.trim();
      document.querySelectorAll(".trp-item").forEach((el) => {
        const x = R.items.find((y) => y.id === el.dataset.id);
        if (!x) return;
        x.where = el.querySelector(".trp-where").value.trim();
        x.issue = el.querySelector(".trp-issue").value.trim();
        x.action = el.querySelector(".trp-act").value.trim();
        x.price = el.querySelector(".trp-price").value.trim();
      });
    };
    const itemHtml = (
      x,
      i,
    ) => `<div class="card trp-item trp-${esc(x.light || "none")}" data-id="${esc(x.id)}">
      <div class="trp-ih"><b>${i + 1}.</b><input class="trp-where" maxlength="80" value="${esc(x.where || "")}" placeholder="Where – e.g. Kitchen, consumer unit" aria-label="Where"></div>
      <div class="trp-lights" role="group" aria-label="Traffic light">${TRP_LIGHTS.map(([k, e, l]) => `<button type="button" class="trp-l trp-l-${k}" data-l="${k}" aria-pressed="${x.light === k}">${e} ${esc(l)}</button>`).join("")}</div>
      <label>What you found<textarea class="trp-issue" maxlength="600" placeholder="e.g. No RCD protection on the socket circuits">${esc(x.issue || "")}</textarea></label>
      <label>What we recommend<textarea class="trp-act" maxlength="600" placeholder="e.g. Replace the consumer unit with a new one with RCBOs">${esc(x.action || "")}</textarea></label>
      <div class="trp-pr"><label>Price (optional)<input class="trp-price" inputmode="decimal" maxlength="12" value="${esc(x.price || "")}" placeholder="£"></label>
        ${x.photo ? `<button type="button" class="trp-ph" aria-label="Open the photo"><img src="${blobUrl(x.photo)}" alt=""></button><button type="button" class="linkbtn trp-phx">Take the photo off</button>` : `<label class="btn trp-up">📷 Add a photo<input type="file" accept="image/*" class="trp-file"></label>`}</div>
      <button type="button" class="linkdanger trp-x">✕ Take this off</button></div>`;
    const draw = () => {
      const n = counts(R);
      openSheet(
        `<h3 id="sheettitle">🚦 ${esc(typeLbl(R.type))} test report – ${esc(c.name || "")}</h3>
        <div class="trp-sumbar">${TRP_LIGHTS.map(([k, e, l]) => `<span class="trp-cnt trp-c-${k}">${e} <b>${n[k]}</b> ${esc(l)}</span>`).join("")}</div>
        <div class="grid2"><label for="trp-date">Date tested<input id="trp-date" type="date" value="${esc(R.date || "")}"></label>
        <label for="trp-by">Tested by<input id="trp-by" maxlength="80" value="${esc(R.by || "")}"></label></div>
        <label for="trp-site">Address<input id="trp-site" maxlength="160" value="${esc(R.site || "")}"></label>
        <label for="trp-tests">Tests done and readings (optional)<textarea id="trp-tests" maxlength="2000" placeholder="${R.type === "elec" ? "e.g. Visual check, Zs on all circuits, RCD trip times, insulation resistance" : R.type === "plumb" ? "e.g. Pressure test 1.5 bar for 15 min, boiler pressure, flow rate, water hardness" : "e.g. What was checked and the readings"}">${esc(R.tests || "")}</textarea></label>
        <div class="flabel">What you found (${R.items.length})</div>
        <div class="trp-items">${R.items.map(itemHtml).join("")}</div>
        <button type="button" class="btn" id="trp-add">＋ Add something you found</button>
        <label for="trp-sum">Summary for the client (optional)<textarea id="trp-sum" maxlength="1500" placeholder="e.g. The installation is safe to use, but the two red items need doing before the kitchen is fitted.">${esc(R.summary || "")}</textarea></label>
        <div class="actions"><button type="button" class="btn" id="trp-pdf">📄 Make the PDF</button>${ptOnFor(c) || ptOf(c) ? `<button type="button" class="btn" id="trp-send">📤 Put it in their portal</button>` : ""}</div>
        ${R.sentAt ? `<div class="who">Put in their portal ${esc(stamp(R.sentAt))}.</div>` : ""}
        ${formFoot(!isNew, "Save")}`,
        async () => {
          read();
          try {
            await save(R);
            isNew = false;
            closeForm();
            toast("Test report saved");
          } catch (e) {
            showErr("Couldn't save. Try again.");
          }
        },
      );
      $("trp-add").onclick = () => {
        read();
        R.items.push({
          id: newId(),
          where: "",
          issue: "",
          light: "",
          action: "",
          price: "",
          photo: "",
        });
        draw();
        const all = document.querySelectorAll(".trp-where");
        if (all.length) all[all.length - 1].focus();
      };
      document.querySelectorAll(".trp-item").forEach((el) => {
        const x = R.items.find((y) => y.id === el.dataset.id);
        if (!x) return;
        el.querySelectorAll(".trp-l").forEach(
          (b) =>
            (b.onclick = () => {
              read();
              x.light = x.light === b.dataset.l ? "" : b.dataset.l;
              draw();
            }),
        );
        el.querySelector(".trp-x").onclick = (e) => {
          const b = e.currentTarget;
          if (b.dataset.armed !== "1") {
            b.dataset.armed = "1";
            b.textContent = "Sure? Tap again";
            return;
          }
          read();
          R.items = R.items.filter((y) => y.id !== x.id);
          draw();
        };
        const ph = el.querySelector(".trp-ph");
        if (ph) ph.onclick = () => openFile(x.photo, "Photo.jpg", "image/jpeg");
        const phx = el.querySelector(".trp-phx");
        if (phx)
          phx.onclick = () => {
            read();
            x.photo = "";
            draw();
          };
        const fi = el.querySelector(".trp-file");
        if (fi)
          fi.onchange = async () => {
            const f = fi.files && fi.files[0];
            fi.value = "";
            if (!f) return;
            if (!S.assets) return toast(uploadErr({ code: "not_granted" }));
            read();
            toast("Saving the photo…");
            try {
              let b = f;
              try {
                b = await shrinkImage(f, 1600);
              } catch (z) {}
              const a = await uploadFile(b, "Test report photo.jpg");
              x.photo = a.id;
              draw();
            } catch (z) {
              toast(uploadErr(z));
            }
          };
      });
      $("trp-pdf").onclick = async () => {
        read();
        toast("Making the PDF…");
        try {
          const out = await pdf(c, R);
          await S.dl.save({ filename: out.fn, data: out.blob });
        } catch (e) {
          toast("Couldn't make the PDF");
        }
      };
      if ($("trp-send"))
        $("trp-send").onclick = async () => {
          read();
          toast("Making the PDF…");
          try {
            const out = await pdf(c, R);
            const a = await uploadAnyFile(
              new File([out.blob], out.fn, { type: "application/pdf" }),
              out.fn,
            );
            await ptSrc(c).addDoc(R.id, {
              title: typeWord(R.type) + " test report",
              fileName: out.fn,
              assetId: a.id,
              contentType: "application/pdf",
              folder: "docs",
              sharedAt: Date.now(),
            });
            try {
              await ptSrc(c).bump();
            } catch (e) {}
            R.sentAt = Date.now();
            await save(R);
            isNew = false;
            toast("It's in " + (c.name || "their") + "'s portal");
            draw();
          } catch (e) {
            toast("Couldn't put it in their portal");
          }
        };
      if ($("f-del"))
        $("f-del").onclick = async () => {
          try {
            await S.db.doc("todos/" + R.id).delete();
            S.testReps = (S.testReps || []).filter((x) => x.id !== R.id);
            closeForm();
            toast("Deleted – it's in Deleted items for 30 days");
          } catch (e) {
            showErr("Couldn't delete. Try again.");
          }
        };
    };
    draw();
  }
  async function save(R) {
    const rec = Object.assign({}, R, { updated: Date.now() });
    if (!rec.created) rec.created = Date.now();
    R.created = rec.created;
    await S.db.doc("todos/" + R.id).set(rec);
    const L = (S.testReps || []).filter((x) => x.id !== R.id);
    S.testReps = L.concat([Object.assign({}, rec)]);
  }
  const toData = async (id) => {
    const b = await getFileBlob(id);
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(b);
    });
  };
  async function pdf(c, R) {
    await loadJsPdf();
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    const LH = await lhFrame();
    const W = 210,
      M = 16,
      CW = W - 2 * M;
    const RED = BRGB();
    const clean = (t) =>
      String(t == null ? "" : t)
        .replace(/[–—]/g, "-")
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/[^\x20-\x7E£\n]/g, "");
    if (!LH.pics) {
      doc.setFillColor(...RED);
      doc.rect(0, 0, W, 5, "F");
      try {
        await pdfLogo(doc, W - M, 10, 46, 20);
      } catch (e) {}
    }
    const top = LH.top || 34;
    const bot = LH.pics ? LH.bot : 282;
    let y = top;
    const room = (h) => {
      if (y + h > bot) {
        doc.addPage();
        y = LH.top || 22;
      }
    };
    const para = (t, size, col, bold, gap) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.setTextColor(...col);
      const lines = doc.splitTextToSize(clean(t), CW);
      lines.forEach((ln) => {
        room(size * 0.45);
        doc.text(ln, M, y);
        y += size * 0.45;
      });
      y += gap || 0;
    };
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...RED);
    doc.text(clean(typeWord(R.type) + " test report"), M, y);
    y += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(70, 70, 70);
    [
      ["Client", c.name],
      ["Address", R.site ? siteFull(R.site) : c.address],
      [
        "Date tested",
        R.date
          ? new Date(R.date + "T12:00").toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })
          : "",
      ],
      ["Tested by", [R.by, coData().name].filter(Boolean).join(", ")],
    ]
      .filter((r) => r[1])
      .forEach(([l, v]) => {
        doc.setFont("helvetica", "bold");
        doc.text(clean(l), M, y);
        doc.setFont("helvetica", "normal");
        doc.text(doc.splitTextToSize(clean(v), CW - 30)[0] || "", M + 30, y);
        y += 5;
      });
    y += 3;
    /* the traffic lights */
    const n = counts(R);
    const bw = (CW - 8) / 3;
    TRP_LIGHTS.forEach(([k, , l, d, col], i) => {
      const x = M + i * (bw + 4);
      doc.setFillColor(...col);
      doc.roundedRect(x, y, bw, 20, 2, 2, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text(String(n[k]), x + 5, y + 9);
      doc.setFontSize(10.5);
      doc.text(clean(l), x + 16, y + 8);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.text(doc.splitTextToSize(clean(d), bw - 8).slice(0, 2), x + 5, y + 14);
    });
    y += 27;
    if (R.summary) {
      para("Summary", 11.5, [17, 17, 17], true, 1);
      para(R.summary, 10, [40, 40, 40], false, 4);
    }
    if (R.tests) {
      para("Tests done and readings", 11.5, [17, 17, 17], true, 1);
      para(R.tests, 9.5, [40, 40, 40], false, 4);
    }
    const order = { red: 0, amber: 1, green: 2 };
    const items = R.items
      .filter((x) => x.where || x.issue || x.action)
      .slice()
      .sort(
        (a, b) =>
          (order[a.light] != null ? order[a.light] : 3) -
          (order[b.light] != null ? order[b.light] : 3),
      );
    if (items.length) {
      room(14);
      para("What we found and what we recommend", 11.5, [17, 17, 17], true, 2);
    }
    let total = 0;
    for (const [i, x] of items.entries()) {
      const L = light(x.light);
      const col = L ? L[4] : [150, 150, 150];
      doc.setFontSize(9.5);
      const iss = x.issue ? doc.splitTextToSize(clean(x.issue), CW - 12) : [];
      const act = x.action ? doc.splitTextToSize(clean("Recommended: " + x.action), CW - 12) : [];
      let im = null;
      if (x.photo) {
        try {
          const u = await toData(x.photo);
          const pr = doc.getImageProperties(u);
          const w = 50;
          im = { u, w, h: Math.min(60, (w * pr.height) / pr.width) };
        } catch (e) {}
      }
      const h = 7 + (iss.length + act.length) * 4.3 + (im ? im.h + 3 : 0) + 4;
      room(Math.min(h, bot - top));
      const y0 = y;
      doc.setFillColor(...col);
      doc.rect(M, y0 - 4, 2.5, h - 2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(...col);
      doc.text(clean((L ? L[2].toUpperCase() : "NOT RATED") + "  "), M + 6, y);
      const lw = doc.getTextWidth(clean((L ? L[2].toUpperCase() : "NOT RATED") + "  "));
      doc.setTextColor(17, 17, 17);
      doc.text(clean(i + 1 + ". " + (x.where || "")), M + 6 + lw, y);
      if (x.price && !isNaN(+String(x.price).replace(/[£,\s]/g, ""))) {
        const v = +String(x.price).replace(/[£,\s]/g, "");
        total += v;
        doc.text(clean(gbp(v)), W - M, y, { align: "right" });
      }
      y += 5.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(40, 40, 40);
      iss.forEach((ln) => {
        doc.text(ln, M + 6, y);
        y += 4.3;
      });
      doc.setFont("helvetica", "bold");
      act.forEach((ln) => {
        doc.text(ln, M + 6, y);
        y += 4.3;
      });
      if (im) {
        y += 1;
        doc.addImage(im.u, "JPEG", M + 6, y, im.w, im.h);
        y += im.h + 2;
      }
      y += 5;
    }
    if (total > 0) {
      room(8);
      doc.setDrawColor(200, 200, 200);
      doc.line(M, y - 3, W - M, y - 3);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(17, 17, 17);
      doc.text("Prices above total", M + 6, y + 2);
      doc.text(clean(gbp(total)), W - M, y + 2, { align: "right" });
      y += 10;
    }
    room(12);
    para(
      "This report records what we found on the day of the visit. It is not a certificate (for example an Electrical Installation Condition Report or a Gas Safe record). Prices are a guide until we send an estimate.",
      8,
      [110, 110, 110],
      false,
      0,
    );
    lhFinish(doc, LH);
    return {
      blob: doc.output("blob"),
      fn:
        `${typeWord(R.type)} test report ${clean(c.name || "")} ${R.date || ""}`
          .replace(/[^\w\s-]/g, "")
          .replace(/\s+/g, " ")
          .trim() + ".pdf",
    };
  }
  return { open, statusTxt, pdf, counts };
})();
