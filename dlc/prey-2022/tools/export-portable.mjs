// Build a self-contained, playable edition from the same files used by the Mausoleum.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import "./prepare-runtime.mjs";

const dlc = fileURLToPath(new URL("../", import.meta.url));
const runtime = resolve(dlc, "../../public/game/dlc/prey-1719");
const output = join(dlc, ".generated", "PREY_1719_PORTABLE.html");
const mime = { ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp" };
const icons = {}, sprites = {}, portraits = {};

async function embedImages(source, relative) {
  const entries = await readdir(join(source, relative), { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    const name = relative + "/" + entry.name;
    if (entry.isDirectory()) {
      await embedImages(source, name);
    } else if (mime[extname(name)]) {
      const bytes = await readFile(join(source, name));
      const url = "data:" + mime[extname(name)] + ";base64," + bytes.toString("base64");
      if (relative === "assets/icons") icons[entry.name] = url;
      else if (relative === "assets/portraits") portraits[name] = url;
      else sprites[name] = url;
    }
  }
}

await embedImages(join(dlc, "v0.6.0"), "assets/icons");
await embedImages(join(dlc, "runtime"), "assets");
let html = await readFile(join(runtime, "index.html"), "utf8");
for (const path of ["src/prey-v06.css", "src/prey-portraits.css"]) {
  const tag = `<link rel="stylesheet" href="${path}">`;
  if (!html.includes(tag)) throw new Error("Feuille de style PREY introuvable " + path);
  const css = await readFile(join(runtime, path), "utf8");
  html = html.replace(tag, () => "<style>" + css + "</style>");
}
for (const [path, url] of Object.entries(portraits)) {
  const attribute = `src="${path}"`;
  if (!html.includes(attribute)) throw new Error("Portrait PREY inutilisé " + path);
  html = html.replaceAll(attribute, () => `src="${url}"`);
}
const tags = [...html.matchAll(/<script src="(src\/[\w.-]+\.js)"><\/script>/g)];
if (!tags.length || !Object.keys(sprites).length) throw new Error("Scripts ou sprites PREY introuvables");
const data = "<script>window.PREY_ICON_DATA=" + JSON.stringify(icons) +
  ";window.PREY_SPRITE_DATA=" + JSON.stringify(sprites) + ";</script>";
for (const [tag, path] of tags) {
  const script = (await readFile(join(runtime, path), "utf8")).replace(/<\/script/gi, "<\\/script");
  // Returning the text from a function preserves dollar signs in the game scripts.
  html = html.replace(tag, () => (tag === tags[0][0] ? data : "") + "<script>" + script + "</script>");
}
await mkdir(dirname(output), { recursive: true });
await writeFile(output, html);
console.log(output);
