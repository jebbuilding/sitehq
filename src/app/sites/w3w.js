/* ================= WHAT3WORDS: the 3 words for a spot, the free way ================= */
import { $, esc, toast } from "../core/helpers.js";
export { W3W };
/* James (Dec 2026): "how could we add 3 words into the app" – the free version. A /// what3words button opens the
   what3words map at the spot (the phone's location in SOS, a site's or client's pin on its location page), which shows
   the 3 words to read out to 999 or a delivery driver. James can save a site's (or client's) 3 words on its location
   page (w3w: "filled.count.soap"); then everyone sees them, tappable, and SOS reads them out with the address.
   Showing the words without a tap needs a paid what3words account – on the list for our own hosting. */
const W3W = (() => {
  const clean = (s) =>
    String(s || "")
      .trim()
      .toLowerCase()
      .replace(/^\/+/, "")
      .replace(/^https?:\/\/(www\.)?(what3words\.com|w3w\.co)\//, "")
      .replace(/[\s,]+/g, ".")
      .replace(/\.+/g, ".")
      .replace(/^\.|\.$/g, "");
  const ok = (w) => /^[a-zÀ-ɏ]+\.[a-zÀ-ɏ]+\.[a-zÀ-ɏ]+$/.test(w);
  const wordsUrl = (w) => "https://what3words.com/" + encodeURIComponent(w).replace(/%2E/gi, ".");
  const mapUrl = (lat, lon) =>
    `https://map.what3words.com/${(+lat).toFixed(6)},${(+lon).toFixed(6)}`;
  /* a link: the saved words if there are any, otherwise the map at the spot */
  function link(words, lat, lon, cls) {
    const w = clean(words);
    if (ok(w))
      return `<a class="${cls || "btn"} w3w-l" href="${esc(wordsUrl(w))}" target="_blank" rel="noopener">/// ${esc(w)}</a>`;
    if (lat != null && lon != null)
      return `<a class="${cls || "btn"} w3w-l" href="${esc(mapUrl(lat, lon))}" target="_blank" rel="noopener">/// what3words – show the 3 words</a>`;
    return "";
  }
  /* James: type or paste the 3 words for this site / client */
  const editHtml = (words) =>
    `<label for="w3w-in">what3words for the front door (optional)<span style="display:flex;gap:6px"><input id="w3w-in" style="flex:1" maxlength="80" autocapitalize="off" autocomplete="off" value="${esc(clean(words))}" placeholder="e.g. filled.count.soap"><button type="button" class="pillbtn" id="w3w-save">Save</button></span></label><div class="who">Tap /// what3words above, find the front door, and copy the 3 words in here.</div>`;
  function wireEdit(save) {
    if (!$("w3w-save")) return;
    $("w3w-save").onclick = async () => {
      const w = clean($("w3w-in").value);
      if (w && !ok(w)) return toast("That isn't 3 words – e.g. filled.count.soap");
      try {
        await save(w);
        toast(w ? "3 words saved" : "3 words taken off");
      } catch (e) {
        toast("Couldn't save. Check your connection.");
      }
    };
  }
  return { clean, ok, link, editHtml, wireEdit, wordsUrl, mapUrl };
})();
