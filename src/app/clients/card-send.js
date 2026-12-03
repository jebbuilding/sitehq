/* ================= THANK YOU & CARD: a thank-you message with James's business card, or just the card, from an enquiry ================= */
import { esc, iso, stamp, toast } from "../core/helpers.js";
import { S } from "../core/state.js";
import { uploadErr, uploadFile } from "../files/files.js";
import { getFileBlob } from "../files/in-app-files.js";
import { coData } from "../owner/company-details.js";
import { brandHex } from "../photos/photos.js";
import { shrinkImage } from "../safety/training.js";
import { lhLogoId } from "../sales/letterhead-setup.js";
import { dlgEsc } from "../survey/glass-colours.js";
export { CARD };
/* James (Dec 2026): "can you create a business card email with all the information and a thank you email or just the
   card on it that I can do from an enquiry". On a client's page, ✉️ Thank you & card: choose 🙏 Thank you + card or
   📇 Just my card; the message is written for you (the visit date if one's booked) and can be changed. 📤 Send opens the
   phone's share sheet (Mail, WhatsApp, Messages…) with the card as a picture and a contact file (.vcf – tap it to save
   James's details to the phone) attached and the message filled in; ✉️ Email and 💬 Text send the message with the
   details written out instead. The card is made from the logo and the company details in Setup – or, to look exactly
   like his own printed card, a photo of it (front, and back if wanted) added here once (settings/app.bizCard
   { front, back }: asset ids). Sending is noted on the client (cardSentAt, and a note). */
const CARD = (() => {
  const first = (c) =>
    (
      c.first ||
      String(c.name || "")
        .replace(/^(mr|mrs|ms|miss|dr)\.?\s+/i, "")
        .split(" ")[0] ||
      ""
    ).trim();
  const own = () => (S.settings || {}).bizCard || {};
  const loadImg = (b) =>
    new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = URL.createObjectURL(b);
    });
  /* the card as a PNG (1050 × 600, a business card at 300 dpi) from the logo and company details */
  async function made() {
    const co = coData();
    const W = 1050,
      H = 600;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const g = cv.getContext("2d");
    const brand = brandHex();
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);
    g.fillStyle = brand;
    g.fillRect(0, H - 26, W, 26);
    let lx = 60;
    try {
      const im = await loadImg(await getFileBlob(lhLogoId()));
      const k = Math.min(300 / im.naturalWidth, 190 / im.naturalHeight);
      g.drawImage(im, W - 60 - im.naturalWidth * k, 56, im.naturalWidth * k, im.naturalHeight * k);
    } catch (e) {}
    const fit = (t, max, size, weight) => {
      let s = size;
      do {
        g.font = `${weight} ${s}px Helvetica, Arial, sans-serif`;
        s -= 2;
      } while (g.measureText(t).width > max && s > 16);
    };
    g.textBaseline = "alphabetic";
    g.fillStyle = "#111";
    fit(co.name || "", 600, 50, "700");
    g.fillText(co.name || "", lx, 110);
    g.fillStyle = brand;
    fit(co.owner || "", 600, 36, "600");
    g.fillText(co.owner || "", lx, 162);
    const lines = [
      co.mobile && ["Mobile", co.mobile],
      co.phone && ["Office", co.phone],
      co.email && ["Email", co.email],
      co.website && [
        "Web",
        String(co.website)
          .replace(/^https?:\/\//, "")
          .replace(/\/$/, ""),
      ],
      (co.address || co.postcode) && [
        "",
        [String(co.address || "").replace(/\s*\n\s*/g, ", "), co.postcode]
          .filter(Boolean)
          .join(", "),
      ],
    ].filter(Boolean);
    let y = 300;
    for (const [l, v] of lines) {
      g.fillStyle = "#777";
      g.font = "600 24px Helvetica, Arial, sans-serif";
      if (l) g.fillText(l, lx, y);
      g.fillStyle = "#222";
      fit(v, l ? W - lx - 140 - 60 : W - lx - 60, 30, "400");
      g.fillText(v, l ? lx + 130 : lx, y);
      y += 52;
    }
    return new Promise((res) => cv.toBlob(res, "image/png"));
  }
  const fileName = () =>
    (coData().name || "Business card").replace(/[^\w\s-]/g, "").trim() || "Business card";
  async function cardFiles() {
    const o = own();
    const out = [];
    if (o.front) {
      for (const [k, l] of [
        ["front", ""],
        ["back", " (back)"],
      ])
        if (o[k])
          try {
            const b = await getFileBlob(o[k]);
            out.push(
              new File([b], fileName() + " card" + l + ".jpg", { type: b.type || "image/jpeg" }),
            );
          } catch (e) {}
    }
    if (!out.length) {
      const b = await made();
      if (b) out.push(new File([b], fileName() + " card.png", { type: "image/png" }));
    }
    return out;
  }
  /* a contact file the client's phone can save */
  function vcf() {
    const co = coData();
    const e = (t) =>
      String(t || "")
        .replace(/([,;\\])/g, "\\$1")
        .replace(/\n/g, "\\n");
    const nm = String(co.owner || "")
      .trim()
      .split(/\s+/);
    const last = nm.length > 1 ? nm.pop() : "";
    const L = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${e(last)};${e(nm.join(" "))};;;`,
      `FN:${e(co.owner || co.name)}`,
      `ORG:${e(co.name)}`,
      co.mobile && `TEL;TYPE=CELL:${e(co.mobile)}`,
      co.phone && `TEL;TYPE=WORK:${e(co.phone)}`,
      co.email && `EMAIL;TYPE=WORK:${e(co.email)}`,
      co.website && `URL:${e(/^https?:/i.test(co.website) ? co.website : "https://" + co.website)}`,
      (co.address || co.postcode) && `ADR;TYPE=WORK:;;${e(co.address)};;;${e(co.postcode)};UK`,
      "END:VCARD",
    ].filter(Boolean);
    return new File([L.join("\r\n") + "\r\n"], fileName() + ".vcf", { type: "text/vcard" });
  }
  function detailsTxt() {
    const co = coData();
    return [
      co.owner,
      co.name,
      co.mobile && "Mobile: " + co.mobile,
      co.phone && "Office: " + co.phone,
      co.email && "Email: " + co.email,
      co.website && "Web: " + co.website,
      [String(co.address || "").replace(/\s*\n\s*/g, ", "), co.postcode].filter(Boolean).join(", "),
    ]
      .filter(Boolean)
      .join("\n");
  }
  function msgFor(c, kind) {
    const co = coData();
    const hi = "Hi" + (first(c) ? " " + first(c) : "") + ",";
    const sign = "Kind regards,\n" + [co.owner, co.name, co.mobile].filter(Boolean).join("\n");
    if (kind === "card")
      return `${hi}\n\nHere are my details – my business card is attached, and a contact file you can tap to save my number to your phone.\n\n${sign}`;
    const what = String(c.work || c.jobName || "").trim();
    const v = c.visit && c.visit.date >= iso(new Date()) ? c.visit : null;
    const when = v
      ? `I'll see you on ${new Date(v.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${v.time ? " at " + v.time : ""} to have a look.`
      : "I'll be in touch shortly to arrange a time to come and have a look.";
    return `${hi}\n\nThank you for getting in touch with ${co.name}${what ? " about your " + what.toLowerCase() : ""}. ${when}\n\nMy business card is attached, with a contact file you can tap to save my number to your phone. If you have any questions in the meantime, just give me a call.\n\n${sign}`;
  }
  function open(c0) {
    const c = (S.clients || []).find((x) => x.id === c0.id) || c0;
    let kind = "thanks";
    let url = "";
    const d = document.createElement("div");
    d.className = "dimask crd-mask";
    d.style.zIndex = "160";
    document.body.appendChild(d);
    dlgEsc(d);
    const subj = () =>
      kind === "card" ? "My details – " + coData().name : "Thank you from " + coData().name;
    const draw = async () => {
      const o = own();
      d.innerHTML = `<div class="dimbox crd-box" role="dialog" aria-labelledby="crd-h"><b id="crd-h">✉️ Thank you &amp; card – ${esc(c.name || "")}</b>
        <div class="seg crd-seg" role="group" aria-label="What to send"><button type="button" data-k="thanks" aria-pressed="${kind === "thanks"}">🙏 Thank you + card</button><button type="button" data-k="card" aria-pressed="${kind === "card"}">📇 Just my card</button></div>
        <div class="crd-prev"><img id="crd-img" alt="Your business card"></div>
        <div class="who crd-own">${o.front ? "Your own card, from the photo you added." : "Made from your logo and company details (Setup › Company details)."} <label class="linkbtn crd-up">${o.front ? "🖼 Change the photo of my card" : "🖼 Use a photo of my own card"}<input type="file" accept="image/*" data-cam="1" id="crd-front" aria-label="Photo of the front of my card"></label>${o.front ? ` <label class="linkbtn crd-up">${o.back ? "🖼 Change the back" : "➕ Add the back"}<input type="file" accept="image/*" data-cam="1" id="crd-back" aria-label="Photo of the back of my card"></label> <button type="button" class="linkdanger" id="crd-made">Use the one made for me</button>` : ""}</div>
        <label for="crd-msg">The message<textarea id="crd-msg" rows="9" maxlength="3000">${esc(msgFor(c, kind))}</textarea></label>
        <div class="crd-btns"><button type="button" class="btn primary" id="crd-share">📤 Send – Mail, WhatsApp, Messages…</button>
          ${c.email ? `<button type="button" class="btn" id="crd-mail">✉️ Email ${esc(c.email)}</button>` : ""}${c.phone ? `<button type="button" class="btn" id="crd-sms">💬 Text ${esc(c.phone)}</button>` : ""}
          <button type="button" class="btn" id="crd-save">⬇️ Save the card</button></div>
        <div class="who">📤 Send attaches the card and a contact file. Email and Text send the message with your details written out, without the picture.</div>
        ${c.cardSentAt ? `<div class="who">Last sent ${esc(stamp(c.cardSentAt))}.</div>` : ""}
        <div class="dimbtns"><button type="button" class="btn" id="crd-close">Close</button></div></div>`;
      const q = (id) => d.querySelector("#" + id);
      q("crd-close").onclick = () => {
        if (url) URL.revokeObjectURL(url);
        d.remove();
      };
      d.querySelectorAll(".crd-seg button").forEach(
        (b) =>
          (b.onclick = () => {
            kind = b.dataset.k;
            d.querySelectorAll(".crd-seg button").forEach((x) =>
              x.setAttribute("aria-pressed", String(x === b)),
            );
            q("crd-msg").value = msgFor(c, kind);
          }),
      );
      const fs = await cardFiles();
      if (fs[0] && d.isConnected) {
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(fs[0]);
        q("crd-img").src = url;
      }
      const sent = async (how) => {
        try {
          const at = Date.now();
          const notes = (c.notes || []).concat([
            {
              text:
                (kind === "card" ? "Sent my card" : "Sent a thank you with my card") +
                " (" +
                how +
                ")",
              at,
              auto: true,
            },
          ]);
          await S.db.doc("todos/" + c.id).update({ cardSentAt: at, notes, updated: at });
          c.cardSentAt = at;
          c.notes = notes;
        } catch (e) {}
      };
      const go = (href) => {
        const a = document.createElement("a");
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener";
        document.body.appendChild(a);
        a.click();
        a.remove();
      };
      q("crd-share").onclick = async () => {
        const text = q("crd-msg").value.trim();
        const files = (await cardFiles()).concat([vcf()]);
        const tryShare = async (fl) => {
          const data = { title: subj(), text, files: fl };
          if (navigator.canShare && navigator.canShare(data)) {
            await navigator.share(data);
            return true;
          }
          return false;
        };
        try {
          if ((await tryShare(files)) || (await tryShare(files.slice(0, -1)))) {
            sent("shared");
            toast("Sent – noted on " + (first(c) || "their") + "'s record");
            return;
          }
        } catch (e) {
          if (e && e.name === "AbortError") return;
        }
        toast("This device can't attach the card – use Email or Text, or ⬇️ Save the card");
      };
      if (q("crd-mail"))
        q("crd-mail").onclick = () => {
          go(
            `mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(subj())}&body=${encodeURIComponent(
              q("crd-msg")
                .value.trim()
                .replace(
                  /My business card is attached, (and|with) a contact file (you can tap )?to save my number to your phone\.\s*/i,
                  "",
                ) +
                "\n\n— — —\n" +
                detailsTxt(),
            )}`,
          );
          sent("email");
        };
      if (q("crd-sms"))
        q("crd-sms").onclick = () => {
          go(
            `sms:${String(c.phone).replace(/\s+/g, "")}?&body=${encodeURIComponent(
              q("crd-msg")
                .value.trim()
                .replace(
                  /My business card is attached, (and|with) a contact file (you can tap )?to save my number to your phone\.\s*/i,
                  "",
                ) +
                "\n\n" +
                detailsTxt(),
            )}`,
          );
          sent("text");
        };
      q("crd-save").onclick = async () => {
        const f = (await cardFiles())[0];
        if (f)
          try {
            await S.dl.save({ filename: f.name, data: f });
          } catch (e) {}
      };
      const up = (k) => {
        const i = q("crd-" + k);
        if (!i) return;
        i.onchange = async () => {
          const f = i.files && i.files[0];
          i.value = "";
          if (!f) return;
          if (!S.assets) return toast(uploadErr({ code: "not_granted" }));
          toast("Saving the photo of your card…");
          try {
            let b = f;
            try {
              b = await shrinkImage(f, 1600);
            } catch (x) {}
            const a = await uploadFile(b, "Business card " + k + ".jpg");
            const bizCard = Object.assign({}, own(), { [k]: a.id });
            await S.db.doc("settings/app").update({ bizCard });
            S.settings = Object.assign({}, S.settings, { bizCard });
            toast("Saved – this is the card that's sent from now on");
            const m = q("crd-msg").value;
            await draw();
            q("crd-msg").value = m;
          } catch (x) {
            toast(uploadErr(x));
          }
        };
      };
      up("front");
      up("back");
      if (q("crd-made"))
        q("crd-made").onclick = async () => {
          try {
            await S.db.doc("settings/app").update({ bizCard: {} });
            S.settings = Object.assign({}, S.settings, { bizCard: {} });
            const m = q("crd-msg").value;
            await draw();
            q("crd-msg").value = m;
          } catch (x) {
            toast("Couldn't change it");
          }
        };
    };
    draw();
  }
  return { open, made, vcf, msgFor };
})();
