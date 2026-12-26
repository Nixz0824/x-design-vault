// Optional Adapter 1: Ego Lite X Bookmarks Harvester (zero hardcoded personal paths).
// Usage:
//   ego-browser nodejs -e "await import('file:///ABS/PATH/TO/x-design-vault/scripts/adapters/ego-harvest.mjs?vault=/ABS/PATH/TO/design-vault')"

const fs = await import("node:fs/promises");
const path = await import("node:path");
const { execFile } = await import("node:child_process");
const { promisify } = await import("node:util");
const { fileURLToPath } = await import("node:url");

const execFileAsync = promisify(execFile);
const selfUrl = new URL(import.meta.url);
const adaptersDir = path.dirname(fileURLToPath(selfUrl));
const ingestScript = path.resolve(adaptersDir, "..", "ingest-x-urls.mjs");

const vaultParam = selfUrl.searchParams.get("vault");
if (!vaultParam) {
  throw new Error("Pass ?vault=/absolute/path/to/your/design-vault in the import URL.");
}
const vaultRoot = path.resolve(vaultParam);
const probeOnly = selfUrl.searchParams.get("probe") === "1" || selfUrl.searchParams.get("probe") === "true";
const limitParam = selfUrl.searchParams.get("limit") ? Math.max(1, Number(selfUrl.searchParams.get("limit"))) : 0;
const sinceParam = selfUrl.searchParams.get("since") || "";
const untilParam = selfUrl.searchParams.get("until") || "";
const maxSteps = probeOnly
  ? 4
  : Math.max(4, Math.min(80, Number(selfUrl.searchParams.get("maxSteps") || 32)));

const catalogPath = path.join(vaultRoot, "data", "catalog.json");
const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
const existingUrls = new Set((catalog.items || []).map((x) => x.url));

const task = await (typeof createTaskSpace === "function" ? createTaskSpace("x-design-vault-harvest") : taskSpace("x-design-vault-harvest"));
const page = typeof task.newPage === "function" ? await task.newPage() : task.page("p1");

const collected = new Map();
try {
  await page.goto("https://x.com/i/bookmarks", { timeout: 25000 });
  await page.waitForSelector("article", { state: "visible", timeout: 15000 });
  await page.waitForTimeout(1200);

  async function harvestVisible() {
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll("article")].map((art) => {
        const url = [...art.querySelectorAll('a[href*="/status/"]')]
          .map((a) => {
            const m = a.href.match(/(https:\/\/(?:x|twitter)\.com\/[^/]+\/status\/\d+)/i);
            return m ? m[1].replace("twitter.com", "x.com") : null;
          })
          .find(Boolean);
        const lines = art.innerText.split("\n").map((s) => s.trim()).filter(Boolean);
        const datetime = art.querySelector("time")?.getAttribute("datetime") || "";
        return { url: url || "", author: lines[0] || "", datetime, text: lines.slice(2, 8).join(" ") };
      })
    );
    let added = 0;
    let seenOld = 0;
    for (const r of rows) {
      if (!r.url) continue;
      if (existingUrls.has(r.url)) seenOld++;
      if (!collected.has(r.url)) {
        collected.set(r.url, r);
        added++;
      }
    }
    return { added, seenOld, visibleCount: rows.length };
  }

  await harvestVisible();
  let oldStreak = 0;
  let staleStreak = 0;
  let lastY = -1;

  for (let step = 0; step < maxSteps; step++) {
    const y = await page.evaluate(() => {
      window.scrollBy(0, 760);
      return window.scrollY;
    });
    await page.waitForTimeout(850);
    const r = await harvestVisible();
    if (r.visibleCount > 0 && r.seenOld >= Math.max(2, r.visibleCount - 1)) {
      oldStreak++;
      if (oldStreak >= 3) break;
    } else oldStreak = 0;

    if (r.added === 0 && Math.abs(y - lastY) < 5) {
      staleStreak++;
      if (staleStreak >= 3) break;
    } else staleStreak = 0;
    lastY = y;
  }
} finally {
  await task.finish({ keep: [] });
}

const brandNew = [...collected.values()].filter((x) => !existingUrls.has(x.url));

if (probeOnly) {
  const dates = brandNew.map((x) => x.datetime).filter(Boolean).sort();
  console.log(
    JSON.stringify(
      {
        probe: true,
        vaultRoot,
        newSeenInProbe: brandNew.length,
        likelyHasMore: brandNew.length >= 15,
        needsScopeConfirmation: brandNew.length > 25 || (brandNew.length >= 15 && existingUrls.size === 0),
        oldestSeen: dates[0] || "",
        newestSeen: dates[dates.length - 1] || "",
        sample: brandNew.slice(0, 6)
      },
      null,
      2
    )
  );
} else {
  const urlsFile = path.join(vaultRoot, ".harvested-urls.json");
  await fs.writeFile(urlsFile, JSON.stringify(brandNew, null, 2), "utf8");

  if (brandNew.length === 0) {
    console.log(JSON.stringify({ vaultRoot, newUrls: 0, message: "No new X bookmarks found." }, null, 2));
  } else {
    const cliArgs = [ingestScript, "--vault", vaultRoot, "--file", urlsFile];
    if (limitParam > 0) cliArgs.push("--max", String(limitParam));
    if (sinceParam) cliArgs.push("--since", sinceParam);
    if (untilParam) cliArgs.push("--until", untilParam);
    const { stdout } = await execFileAsync("node", cliArgs, { timeout: 120000 });
    await fs.rm(urlsFile, { force: true });
    console.log(stdout.trim());
  }
}
