import { huntAuthoredObjectiveAvailableV1, type HuntAuthoredSceneV1, type HuntAuthoredRuntimeV1,
  type HuntAuthoredSpriteV1, type HuntAuthoredActorV1 } from './systems/huntAuthoredObjectivesV1';

export type HuntAuthoredImageBankV1 = Partial<Record<string, HTMLImageElement | null>>;

/** Draw the real source pixels with their recorded alpha bounds. Horizontal
 * mirroring is a display transform; breathing is not reported as frame art. */
export function drawHuntAuthoredSpriteV1(context: CanvasRenderingContext2D,
  sprite: HuntAuthoredSpriteV1, image: HTMLImageElement | null | undefined,
  centerX: number, feetY: number, height: number, facing: -1 | 1,
  alpha = 1): boolean {
  if (!image || image.naturalWidth !== sprite.width || image.naturalHeight !== sprite.height) return false;
  const bounds = sprite.bounds ?? { x: 0, y: 0, width: sprite.width, height: sprite.height };
  const pivot = sprite.pivot ?? { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height };
  const scale = height / (sprite.referenceBodyHeight ?? bounds.height);
  context.save(); context.translate(centerX, feetY);
  context.scale(facing * sprite.facing, 1); context.globalAlpha *= alpha;
  context.drawImage(image, bounds.x, bounds.y, bounds.width, bounds.height,
    (bounds.x - pivot.x) * scale, (bounds.y - pivot.y) * scale, bounds.width * scale, bounds.height * scale);
  context.restore(); return true;
}

export function authoredActorSpriteV1(actor: HuntAuthoredActorV1, enemy: {
  alive: boolean; telegraph: number; authoredAttackAtV1?: number;
}, elapsed: number): HuntAuthoredSpriteV1 {
  if (enemy.alive && actor.attackSprites) {
    if (enemy.telegraph > 0) return actor.attackSprites.telegraph;
    if (enemy.authoredAttackAtV1 !== undefined && elapsed >= enemy.authoredAttackAtV1 &&
      elapsed - enemy.authoredAttackAtV1 < .18) return actor.attackSprites.impact;
  }
  return actor.sprite;
}

export function drawHuntAuthoredSceneV1(context: CanvasRenderingContext2D,
  scene: HuntAuthoredSceneV1, runtime: HuntAuthoredRuntimeV1,
  completed: ReadonlySet<string>, bank: HuntAuthoredImageBankV1,
  cameraX: number, viewWidth: number, elapsed: number, reducedMotion: boolean): void {
  const near = (x: number, margin = 180) => x > cameraX - margin && x < cameraX + viewWidth + margin;
  const done = new Set(runtime.completedSiteIds);
  for (const prop of scene.props) {
    if (!near(prop.x, prop.width)) continue;
    const changed = !!prop.siteId && done.has(prop.siteId);
    drawHuntAuthoredSpriteV1(context, prop.sprite, bank[prop.sprite.src], prop.x, prop.y, prop.height,
      prop.sprite.facing, changed ? .66 : 1);
    if (changed) {
      context.save(); context.fillStyle = '#b7dec4'; context.font = 'bold 12px sans-serif'; context.textAlign = 'center';
      context.fillText('✓', prop.x, prop.y - prop.height - 9); context.restore();
    }
  }
  for (const actor of scene.actors) {
    if (actor.disposition !== 'neutral' || !near(actor.x) || actor.enabledAfter && !completed.has(actor.enabledAfter)) continue;
    const breath = reducedMotion ? 0 : Math.sin(elapsed * 2.4 + actor.x) * .8;
    drawHuntAuthoredSpriteV1(context, actor.sprite, bank[actor.sprite.src], actor.x, actor.y,
      actor.height + breath, actor.facing);
    context.save(); context.textAlign = 'center'; context.font = 'bold 11px sans-serif';
    context.fillStyle = '#bce6cf'; context.fillText(actor.label, actor.x, actor.y - actor.height - 18);
    context.font = '10px sans-serif'; context.fillText('Interlocuteur · Interagir', actor.x, actor.y - actor.height - 5);
    context.restore();
  }
  for (const objective of scene.objectives) {
    if (!huntAuthoredObjectiveAvailableV1(objective, completed)) continue;
    for (const site of objective.sites) {
      if (done.has(site.id) || !near(site.x)) continue;
      const progress = objective.action === 'hold'
        ? Math.min(1, (runtime.heldSeconds[site.id] ?? 0) / (site.holdSeconds ?? 5)) : 0;
      context.save(); context.strokeStyle = '#e9c98b'; context.fillStyle = '#151d1dd9'; context.lineWidth = 2;
      context.beginPath(); context.ellipse(site.x, site.y - 5, Math.min(55, site.radius * .6), 13, 0, 0, Math.PI * 2);
      context.fill(); context.stroke();
      if (progress) {
        context.strokeStyle = '#a8e7c0'; context.lineWidth = 4;
        context.beginPath(); context.arc(site.x, site.y - 38, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress); context.stroke();
      }
      context.fillStyle = '#fff2d6'; context.textAlign = 'center'; context.font = 'bold 11px sans-serif';
      context.fillText(site.label, site.x, site.y - 65);
      const instruction = objective.action === 'scan' ? 'Scanner / observer' : objective.action === 'interact' ? 'Interagir'
        : objective.action === 'hold' ? 'Tenir la zone' : 'Rejoindre le repère';
      context.font = '10px sans-serif'; context.fillStyle = '#c9d5d3'; context.fillText(instruction, site.x, site.y - 49);
      context.restore();
    }
  }
}
