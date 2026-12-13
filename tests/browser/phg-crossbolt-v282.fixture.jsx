import { createModularHunterCanvasRenderer, qaCrossboltNativeV282 as native } from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import { equipProducedArsenal, producedArsenalById, producedArsenalEntryVisual } from "../../app/game/producedArsenal";
import { PHG_CROSSBOLT_V282 as bolt } from "../../app/game/systems/phgCrossboltV282";

const plain = value => JSON.parse(JSON.stringify(value));
const dimensions = image => [image.naturalWidth ?? image.width, image.naturalHeight ?? image.height];
const pixels = canvas => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
function pixelStats(canvas) {
  const data = pixels(canvas); let visible = 0, border = 0;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    if (data[(y * canvas.width + x) * 4 + 3] < 128) continue;
    visible++; if (!x || !y || x === canvas.width - 1 || y === canvas.height - 1) border++;
  }
  return { visible, border };
}
function paintedPoint(draw, sourcePoint, sourceSize) {
  if (!draw) return null;
  const args = draw.args, size = draw.imageSize;
  const [sx, sy, sw, sh, dx, dy, dw, dh] = args.length === 8 ? args
    : [0, 0, ...size, ...args.slice(0, 2), ...(args.length === 4 ? args.slice(2) : size)];
  const x = dx + (sourcePoint.x * size[0] / sourceSize[0] - sx) * dw / sw;
  const y = dy + (sourcePoint.y * size[1] / sourceSize[1] - sy) * dh / sh;
  const point = new DOMMatrix(draw.matrix).transformPoint(new DOMPoint(x, y));
  return { x: point.x, y: point.y };
}
const distance = (a, b) => a && b ? Math.hypot(a.x - b.x, a.y - b.y) : null;

window.runCrossboltV282 = async () => {
  const save = defaultSave("2026-12-10T00:00:00.000Z");
  save.inventory.unlockedWeaponIds = [...new Set([...save.inventory.unlockedWeaponIds, "spear-gun"])];
  const selected = equipProducedArsenal(save, bolt.modelId);
  if (!selected.ok) throw Error("Native Crossbolt equipment selection failed");
  const equipped = selected.save, slot = equipped.loadout.weaponIds.indexOf("spear-gun");
  const weapon = producedArsenalEntryVisual(producedArsenalById(bolt.modelId));
  const renderer = await createModularHunterCanvasRenderer({ appearance: equipped.appearance, loadout: equipped.loadout });
  const session = window.__crossboltNativeV282;
  if (!session || session.context.canvas !== renderer.canvas) throw Error("Native compositor observation was not attached");
  const game = session.game, mission = MISSION_BY_ID["jungle-vey"];
  // Only initial encounter conditions are controlled. Shooting, payment and
  // cooldown stepping below call the unchanged production simulation functions.
  game.phase = "tracking"; game.paused = false;
  game.world = { ...game.world, floorY: 454, platforms: [], covers: [], hazards: [], climbables: [], pits: [] };
  game.enemies = []; game.boss.active = false;
  game.insertion.patrolIds = []; game.insertion.alertedIds = []; game.insertion.companions = [];
  Object.assign(game.player, { grounded: true, x: 64, y: 70, previousY: 70, energy: game.player.maxEnergy });
  const startAmmo = game.player.weaponAmmo[slot];
  const board = document.querySelector("canvas"), out = board.getContext("2d");
  board.width = 2048; board.height = 10 * 552; out.fillStyle = "#182127"; out.fillRect(0, 0, board.width, board.height);
  const original = CanvasRenderingContext2D.prototype.drawImage, provenance = new WeakMap();
  const rows = [], flights = [], differences = []; let observed = null;
  // Observe original PNGs through the production spectral raster cache as well
  // as direct normal draws. The original drawing method is always executed.
  CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
    const path = image instanceof HTMLImageElement
      ? new URL(image.currentSrc || image.src, location.href).pathname : provenance.get(image);
    if (path === bolt.src || path === weapon.src) {
      provenance.set(this.canvas, path);
      if (observed?.canvas === this.canvas) {
        const m = this.getTransform();
        observed.draws.push({ path, matrix: [m.a, m.b, m.c, m.d, m.e, m.f], args, imageSize: dimensions(image) });
      }
    }
    return original.call(this, image, ...args);
  };
  const combat = () => JSON.stringify({ ammo: game.player.weaponAmmo, projectiles: game.projectiles,
    mechanisms: game.player.weaponMechanics, weaponCooldown: game.player.weaponCooldown });
  function tile(canvas, label, index) {
    const x = index % 4 * 512, y = Math.floor(index / 4) * 552;
    out.drawImage(canvas, x + (512 - canvas.width) / 2, y + 36);
    out.fillStyle = "#edf5ee"; out.font = "14px sans-serif"; out.fillText(label, x + 10, y + 22);
    out.strokeStyle = "#43515a"; out.strokeRect(x + .5, y + .5, 511, 551);
  }
  const base = { seconds: 10, pose: "idle", phase: 0, facing: 1, aiming: true, aimAngle: 0, weaponSlot: slot, visionMode: "normal" };
  function render(label, frame, expectedLoaded) {
    const draws = [], before = combat(); observed = { canvas: renderer.canvas, draws };
    renderer.render({ ...base, ...frame }); observed = null;
    const componentDraws = draws.filter(draw => draw.path === bolt.src), gun = draws.find(draw => draw.path === weapon.src);
    const tip = paintedPoint(componentDraws[0], bolt.tip, [bolt.width, bolt.height]);
    const muzzle = paintedPoint(gun, weapon.muzzle, [weapon.width, weapon.height]);
    const row = { label, frame: { ...base, ...frame }, expectedLoaded, componentDraws: componentDraws.length,
      draws, tip, muzzle, tipMuzzleError: distance(tip, muzzle), ...pixelStats(renderer.canvas),
      ammo: game.player.weaponAmmo[slot], cooldown: game.player.weaponCooldown, projectiles: game.projectiles.length,
      mechanism: plain(game.player.weaponMechanics?.models[bolt.modelId] ?? null),
      combatUnchangedByRendering: before === combat() };
    tile(renderer.canvas, label, rows.length); rows.push(row);
    return { row, pixels: pixels(renderer.canvas) };
  }
  function fire() { native.playerWeapon(game, mission, equipped.loadout, equipped.inventory, equipped.appearance); }
  function mechanismStep(seconds) {
    native.updatePlayerWeaponMechanics(game, equipped.loadout, equipped.appearance, seconds);
  }
  function reload() {
    const input = native.quietInput(); let steps = 0;
    while (game.player.weaponCooldown > 0 && steps++ < 180) {
      game.elapsed += 1 / 60;
      native.updatePlayer(game, mission, equipped.loadout, equipped.inventory, equipped.appearance,
        "hunter", input, 1 / 60, () => { throw Error("The controlled native reload unexpectedly ended the hunt"); });
    }
    if (game.player.weaponCooldown !== 0) throw Error("Native Crossbolt cooldown did not complete");
    return steps;
  }
  try {
    for (const facing of [1, -1]) {
      const direction = facing === 1 ? "right" : "left";
      for (const [pose, phase, speed] of [["idle", 0, 0], ["walk", .28, 130], ["run", .63, 250]])
        render(`${direction}-${pose}-loaded`, { pose, phase, speed, facing, aiming: false }, true);
      for (const angle of [-.45, 0, .45]) render(`${direction}-aim-${angle}-loaded`,
        { facing, aimAngle: facing === 1 ? angle : Math.PI - angle }, true);
    }
    render("cycle-loaded", {}, true);
    fire(); const paidShot = plain(game.projectiles.at(-1)), paidAmmo = game.player.weaponAmmo[slot];
    render("cycle-fired", {}, false);
    const recoilGuards = [];
    for (const weaponRecoilSecondsV284 of [0, .12]) {
      const before = combat(), cooldown = game.player.weaponCooldown;
      render(`cycle-recoil-${weaponRecoilSecondsV284}`, { weaponRecoilSecondsV284 }, false);
      // Re-rendering a replicated recoil frame must never allow an early shot.
      fire();
      recoilGuards.push({ weaponRecoilSecondsV284, cooldown, unchanged: before === combat() });
    }
    const reloadSteps = reload(); render("cycle-reloaded", {}, true);
    const liveAfterReload = game.projectiles.filter(shot => shot.life > 0).length;
    fire(); reload(); fire(); reload();
    const magazinePaidAmmo = game.player.weaponAmmo[slot];
    render("cycle-magazine-empty", {}, false);
    fire(); render("cycle-magazine-rearming", {}, false);
    mechanismStep(.625); render("cycle-magazine-half", {}, false);
    native.interruptPlayerWeapons(game); render("cycle-magazine-pause", {}, false);
    fire(); mechanismStep(.625);
    native.selectWeaponSlot(game, equipped.loadout, slot === 1 ? 0 : 1, equipped.appearance);
    mechanismStep(.05);
    native.selectWeaponSlot(game, equipped.loadout, slot, equipped.appearance);
    render("cycle-magazine-switch", {}, false);
    mechanismStep(1); fire(); mechanismStep(.625);
    render("cycle-magazine-restarted", {}, false);
    mechanismStep(.625); render("cycle-magazine-ready", {}, true);
    native.selectWeaponSlot(game, equipped.loadout, slot === 1 ? 0 : 1, equipped.appearance);
    mechanismStep(.05);
    native.selectWeaponSlot(game, equipped.loadout, slot, equipped.appearance);
    render("cycle-switched-loaded", {}, true);
    mechanismStep(1); render("cycle-switch-settled", {}, true);
    // Controlled last-round boundary; production firing still pays this round.
    game.player.weaponAmmo[slot] = 1; fire(); reload(); render("cycle-dry", {}, false);
    game.player.weaponAmmo[slot] = startAmmo;
    render("compact-climb", { pose: "climb" }, false);
    render("remote-empty", { crossboltLoaded: false }, false);
    render("remote-loaded", { crossboltLoaded: true }, true);
    for (const visionMode of ["thermal", "electro", "predtech"]) {
      const loaded = render(`${visionMode}-loaded`, { visionMode, crossboltLoaded: true }, true);
      const empty = render(`${visionMode}-empty`, { visionMode, crossboltLoaded: false }, false);
      let changed = 0;
      for (let p = 0; p < loaded.pixels.length; p += 4)
        if ([0, 1, 2, 3].some(c => loaded.pixels[p + c] !== empty.pixels[p + c])) changed++;
      differences.push({ visionMode, changedPixels: changed });
    }
    for (const visionMode of ["normal", "thermal", "electro", "predtech"]) {
      const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 160;
      const context = canvas.getContext("2d", { willReadFrequently: true }), draws = [], before = JSON.stringify(paidShot);
      const translation = { x: 384 - paidShot.x, y: 80 - paidShot.y };
      context.translate(translation.x, translation.y); observed = { canvas, draws };
      native.drawHunterProjectile(native.createVisionCanvasContext(context, visionMode), game, equipped.appearance, session.bank, paidShot);
      observed = null;
      const components = draws.filter(draw => draw.path === bolt.src);
      const tip = paintedPoint(components[0], bolt.tip, [bolt.width, bolt.height]);
      flights.push({ visionMode, componentDraws: components.length, draws, tip, expectedTip: { x: 384, y: 80 },
        tipError: distance(tip, { x: 384, y: 80 }), ...pixelStats(canvas), translation,
        projectileUnchanged: before === JSON.stringify(paidShot), projectile: plain(paidShot) });
      tile(canvas, `paid projectile · ${visionMode}`, rows.length + flights.length - 1);
    }
    return { cases: rows, flights, differences, lifecycle: { startAmmo, paidAmmo, reloadSteps, liveAfterReload, magazinePaidAmmo, paidShot, recoilGuards },
      missingAssets: [...renderer.missingAssets], component: plain(bolt), weapon: { id: weapon.id, sha256: weapon.sha256 },
      scope: "Actual createModularHunterCanvasRenderer and native PNGs; native playerWeapon/updatePlayer for payment, cooldown and last-round boundary; actual magazine rearm, interruption and deployment via the production mechanism and slot handlers; actual projectile wrapper in all four visions. Observation-only exports and a controlled empty encounter. No DOM game navigation, damage rebalance, Isles 3D projectile replacement or canon certification." };
  } finally {
    observed = null; CanvasRenderingContext2D.prototype.drawImage = original; renderer.dispose();
    delete window.__crossboltNativeV282;
  }
};
