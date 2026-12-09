import { HUNTER_RIG_CANVAS, multiplyAffine, transformPoint } from "./hunterRig";
import { modularWeaponKit, solveModularWeapon } from "./modularWeapons";
import { producedArsenalRigPlacement, producedArsenalVisualFor } from "./producedArsenal";
import { laserMineLinks, type LaserMineNetworkState, type LaserMineState, type LaserMineWorld } from "./systems/laserMineNetwork";
import type { WorldBlueprint } from "./systems/worldBlueprints";

/** Fail closed while the native Wolf mine master is pending. No substitute sprite. */
export function nativeLaserMineAsset(modelId: string) {
  if (modelId !== "wolf-laser-mine-avpr") return null;
  const visual = producedArsenalVisualFor({ producedArsenalSelections: { "laser-mine": modelId } }, "laser-mine");
  const kit = visual && modularWeaponKit(visual.id);
  if (!visual || visual.id !== modelId || !kit || kit.parts.filter(part => part.role === "laser-emitter").length !== 3 ||
    kit.parts.some(part => part.joint.type !== "fixed")) return null;
  return { visual, kit };
}

/** Both the sprite and its three ports use this single native-pixel world transform. */
export function laserMineVisualTransform(mine: LaserMineState, playerHeight: number) {
  const asset = nativeLaserMineAsset(mine.modelId);
  if (!asset) return null;
  const { visual } = asset;
  const orientation = mine.stage === "flying" ? Math.atan2(mine.velocityY, mine.velocityX)
    : Math.atan2(mine.normalY, mine.normalX) + Math.PI / 2;
  const fit = producedArsenalRigPlacement(visual, { rigPivot: { x: 0, y: 0 },
    sourcePivot: { x: visual.bounds.x + visual.bounds.width / 2, y: visual.bounds.y + visual.bounds.height / 2 },
    rotationDegrees: visual.registration.rotationDegrees + orientation * 180 / Math.PI });
  const scale = playerHeight / HUNTER_RIG_CANVAS.height;
  const matrix = multiplyAffine({ a: scale, b: 0, c: 0, d: scale, e: mine.x, f: mine.y }, fit.sourceToRig);
  return { ...asset, matrix };
}

export function laserMineWorldFor(world: WorldBlueprint, brokenCoverIds: ReadonlySet<string>, playerHeight: number): LaserMineWorld {
  return {
    width: world.width, minY: world.minY ?? 0, floorY: world.floorY,
    brokenCoverIdsV1:[...brokenCoverIds],
    surfaces: [
      ...world.platforms.map(platform => ({ ...platform, id: `platform:${platform.id}`, topOnly: platform.collision === "one-way" })),
      ...world.covers.filter(cover => cover.protection >= 0.5 && !brokenCoverIds.has(cover.id))
        .map(cover => ({ ...cover, id: `cover:${cover.id}`, topOnly: false })),
    ],
    portsForMine(mine) {
      const placement = laserMineVisualTransform(mine, playerHeight);
      return placement ? placement.kit.parts.filter(part => part.role === "laser-emitter")
        .map(part => transformPoint(placement.matrix, part.pivot)) : [];
    },
  };
}

/** Only authored mine pixels are drawn; a missing asset also hides its links. */
export function drawWorldLaserMines(context: CanvasRenderingContext2D, network: LaserMineNetworkState | undefined,
  world: LaserMineWorld, playerHeight: number, images: Partial<Record<string, HTMLImageElement | null>>,
  active: boolean, elapsed: number): void {
  if (!network?.mines.length) return;
  const visible = new Set<number>();
  for (const mine of network.mines) {
    const placement = laserMineVisualTransform(mine, playerHeight);
    if (!placement) continue;
    const { visual, kit, matrix } = placement;
    const piecesLoaded = kit.parts.every(part => images[part.src]);
    const master = images[visual.id];
    if (!piecesLoaded && !master) continue;
    visible.add(mine.id);
    context.save(); context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    if (piecesLoaded) for (const solved of solveModularWeapon(kit)) {
      const m = solved.matrix;
      context.save(); context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      if (solved.part.role === "indicator") context.globalAlpha = mine.stage === "arming"
        ? 0.5 + Math.sin(elapsed * 12) * 0.35 : network.online && active ? 1 : 0.35;
      context.drawImage(images[solved.part.src]!, 0, 0); context.restore();
    } else context.drawImage(master!, 0, 0);
    context.restore();
  }
  if (!active || !network.online) return;
  context.save(); context.lineCap = "round";
  for (const link of laserMineLinks(network, world)) {
    if (!visible.has(link.aMineId) || !visible.has(link.bMineId)) continue;
    context.strokeStyle = "#ed2c3c66"; context.lineWidth = 5;
    context.beginPath(); context.moveTo(link.a.x, link.a.y); context.lineTo(link.b.x, link.b.y); context.stroke();
    context.strokeStyle = "#ff7165"; context.lineWidth = 1.5; context.stroke();
  }
  context.restore();
}
