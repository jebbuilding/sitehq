/* ================= SITE CHECKLIST: the things to check at the first visit – access, services, the building ================= */
import { PROP } from "./property-info.js";
import { esc, toast } from "../core/helpers.js";
import { closeForm, formFoot, openSheet, showErr } from "../core/sheet.js";
import { S } from "../core/state.js";
import { render } from "../core/tabs-week.js";
export { SCHK };
/* James (Dec 2026), from the ideas for 📝 New enquiry: a short checklist for the first visit, so nothing is forgotten –
   parking, room for a skip or scaffold, how wide the way in is, the stopcock, gas meter, fuse board and drains, how old
   the house is (built before 2000: check for asbestos before anything is taken out), listed or in a conservation area, a
   party wall notice, pets, working times. Each has Yes / No / Not sure (or a few words) and a note. On a client's page
   📋 Site checklist (with how many are done), or from New enquiry (saves first). It goes at the end of the 🏠 Room by
   room PDF. Kept on the client record (todos/{client}: siteCheck { key: { v, note } }). */
const SCHK = (() => {
  const YN = ["Yes", "No", "Not sure"];
  const GROUPS = [
    [
      "🚐 Access and parking",
      [
        ["park", "Parking for our vans", YN, "e.g. on the drive, permit needed"],
        [
          "skip",
          "Room for a skip",
          ["On the drive", "On the road (permit)", "No room", "Not sure"],
          "",
        ],
        ["scaf", "Room for scaffold", YN, "e.g. needs a licence on the pavement"],
        [
          "gate",
          "Way in round the back",
          ["Side gate", "Through the house", "No way round", "Not sure"],
          "How wide – e.g. 0.9 m",
        ],
        ["nbr", "Neighbours to let know", YN, "e.g. shared drive at no. 14"],
      ],
    ],
    [
      "🔧 Services",
      [
        ["drain", "Drains and manholes", null, "Where they run – e.g. manhole by the back door"],
        ["util", "We can use their water, power and toilet", YN, ""],
      ],
    ],
    [
      "🏠 The building",
      [
        [
          "age",
          "When it was built (about)",
          ["Before 1950", "1950–1999", "2000 or later", "Not sure"],
          "",
        ],
        ["listed", "Listed building", YN, ""],
        ["cons", "In a conservation area", YN, ""],
        ["party", "Party wall notice needed", YN, "e.g. steel into the wall with no. 12"],
        ["plan", "Planning or building regs needed", YN, ""],
      ],
    ],
    [
      "👪 Living with the work",
      [
        ["occ", "Living in during the work", YN, ""],
        ["pets", "Pets", YN, "e.g. dog – keep the gate shut"],
        ["times", "Working times", null, "e.g. not before 8, quiet after 4"],
      ],
    ],
  ];
  const ALL = GROUPS.flatMap((g) => g[1]);
  const valOf = (c) => JSON.parse(JSON.stringify(c.siteCheck || {}));
  const done = (v) => ALL.filter(([k]) => v[k] && (v[k].v || v[k].note)).length;
  function statusTxt(c) {
    const n = done(c.siteCheck || {});
    return n ? n + "/" + ALL.length : "";
  }
  /* built before 2000, or not sure: a reminder about asbestos */
  const asb = (v) => v.age && ["Before 1950", "1950–1999", "Not sure"].includes(v.age.v);
  function open(c0) {
    const c = (S.clients || []).find((x) => x.id === c0.id) || c0;
    const V = valOf(c);
    /* the 🏠 Property services box moved here from New enquiry (James, Dec 2026). Stop cock, gas and fuse board
       answered on the checklist before are carried into it */
    const old = c.siteCheck || {};
    const note = (k) => (old[k] && (old[k].note || old[k].v)) || "";
    const prop = Object.assign(
      {},
      note("stop") ? { stopcock: note("stop") } : {},
      note("gas") ? { gas: note("gas") } : {},
      note("fuse") ? { boards: [{ where: note("fuse"), phase: "Single phase" }] } : {},
      c.prop || {},
    );
    const item = ([k, l, opts, ph]) => {
      const x = V[k] || {};
      return `<div class="schk-it" data-k="${k}"><div class="schk-l">${esc(l)}</div>
        ${opts ? `<div class="schk-ch" role="group" aria-label="${esc(l)}">${opts.map((o) => `<button type="button" class="pillbtn" data-v="${esc(o)}" aria-pressed="${x.v === o}">${esc(o)}</button>`).join("")}</div>` : ""}
        <input class="schk-n" maxlength="200" value="${esc(x.note || "")}" placeholder="${esc(ph || "Note (optional)")}" aria-label="${esc(l)} – note">
        ${k === "age" ? `<div class="notice warn schk-asb" ${asb(V) ? "" : "hidden"}>⚠️ Built before 2000 (or not sure): it may have asbestos – artex ceilings, floor tiles, boxing, old pipe lagging. Get a survey before anything is taken out.</div>` : ""}</div>`;
    };
    openSheet(
      `<h3 id="sheettitle">📋 Site checklist – ${esc(c.name || "")}</h3>
      <div class="who">Tap an answer, add a note if it helps. Leave anything that doesn't apply.</div>
      ${GROUPS.map(([h, L]) => `<div class="card schk-grp"><b>${h}</b>${L.map(item).join("")}</div>`).join("")}
      <div class="card schk-grp schk-prop">${PROP.formHtml(Object.assign({}, c, { prop }))}</div>
      ${formFoot(false, "Save")}`,
      async () => {
        const out = {};
        document.querySelectorAll(".schk-it").forEach((el) => {
          const on = el.querySelector('.schk-ch [aria-pressed="true"]');
          const v = on ? on.dataset.v : "";
          const note = el.querySelector(".schk-n").value.trim();
          if (v || note) out[el.dataset.k] = { v, note };
        });
        const pr = PROP.read() || c.prop || {};
        try {
          await S.db.doc("todos/" + c.id).update({ siteCheck: out, prop: pr, updated: Date.now() });
          c.siteCheck = out;
          c.prop = pr;
          const i = (S.clients || []).findIndex((x) => x.id === c.id);
          if (i >= 0) S.clients[i] = Object.assign({}, S.clients[i], { siteCheck: out, prop: pr });
          closeForm();
          toast("Site checklist saved");
          render();
        } catch (e) {
          showErr("Couldn't save. Check your connection.");
        }
      },
    );
    PROP.wire();
    document.querySelectorAll(".schk-it").forEach((el) => {
      el.querySelectorAll(".schk-ch button").forEach(
        (b) =>
          (b.onclick = () => {
            const on = b.getAttribute("aria-pressed") !== "true";
            el.querySelectorAll(".schk-ch button").forEach((x) =>
              x.setAttribute("aria-pressed", "false"),
            );
            b.setAttribute("aria-pressed", String(on));
            if (el.dataset.k === "age") {
              V.age = { v: on ? b.dataset.v : "" };
              el.querySelector(".schk-asb").hidden = !asb(V);
            }
          }),
      );
    });
  }
  /* for the 🏠 Room by room PDF: [[group, [[label, answer]]]] of what's filled in */
  function lines(c) {
    const v = c.siteCheck || {};
    return GROUPS.map(([h, L]) => [
      h.replace(/^\S+\s/, ""),
      L.filter(([k]) => v[k] && (v[k].v || v[k].note)).map(([k, l]) => [
        l,
        [v[k].v, v[k].note].filter(Boolean).join(" – "),
      ]),
    ])
      .filter((g) => g[1].length)
      .concat(PROP.lines(c).length ? [["Property services", PROP.lines(c)]] : [])
      .concat(
        asb(v)
          ? [
              [
                "Asbestos",
                [["Built before 2000", "Check for asbestos before anything is taken out"]],
              ],
            ]
          : [],
      );
  }
  return { open, statusTxt, lines };
})();
