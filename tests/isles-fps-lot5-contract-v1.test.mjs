/** The subjective view of Kost, Hale and the places below is a presentation. The rules of the fight and of the reverse hunt are pinned:
 * a balance change must edit its digest here, on purpose. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import test from "node:test";

const read = name => readFile(new URL("../app/game/" + name, import.meta.url), "utf8");
const pinned = {
  islesReverseHuntV1: "33288369aeaa31aa4c19fae9cdcd83458b6026eb090fc29e49639f3be7ffafbf",
  islesBossesV1: "0be0b7747989b113408ba70424d8d05514cd889e95240711893af5dd6cd0e2a0",
};

for (const [name, digest] of Object.entries(pinned)) test(`${name}.json keeps every value of the game`, async () => {
  const data = JSON.parse(await read(`data/${name}.json`));
  assert.equal(createHash("sha256").update(JSON.stringify(data)).digest("hex"), digest);
});

test("the health, the parts and the target size of Kost and Hale are the ones of the approved fight", async () => {
  const {kost, hale} = JSON.parse(await read("data/islesBossesV1.json")).bosses;
  assert.deepEqual([kost.health, kost.hitRadius, kost.parts], [420, undefined, []]);
  assert.deepEqual([hale.health, hale.hitRadius, hale.parts.map(p => [p.id, p.health])], [600, .9, [["shoulderGun", 150]]]);
});

test("the costume modules read the fight only, and the mode names the held object on the frame it changes", async () => {
  for (const name of ["Appearance", "Costumes", "Rig", "Sculpt"]) {
    const source = await read(`isles/islesBoss${name}V1.ts`);
    assert.doesNotMatch(source, /\.json"|stepIslesBoss|hitRadius|damage/i, name);
  }
  const mode = await read("IslesModeV1.tsx");
  assert.match(mode, /const out = stepIslesBossV1\(bossRules, b,[\s\S]{0,2400}?bossObserver\.observe\(b, out, actor\);/);
  assert.match(mode, /bossAppearance: bossObserver\.frame\(bossRules, b\), pose: islesBossFightPoseV1\(b\)/);
  assert.match(mode, /now - lastHud > 100 \|\| fpsControl\.mode !== "isometric" && publishedSlot !== equipment\.selected\) publish\(now\)/);
  assert.equal(mode.match(/onBlur=\{\(\)=>\{if\(presentation!=="isometric"\)commandRef\.current\(code,false,false\);\}\}/g)?.length, 2);
});
