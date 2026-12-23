// Cross-platform browser-independent X URL ingestion engine for x-design-vault.
// Works on macOS, Linux, and Windows with Node.js >= 18 (zero npm dependencies).
//
// Usage:
//   node scripts/ingest-x-urls.mjs --vault ./design-vault --urls "https://x.com/a/status/123,https://x.com/b/status/456"
//   node scripts/ingest-x-urls.mjs --vault ./design-vault --file ./exported-bookmarks.json
//   node scripts/ingest-x-urls.mjs --vault ./design-vault --file ./exported-bookmarks.json --max 25 --since 2026-01-01
//   node scripts/ingest-x-urls.mjs --vault ./design-vault --file ./exported-bookmarks.json --probe
//
// Optional flags:
//   --max <N>            Cap number of new entries processed in this batch (recommended 20-50 for large backlogs)
//   --since <YYYY-MM-DD> Only keep tweets published on or after this date
//   --until <YYYY-MM-DD> Only keep tweets published on or before this date
//   --max-bitrate <bps>  Target max MP4 bitrate (default 1600000 = crisp ~720p, saves 40-60% disk vs 2.6Mbps)
//   --probe              Dry-run metadata/count check without downloading media files
//
// Input JSON (--file) can be:
//   - An array of URL strings: ["https://x.com/user/status/123", ...]
//   - An array of objects with { url, text?, author?, handle?, datetime? } (as produced by browser-console-export.js or Ego Lite)
//   - An object { urls: [...] } or { candidates: [...] }

import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const paletteScript = path.join(__dirname, "extract-palette.py");
const FALLBACK_PALETTE = ["#0B0E17", "#1F2A44", "#5C8DFF", "#86E8C8", "#E9EFFB"];

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) args[k] = true;
      else {
        args[k] = next;
        i++;
      }
    }
  }
  return args;
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20) || "x";
}

function extractStatusInfo(rawUrl) {
  const m = String(rawUrl || "").match(/https?:\/\/(?:x|twitter)\.com\/([^/]+)\/status\/(\d+)/i);
  if (!m) return null;
  return {
    url: `https://x.com/${m[1]}/status/${m[2]}`,
    handle: `@${m[1]}`,
    handleSlug: slugify(m[1]),
    statusId: m[2]
  };
}

function isRepoUrl(u) {
  return /^https?:\/\/(?:www\.)?(?:github\.com|gitlab\.com|codeberg\.org|npmjs\.com|codepen\.io|codesandbox\.io|stackblitz\.com)\//i.test(String(u || ""));
}

function collectLinksFromTweet(tweet, extraLinks = []) {
  const raw = [];
  for (const src of [tweet, tweet?.quote]) {
    if (!src) continue;
    for (const f of src.raw_text?.facets || []) {
      if (f.type === "url" && f.replacement) raw.push(f.replacement);
    }
    const text = src.text || "";
    const plain = text.match(/https?:\/\/[^\s)\]]+|(?:github|gitlab)\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/gi) || [];
    for (const u of plain) raw.push(u.startsWith("http") ? u : `https://${u}`);
  }
  for (const u of extraLinks || []) {
    if (typeof u === "string" && u.startsWith("http")) raw.push(u);
  }
  const cleaned = [...new Set(raw.map((u) => u.replace(/[.,;!?—…]+$/, "")))]
    .filter((u) => !/x\.com\/|twitter\.com\/|t\.co\/|pic\.twitter\.com/i.test(u));

  const repo = cleaned.find((u) => isRepoUrl(u)) || "";
  const external = cleaned.find((u) => u !== repo && !isRepoUrl(u)) || "";
  return { repo, external, allLinks: cleaned };
}

// Cross-platform HTTP JSON fetch with automatic Windows WinINet proxy fallback
async function fetchJsonCrossPlatform(url) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "x-design-vault/2.1" }
    });
    clearTimeout(timer);
    if (res.ok) return await res.json();
  } catch {}

  if (process.platform === "win32") {
    const { stdout } = await execFileAsync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `(Invoke-RestMethod -Uri '${url.replace(/'/g, "''")}' -TimeoutSec 15 -Headers @{ 'User-Agent' = 'x-design-vault/2.1' }) | ConvertTo-Json -Depth 12 -Compress`
      ],
      { timeout: 20000, maxBuffer: 12 * 1024 * 1024 }
    );
    return JSON.parse(stdout.trim());
  }
  throw new Error(`Failed to fetch ${url}`);
}

// Cross-platform binary file download with automatic Windows WinINet proxy fallback
async function downloadFileCrossPlatform(url, destAbs) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 18000);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0" }
    });
    clearTimeout(timer);
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      await fs.writeFile(destAbs, buf);
      return true;
    }
  } catch {}

  if (process.platform === "win32") {
    try {
      await execFileAsync(
        "powershell",
        [
          "-NoProfile",
          "-Command",
          `Invoke-WebRequest -Uri '${url.replace(/'/g, "''")}' -OutFile '${destAbs.replace(/'/g, "''")}' -TimeoutSec 35 -Headers @{ 'User-Agent' = 'Mozilla/5.0' }`
        ],
        { timeout: 40000 }
      );
      return true;
    } catch {}
  }
  return false;
}

async function extractPalette(absImgPath) {
  if (!absImgPath) return [...FALLBACK_PALETTE];
  for (const pyBin of ["python3", "python"]) {
    try {
      const { stdout } = await execFileAsync(pyBin, [paletteScript, absImgPath], { timeout: 10000 });
      const parsed = JSON.parse(stdout.trim());
      if (Array.isArray(parsed) && parsed.length === 5) return parsed;
    } catch {}
  }
  return [...FALLBACK_PALETTE];
}

async function resolveVaultRoot(argVault) {
  if (argVault) return path.resolve(argVault);
  if (process.env.DESIGN_VAULT_DIR) return path.resolve(process.env.DESIGN_VAULT_DIR);
  const cfgPath = path.resolve(".design-vault.json");
  try {
    const cfg = JSON.parse(await fs.readFile(cfgPath, "utf8"));
    if (cfg.vaultRoot) return path.resolve(cfg.vaultRoot);
  } catch {}
  return path.resolve("./design-vault");
}

const args = parseArgs(process.argv);
const vaultRoot = await resolveVaultRoot(args.vault);
const catalogPath = path.join(vaultRoot, "data", "catalog.json");
const mediaDir = path.join(vaultRoot, "assets", "media");
const stagingDir = path.join(vaultRoot, ".staging-thumbs");
const pendingPath = path.join(vaultRoot, ".pending-harvest.json");

let catalog = { schema_version: "2.1", updated_at: new Date().toISOString().slice(0, 10), vault_name: "Design Vault", items: [] };
try {
  catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
} catch {
  console.error(`Vault not initialized at ${vaultRoot}. Run scripts/init-vault.mjs "${vaultRoot}" first.`);
  process.exit(1);
}

const existingUrls = new Set((catalog.items || []).map((x) => x.url));
const rawInputs = [];

if (args.urls) {
  String(args.urls)
    .split(/[\s,]+/)
    .filter(Boolean)
    .forEach((u) => rawInputs.push({ url: u }));
}
if (args.file) {
  const parsed = JSON.parse(await fs.readFile(path.resolve(args.file), "utf8"));
  const list = Array.isArray(parsed) ? parsed : parsed.urls || parsed.candidates || parsed.items || [];
  list.forEach((entry) => rawInputs.push(typeof entry === "string" ? { url: entry } : entry));
}

if (rawInputs.length === 0) {
  console.error("Provide --urls \"https://x.com/...\" or --file ./urls.json");
  process.exit(1);
}

const maxItems = args.max ? Math.max(1, Number(args.max)) : Infinity;
const maxBitrate = args["max-bitrate"] ? Math.max(400000, Number(args["max-bitrate"])) : 1600000;
const probeOnly = Boolean(args.probe);
const sinceMs = args.since ? Date.parse(`${args.since}T00:00:00Z`) : null;
const untilMs = args.until ? Date.parse(`${args.until}T23:59:59Z`) : null;

function parseDateMs(raw) {
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isNaN(t) ? null : t;
}

if (!probeOnly) {
  await fs.mkdir(mediaDir, { recursive: true });
  await fs.mkdir(stagingDir, { recursive: true });
}

const seenInRun = new Set();
const candidates = [];
const skipped = [];
const filteredByDate = [];
const failed = [];
let remainingUnread = 0;

for (const input of rawInputs) {
  const info = extractStatusInfo(input.url);
  if (!info) continue;
  if (existingUrls.has(info.url) || seenInRun.has(info.url)) {
    skipped.push(info.url);
    continue;
  }
  seenInRun.add(info.url);

  // Fast pre-filter when the exporter already provided tweet datetime
  const preMs = parseDateMs(input.datetime || input.createdAt);
  if (preMs !== null) {
    if ((sinceMs !== null && preMs < sinceMs) || (untilMs !== null && preMs > untilMs)) {
      filteredByDate.push(info.url);
      continue;
    }
  }

  if (candidates.length >= maxItems) {
    remainingUnread++;
    continue;
  }

  if (probeOnly) {
    candidates.push({
      url: info.url,
      handle: info.handle,
      author: input.author || info.handle,
      datetime: input.datetime || input.createdAt || "",
      snippet: String(input.text || "").slice(0, 120)
    });
    continue;
  }

  let tweet = null;
  try {
    const fx = await fetchJsonCrossPlatform(`https://api.fxtwitter.com/status/${info.statusId}`);
    tweet = fx?.tweet || null;
  } catch (err) {
    failed.push({ url: info.url, error: err.message });
    continue;
  }
  if (!tweet) {
    failed.push({ url: info.url, error: "Empty tweet payload" });
    continue;
  }

  const tweetMs = parseDateMs(tweet.created_at);
  if (tweetMs !== null) {
    if ((sinceMs !== null && tweetMs < sinceMs) || (untilMs !== null && tweetMs > untilMs)) {
      filteredByDate.push(info.url);
      continue;
    }
  }

  const suggestedId = `${info.handleSlug}-${info.statusId.slice(-6)}`;
  const allMedia = tweet.media?.all || [];
  const mediaItems = [];
  let videoCount = 0;
  let gifCount = 0;
  let photoCount = 0;
  let coverUrl = "";

  for (let i = 0; i < allMedia.length; i++) {
    const m = allMedia[i];
    const idx = i + 1;
    if (m.type === "video" || m.type === "gif") {
      const isGif = m.type === "gif";
      let dlUrl = m.url || "";
      if (!isGif && Array.isArray(m.formats)) {
        const mp4s = m.formats.filter((f) => f.container === "mp4" && f.url);
        const sweet = mp4s.filter((f) => Number(f.bitrate || 0) <= maxBitrate).sort((a, b) => Number(b.bitrate || 0) - Number(a.bitrate || 0));
        if (sweet.length) dlUrl = sweet[0].url;
        else if (mp4s.length) dlUrl = mp4s.sort((a, b) => Number(a.bitrate || 0) - Number(b.bitrate || 0))[0].url;
      }
      if (!dlUrl) continue;
      const fname = allMedia.length === 1 ? `${suggestedId}.mp4` : `${suggestedId}-clip-${idx}.mp4`;
      const rel = `assets/media/${fname}`;
      const abs = path.join(vaultRoot, rel);
      const ok = await downloadFileCrossPlatform(dlUrl, abs);
      if (!ok) continue;

      if (!coverUrl && m.thumbnail_url) coverUrl = m.thumbnail_url;
      let posterRel = "";
      if (idx > 1 && m.thumbnail_url) {
        const pRel = `assets/media/${suggestedId}-poster-${idx}.jpg`;
        if (await downloadFileCrossPlatform(m.thumbnail_url, path.join(vaultRoot, pRel))) posterRel = pRel;
      }
      const stat = await fs.stat(abs);
      const itemObj = { kind: isGif ? "gif" : "video", src: rel, size_kb: Math.round((stat.size / 1024) * 10) / 10 };
      if (posterRel) itemObj.poster = posterRel;
      mediaItems.push(itemObj);
      if (isGif) gifCount++;
      else videoCount++;
    } else if (m.type === "photo" && m.url) {
      if (!coverUrl) coverUrl = m.url;
      if (allMedia.length > 1 && photoCount < 6) {
        photoCount++;
        const ext = /\.png/i.test(m.url) ? "png" : "jpg";
        const sRel = `assets/media/${suggestedId}-slide-${idx}.${ext}`;
        if (await downloadFileCrossPlatform(m.url, path.join(vaultRoot, sRel))) {
          mediaItems.push({ kind: "image", src: sRel });
        }
      }
    }
  }

  let stagingThumb = "";
  if (coverUrl) {
    const ext = /\.png/i.test(coverUrl) ? "png" : "jpg";
    const tAbs = path.join(stagingDir, `${suggestedId}.${ext}`);
    if (await downloadFileCrossPlatform(coverUrl, tAbs)) stagingThumb = tAbs;
  }

  const palette = await extractPalette(stagingThumb);
  const { repo, external: externalLink, allLinks } = collectLinksFromTweet(tweet, input.replyLinks || []);
  const combinedText = `${tweet.text || ""} ${tweet.quote?.text || ""}`;
  const hasCommentLinkHint =
    !repo &&
    /(?:comment|reply|thread|below|github|repo|open[- ]?source|free template|评论区|开源|仓库)/i.test(combinedText);

  let media = null;
  if (mediaItems.length > 0) {
    const type = videoCount + gifCount > 1 ? "multi-video" : gifCount >= 1 ? "gif" : videoCount >= 1 ? "video" : "gallery";
    media = { type, src: mediaItems[0].src, items: mediaItems };
  }

  candidates.push({
    suggestedId,
    url: info.url,
    repo,
    external: externalLink,
    allLinks,
    hasCommentLinkHint,
    author: tweet.author?.name || input.author || info.handle,
    handle: info.handle,
    tweetText: tweet.text || input.text || "",
    createdAt: tweet.created_at || "",
    stagingThumb,
    palette,
    media
  });
}

if (probeOnly) {
  const dates = candidates.map((c) => c.datetime).filter(Boolean).sort();
  console.log(
    JSON.stringify(
      {
        probe: true,
        vaultRoot,
        newCandidates: candidates.length,
        remainingUnread,
        skippedExisting: skipped.length,
        filteredByDate: filteredByDate.length,
        oldestDate: dates[0] || "",
        newestDate: dates[dates.length - 1] || "",
        needsScopeConfirmation: candidates.length + remainingUnread > 25,
        sample: candidates.slice(0, 8)
      },
      null,
      2
    )
  );
  process.exit(0);
}

await fs.writeFile(
  pendingPath,
  JSON.stringify({ vaultRoot, harvestedAt: new Date().toISOString(), count: candidates.length, remainingUnread, candidates }, null, 2),
  "utf8"
);

console.log(
  JSON.stringify(
    {
      vaultRoot,
      ingested: candidates.length,
      remainingUnread,
      skippedExisting: skipped.length,
      filteredByDate: filteredByDate.length,
      failedCount: failed.length,
      failed,
      pendingPath
    },
    null,
    2
  )
);
