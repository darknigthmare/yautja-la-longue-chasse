import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { frameV19Master, verifyV19MasterCanvas } from "../scripts/frame-biome-decor-v19-master.mjs";

for (const chroma of ["#00FF00", "#FF00FF"]) {
  test("Cadre exact autour de tous les pixels sources " + chroma, async () => {
    const input = await sharp({ create: { width: 17, height: 23, channels: 3, background: "#abcdef" } }).png().toBuffer();
    const { master, canvas } = await frameV19Master(input, chroma);
    const result = await verifyV19MasterCanvas(input, master, chroma, canvas);
    assert.equal(result.width, 23);
    assert.equal(result.height, 29);
    assert.ok(canvas.left / result.width >= 0.1 && canvas.top / result.height >= 0.1);
    await assert.rejects(verifyV19MasterCanvas(input, master, chroma, { ...canvas, left: 1 }), /Recette/);
    for (const [left, top, expected] of [[0, 0, /horizontal/], [0, 10, /vertical/], [10, 10, /source/]]) {
      const altered = await sharp(master).composite([{ input: Buffer.from([255,0,0]), raw: { width: 1, height: 1, channels: 3 }, left, top }]).webp({ lossless: true }).toBuffer();
      await assert.rejects(verifyV19MasterCanvas(input, altered, chroma, canvas), expected);
    }
  });
}

test("Un original à fond transparent conserve son statut et ne peut pas être converti en master chroma", async () => {
  const input = await sharp({ create: { width: 17, height: 23, channels: 4, background: {r: 20, g: 30, b: 40, alpha: 0.4} } }).png().toBuffer();
  await assert.rejects(frameV19Master(input, "#00FF00"), /opaque/);
});
