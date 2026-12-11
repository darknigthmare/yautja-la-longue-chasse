import { createModularHunterCanvasRenderer } from '../../app/game/HuntCanvas';
import { defaultSave } from '../../app/game/save';
import { equipProducedArsenal, producedArsenalById } from '../../app/game/producedArsenal';
import { HUNTER_BODY_PART_IDS, hunterBodyPartPath, hunterMaskRigPath } from '../../app/game/hunterVisuals';
import { solveHunterRig } from '../../app/game/hunterRig';
import { playerProstheticsVisualV1, playerProstheticArmPartsV1 } from '../../app/game/playerProstheticsVisualV1';
import { transactPlayerProstheticsV1, recordPlayerSevereInjuryV1 } from '../../app/game/systems/playerProstheticsV1';

const requireThat = (condition, label) => { if (!condition) throw Error(label); };
const clone = value => JSON.parse(JSON.stringify(value));
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const owner = '2026-12-10T08:00:00.000Z', at = '2026-12-10T09:00:00.000Z';
function medicalStates() {
  const context = { ownerCreatedAt: owner, now: at, clanMarks: 0, isBadBlood: false,
    presence: { kind: 'homeworld-interior', buildingId: 'clan-lodge', pointId: 'medbay-service', inInteractionRange: true } };
  const mode = transactPlayerProstheticsV1(null, context, { id: 'factory-mode', expectedRevision: 0, action: 'set-mode', mode: 'severe' });
  requireThat(mode.ok, 'The actual medical reducer admits the declared severe fixture');
  const injury = recordPlayerSevereInjuryV1(mode.state, owner, { id: 'factory-right-arm', sessionId: 'factory-hunt',
    missionId: 'ruins-ancient-guardian', slot: 'right-arm', source: 'boss-finisher', severity: 'severed', at },
    { confirmedSevere: true, protectedEncounter: false });
  requireThat(injury.ok, 'The actual reducer records the declared missing arm');
  const repair = transactPlayerProstheticsV1(injury.state, context, { id: 'factory-repair', expectedRevision: injury.state.revision,
    action: 'restore', slot: 'right-arm' });
  requireThat(repair.ok, 'The same arm is reconstructed through the actual medical reducer');
  return { absent: playerProstheticsVisualV1(injury.state, owner), fitted: playerProstheticsVisualV1(repair.state, owner) };
}
function difference(a, b) {
  requireThat(a.length === b.length, 'Native image dimensions remain equal');
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) changed++;
  return changed;
}
async function pixelHash(bytes) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2, '0')).join('');
}

window.runFactoryInspectionV1 = async () => {
  const clinical = medicalStates(), rows = [], renderers = [], images = [];
  const expectedMissingParts = ['upper-arm-back', 'lower-arm-back', 'hand-back'];
  const cases = [
    { id: 'lasershot-intact', model: 'lasershot-cyber-claw', visual: null },
    { id: 'crossbolt-absent', model: 'feral-crossbolt-gun-phg', visual: clinical.absent },
    { id: 'exalted-reconstructed', model: 'exalted-dual-swords-phg', visual: clinical.fitted },
  ];
  const canvasSources = new WeakMap();
  const original = CanvasRenderingContext2D.prototype.drawImage;
  let observing = null;
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    const sources = image instanceof HTMLImageElement
      ? [new URL(image.currentSrc || image.src, location.href).pathname]
      : [...(canvasSources.get(image) ?? [])];
    const destination = canvasSources.get(this.canvas) ?? new Set();
    sources.forEach(path => destination.add(path)); canvasSources.set(this.canvas, destination);
    if (observing?.canvas === this.canvas) observing.draws.push({ sources, kind: image instanceof HTMLImageElement ? 'image' : 'canvas' });
    return original.call(this, image, ...args);
  };
  try {
    for (const scenario of cases) {
      const base = defaultSave(owner), entry = producedArsenalById(scenario.model);
      requireThat(entry?.binding.kind === 'weapon', 'The scenario uses a real weapon model');
      base.inventory.unlockedWeaponIds = [...new Set([...base.inventory.unlockedWeaponIds, entry.binding.id])];
      const equipped = equipProducedArsenal(base, scenario.model);
      requireThat(equipped.ok, 'The real equipment reducer admits ' + scenario.model);
      const { appearance, loadout } = equipped.save;
      requireThat(loadout.weaponIds.length === 2 && loadout.gearIds.length === 2, 'Both Loadout tuples are complete');
      const options = freeze({ appearance: clone(appearance), loadout: clone(loadout), reducedMotion: true,
        showEquipment: false, prostheticsVisualV1: scenario.visual });
      const before = JSON.stringify(options);
      const renderer = await createModularHunterCanvasRenderer(options); renderers.push(renderer);
      requireThat(JSON.stringify(renderer.qaLoadoutSnapshot()) === JSON.stringify(loadout), 'Factory retains the complete internal Loadout: ' + scenario.id);
      requireThat(renderer.missingAssets.length === 0, 'Every requested original image is available: ' + scenario.id);
      requireThat(renderer.canvas.width === 384 && renderer.canvas.height === 512, 'Bare Crossbolt does not widen the anatomy canvas');
      const prostheses = playerProstheticArmPartsV1(scenario.visual).map(binding => binding.part.src);
      const body = HUNTER_BODY_PART_IDS.filter(id => !scenario.visual || !expectedMissingParts.includes(id))
        .map(id => hunterBodyPartPath(appearance.bodyMorphId, id, appearance.headStyleId, appearance.biomaskId));
      const mask = hunterMaskRigPath(appearance.biomaskId), expected = new Set([...body, mask, ...prostheses]);
      const frame = { seconds: 1, pose: 'idle', phase: .37, facing: 1, visionMode: 'normal', maskWorn: true,
        bladeExtension: 1, weaponSlot: loadout.weaponIds.indexOf(entry.binding.id),
        rigFrame: solveHunterRig({ pose: 'idle', phase: .37, facing: 1, worldX: 64, worldY: 70 }) };
      const draws = []; observing = { canvas: renderer.canvas, draws }; renderer.render(frame); observing = null;
      const painted = new Set(draws.flatMap(draw => draw.sources));
      requireThat(draws.every(draw => draw.sources.length > 0), 'Every painted canvas resolves to actual image sources');
      requireThat([...painted].every(path => expected.has(path)), 'Only source anatomy and selected mask are painted: ' + scenario.id + ' ' + [...painted].filter(path => !expected.has(path)));
      requireThat([...expected].every(path => painted.has(path)), 'Every required anatomical part and mask is painted: ' + scenario.id);
      if (scenario.visual) for (const id of expectedMissingParts)
        requireThat(!painted.has(hunterBodyPartPath(appearance.bodyMorphId, id, appearance.headStyleId)), 'A missing/reconstructed arm never regrows organic art');
      for (const source of prostheses) requireThat(draws.filter(draw => draw.sources.includes(source)).length === 1, 'Each real prosthesis source paints once');
      const pixels = renderer.canvas.getContext('2d').getImageData(0, 0, 384, 512).data;
      const visiblePixels = pixels.filter((_value, index) => index % 4 === 3 && pixels[index] >= 128).length;
      requireThat(visiblePixels > 5000, 'The native anatomy has visible pixels');
      const picture = document.createElement('img'); picture.src = renderer.canvas.toDataURL('image/png');
      picture.alt = scenario.id; picture.dataset.factoryCase = scenario.id; document.querySelector('main').append(picture);
      images.push(new Uint8ClampedArray(pixels));
      const bareDraws = []; observing = { canvas: renderer.canvas, draws: bareDraws }; renderer.render({ ...frame, maskWorn: false }); observing = null;
      requireThat(!bareDraws.some(draw => draw.sources.includes(mask)), 'Mask-off really removes the chosen source');
      const withoutMask = renderer.canvas.getContext('2d').getImageData(0, 0, 384, 512).data;
      const maskDifferencePixels = difference(pixels, withoutMask);
      requireThat(maskDifferencePixels > 100, 'The selected mask changes actual native pixels');
      requireThat(JSON.stringify(options) === before, 'Inspection never mutates appearance, complete Loadout or clinical projection');
      requireThat(JSON.stringify(renderer.qaLoadoutSnapshot()) === JSON.stringify(loadout), 'Rendering leaves internal Loadout unchanged');
      rows.push({ id: scenario.id, modelId: scenario.model, loadout: clone(loadout), internalLoadout: renderer.qaLoadoutSnapshot(),
        visual: clone(scenario.visual), dimensions: [384, 512], paintedSources: [...painted], draws, prostheticSources: prostheses,
        visiblePixels, maskDifferencePixels, rgbaSha256: await pixelHash(pixels), missingAssets: [...renderer.missingAssets] });
    }
    const clinicalDifferences = { intactToAbsent: difference(images[0], images[1]), absentToFitted: difference(images[1], images[2]), intactToFitted: difference(images[0], images[2]) };
    requireThat(Object.values(clinicalDifferences).every(value => value > 100), 'Absent, natural and reconstructed arms produce distinct native pixels');
    return { passed: true, cases: rows, clinicalDifferences, clinicalOwner: owner };
  } finally {
    observing = null; CanvasRenderingContext2D.prototype.drawImage = original;
    renderers.forEach(renderer => renderer.dispose());
  }
};
