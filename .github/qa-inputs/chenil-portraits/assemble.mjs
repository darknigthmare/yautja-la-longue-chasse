import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const root = process.argv[2];
assert(root, "destination");
const input = new URL("./", import.meta.url);
const parts = await readdir(input);
const assets = [];
for (const [id, label] of [["silex", "Silex"], ["rhazor", "Rhazor"]]) {
  const names = parts.filter(name => name.startsWith(id + "-") && name.endsWith(".b64")).sort();
  assert(names.length > 2);
  const base64 = (await Promise.all(names.map(name => readFile(new URL(name, input), "utf8")))).join("");
  const png = Buffer.from(base64, "base64");
  assert.equal(png.toString("base64"), base64, "complete source " + id);
  const image = sharp(png);
  const info = await image.metadata();
  assert(info.format === "png" && info.hasAlpha && info.width >= 600 && info.height >= 500, id);
  const pixels = await image.ensureAlpha().raw().toBuffer();
  let x1 = info.width, y1 = info.height, x2 = -1, y2 = -1, visible = 0, alphaZero = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const a = pixels[(y * info.width + x) * 4 + 3];
    if (!a) alphaZero++;
    if (a <= 8) continue;
    assert(x > 0 && y > 0 && x < info.width - 1 && y < info.height - 1, id + " draws on image boundary");
    if (x < x1) x1 = x;
    if (y < y1) y1 = y;
    if (x > x2) x2 = x;
    if (y > y2) y2 = y;
    visible++;
  }
  assert(visible > 50000 && alphaZero > pixels.length / 16, "readable transparent idle pose for " + id);
  const src = "/game/companions/actors-v1/" + id + ".png";
  await mkdir(join(root, "public/game/companions/actors-v1"), { recursive: true });
  await writeFile(join(root, "public", src.slice(1)), png);
  const width = x2 - x1 + 1, height = y2 - y1 + 1;
  assets.push({
    key: id, label, src, sourceWidth: info.width, sourceHeight: info.height,
    alphaBounds: { x: x1, y: y1, width, height },
    pivot: { x: x1 + width / 2, y: y2, method: "visible-bottom-center" },
    nativeFacing: "left", motionStatus: "static-draft", humanArtValidation: false,
    source: "generated-original-png", sha256: createHash("sha256").update(png).digest("hex"), bytes: png.length,
  });
}
await mkdir(join(root, "app/game/data"), { recursive: true });
await writeFile(join(root, "app/game/data/residentHoundArtV147.json"), JSON.stringify({ version: 1, assets }, null, 2) + "\n");
console.log("Original portraits and alpha bounds verified", JSON.stringify(assets));
