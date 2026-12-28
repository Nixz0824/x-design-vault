// Rebuilds data/catalog.js (offline file:// support), data/index-compact.md (fast 1-line/item AI directory
// for 1,000+ item vaults), and data/index.md (full atomic anatomy lookup) from data/catalog.json.
// Usage: node scripts/rebuild-index.mjs [vaultRoot]

import fs from "node:fs/promises";
import path from "node:path";

async function resolveVaultRoot(arg) {
  if (arg) return path.resolve(arg);
  if (process.env.DESIGN_VAULT_DIR) return path.resolve(process.env.DESIGN_VAULT_DIR);
  try {
    const cfg = JSON.parse(await fs.readFile(path.resolve(".design-vault.json"), "utf8"));
    if (cfg.vaultRoot) return path.resolve(cfg.vaultRoot);
  } catch {}
  return path.resolve("./design-vault");
}

const vaultRoot = await resolveVaultRoot(process.argv[2]);
const catalogJsonPath = path.join(vaultRoot, "data", "catalog.json");
const catalogJsPath = path.join(vaultRoot, "data", "catalog.js");
const indexMdPath = path.join(vaultRoot, "data", "index.md");
const compactMdPath = path.join(vaultRoot, "data", "index-compact.md");

const catalog = JSON.parse(await fs.readFile(catalogJsonPath, "utf8"));
const items = catalog.items || [];

const jsOut = `// Auto-generated from data/catalog.json — do not edit manually.\n// Run: node scripts/rebuild-index.mjs\nwindow.DESIGN_VAULT_CATALOG = ${JSON.stringify(catalog, null, 2)};\n`;
await fs.writeFile(catalogJsPath, jsOut, "utf8");

const catLabels = {
  glass: "Surface & Glass",
  shader: "Shaders & Dither",
  motion: "Motion & 3D",
  tools: "Tools & Kits"
};

const tagCounts = new Map();
for (const item of items) {
  for (const t of item.tags || []) {
    tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
  }
}
const topTags = [...tagCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([tag, n]) => `\`${tag}\` (${n})`)
  .join(", ");

const lines = [
  `# ${catalog.vault_name || "Design Vault"} Index (${items.length} items)`,
  ``,
  `> Updated: ${catalog.updated_at || "unknown"} | Single source of truth: \`data/catalog.json\``,
  `> **Remix Rule**: Borrow selectively by dimension (\`curator_highlight\`, \`layout\`, \`palette_mood\`, \`material\`, \`motion\`) across 2–3 entries. Do NOT clone a single reference wholesale unless explicitly requested.`,
  `> Available tags: ${topTags || "(none yet)"}`,
  ``,
  `| ID | Title | Category | Tone | Curator Highlight (Why Saved) | Palette (HEX) | Local Preview |`,
  `| :--- | :--- | :--- | :--- | :--- | :--- | :--- |`
];

for (const item of items) {
  const pal = (item.palette || []).join(" ");
  const thumb = item.thumb ? `\`${item.thumb}\`` : "—";
  const mediaTag = item.media?.type ? ` (${item.media.type})` : "";
  const highlight = (item.anatomy?.curator_highlight || item.note || "").replace(/\|/g, "/");
  lines.push(
    `| \`${item.id}\` | **${item.title}**${mediaTag} (${item.handle}) | ${catLabels[item.category] || item.category} | ${item.tone} | ${highlight} | \`${pal}\` | ${thumb} |`
  );
}

lines.push(``, `## Atomic Design Anatomy (Borrow by Dimension)`, ``);
for (const item of items) {
  const a = item.anatomy || {};
  lines.push(`### \`${item.id}\` — ${item.title}`);
  lines.push(
    `- **Author**: ${item.author} (${item.handle}) | **Source**: ${item.url}` +
      `${item.repo ? ` | **Repo**: ${item.repo}` : ""}` +
      `${item.external && item.external !== item.url && item.external !== item.repo ? ` | **Site**: ${item.external}` : ""}`
  );
  lines.push(`- **Tags**: ${(item.tags || []).join(", ")} | **Tone**: ${item.tone} | **Palette**: ${(item.palette || []).join(", ")}`);
  if (item.thumb) lines.push(`- **Local Thumbnail**: \`${item.thumb}\``);
  if (item.media?.items?.length) {
    const summary = item.media.items.map((x) => `\`${x.src}\` (${x.kind})`).join(", ");
    lines.push(`- **Local Motion / Media (${item.media.items.length})**: ${summary}`);
  } else if (item.media?.src) {
    lines.push(`- **Local Motion / Media**: \`${item.media.src}\` (${item.media.type})`);
  }
  if (a.curator_highlight) lines.push(`- **Curator Highlight**: ${a.curator_highlight}`);
  if (a.layout) lines.push(`- **Layout**: ${a.layout}`);
  if (a.typography) lines.push(`- **Typography**: ${a.typography}`);
  if (a.palette_mood) lines.push(`- **Palette & Mood**: ${a.palette_mood}`);
  if (a.material) lines.push(`- **Material**: ${a.material}`);
  if (a.motion) lines.push(`- **Motion**: ${a.motion}`);
  if (a.borrow_when) lines.push(`- **Borrow When**: ${a.borrow_when}`);
  if (a.avoid_cloning) lines.push(`- **Avoid Cloning**: ${a.avoid_cloning}`);
  if (item.implementation_notes) lines.push(`- **Implementation Blueprint**: ${item.implementation_notes}`);
  lines.push(``);
}

await fs.writeFile(indexMdPath, lines.join("\n"), "utf8");

// Tier-1 ultra-compact AI directory (1 line per entry; stays small even at 1,000+ items)
const compactLines = [
  `# ${catalog.vault_name || "Design Vault"} — Compact AI Directory (${items.length} items)`,
  ``,
  `> Updated: ${catalog.updated_at || "unknown"} | Two-tier lookup: scan this compact directory first to shortlist 2–3 distinct IDs across different dimensions, then read only those IDs' full \`anatomy\` in \`data/catalog.json\` (or \`data/index.md\`).`,
  `> Top tags: ${topTags || "(none yet)"}`,
  ``,
  `| ID | Title | Cat | Tone | Tags | Repo / Site | Curator Highlight | Thumb |`,
  `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`
];
for (const item of items) {
  const tagsShort = (item.tags || []).slice(0, 4).join(", ");
  const hi = (item.anatomy?.curator_highlight || item.note || "").replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 96);
  const thumb = item.thumb ? `\`${item.thumb}\`` : "—";
  const linkCell = item.repo ? `[Repo](${item.repo})` : item.external ? `[Site](${item.external})` : "—";
  compactLines.push(`| \`${item.id}\` | ${item.title} (${item.handle}) | ${item.category} | ${item.tone} | ${tagsShort} | ${linkCell} | ${hi} | ${thumb} |`);
}
await fs.writeFile(compactMdPath, compactLines.join("\n"), "utf8");

console.log(JSON.stringify({ rebuilt: true, vaultRoot, items: items.length, files: ["data/catalog.js", "data/index-compact.md", "data/index.md"] }, null, 2));
