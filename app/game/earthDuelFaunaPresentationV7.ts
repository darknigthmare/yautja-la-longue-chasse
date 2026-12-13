import { EARTH_DUEL_NET_DURATION_V7, type EarthDuelNetPresentationV7 } from './earthDuelNetGestureV7';
import type { EarthFieldHuntView } from './systems/earthFieldHunts';
import type { ReserveArtV1 } from './systems/reserveHuntCatalogueV1';
import { reserveOriginalFaunaActionsV7 } from './systems/reserveOriginalFaunaActionsV7';
import { reserveHuntArtGeometryV5, resolveReserveHuntArtPresentationV5,
  type ReserveHuntArtPresentationInputV5 } from './systems/reserveHuntArtPresentationV5';

export interface EarthDuelFaunaStateV7 {
  phase?: EarthFieldHuntView['phase']; cue: 'charge' | 'guard' | 'danger' | 'escape' | null;
  opening: boolean; showTargetNet: boolean; reducedMotion?: boolean;
  net?: EarthDuelNetPresentationV7;
}
type FaunaPose = Pick<ReserveHuntArtPresentationInputV5, 'pose' | 'attackPhase' | 'attackAgeTicks' | 'attackWindupTicks' | 'impactAgeTicks'>;

/** Projects the already confirmed net gesture into living target feedback.
 * These ages sample the existing visual gesture, never an encounter timer.
 * No capture phase selects the Field's death or fall drawings. */
export function earthDuelFaunaPoseV7(state: EarthDuelFaunaStateV7): FaunaPose {
  const { net } = state;
  if (state.phase === 'decision' && state.showTargetNet) return { pose: 'restrained' };
  const animated = net?.enabled && net.active && !net.reducedMotion && !state.reducedMotion;
  if (state.phase === 'duel' && animated && net.event === 'arming') {
    return { pose: 'attack', attackPhase: net.progress < .375 ? 'strike' : 'recovery' };
  }
  if (state.phase === 'duel' && animated && net.event === 'throw' && !net.secured && net.progress >= .72) {
    return { pose: 'hurt', impactAgeTicks: Math.floor((net.progress - .72) * EARTH_DUEL_NET_DURATION_V7.throw / 1000 * 30 + 1e-8) };
  }
  if (state.phase === 'duel' && !state.opening && (state.cue === 'charge' || state.cue === 'danger')) {
    return { pose: 'attack', attackPhase: 'windup', attackAgeTicks: 0, attackWindupTicks: 8 };
  }
  return { pose: 'idle' };
}

const envelopeSamples: readonly Partial<ReserveHuntArtPresentationInputV5>[] = [
  { pose: 'idle' }, ...[0, 5, 10, 15].map(tick => ({ pose: 'walk' as const, tick })),
  ...[0, 4, 8, 12].map(attackAgeTicks => ({ pose: 'attack' as const, attackAgeTicks })),
  ...[0, 3].map(impactAgeTicks => ({ pose: 'hurt' as const, impactAgeTicks })),
  ...[0, 4, 8, 12, 16, 22].map(deathAgeTicks => ({ pose: 'dead' as const, deathAgeTicks })),
  { pose: 'restrained' }, { pose: 'stasis' },
];

/** One common scene scale is fitted to every registered drawing in advance.
 * The actor's foot remains at (420,150); no action resizes a limb or recrops
 * its head. All actual pose selection still belongs to the common resolver. */
export function earthDuelFaunaLayoutV7(art: ReserveArtV1, width = 232, maxHeight = 128) {
  const entry = reserveOriginalFaunaActionsV7(art.src, art.nativeFrame?.rect);
  if (!entry?.actions) return null;
  const requestedWidth = Number.isFinite(width) && width > 0 ? width : 232;
  const requestedHeight = Number.isFinite(maxHeight) && maxHeight > 0 ? maxHeight : 128;
  const presentations = envelopeSamples.map(sample => resolveReserveHuntArtPresentationV5({
    art, pose: 'idle', facing: -1, tick: 0, ...sample,
  }));
  const measure = (actorWidth: number, actorHeight: number) => {
    const bounds = { left: 0, right: 0, top: 0, bottom: 0 };
    for (const presentation of presentations) {
      const geometry = reserveHuntArtGeometryV5(presentation, actorWidth, actorHeight);
      if (!geometry) continue;
      const left = geometry.left - geometry.width / 2, right = left + geometry.spriteWidth;
      bounds.left = Math.min(bounds.left, presentation.flipX === -1 ? -right : left);
      bounds.right = Math.max(bounds.right, presentation.flipX === -1 ? -left : right);
      bounds.top = Math.min(bounds.top, geometry.top - geometry.height);
      bounds.bottom = Math.max(bounds.bottom, geometry.top - geometry.height + geometry.spriteHeight);
    }
    return bounds;
  };
  const requested = measure(requestedWidth, requestedHeight);
  // Eight pixels remain outside the complete mesh; four cover the captive
  // halo and the net itself. Ground remains the existing y=150, in 600×180.
  const fit = Math.min(1, requested.left < 0 ? 408 / -requested.left : 1,
    requested.right > 0 ? 168 / requested.right : 1, requested.top < 0 ? 138 / -requested.top : 1,
    requested.bottom > 0 ? 18 / requested.bottom : 1);
  const actorWidth = requestedWidth * fit, actorMaxHeight = requestedHeight * fit;
  const base = reserveHuntArtGeometryV5(presentations[0], actorWidth, actorMaxHeight)!;
  const bounds = measure(actorWidth, actorMaxHeight);
  return { id: entry.id, actorWidth, actorMaxHeight, width: base.width, height: base.height,
    fit, bounds, sampledFrames: presentations.length,
    net: { centerX: (bounds.left + bounds.right) / 2, bottom: bounds.bottom + 4,
      width: bounds.right - bounds.left + 8, height: bounds.bottom - bounds.top + 8 } };
}

export type EarthDuelFaunaLayoutV7 = NonNullable<ReturnType<typeof earthDuelFaunaLayoutV7>>;
