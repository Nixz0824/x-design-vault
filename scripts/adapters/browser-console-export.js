// Universal Zero-Dependency X Bookmarks Exporter (Adapter 3)
// Works in ANY desktop browser (Chrome, Edge, Arc, Safari, Firefox) with ZERO extensions or Ego Lite.
//
// How to use:
// 1. Open https://x.com/i/bookmarks in your browser.
// 2. Open DevTools Console (F12 / Cmd+Opt+J) and paste this script, then press Enter.
// 3. It scrolls smoothly through your recent bookmarks, copies the URL list to clipboard,
//    AND downloads `x-bookmarks-export.json` ready for `node scripts/ingest-x-urls.mjs --file x-bookmarks-export.json`.

(async () => {
  // Optional scope controls for large multi-year bookmark backlogs:
  //   MAX_ITEMS:   stop after collecting this many recent bookmarks (default 50; set 0 for unlimited)
  //   SINCE_DATE:  only include tweets posted on/after "YYYY-MM-DD" (leave "" for no date cutoff)
  //   MAX_SCROLLS: upper bound on scroll steps (default 30)
  const MAX_ITEMS = 50;
  const SINCE_DATE = ""; // e.g. "2026-01-01"
  const MAX_SCROLLS = 30;

  const sinceMs = SINCE_DATE ? Date.parse(`${SINCE_DATE}T00:00:00Z`) : null;
  const collected = new Map();

  function grab() {
    document.querySelectorAll("article").forEach((art) => {
      if (MAX_ITEMS > 0 && collected.size >= MAX_ITEMS) return;
      const link = [...art.querySelectorAll('a[href*="/status/"]')]
        .map((a) => {
          const m = a.href.match(/(https:\/\/(?:x|twitter)\.com\/[^/]+\/status\/\d+)/i);
          return m ? m[1].replace("twitter.com", "x.com") : null;
        })
        .find(Boolean);
      if (!link || collected.has(link)) return;
      const datetime = art.querySelector("time")?.getAttribute("datetime") || "";
      if (sinceMs && datetime) {
        const t = Date.parse(datetime);
        if (!Number.isNaN(t) && t < sinceMs) return;
      }
      const lines = art.innerText.split("\n").map((s) => s.trim()).filter(Boolean);
      collected.set(link, {
        url: link,
        handle: "@" + link.split("/")[3],
        author: lines[0] || "",
        datetime,
        text: lines.slice(2, 8).join(" ")
      });
    });
  }

  window.scrollTo(0, 0);
  await new Promise((r) => setTimeout(r, 700));
  grab();

  let stale = 0;
  let prevY = -1;
  for (let i = 0; i < MAX_SCROLLS; i++) {
    if (MAX_ITEMS > 0 && collected.size >= MAX_ITEMS) break;
    window.scrollBy(0, 780);
    await new Promise((r) => setTimeout(r, 850));
    const before = collected.size;
    grab();
    if (collected.size === before && Math.abs(window.scrollY - prevY) < 5) {
      stale++;
      if (stale >= 3) break;
    } else {
      stale = 0;
    }
    prevY = window.scrollY;
  }

  const out = [...collected.values()];
  const json = JSON.stringify(out, null, 2);
  try {
    await navigator.clipboard.writeText(json);
    console.log(`[x-design-vault] Copied ${out.length} X bookmarks to clipboard!`);
  } catch {
    console.log(`[x-design-vault] Exported ${out.length} X bookmarks (clipboard blocked; downloading file).`);
  }

  const blob = new Blob([json], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "x-bookmarks-export.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
})();
