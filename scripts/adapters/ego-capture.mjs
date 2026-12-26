// Optional Adapter 2: Ego Lite Single URL / Active Tab Capturer (supports X posts & arbitrary web pages).
// Usage:
//   ego-browser nodejs -e "await import('file:///ABS/PATH/TO/x-design-vault/scripts/adapters/ego-capture.mjs?vault=/ABS/PATH/TO/design-vault&url=https%3A%2F%2Fexample.com')"

const fs = await import("node:fs/promises");
const path = await import("node:path");
const { execFile } = await import("node:child_process");
const { promisify } = await import("node:util");
const { fileURLToPath } = await import("node:url");

const execFileAsync = promisify(execFile);
const selfUrl = new URL(import.meta.url);
const adaptersDir = path.dirname(fileURLToPath(selfUrl));
const paletteScript = path.resolve(adaptersDir, "..", "extract-palette.py");
const ingestScript = path.resolve(adaptersDir, "..", "ingest-x-urls.mjs");

const vaultParam = selfUrl.searchParams.get("vault");
if (!vaultParam) throw new Error("Pass ?vault=/absolute/path/to/your/design-vault");
const vaultRoot = path.resolve(vaultParam);
const targetUrlParam = selfUrl.searchParams.get("url") || "";
const customId = selfUrl.searchParams.get("id") || "";

const stagingDir = path.join(vaultRoot, ".staging-thumbs");
const pendingPath = path.join(vaultRoot, ".pending-capture.json");
await fs.mkdir(stagingDir, { recursive: true });

function slugify(str) {
  return String(str || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || `web-${String(Date.now()).slice(-6)}`;
}

// Fast path: if explicit X status URL is given, ingest-x-urls.mjs needs ZERO browser!
if (/^https?:\/\/(?:x|twitter)\.com\/[^/]+\/status\/\d+/i.test(targetUrlParam)) {
  const { stdout } = await execFileAsync("node", [ingestScript, "--vault", vaultRoot, "--urls", targetUrlParam], { timeout: 60000 });
  console.log(stdout.trim());
} else {
  let task = null;
  let adoptedLabel = null;
  try {
    let page = null;
    if (targetUrlParam) {
      task = await (typeof createTaskSpace === "function" ? createTaskSpace("x-design-vault-capture") : taskSpace("x-design-vault-capture"));
      page = typeof task.newPage === "function" ? await task.newPage() : task.page("p1");
      await page.goto(targetUrlParam, { timeout: 25000 });
      await page.waitForTimeout(1600);
    } else {
      const spaces = await listTaskSpaces();
      const space = spaces[0];
      if (!space) throw new Error("No open Ego Lite space found. Pass ?url=... or open a page first.");
      task = space.ownership === "user"
        ? await claimTaskSpace(space.id)
        : space.ownership === "agentDelegatedToUser"
          ? await takeOverTaskSpace(space.id)
          : await (typeof useTaskSpace === "function" ? useTaskSpace(space.id) : taskSpace(space.id));
      const tabs = await task.tabs();
      const active = tabs.find((t) => t.active) || tabs[0];
      page = active.label ? task.page(active.label) : await task.adopt(active.page);
      adoptedLabel = active.label ? null : page.label;
    }

    const finalUrl = await page.url();
    if (/^https?:\/\/(?:x|twitter)\.com\/[^/]+\/status\/\d+/i.test(finalUrl)) {
      const { stdout } = await execFileAsync("node", [ingestScript, "--vault", vaultRoot, "--urls", finalUrl], { timeout: 60000 });
      console.log(stdout.trim());
    } else {
      const parsed = new URL(finalUrl);
      const domain = parsed.hostname.replace(/^www\./, "");
      const suggestedId = customId ? slugify(customId) : `${slugify(domain)}-${String(Date.now()).slice(-4)}`;
      const meta = await page.evaluate(() => {
        const q = (s) => document.querySelector(s)?.getAttribute("content")?.trim() || "";
        return {
          title: document.title?.trim() || "",
          description: q('meta[name="description"]') || q('meta[property="og:description"]'),
          siteName: q('meta[property="og:site_name"]'),
          h1: document.querySelector("h1")?.innerText?.trim() || ""
        };
      });
      const dest = path.join(stagingDir, `${suggestedId}.png`).replace(/\\/g, "/");
      await page.screenshot({ path: dest });

      let palette = ["#0B0E17", "#1F2A44", "#5C8DFF", "#86E8C8", "#E9EFFB"];
      for (const pyBin of ["python3", "python"]) {
        try {
          const { stdout } = await execFileAsync(pyBin, [paletteScript, dest], { timeout: 10000 });
          const p = JSON.parse(stdout.trim());
          if (Array.isArray(p) && p.length === 5) { palette = p; break; }
        } catch {}
      }

      const record = {
        sourceType: "web-page",
        suggestedId,
        url: finalUrl,
        external: finalUrl,
        author: meta.siteName || domain,
        handle: domain,
        pageTitle: meta.title || meta.h1 || domain,
        fallbackText: [meta.title, meta.h1, meta.description].filter(Boolean).join(" | "),
        stagingThumb: dest,
        palette,
        vaultRoot,
        capturedAt: new Date().toISOString()
      };
      await fs.writeFile(pendingPath, JSON.stringify(record, null, 2), "utf8");
      console.log(JSON.stringify({ ok: true, pendingPath, record }, null, 2));
    }
  } finally {
    if (adoptedLabel && task) {
      try { await task.release(adoptedLabel); } catch {}
    }
    if (task) {
      try { await task.finish({ keep: [] }); } catch {}
    }
  }
}
