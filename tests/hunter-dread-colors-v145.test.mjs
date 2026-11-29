import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { recolorDreadPlateV145, registeredDreadStyleV145 } from "../app/game/hunterDreadColorsV145.ts";

const PATH = "/game/assets/v3/actors/yautja/hunter/dreads/registered/";
const STYLES = ["classic", "ringed", "braided", "veteran", "elder", "temple", "feral", "huntress"];
const blank = { primary: null, secondary: null, accent: null, light: null };
const source = (id) => new URL("../public" + PATH + id + ".webp", import.meta.url);

test("each original dread plate has independently tintable fibres, tips and ornaments", async () => {
  for (const style of STYLES) {
    const url = PATH + style + ".webp";
    assert.equal(registeredDreadStyleV145(url + "?v=145"), style);
    const bytes = await readFile(source(style));
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height, info.channels], [256, 384, 4]);
    const raw = new Uint8ClampedArray(data);
    const rings = recolorDreadPlateV145(style, raw, raw, { ...blank, accent: "#00ff00" }, 1);
    const fibres = recolorDreadPlateV145(style, raw, raw, { ...blank, primary: "#ff00ff" }, 1);
    const tips = recolorDreadPlateV145(style, raw, raw, { ...blank, secondary: "#11ffff" }, 1);
    let ringPixels = 0, fibrePixels = 0, tipPixels = 0;
    for (let i = 0; i < raw.length; i += 4) {
      for (const plate of [rings, fibres, tips]) assert.equal(plate[i + 3], raw[i + 3]);
      const changed = plate => raw[i] !== plate[i] || raw[i + 1] !== plate[i + 1] || raw[i + 2] !== plate[i + 2];
      if (changed(rings)) {
        ringPixels++;
        assert.equal(changed(fibres), false, style + " fibre pigment spilled into a ring");
        assert.equal(changed(tips), false, style + " tip pigment spilled into a ring");
      }
      if (changed(fibres)) fibrePixels++;
      if (changed(tips)) tipPixels++;
    }
    assert.ok(ringPixels > 16, style + " requires visible ornament pixels");
    assert.ok(fibrePixels > 280, style + " requires enough fibre pixels");
    assert.ok(tipPixels > 36, style + " requires a visible tip");
  }
});

test("accent-only recolour preserves an installed material and the unpainted fibre grade", async () => {
  const raw = new Uint8ClampedArray(await sharp(await readFile(source("ringed"))).ensureAlpha().raw().toBuffer());
  const grade = new Uint8ClampedArray(raw);
  for (let i = 0; i < grade.length; i += 4) {
    if (raw[i + 3]) grade[i] = 220;
  }
  const artist = recolorDreadPlateV145("ringed", raw, raw, { ...blank, accent: "#00ff00" }, 1);
  const painted = recolorDreadPlateV145("ringed", raw, grade, { ...blank, accent: "#00ff00" }, 1);
  for (let i = 0; i < grade.length; i += 4) {
    const ornament = raw[i] !== artist[i] || raw[i + 1] !== artist[i + 1] || raw[i + 2] !== artist[i + 2];
    assert.equal(painted[i], ornament ? artist[i] : grade[i]);
    assert.equal(painted[i + 1], ornament ? artist[i + 1] : grade[i + 1]);
    assert.equal(painted[i + 2], ornament ? artist[i + 2] : grade[i + 2]);
    assert.equal(painted[i + 3], raw[i + 3]);
  }
  assert.equal(registeredDreadStyleV145("/game/assets/v3/actors/yautja/hunter/dreads/classic.webp"), null);
  assert.equal(registeredDreadStyleV145(PATH + "constructor.webp"), null);
});
