// Initializes a clean, empty standalone Design Vault website in any target directory.
// Usage:
//   node scripts/init-vault.mjs ./design-vault "My Design Vault"
//   node scripts/init-vault.mjs ./design-vault "My Design Vault" --demo

import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateDir = path.resolve(__dirname, "..", "resources", "vault-template");

const rawArgs = process.argv.slice(2);
const withDemo = rawArgs.includes("--demo");
const positional = rawArgs.filter((a) => !a.startsWith("--"));

const targetDir = path.resolve(positional[0] || "./design-vault");
const vaultName = positional[1] || "Design & Motion Inspiration Vault";
const forwardTarget = targetDir.replace(/\\/g, "/");
const today = new Date().toISOString().slice(0, 10);

await fs.mkdir(targetDir, { recursive: true });
await fs.cp(templateDir, targetDir, { recursive: true, force: false });
await fs.mkdir(path.join(targetDir, "assets", "thumbs"), { recursive: true });
await fs.mkdir(path.join(targetDir, "assets", "media"), { recursive: true });

const catPath = path.join(targetDir, "data", "catalog.json");
const cat = JSON.parse(await fs.readFile(catPath, "utf8"));
cat.schema_version = "2.1";
cat.vault_name = vaultName;
cat.updated_at = today;

if (withDemo && (!cat.items || cat.items.length === 0)) {
  cat.items = [
    {
      id: "demo-liquid-glass",
      title: "Sample: Feathered Liquid Glass Surface",
      author: "Demo Specimen",
      handle: "@sample",
      url: "https://example.com/liquid-glass-demo",
      external: "",
      category: "glass",
      tone: "dark",
      tags: ["liquid-glass", "frosted-glass", "dark-ui", "demo"],
      palette: ["#07090F", "#151D30", "#68A4FF", "#5EE6B5", "#F4F6FC"],
      note: "示例条目：展示清透磨砂与底部深色羽化渐变的原子拆解格式（你可以随时删除并导入自己的 X 书签）。",
      implementation_notes: "Layer backdrop-filter: blur(24px) saturate(145%) with a top 1px inset highlight and bottom dark feathered gradient for crisp contrast.",
      anatomy: {
        curator_highlight: "Demo specimen showing how atomic anatomy breaks a reference into independently borrowable dimensions.",
        layout: "Compact floating control bar anchored cleanly with generous surrounding negative space.",
        palette_mood: "Deep obsidian ground (#07090F) with high-legibility white type and subtle cobalt/emerald specular accents.",
        material: "Frosted translucent glass with top specular edge and feathered bottom vignette.",
        motion: "180ms cubic-bezier(0.22, 1, 0.36, 1) hover elevation and active pill slide.",
        borrow_when: "Building floating headers, modals, inspectors, or dark creative workspaces.",
        avoid_cloning: "Delete this sample once you import your own X bookmarks or web references."
      },
      thumb: "",
      added_at: today
    }
  ];
}

await fs.writeFile(catPath, JSON.stringify(cat, null, 2), "utf8");

// Replace __VAULT_ROOT__ placeholders cleanly in template files
for (const rel of ["app.js", "index.html", "README.md"]) {
  const full = path.join(targetDir, rel);
  try {
    let text = await fs.readFile(full, "utf8");
    text = text.replaceAll("__VAULT_ROOT__", forwardTarget);
    await fs.writeFile(full, text, "utf8");
  } catch {}
}

await execFileAsync(process.execPath, [path.join(__dirname, "rebuild-index.mjs"), targetDir], { timeout: 10000 });
console.log(JSON.stringify({ initialized: true, targetDir, vaultName, demoSeeded: withDemo }, null, 2));
