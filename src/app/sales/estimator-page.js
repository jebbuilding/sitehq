/* ================= ESTIMATOR PAGE: the Job Pack Estimator inside SiteHQ, as it is, keeping its data in SiteHQ's database ================= */
import { clStage } from "../clients/clients.js";
import { $, toast } from "../core/helpers.js";
import { S, ownerMode } from "../core/state.js";
import { openViewer } from "../core/viewer.js";
import { blobUrl } from "../files/files.js";
import { getFileBlob } from "../files/in-app-files.js";
import { logoId } from "../photos/photos.js";
import { EJP_SRC } from "./estimator-src.js";
import { sbsBtnHtml, sbsOpen } from "./side-by-side.js";
import { myName } from "../survey/door-window-survey.js";
export { ejpDb, ejpEnquiries, ejpOpen };
/* James (Dec 2026): "bring the estimator into the app" – "move it in as it is". The Job Pack Estimator was its own
   claude.ai page with its own store. Here it runs unchanged (src/estimator/estimator.html, made into EJP_SRC by the
   build) in a frame that fills the screen, opened from 📐 Estimating. It asks for its platform the way it always did –
   window.claude.use("db" | "user" | "assets" | "downloads" | "sample" | "mcp") – and SiteHQ answers:
   - db: its shared records (the price list "materials/…", "meta/settings", supplier price requests "requests/…",
     "pr/all", "pr/suppliers", the drawing reader's "takeoffs/…" and "diag/log") are kept owner-only in SiteHQ's own
     database as todos/ejp~{its path with / as ~} (kind "ejp", ejpPath), and handed back to it in the same shape;
   - user: James, the owner; assets and downloads: SiteHQ's own (its saved drawings and PDFs);
   - sample (reading price lists and documents) where the platform has it; mcp: none – the background drawing reader
     (a Claude routine) only works in the old page, which says so itself.
   Its jobs, rates and company details stay on the device, as before (its own "jpe.*" browser storage).
   📥 Bring in from the old estimator: a file made by the old page's 📤 Move to SiteHQ (its jobs, rates, company
   details and its whole price list and settings) is read in here, once. */
const EJP_KIND = "ejp";
const ejpKey = (path) => "todos/ejp~" + String(path).replace(/\//g, "~");
const ejpStrip = (d) => {
  const o = Object.assign({}, d);
  delete o.kind;
  delete o.ejpPath;
  delete o.id;
  return o;
};
/* its db, on SiteHQ's */
function ejpDb() {
  const docSnap = (path, data) => ({
    id: String(path).split("/").pop(),
    exists: !!data,
    data: () => (data ? ejpStrip(data) : undefined),
  });
  /* every ejp record, kept up to date from one watch on todos */
  const subs = new Set();
  let all = null;
  let unsub = null;
  const ensure = () => {
    if (unsub) return;
    unsub = S.db.collection("todos").onSnapshot(
      (snap) => {
        const m = new Map();
        (snap.docs || []).forEach((d) => {
          const v = d.data ? d.data() : d;
          if (v && v.kind === EJP_KIND && v.ejpPath) m.set(v.ejpPath, v);
        });
        all = m;
        subs.forEach((f) => {
          try {
            f(all);
          } catch (e) {}
        });
      },
      (e) => subs.forEach((f) => f(null, e)),
    );
  };
  const watch = (f) => {
    subs.add(f);
    ensure();
    if (all) f(all);
    return () => subs.delete(f);
  };
  return {
    collection(name) {
      const pre = String(name).replace(/\/+$/, "") + "/";
      return {
        onSnapshot(cb, err) {
          return watch((m, e) => {
            if (!m) return err && err(e);
            const docs = [...m.entries()]
              .filter(([p]) => p.startsWith(pre) && !p.slice(pre.length).includes("/"))
              .map(([p, v]) => docSnap(p, v));
            cb({ docs, size: docs.length, empty: !docs.length, forEach: (f) => docs.forEach(f) });
          });
        },
      };
    },
    doc(path) {
      const key = ejpKey(path);
      const put = (data) =>
        S.db.doc(key).set(Object.assign({}, data, { kind: EJP_KIND, ejpPath: String(path) }));
      return {
        async get() {
          const d = await S.db.doc(key).get();
          const v = d && d.exists ? d.data() : null;
          return docSnap(path, v);
        },
        set: (data) => put(data),
        async update(patch) {
          const d = await S.db.doc(key).get();
          if (!d || !d.exists)
            throw { code: "invalid_argument", message: "No such record to update" };
          return put(Object.assign({}, d.data(), patch));
        },
        delete: () => S.db.doc(key).delete(),
        onSnapshot(cb, err) {
          return watch((m, e) => {
            if (!m) return err && err(e);
            cb(docSnap(path, m.get(String(path)) || null));
          });
        },
      };
    },
  };
}
/* James (Dec 2026): "does the job and documents take the information from a new enquiry" – yes: the clients and
   enquiries still on the go (enquiries first, newest first; each other job of theirs too), with the client, the site
   address, what they want, and every drawing, photo and document kept with them (their documents, photos and the job
   file's plans, photos and other files), for the estimator to fill a new job from. */
const EJP_TYPES = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
function ejpFileName(name, type, fallback) {
  let n =
    String(name || fallback)
      .replace(/[\\/:*?"<>|]+/g, " ")
      .trim() || fallback;
  if (!/\.[a-z0-9]{2,4}$/i.test(n))
    n += EJP_TYPES[type] || (/^image\//.test(type || "") ? ".jpg" : ".pdf");
  return n;
}
function ejpEnquiries() {
  const out = [];
  const addr = (c, site) =>
    site ||
    [String(c.address || "").replace(/\s*\n\s*/g, ", "), c.postcode].filter(Boolean).join(", ");
  const files = (c) => {
    const seen = new Set(),
      L = [];
    const add = (id, name, type, fb) => {
      if (!id || seen.has(id)) return;
      seen.add(id);
      L.push({ id, name: ejpFileName(name, type, fb), type: type || "" });
    };
    (c.docs || []).forEach((d, i) => add(d.assetId, d.name, d.type, "Document " + (i + 1)));
    (c.media || [])
      .filter((m) => !m.kind || m.kind === "photo" || m.kind === "sketch")
      .forEach((m, i) => add(m.id, m.name || m.note, "image/jpeg", "Photo " + (i + 1)));
    (S.jobFiles || [])
      .filter((f) => f.clientId === c.id)
      .forEach((f) =>
        (f.items || [])
          .filter((x) => !/quote/i.test(x.folder || ""))
          .forEach((x, i) => add(x.assetId, x.name, x.type, "File " + (i + 1))),
      );
    return L;
  };
  (S.clients || [])
    .filter((c) => c && c.name && !["lost", "done", "contact"].includes(c.stage))
    .sort(
      (a, b) =>
        (a.stage === "enquiry" ? 0 : 1) - (b.stage === "enquiry" ? 0 : 1) ||
        (b.created || 0) - (a.created || 0),
    )
    .forEach((c) => {
      const fl = files(c);
      const one = (id, j) => ({
        id,
        clientId: c.id,
        client: c.name,
        title: j.work || "",
        address: addr(c, j.site),
        /* the scope of works goes on the client's quote, so their budget stays out of it */
        summary: j.desc || j.work || "",
        budget: j.budget || "",
        stage: clStage(j.stage || c.stage),
        st: j.stage || c.stage || "",
        files: fl,
      });
      out.push(one(c.id, c));
      (c.moreJobs || [])
        .filter((j) => j && !["lost", "done"].includes(j.stage))
        .forEach((j) => out.push(one(c.id + "~" + j.id, j)));
    });
  return out;
}
/* what the estimator's window.claude.use() answers */
function ejpPlatform() {
  let db = null;
  const parentUse = (k) =>
    window.claude && typeof window.claude.use === "function"
      ? window.claude.use(k).catch(() => null)
      : Promise.resolve(null);
  return {
    __siteHQ: true,
    /* a new job can start from an enquiry (the estimator's New job asks which) */
    enquiries: () => ejpEnquiries(),
    fileBlob: (id) => getFileBlob(id),
    use(k) {
      if (k === "db") return Promise.resolve((db = db || ejpDb()));
      if (k === "user")
        return Promise.resolve({
          isOwner: () => true,
          canEdit: () => true,
          name: () => myName(),
        });
      if (k === "assets") return Promise.resolve(S.assets || null);
      if (k === "downloads")
        return Promise.resolve(S.dl && S.dl.save ? { save: (o) => S.dl.save(o) } : null);
      if (k === "sample") return parentUse("sample");
      return Promise.resolve(null);
    },
  };
}
/* the page in a frame that fills the screen: the estimator's own page, with SiteHQ as its platform */
function ejpOpen() {
  if (!ownerMode()) return;
  setEjpPlatform(ejpPlatform());
  openViewer(
    `<div class="ejp-page"><div class="ejp-top"><b>📐 Job Pack Estimator</b><span class="who">Its jobs are kept on this device; its price list and settings are kept in SiteHQ.</span>${sbsBtnHtml("ejp-sbs", "◧ Enquiry &amp; plans")}<label class="btn fhpickbtn ejp-imp">📥 Bring in from the old estimator<input type="file" id="ejp-in" accept=".json,application/json"></label></div><iframe id="ejp-frame" class="ejp-frame" title="Job Pack Estimator"></iframe></div>`,
  );
  $("ejp-sbs").onclick = () => sbsOpen("", "visit");
  const f = $("ejp-frame");
  /* the estimator finds its platform as soon as it starts, before its own code runs */
  const boot = "<script>try{window.claude=parent.__ejpClaude}catch(e){}<" + "/script>";
  /* its logo was a picture kept by the old page; here it shows SiteHQ's own company logo */
  f.srcdoc = EJP_SRC.replace("<head>", "<head>" + boot).replace(
    /const JEB_LOGO="[^"]*";/,
    () => "const JEB_LOGO=" + JSON.stringify(blobUrl(logoId())) + ";",
  );
  $("ejp-in").onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (file) await ejpImport(file);
  };
}
let EJP_PLAT = null;
const setEjpPlatform = (p) => {
  EJP_PLAT = p;
  window.__ejpClaude = p;
};
/* 📥 a file from the old estimator's 📤 Move to SiteHQ: { jpe: { "jpe.jobs": …, "jpe.rates": …, "jpe.co": …,
   "jpe.cur": … }, db: { "materials/m1": {…}, "meta/settings": {…}, … } } */
async function ejpImport(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch (e) {
    return toast("That isn't a file from the estimator");
  }
  if (!data || (!data.jpe && !data.db)) return toast("That isn't a file from the estimator");
  const jobs = (data.jpe && data.jpe["jpe.jobs"]) || [];
  const recs = Object.entries(data.db || {});
  const d = document.createElement("div");
  d.className = "dimask";
  d.innerHTML = `<div class="dimbox" role="dialog" aria-label="Bring in from the old estimator"><b>📥 Bring in from the old estimator</b>
    <div class="who">${Array.isArray(jobs) ? jobs.length : 0} job${jobs.length === 1 ? "" : "s"}, your rates and company details onto this device, and ${recs.length} price list and settings record${recs.length === 1 ? "" : "s"} into SiteHQ. Anything already here with the same name is replaced.</div>
    <div class="dimbtns"><button type="button" class="btn ejp-x">Cancel</button><button type="button" class="btn primary ejp-ok">Bring them in</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector(".ejp-x").onclick = () => d.remove();
  d.querySelector(".ejp-ok").onclick = async () => {
    d.querySelector(".ejp-ok").disabled = true;
    try {
      Object.entries(data.jpe || {}).forEach(([k, v]) => {
        if (/^jpe\./.test(k))
          try {
            localStorage.setItem(k, JSON.stringify(v));
          } catch (e) {}
      });
      const db = ejpDb();
      let n = 0;
      for (const [p, v] of recs) {
        if (!/^[a-z]+\/[\w.-]+$/i.test(p) || !v || typeof v !== "object") continue;
        await db.doc(p).set(v);
        n++;
      }
      d.remove();
      toast(
        `Brought in: ${jobs.length} job${jobs.length === 1 ? "" : "s"} and ${n} record${n === 1 ? "" : "s"}`,
      );
      ejpOpen();
    } catch (e) {
      d.querySelector(".ejp-ok").disabled = false;
      toast("Couldn't bring them all in – check your signal and try again");
    }
  };
}
