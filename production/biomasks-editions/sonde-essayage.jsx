import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import HunterRigPreview from "../../app/game/HunterRigPreview";
import HomeworldModularHunter from "../../app/game/HomeworldModularHunter";
import { drawHunterForTest } from "../../app/game/HuntCanvas";
import { MASK_OPTIONS } from "../../app/game/hunterLookOptions";
import { HUNTER_BODY_PART_IDS, hunterBodyPartPath, hunterMaskRigPath, hunterMaskRigPlacement } from "../../app/game/hunterVisuals";
import { defaultSave } from "../../app/game/save";

const root = createRoot(document.getElementById("preview"));
const canvas = document.createElement("canvas");
canvas.width = 320;
canvas.height = 420;
const context = canvas.getContext("2d", { willReadFrequently: true });
const images = new Map();
const baseline = defaultSave().appearance;
const loadout = { armorId: "scout", gearIds: [], weaponIds: [] };

async function imageFrom(path) {
  if (!images.has(path)) {
    const image = new Image();
    image.src = path;
    images.set(path, image.decode().then(() => image));
  }
  return images.get(path);
}

function close(left, right) {
  return left.length === right.length && left.every((v, i) => Number.isFinite(v) && Math.abs(v - right[i]) < 0.01);
}

function renderDom(appearance, worn, facing) {
  flushSync(() => root.render(<>
    <div id="forge"><HunterRigPreview appearance={appearance} {...loadout} maskWorn={worn}
      facing={facing} pose={facing === 1 ? "walk" : "idle"} size={256}/></div>
    <div id="cite"><HomeworldModularHunter morphId={appearance.bodyMorphId} dreadStyleId="classic"
      appearance={{ ...appearance, biomaskId: worn ? appearance.biomaskId : null }}/></div>
  </>));
}

function verifyDom(container, head, mask, worn, placement) {
  const sources = Array.from(container.querySelectorAll("img"));
  if (!sources.some(img => img.getAttribute("src") === head)) throw Error("Missing head in " + container.id);
  const sprite = sources.find(img => img.getAttribute("src") === mask);
  if (Boolean(sprite) !== worn) throw Error("Unexpected mask visibility in " + container.id);
  if (!sprite) return;
  const pct = value => parseFloat(value) / 100;
  const coordinates = [pct(sprite.style.left) * 256, pct(sprite.style.top) * 384,
    pct(sprite.style.width) * 256, pct(sprite.style.height) * 384];
  if (!close(coordinates, placement)) throw Error("Incorrect DOM placement in " + container.id);
}

async function check(appearance, body, mask, on, facing) {
  const { biomaskId: id, bodyMorphId: morph, headStyleId: style } = appearance;
  const head = hunterBodyPartPath(morph, "head", style, on ? id : null);
  const maskPath = hunterMaskRigPath(id);
  const rect = hunterMaskRigPlacement(id, morph, style);
  const destination = [rect.x, rect.y, rect.width, rect.height];
  renderDom(appearance, on, facing);
  verifyDom(document.querySelector("#forge"), head, maskPath, on, destination);
  verifyDom(document.querySelector("#cite"), head, maskPath, on, destination);

  const covered = await imageFrom(hunterBodyPartPath(morph, "head", style, id));
  const expectedHead = on ? covered : body.head;
  const bank = { hunterBodyParts: body, hunterMask: mask, hunterCoveredHead: covered,
    hunterNetParts: {}, hunterArmor: {}, hunterGauntlet: {}, hunterGear: {},
    hunterTrophies: {}, hunterWristblades: {}, hunterPlasma: {} };
  const player = { height: 384, width: 256, x: 0, y: -10, grounded: true, facing,
    velocityX: facing === 1 ? 0 : 90, velocityY: 0, weaponCooldown: 0, maxHealth: 100,
    maskOn: on, gauntletOpen: 0 };
  const state = { elapsed: 1.25, trophyExtraction: 0, damageTaken: 0, player, projectiles: [], phase: "hunt" };
  let draws = 0, maskMatrix, headMatrix;
  context.resetTransform();
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.translate(30, 20);
  context.drawImage = function (source, ...args) {
    if (source === mask || source === expectedHead) {
      const { a, b, c, d, e, f } = this.getTransform();
      if (source === mask) {
        draws++;
        maskMatrix = [a, b, c, d, e, f];
        if (!close(args.slice(-4), destination)) throw Error("Incorrect Canvas placement for " + id);
        if (Math.sign(a*d-b*c) !== facing) throw Error("Wrong facing for " + id);
      }
      if (source === expectedHead) headMatrix = [a, b, c, d, e, f];
    }
    CanvasRenderingContext2D.prototype.drawImage.call(this, source, ...args);
  };
  try {
    drawHunterForTest(context, state, loadout, appearance, bank, 1);
  } finally {
    delete context.drawImage;
  }
  if (!headMatrix || draws !== Number(on) || (on && !close(maskMatrix, headMatrix))) {
    throw Error("Head and mask registration disagree for " + id + " / " + morph + " / " + style);
  }
}

window.runMaskFit = async function (morph, style) {
  const body = Object.fromEntries(await Promise.all(HUNTER_BODY_PART_IDS.map(async part =>
    [part, await imageFrom(hunterBodyPartPath(morph, part, style))])));
  const masks = MASK_OPTIONS.filter(entry => entry.id);
  for (const [index, option] of masks.entries()) {
    const appearance = { ...baseline, presetId: "custom", bodyMorphId: morph,
      headStyleId: style, biomaskId: option.id, trophyAdornmentId: "none" };
    const mask = await imageFrom(hunterMaskRigPath(option.id));
    await check(appearance, body, mask, true, index % 2 ? -1 : 1);
    if (index === 0) await check(appearance, body, mask, false, 1);
  }
  return masks.length;
};
