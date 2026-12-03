/* ================= ROOM BY ROOM: a survey of a job, one card per room – what needs doing, its sizes and photos ================= */
import { CL_STAGES } from "./clients.js";
import { EHS } from "./enquiry-house.js";
import { JBN } from "./job-notes.js";
import { SCHK } from "./site-check.js";
import { $, esc, gbp, shortDay, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, setSheetBackTo, showErr } from "../core/sheet.js";
import { S, ownerMode } from "../core/state.js";
import { render } from "../core/tabs-week.js";
import { drawOpen, drawSaveNew } from "../drawing/drawings-tab.js";
import { npRoomDoc, openNotePage, pdfShow } from "../drawing/paving.js";
import { scfAll, scfOther } from "../drawing/scaffold-jobs.js";
import { wtdEdit } from "../drawing/worktop-designer.js";
import { blobUrl, uploadErr, uploadFile } from "../files/files.js";
import { getFileBlob, openFile } from "../files/in-app-files.js";
import { newId } from "../files/outbox.js";
import { openMarkup } from "../photos/mark-up.js";
import { BRGB, pdfLogo } from "../photos/photos.js";
import { qcamOpen } from "../photos/quick-camera.js";
import { loadJsPdf } from "../safety/site-inductions.js";
import { shrinkImage } from "../safety/training.js";
import { lhFinish, lhFrame } from "../sales/letterhead-setup.js";
import { siteLabel } from "../sites/job-details.js";
import { DWS } from "../survey/door-window-survey.js";
import { dlgEsc } from "../survey/glass-colours.js";
export { RMS };
/* James (Dec 2026, new enquiry): "I want to add a way of taking information about a job. I was thinking maybe for each
   room with the room name what needs doing, add photos and room sizes". On a client's job (🏠 Room by room on their
   page, or from 📝 New enquiry, which saves the client first): + a room (Kitchen, Bathroom… or any name), then for each
   room what needs doing, its length, width and height in metres – the floor, ceiling and wall areas and the length round
   the edge (skirting, coving) are worked out as you type – and photos, taken with the app's camera (several at a time)
   or chosen. Photos are saved as soon as they're taken. 📄 Make the PDF puts it all on the letterhead, room by room.
   James (Dec 2026): "i have add a note page or worktop design or scaffold allow me to attach that onto a room or part
   of the house. All information should go in the pdf and the information for estimating should come up easily with just
   what i need for that": 📎 Attach on each room (or Whole house / Outside) picks the client's notebook pages, worktop
   designs, scaffold designs and door & window surveys; they show on the room (tap to open) and go in the PDF (pages as
   pictures). 🧮 For estimating shows just what's needed to price it: each room's work, sizes and areas, what's attached,
   the totals, and the site checklist answers that change the price – with 📋 Copy.
   Kept on the client record (todos/{client}: rooms [{ id, name, l, w, h, todo, photos: [asset ids],
   att: [{ t: "page" | "wtd" | "scf" | "dws", id, name }] }]). */
const RMS = (() => {
  const QUICK = [
    "Whole house",
    "Kitchen",
    "Living room",
    "Dining room",
    "Bedroom",
    "Bathroom",
    "En-suite",
    "WC",
    "Hall",
    "Landing",
    "Stairs",
    "Utility",
    "Conservatory",
    "Loft",
    "Garage",
    "Outside",
  ];
  const num = (v) => {
    const n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) && n > 0 ? n : 0;
  };
  const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
  function areas(r) {
    const l = num(r.l),
      w = num(r.w),
      h = num(r.h);
    return {
      floor: l && w ? l * w : 0,
      edge: l && w ? 2 * (l + w) : 0,
      walls: l && w && h ? 2 * (l + w) * h : 0,
    };
  }
  function calcTxt(r) {
    const a = areas(r);
    if (!a.floor) return "Put in the length and width for the areas";
    return (
      `Floor and ceiling ${f1(a.floor)} m² each · Round the edge ${f1(a.edge)} m` +
      (a.walls
        ? ` · Walls ${f1(a.walls)} m² (before doors and windows)`
        : " · Add the height for the walls")
    );
  }
  const roomsOf = (c) => JSON.parse(JSON.stringify(c.rooms || []));
  function statusTxt(c) {
    const n = (c.rooms || []).length;
    return n ? String(n) : "";
  }
  async function save(c, rooms) {
    await S.db.doc("todos/" + c.id).update({ rooms, updated: Date.now() });
    c.rooms = rooms;
    const i = (S.clients || []).findIndex((x) => x.id === c.id);
    if (i >= 0) S.clients[i] = Object.assign({}, S.clients[i], { rooms });
  }
  function totTxt(L) {
    if (!L.length) return "No rooms yet – add the first one below.";
    const fl = L.reduce((s, r) => s + areas(r).floor, 0),
      wl = L.reduce((s, r) => s + areas(r).walls, 0);
    return (
      L.length +
      " room" +
      (L.length === 1 ? "" : "s") +
      (fl ? ` · floor ${f1(fl)} m²` : "") +
      (wl ? ` · walls ${f1(wl)} m²` : "")
    );
  }
  const ATT_ICON = { page: "📝", dw: "✏️", wtd: "🪨", scf: "🏗️", dws: "🪟" };
  const ATT_KIND = {
    page: "Notebook page",
    dw: "Drawing",
    wtd: "Worktop design",
    scf: "Scaffold design",
    dws: "Door & window survey",
  };
  /* what can be attached for this client: their notebook pages and sketches, worktop and scaffold designs, door &
     window surveys */
  async function attCands(c) {
    const out = [];
    (c.media || [])
      .filter((m) => m.kind === "page" || m.kind === "sketch")
      .forEach((m, i) =>
        out.push({
          t: "page",
          id: m.id,
          name:
            (m.note || (m.kind === "page" ? "Notebook page" : "Sketch") + " " + (i + 1)) +
            (m.at
              ? " · " +
                new Date(m.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
              : ""),
        }),
      );
    /* drawings made for them (✏️ Draw this room, or in ✏️ Drawings on their site) */
    (S.mine.photos || [])
      .filter(
        (p) =>
          p.kind === "sketch" &&
          p.assetId &&
          (p.clientId === c.id || (c.site && p.site && p.site === c.site)),
      )
      .forEach((p) => out.push({ t: "dw", id: p.id, img: p.assetId, name: p.title || "Drawing" }));
    (S.worktops || [])
      .filter((d) => d.clientId === c.id)
      .forEach((d) => out.push({ t: "wtd", id: d.id, name: d.name || "Worktop design" }));
    try {
      (await scfAll())
        .filter((d) => d.clientId === c.id)
        .forEach((d) =>
          out.push({ t: "scf", id: d.id, name: d.name || d.title || "Scaffold design" }),
        );
    } catch (e) {}
    (S.winSurveys || [])
      .filter((r) => r.clientId === c.id)
      .forEach((r) =>
        out.push({
          t: "dws",
          id: r.id,
          name:
            (r.name || "Door & window survey") +
            ((r.items || []).length
              ? " · " + r.items.length + " item" + (r.items.length === 1 ? "" : "s")
              : ""),
        }),
      );
    return out;
  }
  const attHtml = (r) =>
    (r.att || [])
      .map(
        (a, i) =>
          `<span class="rms-att"><button type="button" class="rms-atto" data-i="${i}" aria-label="Open ${esc(a.name)}">${ATT_ICON[a.t] || "📎"} ${esc(a.name)}</button><button type="button" class="rms-attx" data-i="${i}" aria-label="Take ${esc(a.name)} off this room">✕</button></span>`,
      )
      .join("");
  /* open an attached page or design */
  async function attOpen(c, a) {
    if (a.t === "page") return openFile(a.id, a.name + ".png", "image/png");
    if (a.t === "dw") {
      const p = (S.mine.photos || []).find((x) => x.id === a.id);
      if (p) return drawOpen(p);
    }
    if (a.t === "wtd") {
      const d = (S.worktops || []).find((x) => x.id === a.id);
      if (d) return wtdEdit(JSON.parse(JSON.stringify(d)), false);
    }
    if (a.t === "scf")
      try {
        const d = (await scfAll()).find((x) => x.id === a.id);
        if (d) return scfOther(d.id, d);
      } catch (e) {}
    if (a.t === "dws") {
      const d = (S.winSurveys || []).find((x) => x.id === a.id);
      if (d) return DWS.open(d);
    }
    toast("That " + (ATT_KIND[a.t] || "item").toLowerCase() + " has been removed");
  }
  /* pick what to attach to a room */
  async function attPick(c, r, done) {
    const d = document.createElement("div");
    d.className = "dimask rms-apk";
    d.style.zIndex = "160";
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Attach to ${esc(r.name || "this room")}"><b>📎 Attach to ${esc(r.name || "this room")}</b><div class="who">Getting ${esc(c.name || "their")}'s pages and designs…</div></div>`;
    document.body.appendChild(d);
    const L = await attCands(c);
    const on = new Set((r.att || []).map((a) => a.t + ":" + a.id));
    d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Attach to ${esc(r.name || "this room")}"><b>📎 Attach to ${esc(r.name || "this room")}</b>
      ${L.length ? `<div class="who">Tap the ones that go with this room.</div><div class="rms-alist">${L.map((a) => `<button type="button" class="rms-ai" data-k="${esc(a.t + ":" + a.id)}" aria-pressed="${on.has(a.t + ":" + a.id)}">${a.t === "page" || a.img ? `<img src="${blobUrl(a.img || a.id)}" alt="" loading="lazy">` : `<span class="rms-aic">${ATT_ICON[a.t]}</span>`}<span><b>${esc(a.name)}</b><small class="who">${esc(ATT_KIND[a.t])}</small></span></button>`).join("")}</div>` : `<div class="who">Nothing to attach yet. Tap ✏️ Draw this room, or make a notebook page, worktop design, scaffold design or door &amp; window survey for ${esc(c.name || "them")} first (on their page, or from ✎ Edit enquiry), then attach it here.</div>`}
      <div class="dimbtns"><button type="button" class="btn rms-ac">Cancel</button>${L.length ? '<button type="button" class="btn primary rms-ok">Attach</button>' : ""}</div></div>`;
    d.querySelector(".rms-ac").onclick = () => d.remove();
    d.querySelectorAll(".rms-ai").forEach(
      (b) =>
        (b.onclick = () =>
          b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"))),
    );
    const ok = d.querySelector(".rms-ok");
    if (ok)
      ok.onclick = () => {
        const pick = [...d.querySelectorAll('.rms-ai[aria-pressed="true"]')].map(
          (b) => b.dataset.k,
        );
        r.att = L.filter((a) => pick.includes(a.t + ":" + a.id)).map((a) => ({
          t: a.t,
          id: a.id,
          name: a.name,
        }));
        d.remove();
        done();
      };
  }
  const phHtml = (r) =>
    (r.photos || [])
      .map(
        (id) =>
          `<span class="rms-ph"><button type="button" class="rms-phv" data-a="${esc(id)}" aria-label="Look at this photo"><img src="${blobUrl(id)}" alt="" loading="lazy"></button><button type="button" class="rms-phm" data-a="${esc(id)}" aria-label="Put sizes on this photo">📏</button><button type="button" class="rms-phx" data-a="${esc(id)}" aria-label="Take this photo off">✕</button></span>`,
      )
      .join("");
  const roomHtml = (r) => `<div class="card rms-room" data-id="${esc(r.id)}">
      <div class="rms-head"><input class="rms-name" maxlength="50" value="${esc(r.name || "")}" placeholder="Room name" aria-label="Room name"><button type="button" class="linkdanger rms-x">✕ Remove</button></div>
      <label>What needs doing<textarea class="rms-todo" maxlength="2000" placeholder="e.g. Take out old units, new kitchen, replaster the back wall, new lights">${esc(r.todo || "")}</textarea></label>
      <div class="rms-dims"><label>Length (m)<input class="rms-l" inputmode="decimal" maxlength="6" value="${esc(r.l || "")}" placeholder="e.g. 3.6"></label><label>Width (m)<input class="rms-w" inputmode="decimal" maxlength="6" value="${esc(r.w || "")}" placeholder="e.g. 4.2"></label><label>Height (m)<input class="rms-h" inputmode="decimal" maxlength="6" value="${esc(r.h || "")}" placeholder="e.g. 2.4"></label></div>
      <div class="who rms-calc">${esc(calcTxt(r))}</div>
      <div class="rms-phs">${phHtml(r)}</div>
      <div class="rms-atts">${attHtml(r)}</div>
      <div class="rms-btns"><button type="button" class="btn primary rms-cam">📷 Take photos</button><button type="button" class="btn rms-drawb">✏️ Draw this room</button><button type="button" class="btn rms-attb">📎 Attach a page or design</button><label class="btn rms-pick">🖼 Choose photos<input type="file" accept="image/*" multiple data-cam="1" aria-label="Choose photos for this room"></label><span class="who rms-up"></span></div>
    </div>`;
  function open(c0) {
    const c = (S.clients || []).find((x) => x.id === c0.id) || c0;
    let L = roomsOf(c);
    const read = () =>
      document.querySelectorAll(".rms-room").forEach((el) => {
        const r = L.find((y) => y.id === el.dataset.id);
        if (!r) return;
        r.name = el.querySelector(".rms-name").value.trim();
        r.todo = el.querySelector(".rms-todo").value.trim();
        r.l = el.querySelector(".rms-l").value.trim();
        r.w = el.querySelector(".rms-w").value.trim();
        r.h = el.querySelector(".rms-h").value.trim();
      });
    const draw = (focusId) => {
      openSheet(
        `<h3 id="sheettitle">🏠 Room by room – ${esc(c.name || "")}</h3>
        <div class="who">For each room: what needs doing, its sizes and photos. Sizes in metres – the areas are worked out for you.</div>
        <div class="rms-tot" id="rms-tot">${esc(totTxt(L))}</div>
        <div class="rms-list">${L.map(roomHtml).join("")}</div>
        <div class="flabel">＋ Add a room</div>
        <div class="rms-quick">${QUICK.map((n) => `<button type="button" class="pillbtn rms-q" data-n="${esc(n)}">${esc(n)}</button>`).join("")}<button type="button" class="pillbtn rms-q" data-n="">✏️ Another…</button></div>
        ${L.length ? `<div class="actions"><button type="button" class="btn primary" id="rms-est">🧮 For estimating</button><button type="button" class="btn" id="rms-pdf">📄 Make the PDF</button></div>` : ""}
        ${formFoot(false, "Save")}`,
        async () => {
          read();
          try {
            await save(c, L);
            closeForm();
            toast("Rooms saved");
            render();
          } catch (e) {
            showErr("Couldn't save. Check your connection.");
          }
        },
      );
      document.querySelectorAll(".rms-q").forEach(
        (b) =>
          (b.onclick = () => {
            read();
            let name = b.dataset.n;
            /* a second bedroom is Bedroom 2 */
            if (name) {
              const n = L.filter((r) => r.name === name || r.name.startsWith(name + " ")).length;
              if (n) name += " " + (n + 1);
            }
            const r = { id: newId(), name, todo: "", l: "", w: "", h: "", photos: [] };
            L.push(r);
            draw(r.id);
          }),
      );
      document.querySelectorAll(".rms-room").forEach((el) => wireRoom(el));
      if ($("rms-est"))
        $("rms-est").onclick = () => {
          read();
          estView(c, L);
        };
      if ($("rms-pdf"))
        $("rms-pdf").onclick = async () => {
          read();
          toast("Making the PDF…");
          try {
            const out = await pdf(c, L);
            await S.dl.save({ filename: out.fn, data: out.blob });
          } catch (e) {
            toast("Couldn't make the PDF");
          }
        };
      if (focusId) {
        const el = document.querySelector(`.rms-room[data-id="${focusId}"]`);
        if (el) {
          el.scrollIntoView({ block: "center" });
          const f = el.querySelector(
            el.querySelector(".rms-name").value ? ".rms-todo" : ".rms-name",
          );
          setTimeout(() => f.focus(), 80);
        }
      }
    };
    const wireRoom = (el) => {
      const r = L.find((y) => y.id === el.dataset.id);
      if (!r) return;
      const recalc = () => {
        read();
        el.querySelector(".rms-calc").textContent = calcTxt(r);
        $("rms-tot").textContent = totTxt(L);
      };
      el.querySelectorAll(".rms-l,.rms-w,.rms-h").forEach((i) => (i.oninput = recalc));
      el.querySelector(".rms-x").onclick = (e) => {
        const b = e.currentTarget;
        if (b.dataset.armed !== "1") {
          b.dataset.armed = "1";
          b.textContent = "Sure? Tap again";
          return;
        }
        read();
        L = L.filter((y) => y.id !== r.id);
        draw();
      };
      const phWire = () => {
        el.querySelectorAll(".rms-phv").forEach(
          (b) =>
            (b.onclick = () =>
              openFile(b.dataset.a, (r.name || "Room") + " photo.jpg", "image/jpeg")),
        );
        /* 📏 sizes on a photo: the mark-up opens on ↔ Measure – drag along a wall, type 2.4 m – and the marked-up
           photo takes the place of the plain one (James, Dec 2026) */
        el.querySelectorAll(".rms-phm").forEach(
          (b) =>
            (b.onclick = () => {
              const old = b.dataset.a;
              read();
              openMarkup(
                blobUrl(old),
                async (out) => {
                  try {
                    const up = await uploadFile(out, "room-sizes.jpg");
                    const id = up && up.id ? up.id : up;
                    r.photos = (r.photos || []).map((x) => (x === old ? id : x));
                    el.querySelector(".rms-phs").innerHTML = phHtml(r);
                    phWire();
                    read();
                    await save(c, L);
                    toast("Sizes saved on the photo");
                  } catch (e) {
                    toast(uploadErr(e));
                  }
                },
                "📏 Sizes – " + (r.name || "Room"),
                { tool: "dim", done: "Save" },
              );
            }),
        );
        el.querySelectorAll(".rms-phx").forEach(
          (b) =>
            (b.onclick = () => {
              if (b.dataset.armed !== "1") {
                b.dataset.armed = "1";
                b.textContent = "Sure?";
                return;
              }
              read();
              r.photos = (r.photos || []).filter((x) => x !== b.dataset.a);
              el.querySelector(".rms-phs").innerHTML = phHtml(r);
              phWire();
            }),
        );
      };
      phWire();
      const attWire = () => {
        el.querySelectorAll(".rms-atto").forEach(
          (b) =>
            (b.onclick = async () => {
              const a = (r.att || [])[+b.dataset.i];
              if (!a) return;
              read();
              try {
                await save(c, L);
              } catch (e) {}
              /* opening something attached: don't jump back into the enquiry over it */
              setSheetBackTo(null);
              closeForm();
              attOpen(c, a);
            }),
        );
        el.querySelectorAll(".rms-attx").forEach(
          (b) =>
            (b.onclick = () => {
              read();
              r.att = (r.att || []).filter((_, i) => i !== +b.dataset.i);
              el.querySelector(".rms-atts").innerHTML = attHtml(r);
              attWire();
            }),
        );
      };
      attWire();
      el.querySelector(".rms-attb").onclick = () =>
        attPick(c, r, () => {
          el.querySelector(".rms-atts").innerHTML = attHtml(r);
          attWire();
        });
      /* draw the room: the drawing is kept in ✏️ Drawings (marked as theirs) and attached to this room straight away */
      el.querySelector(".rms-drawb").onclick = () => {
        if (!S.assets) return toast(uploadErr({ code: "not_granted" }));
        read();
        openNotePage({
          title: [r.name || "Room", c.name].filter(Boolean).join(" – "),
          pro: ownerMode(),
          canSend: false,
          site: c.site || "",
          /* with the length and width in, it starts as a quick floor plan of the room to scale */
          json: npRoomDoc({ name: r.name, l: num(r.l), w: num(r.w), site: c.site }) || undefined,
          onSave: async (res) => {
            const p = await drawSaveNew(res, { quiet: true, extra: { clientId: c.id } });
            if (!p) return;
            r.att = (r.att || []).concat([{ t: "dw", id: p.id, name: p.title || "Drawing" }]);
            el.querySelector(".rms-atts").innerHTML = attHtml(r);
            attWire();
            read();
            try {
              await save(c, L);
            } catch (e) {}
          },
        });
      };
      /* photos are saved straight away, with the rooms as they are, so nothing is lost if the form is closed */
      const add = async (files) => {
        if (!files.length) return;
        if (!S.assets) return toast(uploadErr({ code: "not_granted" }));
        const st = el.querySelector(".rms-up");
        let n = 0;
        for (const f of files) {
          st.textContent = `Saving photo ${++n} of ${files.length}…`;
          try {
            let b = f;
            try {
              b = await shrinkImage(f, 1600);
            } catch (x) {}
            const a = await uploadFile(b, (r.name || "Room") + ".jpg");
            r.photos = (r.photos || []).concat([a.id]);
            el.querySelector(".rms-phs").innerHTML = phHtml(r);
            phWire();
          } catch (x) {
            toast(
              x && x.message === "decode"
                ? 'A photo couldn\'t be opened. Set the camera to JPG ("Most Compatible" on iPhone).'
                : uploadErr(x),
            );
          }
        }
        st.textContent = "";
        read();
        try {
          await save(c, L);
        } catch (x) {}
      };
      el.querySelector(".rms-cam").onclick = () =>
        qcamOpen({ multi: true, onDone: (fs) => add(fs) });
      const pick = el.querySelector(".rms-pick input");
      pick.onchange = () => {
        const fs = [...(pick.files || [])];
        pick.value = "";
        add(fs);
      };
    };
    draw();
  }
  /* 🧮 For estimating: just what's needed to price it */
  function estText(c, L) {
    const T = { floor: 0, walls: 0, edge: 0 };
    const out = [];
    for (const r of L) {
      const a = areas(r);
      T.floor += a.floor;
      T.walls += a.walls;
      T.edge += a.edge;
      const dims = [num(r.l), num(r.w), num(r.h)].filter(Boolean);
      out.push({
        name: r.name || "Room",
        todo: r.todo || "",
        size: dims.length ? dims.join(" × ") + " m" : "",
        nums: a.floor
          ? [
              ["Floor", f1(a.floor) + " m²"],
              ["Ceiling", f1(a.floor) + " m²"],
              a.walls ? ["Walls", f1(a.walls) + " m²"] : null,
              ["Skirting / coving", f1(a.edge) + " m"],
            ].filter(Boolean)
          : [],
        att: (r.att || []).map((x) => (ATT_ICON[x.t] || "") + " " + x.name),
        photos: (r.photos || []).length,
      });
    }
    /* the site checklist answers – they can change the price (skip, scaffold, access, asbestos…) */
    const chk = SCHK.lines(c).flatMap((g) => g[1]);
    return { rooms: out, T, chk, notes: JBN.textOf(c).trim() };
  }
  function estView(c, L) {
    const E = estText(c, L);
    const txt = [
      "For estimating – " + (c.name || "") + (c.work ? " (" + c.work + ")" : ""),
      "",
      ...(E.notes ? ["JOB NOTES", E.notes, ""] : []),
      ...E.rooms
        .flatMap((r) => [
          r.name.toUpperCase() + (r.size ? "  " + r.size : ""),
          r.todo ? "Work: " + r.todo : "",
          r.nums.length ? r.nums.map(([l, v]) => l + " " + v).join(" · ") : "",
          r.att.length ? "Attached: " + r.att.join(", ") : "",
          "",
        ])
        .filter((x, i, a) => x || (a[i - 1] && a[i - 1] !== "")),
      "TOTALS  Floor " +
        f1(E.T.floor) +
        " m² · Walls " +
        f1(E.T.walls) +
        " m² · Skirting / coving " +
        f1(E.T.edge) +
        " m",
      ...(E.chk.length ? ["", "SITE", ...E.chk.map(([l, a]) => l + ": " + a)] : []),
    ].join("\n");
    const d = document.createElement("div");
    d.className = "dimask rms-estm";
    d.style.zIndex = "160";
    d.innerHTML = `<div class="dimbox rms-estb" role="dialog" aria-labelledby="rms-eh"><b id="rms-eh">🧮 For estimating – ${esc(c.name || "")}</b>
      ${E.notes ? `<div class="rms-er"><b>🗒️ Job notes</b><div class="rms-ew rms-ejn">${esc(E.notes)}</div></div>` : ""}
      ${E.rooms
        .map(
          (
            r,
          ) => `<div class="rms-er"><div class="rms-erh"><b>${esc(r.name)}</b>${r.size ? `<span>${esc(r.size)}</span>` : ""}</div>
        ${r.todo ? `<div class="rms-ew">${esc(r.todo)}</div>` : ""}
        ${r.nums.length ? `<div class="rms-en">${r.nums.map(([l, v]) => `<span><small>${esc(l)}</small><b>${esc(v)}</b></span>`).join("")}</div>` : '<div class="who">No sizes yet</div>'}
        ${r.att.length ? `<div class="who">📎 ${esc(r.att.join(" · "))}</div>` : ""}</div>`,
        )
        .join("")}
      <div class="rms-et"><b>Totals</b><div class="rms-en"><span><small>Floor</small><b>${f1(E.T.floor)} m²</b></span><span><small>Walls</small><b>${f1(E.T.walls)} m²</b></span><span><small>Skirting / coving</small><b>${f1(E.T.edge)} m</b></span></div></div>
      ${E.chk.length ? `<div class="rms-er"><b>Site</b>${E.chk.map(([l, a]) => `<div class="rms-ec"><span>${esc(l)}</span><b>${esc(a)}</b></div>`).join("")}</div>` : ""}
      <div class="dimbtns"><button type="button" class="btn" id="rms-ecopy">📋 Copy</button><button type="button" class="btn primary" id="rms-eok">Close</button></div></div>`;
    document.body.appendChild(d);
    dlgEsc(d);
    d.querySelector("#rms-eok").onclick = () => d.remove();
    d.querySelector("#rms-ecopy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(txt);
        toast("Copied – paste it into your estimate or notes");
      } catch (e) {
        toast("Couldn't copy");
      }
    };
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
  async function pdf(c, L, o = {}) {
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
        .replace(/²/g, "2")
        .replace(/ · /g, " - ")
        .replace(/[^\x20-\x7E£\n]/g, "");
    if (!LH.pics) {
      doc.setFillColor(...RED);
      doc.rect(0, 0, W, 5, "F");
      try {
        await pdfLogo(doc, W - M, 10, 46, 20);
      } catch (e) {}
    }
    const top = LH.top || 22;
    const bot = LH.pics ? LH.bot : 282;
    let y = LH.top || 34;
    const room = (h) => {
      if (y + h > bot) {
        doc.addPage();
        y = top;
      }
    };
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...RED);
    doc.text(o.job ? "Job pack" : "Room by room", M, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    doc.text(
      clean(
        [
          c.name,
          c.site ? siteLabel(c.site) : c.address,
          totTxt(L).replace(/m²/g, "m2").replace(/ · /g, ", "),
        ]
          .filter(Boolean)
          .join("  -  "),
      ),
      M,
      y,
    );
    y += 9;
    /* James (Dec 2026): the job pack – everything about the job in one PDF, opened from the top of the client page
       (Job to cost onwards) and from an estimate. The client and the job first, then the notes, rooms and checklist. */
    if (o.job) {
      const addr = [String(c.address || "").replace(/\s*\n\s*/g, ", "), c.postcode]
        .filter(Boolean)
        .join(" ");
      const stg = (CL_STAGES.find((s) => s[0] === c.stage) || [])[1];
      const kv = [
        ["Client", c.name],
        ["Phone", c.phone],
        ["Email", c.email],
        ["Address", addr],
        ["what3words", c.w3w ? "///" + c.w3w : ""],
        ["Stage", stg],
        ["Work", c.work],
        ["What they want done", c.desc],
        ["Budget", c.budget],
        ["Timescale", c.timescale],
        ["Planning / drawings", c.planning],
        [
          "Visit",
          c.visit && c.visit.date ? shortDay(c.visit.date) + " " + (c.visit.time || "") : "",
        ],
        ["Estimate", c.quote ? gbp(+c.quote) : ""],
        ["Site in the app", c.site ? siteLabel(c.site) : ""],
        ...EHS.rows(c),
      ].filter((r) => r[1] && String(r[1]).trim());
      room(20);
      doc.setDrawColor(...RED);
      doc.setLineWidth(0.4);
      doc.line(M, y - 4, M + CW, y - 4);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(17, 17, 17);
      doc.text("The job", M, y + 1.5);
      y += 8;
      doc.setFontSize(9.5);
      for (const [l, a] of kv) {
        const t = doc.splitTextToSize(clean(a), CW - 46);
        room(t.length * 4.4 + 1.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(60, 60, 60);
        doc.text(clean(l), M, y);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(17, 17, 17);
        doc.text(t, M + 46, y);
        y += t.length * 4.4 + 1.5;
      }
      y += 8;
    }
    /* 🗒️ Job notes (clients/job-notes.js), before the rooms */
    const jn = JBN.textOf(c).trim();
    if (jn) {
      room(16);
      doc.setDrawColor(...RED);
      doc.setLineWidth(0.4);
      doc.line(M, y - 4, M + CW, y - 4);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(17, 17, 17);
      doc.text("Job notes", M, y + 1.5);
      y += 8;
      doc.setFontSize(9.5);
      for (const para of clean(jn).split("\n")) {
        const head = /^[^:]{2,40}:$/.test(para.trim());
        doc.setFont("helvetica", head ? "bold" : "normal");
        doc.setTextColor(...(head ? RED : [17, 17, 17]));
        const t = para.trim() ? doc.splitTextToSize(para, CW) : [""];
        for (const ln of t) {
          room(4.6);
          doc.text(ln, M, y);
          y += para.trim() ? 4.6 : 2.4;
        }
      }
      y += 8;
    }
    const pw = (CW - 6) / 2;
    for (const r of L) {
      const a = areas(r);
      const todo = r.todo ? doc.splitTextToSize(clean(r.todo), CW) : [];
      room(16 + todo.length * 4.6);
      doc.setDrawColor(...RED);
      doc.setLineWidth(0.4);
      doc.line(M, y - 4, M + CW, y - 4);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(17, 17, 17);
      doc.text(clean(r.name || "Room"), M, y + 1.5);
      y += 7;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(70, 70, 70);
      const dims = [
        num(r.l) && "Length " + num(r.l) + " m",
        num(r.w) && "width " + num(r.w) + " m",
        num(r.h) && "height " + num(r.h) + " m",
      ]
        .filter(Boolean)
        .join(", ");
      if (dims) {
        doc.text(clean(dims), M, y);
        y += 4.6;
      }
      if (a.floor) {
        doc.text(
          clean(
            `Floor and ceiling ${f1(a.floor)} m2 each - round the edge ${f1(a.edge)} m` +
              (a.walls ? ` - walls ${f1(a.walls)} m2 (before doors and windows)` : ""),
          ),
          M,
          y,
        );
        y += 4.6;
      }
      if (todo.length) {
        y += 1.5;
        doc.setFont("helvetica", "bold");
        doc.setTextColor(17, 17, 17);
        doc.text("What needs doing", M, y);
        y += 4.6;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        todo.forEach((t) => {
          room(5);
          doc.text(t, M, y);
          y += 4.6;
        });
      }
      y += 2;
      const ph = r.photos || [];
      for (let i = 0; i < ph.length; i += 2) {
        const imgs = [];
        for (const id of ph.slice(i, i + 2)) {
          try {
            const u = await toData(id);
            const pr = doc.getImageProperties(u);
            imgs.push({ u, h: Math.min(70, (pw * pr.height) / pr.width) });
          } catch (e) {}
        }
        if (!imgs.length) continue;
        const h = Math.max(...imgs.map((m) => m.h));
        room(h + 4);
        imgs.forEach((m, k) => doc.addImage(m.u, "JPEG", M + k * (pw + 6), y, pw, m.h));
        y += h + 4;
      }
      /* what's attached: the names, and notebook pages as pictures */
      const at = r.att || [];
      if (at.length) {
        room(10);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(17, 17, 17);
        doc.text("Attached", M, y);
        y += 4.6;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        for (const a of at) {
          room(5);
          doc.text(clean("- " + (ATT_KIND[a.t] || "") + ": " + a.name), M, y);
          y += 4.6;
        }
        for (const a of at.filter((x) => x.t === "page" || x.t === "dw")) {
          try {
            const pid =
              a.t === "dw"
                ? ((S.mine.photos || []).find((p) => p.id === a.id) || {}).assetId
                : a.id;
            if (!pid) continue;
            const u = await toData(pid);
            const pr = doc.getImageProperties(u);
            const iw = Math.min(CW, 140),
              ih = Math.min(170, (iw * pr.height) / pr.width);
            room(ih + 4);
            doc.addImage(
              u,
              /^data:image\/jpe?g/.test(u) ? "JPEG" : "PNG",
              M,
              y,
              (ih * pr.width) / pr.height,
              ih,
            );
            y += ih + 4;
          } catch (e) {}
        }
      }
      y += 8;
    }
    /* the site checklist, if there is one (clients/site-check.js) */
    const sc = SCHK.lines(c);
    if (sc.length) {
      room(20);
      doc.setDrawColor(...RED);
      doc.setLineWidth(0.4);
      doc.line(M, y - 4, M + CW, y - 4);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(17, 17, 17);
      doc.text("Site checklist", M, y + 1.5);
      y += 8;
      for (const [h, rows] of sc) {
        room(10);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(...RED);
        doc.text(clean(h), M, y);
        y += 5;
        doc.setFontSize(9.5);
        for (const [l, a] of rows) {
          const t = doc.splitTextToSize(clean(a), CW - 62);
          room(t.length * 4.4 + 1);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(60, 60, 60);
          doc.text(doc.splitTextToSize(clean(l), 58), M, y);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(17, 17, 17);
          doc.text(t, M + 62, y);
          y += Math.max(t.length, doc.splitTextToSize(clean(l), 58).length) * 4.4 + 1;
        }
        y += 3;
      }
    }
    lhFinish(doc, LH);
    return {
      blob: doc.output("blob"),
      fn:
        `${o.job ? "Job pack" : "Room by room"} ${clean(c.name || "")}`
          .replace(/[^\w\s-]/g, "")
          .trim() + ".pdf",
    };
  }
  /* 📄 Job PDF: make the job pack and open it (save bar with Print), or show it here if saving fails */
  async function jobPdf(c) {
    if (!c) return;
    toast("Making the job PDF…");
    let out;
    try {
      out = await pdf(c, roomsOf(c), { job: 1 });
    } catch (e) {
      toast("Couldn't make the PDF");
      return;
    }
    try {
      if (!S.dl) throw new Error("no dl");
      await S.dl.save({ filename: out.fn, data: out.blob });
    } catch (e) {
      if (!(e && e.code === "declined")) pdfShow(out.blob, out.fn);
    }
  }
  return {
    open,
    statusTxt,
    pdf,
    jobPdf,
    areas,
    estView: (c) => estView(c, roomsOf(c)),
    estText,
  };
})();
