import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(__dirname, "..");
const repoRoot = resolve(webRoot, "..");

const srcData = resolve(repoRoot, "data");
const srcImages = resolve(repoRoot, "assets", "images", "skills");
const srcArcanaImages = resolve(repoRoot, "assets", "images", "arcana");

const destData = resolve(webRoot, "public", "data");
const destImages = resolve(webRoot, "public", "assets", "images", "skills");
const destArcanaImages = resolve(webRoot, "public", "assets", "images", "arcana");

if (!existsSync(srcData) || !existsSync(srcImages)) {
  console.error("Missing ../data or ../assets/images/skills directory.");
  process.exit(1);
}

mkdirSync(destData, { recursive: true });
mkdirSync(destImages, { recursive: true });

cpSync(srcData, destData, { recursive: true });
cpSync(srcImages, destImages, { recursive: true });
if (existsSync(srcArcanaImages)) {
  mkdirSync(destArcanaImages, { recursive: true });
  cpSync(srcArcanaImages, destArcanaImages, { recursive: true });
}

console.log("Synced class JSONs, skill icons, and arcana icons into web/public/");
