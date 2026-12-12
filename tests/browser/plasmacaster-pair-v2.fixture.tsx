/** Actual hunt aim/fire/Canvas functions in a disclosed, isolated inspection scene. */
// @ts-expect-error QA-only export appended by the browser runner.
import { qaCasterPairV2 as native } from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import { appearanceForPreset } from "../../app/game/hunterLore";
import { resolveCasterPairGeometryV2 } from "../../app/game/systems/huntCasterPairV2";
import { setWolfCasterPairV2 } from "../../app/game/hunterPlasmacasterWorkshopV1";
import type { HunterAppearance, Loadout } from "../../app/game/types";

const canvas = document.createElement("canvas"); canvas.width = 1100; canvas.height = 720;
canvas.style.width = "100%"; canvas.style.height = "auto";
document.getElementById("root")!.append(canvas);
const context = canvas.getContext("2d")!;
const mission = MISSION_BY_ID["jungle-vey"];
const save = defaultSave("2026-12-11T00:00:00.000Z");
const loadout: Loadout = { ...save.loadout, weaponIds: ["wristblades", "plasma-caster"],
  // No field gear in this scene: the pair of casters is inspected alone (the save type always carries two slots).
  gearIds: [] as unknown as Loadout["gearIds"] };
let appearance: HunterAppearance, renderer: Awaited<ReturnType<typeof native.createModularHunterCanvasRenderer>>;
let game: ReturnType<typeof native.makeGameState>;
let input: { keyboardHeld: Set<string>; touchHeld: Set<string>; gamepadHeld: Set<string>; pressed: Set<string>;
  pointerScreen: { x: number; y: number } };
let mode: "alternate" | "salvo" = "salvo";
let facing: -1 | 1 = 1;

function geometry() {
  const frame = native.solvePlayerRigFrame(game, game.player, undefined, undefined, appearance);
  return resolveCasterPairGeometryV2(frame, appearance, loadout.weaponIds, game.player.casterUnitsV2 && {
    primary: game.player.casterUnitsV2.primary.motion, secondary: game.player.casterUnitsV2.secondary.motion,
  }).map(unit => ({ id: unit.id, side: unit.side, muzzle: unit.muzzle, behind: unit.drawsBehindBody }));
}
function paint(title: string) {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = "#0b1513"; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#d8dfc7"; context.font = "600 27px system-ui";
  context.fillText("WOLF · DOUBLE PLASMACASTER", 38, 48);
  context.fillStyle = "#99ada3"; context.font = "15px system-ui";
  context.fillText(title, 38, 78);
  const gradient = context.createRadialGradient(550, 380, 40, 550, 380, 540);
  gradient.addColorStop(0, "#23372d"); gradient.addColorStop(1, "#0b1513");
  context.fillStyle = gradient; context.fillRect(0, 96, 1100, 580);
  context.strokeStyle = "#4a5545"; context.beginPath(); context.moveTo(70, 635); context.lineTo(1030, 635); context.stroke();
  const p = game.player;
  context.save(); context.translate(facing > 0 ? 410 : 690, 635); context.scale(3.55, 3.55);
  context.translate(-p.x - p.width / 2, -p.y - p.height);
  native.drawHunterLayered(context, game, loadout, appearance, renderer.qaBank, 1, false);
  for (const shot of game.projectiles) native.drawHunterProjectile(context, game, appearance, renderer.qaBank, shot);
  context.restore();
  context.fillStyle = "#a4b7a8"; context.font = "13px system-ui";
  context.fillText("Rendu réel de chasse · scène de contrôle isolée · sprites existants, fidélité artistique encore à valider", 38, 693);
  return { png: canvas.toDataURL(), geometry: geometry(), missing: renderer.missingAssets,
    projectiles: game.projectiles.map((shot: { x: number; y: number; casterUnitIdV2?: string; color: string }) => ({
      x: shot.x, y: shot.y, unit: shot.casterUnitIdV2, color: shot.color,
    })), energy: p.energy, mechanics: structuredClone(p.weaponMechanics) };
}
async function prepare(nextMode: "alternate" | "salvo", nextFacing: -1 | 1) {
  renderer?.dispose(); mode = nextMode; facing = nextFacing;
  appearance = { ...appearanceForPreset("wolf"),
    producedArsenalSelections: { "plasma-caster": "wolf-plasma-caster-avpr" },
    assembliesV188: setWolfCasterPairV2({ caster: { baseId: "caster-base", articulationIds: ["caster-articulation-1"],
      cannonSegmentIds: ["caster-cannon-1"], mountSide: "reference",
      colors: { base: "#3e4246", articulation: "#60676b", cannon: "#727a7d", energy: "#79d7ff" } } }, mode) };
  renderer = await native.createModularHunterCanvasRenderer({ appearance, loadout });
  game = native.makeGameState(mission, loadout, save.inventory, "hunter", appearance, false, false, 0, save.exploration);
  Object.assign(game.player, { x: 1800, y: 430, width: 72, height: 116, grounded: true,
    velocityX: 0, velocityY: 0, aiming: true, aimAngle: facing > 0 ? 0 : Math.PI, facing,
    weaponCooldown: 0, weaponChargeSeconds: 0, activeWeaponSlot: 0 });
  game.elapsed = 0; game.paused = false; game.phase = "tracking";
  game.world = { ...game.world, platforms: [], covers: [] }; game.enemies = []; game.boss.active = false;
  input = { keyboardHeld: new Set(["aim"]), touchHeld: new Set(), gamepadHeld: new Set(), pressed: new Set(),
    pointerScreen: { x: (facing > 0 ? 2400 : 1200) - game.cameraX, y: 400 - (game.cameraY ?? 0) } };
  // Drawing binds the same loaded native asset bank consumed by the shot solver.
  paint("Fixations sur les deux épaules");
  aim(30);
  return paint("Canons repliés · bouche vers le haut du dos");
}
function aim(frames = 30) {
  for (let frame = 0; frame < frames; frame++) {
    game.elapsed += 1 / 60;
    native.updateAimState(game, input, loadout, 1 / 60, save.inventory, appearance);
  }
}
function deploy() {
  native.selectWeaponSlot(game, loadout, 1, appearance); aim(35);
  return paint(mode === "salvo" ? "Deux canons prêts · salve" : "Deux canons prêts · tirs alternés");
}
function fire() {
  const energyBefore = game.player.energy;
  const firstNew = game.projectiles.length;
  native.playerWeapon(game, mission, loadout, save.inventory, appearance);
  const emitted = game.projectiles.slice(firstNew).map((shot: { x: number; y: number; casterUnitIdV2?: string }) => ({
    x: shot.x, y: shot.y, unit: shot.casterUnitIdV2,
  }));
  const emissionGeometry = geometry();
  native.updateProjectiles(game, mission, .036);
  const result = paint(mode === "salvo" ? "Salve · deux émissions, deux bouches" : "Tir alterné · un mécanisme à la fois");
  return { ...result, emitted, emissionGeometry, energyBefore };
}
function obstructSecondary() {
  const frame = native.solvePlayerRigFrame(game, game.player, undefined, undefined, appearance);
  const far = geometry().find(unit => unit.id === "secondary")!;
  if (!far.muzzle) throw new Error("Missing real secondary mouth");
  const shoulder = frame.bones.armBackUpper;
  game.world.platforms = [{ id: "caster-inspection-barrier", x: (shoulder.e + far.muzzle.x) / 2 - 1,
    y: (shoulder.f + far.muzzle.y) / 2 - 2, width: 2, height: 4, collision: "solid" }];
  const before = { energy: game.player.energy, mechanics: JSON.stringify(game.player.weaponMechanics),
    units: JSON.stringify(game.player.casterUnitsV2), shots: game.projectiles.length };
  native.playerWeapon(game, mission, loadout, save.inventory, appearance);
  return { before, after: { energy: game.player.energy, mechanics: JSON.stringify(game.player.weaponMechanics),
    units: JSON.stringify(game.player.casterUnitsV2), shots: game.projectiles.length } };
}

Object.assign(window, { casterPairQA: { prepare, deploy, fire, obstructSecondary,
  state: () => ({ energy: game.player.energy, geometry: geometry(), missing: renderer.missingAssets }) } });
