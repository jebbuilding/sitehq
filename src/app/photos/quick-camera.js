/* ================= QUICK CAMERA: the app's own camera – always the back one, several photos in a row ================= */
export { qcamOk, qcamOpen };
/* James (Dec 2026, new enquiry): "when i open the tab to take photo it opens the camera on me instead of the main camera.
   Also be able to take more than one photo at a time". The phone's own camera, opened from a web page, can come up on
   the front (selfie) camera, and gives back one photo at a time. This opens the back camera inside the app: tap the big
   round button for each photo (a small picture of each along the bottom, ✕ to drop one), then ✓ Done. 🔄 swaps to the
   other camera if ever wanted. Where the camera can't open inside the app (permission refused, an older phone) it says
   so and offers the phone's own camera and photos instead.
   qcamOpen({ multi, onDone(files), portrait }) – files are JPEG File objects, as a file input would give. portrait()
   true (James, Dec 2026: "when they take photos with the geotag and they turn their phone to landscape tell them not
   to as it needs to be portrait"): while the phone is held sideways the button is off and a message says to turn it
   upright. */
let QCAM_STREAM = null;
function qcamOk() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !window.__noQcam;
}
function qcamStop() {
  if (QCAM_STREAM) QCAM_STREAM.getTracks().forEach((t) => t.stop());
  QCAM_STREAM = null;
}
function qcamOpen(opt) {
  opt = opt || {};
  const multi = opt.multi !== false;
  const shots = [];
  let facing = "environment";
  const d = document.createElement("div");
  d.className = "qcam";
  d.setAttribute("role", "dialog");
  d.setAttribute("aria-label", "Camera");
  d.innerHTML = `<div class="qcam-top"><button type="button" class="qcam-x">✕ Cancel</button><b class="qcam-n" aria-live="polite"></b><button type="button" class="qcam-flip" aria-label="Switch to the other camera">🔄</button></div>
    <div class="qcam-stage"><video class="qcam-v" playsinline muted autoplay></video><div class="qcam-flash"></div>
      <div class="qcam-msg" hidden><b>The camera can't open inside the app here.</b><span>Use the phone's own camera or your photos instead.</span>
        <label class="btn primary qcam-alt">📷 Phone's camera<input type="file" accept="image/*" capture="environment" ${multi ? "multiple" : ""}></label>
        <label class="btn qcam-alt">🖼 Choose photos<input type="file" accept="image/*" ${multi ? "multiple" : ""}></label></div>
      <div class="qcam-turn" hidden><b>📱 Turn your phone upright</b><span>Geo-tagged photos must be taken portrait (upright), not sideways.</span></div></div>
    <div class="qcam-strip"></div>
    <div class="qcam-bar"><span class="qcam-sp"></span><button type="button" class="qcam-shot" aria-label="Take a photo"><span></span></button><button type="button" class="qcam-done" disabled>✓ Done</button></div>`;
  document.body.appendChild(d);
  const q = (s) => d.querySelector(s);
  const v = q(".qcam-v");
  /* geo-tagged photos: portrait only */
  const sideways = () =>
    !!(opt.portrait && opt.portrait()) &&
    (window.matchMedia
      ? window.matchMedia("(orientation: landscape)").matches
      : innerWidth > innerHeight);
  const turn = () => {
    const sw = sideways();
    q(".qcam-turn").hidden = !sw;
    q(".qcam-shot").classList.toggle("qcam-off", sw);
  };
  addEventListener("resize", turn);
  addEventListener("orientationchange", turn);
  const close = (files) => {
    removeEventListener("resize", turn);
    removeEventListener("orientationchange", turn);
    qcamStop();
    shots.forEach((s) => URL.revokeObjectURL(s.url));
    document.removeEventListener("keydown", key, true);
    d.remove();
    if (files && files.length && opt.onDone) opt.onDone(files);
  };
  const key = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close(null);
    }
  };
  document.addEventListener("keydown", key, true);
  const upd = () => {
    const n = shots.length;
    q(".qcam-n").textContent = n
      ? n + " photo" + (n === 1 ? "" : "s")
      : multi
        ? "Take as many as you need"
        : "";
    q(".qcam-done").disabled = !n;
    q(".qcam-done").textContent = "✓ Done" + (n ? " (" + n + ")" : "");
    q(".qcam-strip").innerHTML = shots
      .map(
        (s, i) =>
          `<button type="button" class="qcam-th" data-i="${i}" aria-label="Drop photo ${i + 1}"><img src="${s.url}" alt=""><span>✕</span></button>`,
      )
      .join("");
    d.querySelectorAll(".qcam-th").forEach(
      (b) =>
        (b.onclick = () => {
          const s = shots.splice(+b.dataset.i, 1)[0];
          if (s) URL.revokeObjectURL(s.url);
          upd();
        }),
    );
  };
  const failed = () => {
    qcamStop();
    q(".qcam-msg").hidden = false;
    q(".qcam-shot").disabled = true;
    q(".qcam-flip").hidden = true;
  };
  const start = async () => {
    qcamStop();
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 3840 }, height: { ideal: 2160 } },
        audio: false,
      });
      if (!d.isConnected) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      QCAM_STREAM = s;
      v.srcObject = s;
      v.classList.toggle("qcam-mirror", facing === "user");
      await v.play().catch(() => {});
    } catch (e) {
      if (d.isConnected) failed();
    }
  };
  q(".qcam-x").onclick = () => close(null);
  q(".qcam-done").onclick = () => close(shots.map((s) => s.file));
  q(".qcam-flip").onclick = () => {
    facing = facing === "environment" ? "user" : "environment";
    start();
  };
  q(".qcam-shot").onclick = () => {
    if (sideways()) return turn();
    const w = v.videoWidth,
      h = v.videoHeight;
    if (!w || !h) return;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d").drawImage(v, 0, 0, w, h);
    const fl = q(".qcam-flash");
    fl.classList.remove("on");
    void fl.offsetWidth;
    fl.classList.add("on");
    c.toBlob(
      (b) => {
        if (!b || !d.isConnected) return;
        const now = Date.now();
        const f = new File([b], "photo-" + now + "-" + (shots.length + 1) + ".jpg", {
          type: "image/jpeg",
          lastModified: now,
        });
        shots.push({ file: f, url: URL.createObjectURL(b) });
        upd();
        if (!multi) close([f]);
      },
      "image/jpeg",
      0.9,
    );
  };
  d.querySelectorAll(".qcam-alt input").forEach(
    (i) =>
      (i.onchange = () => {
        const fs = [...(i.files || [])];
        if (fs.length) close(shots.map((s) => s.file).concat(fs));
      }),
  );
  upd();
  turn();
  if (qcamOk()) start();
  else failed();
}
