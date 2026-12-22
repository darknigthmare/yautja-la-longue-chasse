import catalogue from "./data/shipBoardingArtV16.json";
import { CARGO_LOG_SECONDS_V19 } from "./systems/shipBoardingCargoLogV19";
import type { BoardingCaptiveActorV10 } from "./systems/shipBoardingCaptivesV10";
import { boardingNativePassengerStatusV13, type BoardingNativeSessionV13 } from "./systems/shipBoardingNativeSessionV13";
import type { ShipBoardingDeckV1 } from "./systems/shipBoardingV1";
import type { WorldBlueprint, WorldRect } from "./systems/worldBlueprints";
import { boardingDeckClimbingV16 } from "./systems/shipBoardingDeckNavigationV16";
import { BOARDING_RETURN_CLIMB_SPEED_V7 } from "./systems/shipBoardingReturnPhysicsV7";
import { withVisionSignature } from "./visionCanvas";

export interface BoardingArtSpriteV16 {
  id: string;
  runtimeUrl: string;
  width: number;
  height: number;
  alphaBounds: readonly number[];
  pivot: readonly number[];
  facing: number;
  /** Measured head-to-foot span when a raised hand extends past the head. */
  bodyHeightReference?: number;
}
export type BoardingArtImagesV16 = Partial<Record<string, HTMLImageElement | null>>;
export const BOARDING_ART_SPRITES_V16: readonly BoardingArtSpriteV16[] = catalogue.assets;
const sprites = new Map(BOARDING_ART_SPRITES_V16.map(sprite => [sprite.id, sprite]));
const captiveId = "barge-ecorcheuse-captive-01";
const clamp = (n: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, n));

export interface BoardingArtSceneV16 {
  world: Pick<WorldBlueprint, "width" | "floorY" | "climbables" | "platforms" | "minY">;
  player: WorldRect & { facing: -1 | 1 };
  insertion: { origin: { x: number } };
  elapsed: number;
  cameraX: number;
  boardingCaptivesV10?: readonly BoardingCaptiveActorV10[];
  boardingReturnV13?: BoardingNativeSessionV13;
}
export interface BoardingCaptivePoseV16 {
  spriteId: string;
  x: number;
  y: number;
  /** One dimension fixes scale; the other follows the measured alpha aspect. */
  extent: number;
  scaleBy: "width" | "height";
  facing: -1 | 1;
  carried: boolean;
}

/** Load this family only for a native boarded hull, and its person only when
 * the authored captive is actually present. Normal planetary hunts keep their
 * existing texture bank. Source PNGs remain unmodified. */
export function boardingArtRuntimeUrlsV16(hasAuthoredCaptive: boolean): string[] {
  return BOARDING_ART_SPRITES_V16.filter(sprite => !sprite.id.startsWith("captive-") || hasAuthoredCaptive)
    .map(sprite => sprite.runtimeUrl);
}

function availableSprite(id: string, images: BoardingArtImagesV16) {
  const sprite = sprites.get(id), image = sprite && images[sprite.runtimeUrl];
  return sprite && image && image.naturalWidth === sprite.width && image.naturalHeight === sprite.height
    ? { sprite, image } : null;
}

/** Selection uses observed native motion/status only. It never advances an
 * actor, changes a hitbox, grants a rescue or adds fields to a checkpoint. */
export function boardingCaptivePoseV16(
  actor: BoardingCaptiveActorV10, scene: BoardingArtSceneV16, reducedMotion = false,
): BoardingCaptivePoseV16 | null {
  if (actor.id !== captiveId || actor.origin !== "project-original" || actor.species !== "offworld-noncombatant") return null;
  const status = boardingNativePassengerStatusV13(scene.boardingReturnV13, "captive", actor.id);
  if (status === "embarked") return null;
  const cx = actor.x + actor.width / 2;
  const facing = actor.velocityX < -2 ? -1 : actor.velocityX > 2 ? 1
    : scene.player.x + scene.player.width / 2 < cx ? -1 : 1;
  if (status === "carried") return {
    spriteId: "captive-carried", x: scene.player.x + scene.player.width / 2,
    y: scene.player.y + scene.player.height * .3, extent: actor.height * 1.08,
    scaleBy: "width", facing: scene.player.facing, carried: true,
  };
  const frame = Math.floor(Math.max(0, scene.elapsed) * 8);
  const onLadder = boardingDeckClimbingV16(actor, scene.world,
    BOARDING_RETURN_CLIMB_SPEED_V7.up, BOARDING_RETURN_CLIMB_SPEED_V7.down);
  const down = actor.status === "downed" || actor.status === "dead";
  const spriteId = down ? "captive-downed" : actor.status === "restrained" ? "captive-restrained"
    : onLadder ? "captive-climb-0" + (reducedMotion ? 1 : frame % 2 + 1)
      : actor.grounded && Math.abs(actor.velocityX) > 2 && !reducedMotion
        ? "captive-walk-0" + (frame % 4 + 1) : "captive-idle";
  const sprite = sprites.get(spriteId);
  const heightRatio = !down && sprite?.bodyHeightReference
    ? (sprite.alphaBounds[3] - sprite.alphaBounds[1]) / sprite.bodyHeightReference : 1;
  return { spriteId, x: cx, y: actor.y + actor.height, extent: actor.height * heightRatio,
    scaleBy: down ? "width" : "height", facing, carried: false };
}

function drawSprite(
  context: CanvasRenderingContext2D, id: string, images: BoardingArtImagesV16,
  x: number, y: number, extent: number, scaleBy: "width" | "height", facing: -1 | 1 = 1,
): boolean {
  const asset = availableSprite(id, images);
  if (!asset) return false;
  const { sprite, image } = asset;
  const [left, top, right, bottom] = sprite.alphaBounds;
  const sourceWidth = right - left, sourceHeight = bottom - top;
  if (sourceWidth <= 0 || sourceHeight <= 0 || !Number.isFinite(extent) || extent <= 0) return false;
  const scale = extent / (scaleBy === "width" ? sourceWidth : sourceHeight);
  const width = sourceWidth * scale, height = sourceHeight * scale;
  context.save();
  context.translate(x, y);
  context.scale(facing * sprite.facing, 1);
  context.drawImage(image, left, top, sourceWidth, sourceHeight,
    -width * sprite.pivot[0], -height * sprite.pivot[1], width, height);
  context.restore();
  return true;
}

/** Technical fallback retained for an unavailable texture or an unauthored
 * species. A failed image request never makes a physical person invisible. */
function drawCaptiveFallback(context: CanvasRenderingContext2D, actor: BoardingCaptiveActorV10): void {
  const cx = actor.x + actor.width / 2;
  context.fillStyle = actor.status === "restrained" ? "#c5b48e" : actor.status === "freed" ? "#94cbb8" : "#b95a50";
  context.beginPath(); context.ellipse(cx, actor.y + 18, 15, 17, 0, 0, Math.PI * 2); context.fill();
  context.fillRect(cx - 15, actor.y + 36, 30, actor.height - 38);
  if (actor.status === "restrained") {
    context.strokeStyle = "#d4aa6b"; context.lineWidth = 3;
    context.strokeRect(actor.x - 8, actor.y - 8, actor.width + 16, actor.height + 16);
  }
}

export function drawBoardingCaptivesV16(
  context: CanvasRenderingContext2D, scene: BoardingArtSceneV16,
  images: BoardingArtImagesV16, pass: "ground" | "carried", reducedMotion = false,
): void {
  for (const actor of scene.boardingCaptivesV10 ?? []) {
    const status = boardingNativePassengerStatusV13(scene.boardingReturnV13, "captive", actor.id);
    if (status === "embarked" || actor.x + actor.width < scene.cameraX - 160 || actor.x > scene.cameraX + 1440) continue;
    const pose = boardingCaptivePoseV16(actor, scene, reducedMotion);
    // Transport status owns the foreground pass even when its PNG failed.
    // Otherwise an opaque hunter could cover the physical fallback entirely.
    const carried = status === "carried";
    if (pass === "ground" ? carried : !carried) continue;
    context.save();
    context.globalAlpha = actor.status === "dead" ? .35 : 1;
    withVisionSignature(context, {
      material: actor.status === "dead" ? "corpse" : actor.species === "yautja-prisoner" ? "yautja" : "fauna",
      alive: actor.status !== "dead",
    }, () => {
      const drawn = pose && drawSprite(context, pose.spriteId, images, pose.x, pose.y, pose.extent, pose.scaleBy, pose.facing);
      if (!drawn) drawCaptiveFallback(context, actor);
    });
    const x = pose?.carried ? pose.x : actor.x + actor.width / 2;
    const labelY = pose?.carried ? scene.player.y - 20 : actor.y - 22;
    context.font = "bold 12px system-ui, sans-serif";
    context.textAlign = "center"; context.fillStyle = "#f1e7d0";
    context.fillText(actor.name, x, labelY, 210);
    context.fillText(status === "carried" ? "PORTÉ" : status === "left-behind" ? "LAISSÉ À BORD"
      : actor.status === "restrained" ? "INTERAGIR POUR LIBÉRER" : actor.status === "freed" ? "SUIS LE CHASSEUR"
        : actor.status === "downed" ? "BLESSÉ" : "INERTE", x, labelY + 13, 170);
    context.restore();
  }
}

export interface BoardingMechanismV16 {
  kind: "hatch" | "reactor" | "valve" | "cargo-log";
  x: number;
  y: number;
  active: boolean;
  label: string;
  seal: number;
}

/** Match the reverse progress used by the real mechanism reducer, including
 * its 24-unit approach offset. The authored console persists after disarm. */
export function boardingMechanismsV16(scene: BoardingArtSceneV16, decks: readonly ShipBoardingDeckV1[]): BoardingMechanismV16[] {
  const escape = scene.boardingReturnV13?.escape;
  const result: BoardingMechanismV16[] = [{ kind: "hatch", x: scene.insertion.origin.x,
    y: scene.world.floorY, active: escape?.hatchSealed === true, label: escape?.hatchSealed ? "SAS SCELLÉ" : "SAS D’AMARRAGE",
    seal: escape?.hatchSealed ? 1 : escape && escape.hatchRequiredSeconds > 0
      ? clamp(escape.hatchSeconds / escape.hatchRequiredSeconds, 0, 1) : 0 }];
  const log = escape?.cargoLogV19;
  if (log) result.push({ kind: "cargo-log", x: scene.world.width - log.at, y: scene.world.floorY,
    active: false, label: log.copiedAt === null ? "REGISTRE DE SOUTE" : "REGISTRE COPIÉ",
    seal: clamp(log.holdSeconds / CARGO_LOG_SECONDS_V19, 0, 1) });
  let reverseProgress = 0;
  for (const deck of [...decks].reverse()) {
    if (deck.kind === "engine-room" || deck.kind === "bridge") {
      result.push({ kind: "reactor", x: scene.world.width - Math.round(reverseProgress + deck.width / 2) + 24,
        y: scene.world.floorY, active: escape?.sabotageArmed === true,
        label: escape?.reactorDisarmedV5 ? "RÉACTEUR DÉSARMÉ" : escape?.sabotageArmed ? "SABOTAGE ARMÉ" : "CONSOLE DES MACHINES", seal: 0 });
      break;
    }
    reverseProgress += deck.width;
  }
  if (escape && (escape.sabotageArmed || escape.reactorDisarmedV5)) for (const breach of escape.breaches) {
    const sealed = escape.sealedBreaches.includes(breach.id);
    result.push({ kind: "valve", x: scene.world.width - breach.from + 24, y: scene.world.floorY,
      active: !sealed, label: sealed ? "VANNE ISOLÉE" : "ISOLER · MAINTENIR « INTERAGIR »", seal: sealed ? 1 : 0 });
  }
  return result;
}

export function drawBoardingMechanismsV16(
  context: CanvasRenderingContext2D, scene: BoardingArtSceneV16,
  decks: readonly ShipBoardingDeckV1[], images: BoardingArtImagesV16, reducedMotion = false,
): void {
  for (const mechanism of boardingMechanismsV16(scene, decks)) {
    if (mechanism.x < scene.cameraX - 180 || mechanism.x > scene.cameraX + 1440) continue;
    context.save();
    const height = mechanism.kind === "hatch" ? 182 : mechanism.kind === "reactor" ? 112 : 86;
    if (mechanism.kind === "hatch") {
      // The reused panel has a different aspect from the frame's opening.
      // Preserve its aspect behind the original frame, which masks the upper
      // shoulders. The frame's measured open centre reaches the floor.
      context.save(); context.beginPath(); context.rect(mechanism.x - 39, mechanism.y - 166, 78, 166); context.clip();
      drawSprite(context, "airlock-leaf", images, mechanism.x + (1 - mechanism.seal) * 78, mechanism.y, 78, "width");
      context.restore();
      drawSprite(context, "airlock-frame", images, mechanism.x, mechanism.y, height, "height");
    } else if (mechanism.kind === "cargo-log") {
      const { x, y, seal } = mechanism;
      context.fillStyle = "#132426";
      context.fillRect(x - 9, y - 64, 18, 64);
      context.fillRect(x - 28, y - 88, 56, 44);
      context.strokeStyle = seal === 1 ? "#83e4c2" : "#ffd58e";
      context.lineWidth = 2;
      context.strokeRect(x - 28, y - 88, 56, 44);
      context.fillStyle = "#91afac";
      for (let i = 0; i < 3; i++) context.fillRect(x - 20, y - 79 + 6 * i, 36 - 5 * i, 3);
      context.fillStyle = "#83e4c2";
      context.fillRect(x - 20, y - 56, 40 * seal, 5);
    } else drawSprite(context, mechanism.kind === "reactor" ? "reactor-console" : "pressure-valve",
      images, mechanism.x, mechanism.y, height, "height");
    // Keep instructions above standing actors and use separate lines for the
    // nearby console and valve, so passenger names cannot cover the controls.
    const labelY = mechanism.y - (mechanism.kind === "hatch" ? height + 12
      : mechanism.kind === "reactor" ? 164 : mechanism.kind === "cargo-log" ? 146 : 198);
    context.font = "bold 11px system-ui, sans-serif"; context.textAlign = "center";
    const labelWidth = Math.min(240, context.measureText(mechanism.label).width) + 12;
    context.fillStyle = "rgba(9, 15, 17, .9)";
    context.fillRect(mechanism.x - labelWidth / 2, labelY - 13, labelWidth, 18);
    context.fillStyle = mechanism.active && mechanism.kind !== "hatch" ? "#f59d6c" : "#b6e2d2";
    context.globalAlpha = reducedMotion || !mechanism.active || mechanism.kind === "hatch"
      ? 1 : .8 + Math.sin(scene.elapsed * 5) * .15;
    context.fillText(mechanism.label, mechanism.x, labelY, 240);
    context.restore();
  }
}
