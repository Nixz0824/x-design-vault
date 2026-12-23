// Lightweight zero-dependency local server for Design Vault
// Enables:
// 1. Clean HTTP browsing at http://127.0.0.1:4190/
// 2. Direct saving from the "+ Add" modal (including Ctrl+V pasted screenshots)
// 3. One-click browser Bookmarklet saving right from X ("POST /api/add")
// 4. Deleting entries & auto-rebuilding data/catalog.js + data/index.md

import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const catalogPath = path.join(rootDir, "data", "catalog.json");
const thumbsDir = path.join(rootDir, "assets", "thumbs");
const PORT = Number(process.env.VAULT_PORT || 4190);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".svg": "image/svg+xml"
};

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 38) || `inspo-${Date.now()}`;
}

async function extractPalette(absImgPath, fallback) {
  if (Array.isArray(fallback) && fallback.length === 5) return fallback;
  if (!absImgPath) return ["#0B0E17", "#1F2A44", "#5C8DFF", "#86E8C8", "#E9EFFB"];
  try {
    const { stdout } = await execFileAsync("python", [path.join(__dirname, "extract-palette.py"), absImgPath], { timeout: 8000 });
    const parsed = JSON.parse(stdout.trim());
    if (Array.isArray(parsed) && parsed.length === 5) return parsed;
  } catch {}
  return ["#0B0E17", "#1F2A44", "#5C8DFF", "#86E8C8", "#E9EFFB"];
}

async function rebuildMirrors() {
  await execFileAsync(process.execPath, [path.join(__dirname, "rebuild-index.mjs")], { timeout: 10000 });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 18 * 1024 * 1024) throw new Error("Payload too large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
  const pathname = urlObj.pathname;

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  // Health & mode check so frontend knows live disk-write API is active
  if (pathname === "/api/health" && req.method === "GET") {
    sendJson(res, 200, { ok: true, mode: "local-server", port: PORT });
    return;
  }

  // Return fresh catalog.json
  if (pathname === "/api/catalog" && req.method === "GET") {
    const raw = await fs.readFile(catalogPath, "utf8");
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*" });
    res.end(raw);
    return;
  }

  // Add new inspiration (from Web UI Quick Add OR X Bookmarklet!)
  if (pathname === "/api/add" && req.method === "POST") {
    try {
      const body = await readBody(req);
      await fs.mkdir(thumbsDir, { recursive: true });
      const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
      const items = catalog.items || [];

      // Prevent exact URL duplicates
      if (body.url && items.some((x) => x.url === body.url)) {
        sendJson(res, 200, { ok: true, duplicate: true, message: "Already saved in Design Vault" });
        return;
      }

      const id = body.id ? slugify(body.id) : `${slugify(body.handle || body.title)}-${String(Date.now()).slice(-4)}`;
      let thumbRel = "";
      let thumbAbs = "";

      // Option 1: Base64 Data URL image (pasted/uploaded in UI)
      if (typeof body.imageDataUrl === "string" && body.imageDataUrl.startsWith("data:image/")) {
        const m = body.imageDataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (m) {
          const ext = m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase();
          thumbRel = `assets/thumbs/${id}.${ext}`;
          thumbAbs = path.join(rootDir, thumbRel);
          await fs.writeFile(thumbAbs, Buffer.from(m[2], "base64"));
        }
      }
      // Option 2: Remote image/poster URL (sent by X Bookmarklet!)
      else if (typeof body.mediaUrl === "string" && body.mediaUrl.startsWith("http")) {
        try {
          const r = await fetch(body.mediaUrl);
          if (r.ok) {
            const buf = Buffer.from(await r.arrayBuffer());
            const ext = body.mediaUrl.includes("format=png") || body.mediaUrl.endsWith(".png") ? "png" : "jpg";
            thumbRel = `assets/thumbs/${id}.${ext}`;
            thumbAbs = path.join(rootDir, thumbRel);
            await fs.writeFile(thumbAbs, buf);
          }
        } catch {}
      }

      const palette = await extractPalette(thumbAbs, body.palette);
      const today = new Date().toISOString().slice(0, 10);
      const tags = Array.isArray(body.tags)
        ? body.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean)
        : String(body.tags || "")
            .split(/[,，\s]+/)
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean);

      const newEntry = {
        id,
        title: String(body.title || "Untitled Visual Inspiration").trim(),
        author: String(body.author || body.handle || "Curated").trim(),
        handle: String(body.handle || "@web").trim(),
        url: String(body.url || "").trim(),
        repo: String(body.repo || "").trim(),
        external: String(body.external || "").trim(),
        category: ["glass", "shader", "motion", "tools"].includes(body.category) ? body.category : "motion",
        tone: ["dark", "cobalt", "emerald", "warm", "light"].includes(body.tone) ? body.tone : "dark",
        tags: tags.length ? tags : ["visual-inspo"],
        palette,
        note: String(body.note || "").trim(),
        implementation_notes: String(body.implementation_notes || "").trim(),
        anatomy: body.anatomy && typeof body.anatomy === "object"
          ? body.anatomy
          : {
              curator_highlight: String(body.note || body.title || "").trim(),
              layout: "",
              palette_mood: "",
              material: "",
              motion: "",
              borrow_when: "",
              avoid_cloning: "Do not clone original subject, copy, or full layout verbatim."
            },
        thumb: thumbRel,
        added_at: today
      };

      items.unshift(newEntry);
      catalog.updated_at = today;
      catalog.items = items;
      await fs.writeFile(catalogPath, JSON.stringify(catalog, null, 2), "utf8");
      await rebuildMirrors();

      sendJson(res, 200, { ok: true, item: newEntry, total: items.length });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  // Delete entry by id
  if (pathname === "/api/delete" && req.method === "POST") {
    try {
      const { id } = await readBody(req);
      const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
      const before = catalog.items.length;
      catalog.items = catalog.items.filter((x) => x.id !== id);
      if (catalog.items.length !== before) {
        catalog.updated_at = new Date().toISOString().slice(0, 10);
        await fs.writeFile(catalogPath, JSON.stringify(catalog, null, 2), "utf8");
        await rebuildMirrors();
      }
      sendJson(res, 200, { ok: true, total: catalog.items.length });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  // Static files (with HTTP 206 Byte-Range support for smooth MP4 seeking & looping)
  try {
    const rel = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
    const abs = path.resolve(rootDir, rel);
    if (!abs.startsWith(rootDir)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const stat = await fs.stat(abs);
    const ext = path.extname(abs).toLowerCase();
    const contentType = MIME[ext] || "application/octet-stream";
    const range = req.headers.range;

    if (range && (ext === ".mp4" || ext === ".webm")) {
      const m = range.match(/bytes=(\d+)-(\d*)/);
      const start = m ? Number(m[1]) : 0;
      const end = m && m[2] ? Math.min(Number(m[2]), stat.size - 1) : stat.size - 1;
      const chunkSize = end - start + 1;
      const fh = await fs.open(abs, "r");
      const buf = Buffer.alloc(chunkSize);
      await fh.read(buf, 0, chunkSize, start);
      await fh.close();
      res.writeHead(206, {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize,
        "Content-Type": contentType
      });
      res.end(buf);
      return;
    }

    const buf = await fs.readFile(abs);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": buf.length,
      "Accept-Ranges": "bytes"
    });
    res.end(buf);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Design Vault server running at http://127.0.0.1:${PORT}/`);
});
