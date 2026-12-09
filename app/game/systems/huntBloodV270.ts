/** Transient film-inspired fluid feedback. This module does not apply damage,
 * grant trophies, or enter a checkpoint. Units are world pixels and seconds. */
export type HuntFluidV270 = 'human' | 'yautja' | 'xenomorph' | 'synthetic' | 'mechanical' | 'flora' | 'alien';
export interface HuntBloodProfileV270 {
  id: HuntFluidV270;
  color: string;
  dark: string;
  highlight: string;
  /** Only the Yautja fluid is emissive. Acid colour alone is not a light. */
  glow: number;
}
const PROFILES: Readonly<Record<HuntFluidV270, HuntBloodProfileV270>> = Object.freeze({
  human: { id: 'human', color: '#ae1826', dark: '#4b1019', highlight: '#d34a48', glow: 0 },
  yautja: { id: 'yautja', color: '#9bff32', dark: '#38751a', highlight: '#e1ff9d', glow: 9 },
  xenomorph: { id: 'xenomorph', color: '#dbef4b', dark: '#727b22', highlight: '#f2f6ab', glow: 0 },
  synthetic: { id: 'synthetic', color: '#e8e4d7', dark: '#b7b7aa', highlight: '#fffdf0', glow: 0 },
  mechanical: { id: 'mechanical', color: '#9da9ad', dark: '#434b50', highlight: '#d8e0e0', glow: 0 },
  flora: { id: 'flora', color: '#7fa452', dark: '#344c32', highlight: '#b1c184', glow: 0 },
  alien: { id: 'alien', color: '#69acb5', dark: '#244c56', highlight: '#b8d7ce', glow: 0 },
});
export interface HuntBloodSourceV270 { kind?: string; archetype?: string; category?: string }
/** These catalogue entries are machines, not androids with artificial fluid.
 * Explicit identities avoid classifying a human drone operator as a robot. */
const MECHANICAL_PREY_V270 = new Set([
  'ancient-guardian', 'jungle-smuggler-drone', 'rime-automaton', 'mining-exosuit',
  'desert-temple-guardian', 'excavation-drone', 'sterilization-mech', 'sentinel-drone',
  'war-construct', 'nanite-swarm',
]);
export function huntBloodProfileV270(source: HuntBloodSourceV270 | HuntFluidV270): HuntBloodProfileV270 {
  if (typeof source === 'string') return PROFILES[source] ?? PROFILES.human;
  const id = (source.archetype ?? '').toLowerCase();
  if (MECHANICAL_PREY_V270.has(id.split('--').at(-1)!) || source.category === 'automaton' ||
    /(?:^|[-:])(?:automaton|robot)(?:$|[-:])/.test(id)) return PROFILES.mechanical;
  if (/(?:^|[-:])(?:synth|android|working-joe)(?:$|[-:])/.test(id)) return PROFILES.synthetic;
  // A xenobiologist is human. Match species tokens, not occupational substrings.
  if (/(?:^|[-:])(?:xeno|xenomorph|facehugger|chestburster|predalien)(?:$|[-:])/.test(id)) return PROFILES.xenomorph;
  if (source.kind === 'yautja' || source.category === 'bad-blood' || /(?:^|[-:])(?:yautja|bad-blood)(?:$|[-:])/.test(id)) return PROFILES.yautja;
  if (source.category === 'flora') return PROFILES.flora;
  return source.kind === 'beast' ? PROFILES.alien : PROFILES.human;
}
export interface HuntBloodParticleV270 {
  x: number; y: number; velocityX: number; velocityY: number;
  life: number; maxLife: number; radius: number; color: string;
  glow?: number; dark?: string; highlight?: string;
  previousX?: number; previousY?: number;
  settled?: boolean; stationary?: boolean; reduced?: boolean;
  /** A displaced stain keeps its existing fade budget on subsequent impacts. */
  hasSettled?: boolean;
  /** Cosmetic cooling clock, independent from visible/emissive colour. */
  fluid?: HuntFluidV270; age?: number;
  /** The impact's actual surface, not the global scene floor. */
  surfaceX?: number;
  surfaceY?: number;
  surfaceId?: string;
  surfaceOffsetX?: number;
  surfaceOffsetY?: number;
  /** Outward normal of the contacted box face. Legacy deposits use (0,-1). */
  surfaceNormalX?: number;
  surfaceNormalY?: number;
  spread?: number;
}
export const HUNT_BLOOD_LIMIT_V270 = 240;
export const HUNT_BLOOD_STAIN_LIMIT_V270 = 56;
export interface HuntBloodBurstV270 {
  x: number; y: number; width?: number; height?: number;
  source: HuntBloodSourceV270 | HuntFluidV270;
  intensity: 'hit' | 'kill' | 'trophy' | 'flay' | 'drip';
  seed?: number; direction?: -1 | 1; reducedGore?: boolean; reducedMotion?: boolean;
}
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
function seeded(seed: number) {
  let value = seed >>> 0;
  return () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 0x100000000; };
}
/** A discrete simulation event creates one bounded burst. Repainting creates
 * nothing, and callers can seed from the event clock without a render RNG. */
export function createHuntBloodBurstV270(input: HuntBloodBurstV270): HuntBloodParticleV270[] {
  if (![input.x, input.y].every(Number.isFinite)) return [];
  const profile = huntBloodProfileV270(input.source);
  if (profile.id === 'mechanical') return [];
  const random = seeded(Number.isFinite(input.seed) ? input.seed! : Math.round(input.x * 719 + input.y * 131));
  const base = { hit: 8, kill: 15, trophy: 22, flay: 5, drip: 1 }[input.intensity];
  const count = input.reducedGore ? Math.min(3, base) : base;
  const width = Number.isFinite(input.width) ? clamp(input.width!, 0, 180) : 0;
  const height = Number.isFinite(input.height) ? clamp(input.height!, 0, 180) : 0;
  const particles: HuntBloodParticleV270[] = [];
  for (let index = 0; index < count; index++) {
    const angle = -Math.PI * (.14 + random() * .72);
    const speed = input.intensity === 'drip' ? 8 + random() * 12 :
      (input.intensity === 'trophy' ? 100 : input.intensity === 'flay' ? 28 : 55) + random() * 130;
    const life = input.reducedMotion ? .22 : input.reducedGore ? .3 + random() * .18 : .58 + random() * .55;
    const x = input.x + (random() - .5) * width * .28;
    const y = input.y + (random() - .5) * height * .16;
    particles.push({ x, y, previousX: x, previousY: y,
      velocityX: input.reducedMotion ? 0 : Math.cos(angle) * speed * (input.direction ?? (random() > .5 ? 1 : -1)),
      velocityY: input.reducedMotion ? 0 : input.intensity === 'drip' ? speed : Math.sin(angle) * speed,
      life, maxLife: life, radius: input.reducedGore ? 1.2 : 1.2 + random() * (input.intensity === 'trophy' ? 2.8 : 1.7),
      color: profile.color, glow: input.reducedGore ? profile.glow * .4 : profile.glow,
      dark: profile.dark, highlight: profile.highlight, stationary: !!input.reducedMotion,
      reduced: !!input.reducedGore, spread: 1.8 + random() * 1.2, fluid: profile.id, age: 0,
    });
  }
  return particles;
}
/** Keep recent feedback bounded even during dense combat. */
export function appendHuntBloodV270(previous: readonly HuntBloodParticleV270[], burst: readonly HuntBloodParticleV270[]): HuntBloodParticleV270[] {
  return [...previous, ...burst].slice(-HUNT_BLOOD_LIMIT_V270);
}
export interface HuntBloodSurfaceV270 { id?: string; x: number; y: number; width: number; height?: number; collision?: string }
export interface HuntBloodWorldV270 {
  floorY: number; platforms?: readonly HuntBloodSurfaceV270[];
  /** Current accessibility preference, including changes after emission. */
  reducedMotion?: boolean;
}
interface HuntBloodImpactV275 {
  time: number; x: number; y: number; normalX: number; normalY: number;
  support?: HuntBloodSurfaceV270;
}
function bloodSurfaceNormalV275(particle: HuntBloodParticleV270): { x: number; y: number } {
  const x = particle.surfaceNormalX, y = particle.surfaceNormalY;
  return x === 0 && (y === -1 || y === 1) || y === 0 && (x === -1 || x === 1)
    ? { x: x!, y: y! } : { x: 0, y: -1 };
}
function validBloodSurfaceV275(surface: HuntBloodSurfaceV270): boolean {
  return surface.collision !== 'none' && [surface.x, surface.y, surface.width].every(Number.isFinite) && surface.width > 0;
}
/** Sweep the existing small fleck bounds over this simulation step. Only solid
 * rectangles have sides/undersides; one-way and legacy ledges retain top-only
 * contact. The earliest face wins, independently of platform array order. */
function firstBloodImpactV275(old: HuntBloodParticleV270, next: HuntBloodParticleV270,
  world: HuntBloodWorldV270): HuntBloodImpactV275 | null {
  const dx = next.x - old.x, dy = next.y - old.y, radius = Math.min(4, old.radius);
  let hit: HuntBloodImpactV275 | null = null;
  const consider = (time: number, x: number, y: number, normalX: number, normalY: number,
    support?: HuntBloodSurfaceV270) => {
    if (time < 0 || time > 1 || ![time, x, y].every(Number.isFinite) || hit && time >= hit.time) return;
    hit = { time, x, y, normalX, normalY, support };
  };
  if (dy >= 0 && next.y + radius >= world.floorY) {
    const time = dy > 0 ? clamp((world.floorY - old.y - radius) / dy, 0, 1) : 0;
    consider(time, old.x + dx * time, world.floorY, 0, -1);
  }
  for (const support of world.platforms ?? []) {
    if (!validBloodSurfaceV275(support)) continue;
    const left = support.x, right = left + support.width, top = support.y;
    if (dy > 0 && old.y <= top && next.y + radius >= top) {
      const time = clamp((top - old.y - radius) / dy, 0, 1), x = old.x + dx * time;
      if (x + radius >= left && x - radius <= right) consider(time, clamp(x, left, right), top, 0, -1, support);
    }
    if (support.collision !== 'solid' || !Number.isFinite(support.height) || support.height! <= 0) continue;
    const bottom = top + support.height!;
    if (dy < 0 && old.y >= bottom && next.y - radius <= bottom) {
      const time = clamp((bottom + radius - old.y) / dy, 0, 1), x = old.x + dx * time;
      if (x + radius >= left && x - radius <= right) consider(time, clamp(x, left, right), bottom, 0, 1, support);
    }
    if (dx > 0 && old.x <= left && next.x + radius >= left) {
      const time = clamp((left - old.x - radius) / dx, 0, 1), y = old.y + dy * time;
      if (y + radius >= top && y - radius <= bottom) consider(time, left, clamp(y, top, bottom), -1, 0, support);
    }
    if (dx < 0 && old.x >= right && next.x - radius <= right) {
      const time = clamp((right + radius - old.x) / dx, 0, 1), y = old.y + dy * time;
      if (y + radius >= top && y - radius <= bottom) consider(time, right, clamp(y, top, bottom), 1, 0, support);
    }
  }
  return hit;
}
/** Follow the same face when an authored support moves or changes size. A
 * removed face releases its old stain rather than leaving a floating mark. */
function moveAttachedBloodV275(particle: HuntBloodParticleV270, support?: HuntBloodSurfaceV270): boolean {
  if (!support || !validBloodSurfaceV275(support)) return false;
  const normal = bloodSurfaceNormalV275(particle), offsetX = particle.surfaceOffsetX, offsetY = particle.surfaceOffsetY;
  const solid = support.collision === 'solid' && Number.isFinite(support.height) && support.height! > 0;
  if (normal.y === -1 || normal.y === 1) {
    if (normal.y === 1 && !solid || offsetX === undefined || !Number.isFinite(offsetX) ||
      offsetX < -particle.radius || offsetX > support.width + particle.radius) return false;
    particle.surfaceX = support.x + offsetX;
    particle.surfaceY = support.y + (normal.y === 1 ? support.height! : 0);
  } else {
    if (!solid || offsetY === undefined || !Number.isFinite(offsetY) || offsetY < 0 || offsetY > support.height!) return false;
    particle.surfaceX = support.x + (normal.x === 1 ? support.width : 0);
    particle.surfaceY = support.y + offsetY;
  }
  particle.x = particle.surfaceX + normal.x * .5;
  particle.y = particle.surfaceY + normal.y * .5;
  return true;
}
export function stepHuntBloodV270(particles: readonly HuntBloodParticleV270[], delta: number, world: HuntBloodWorldV270): HuntBloodParticleV270[] {
  if (!Number.isFinite(delta) || delta <= 0 || !Number.isFinite(world.floorY)) return particles.slice();
  const dt = Math.min(delta, .1);
  let stains = 0;
  const result: HuntBloodParticleV270[] = [];
  // Newest stains survive a crowded scene; old blood is cosmetic, never a save key.
  for (let index = particles.length - 1; index >= 0; index--) {
    const old = particles[index];
    if (![old.x, old.y, old.life, old.velocityX, old.velocityY, old.radius].every(Number.isFinite) || old.radius <= 0) continue;
    const particle = { ...old, life: old.life - dt, previousX: old.x, previousY: old.y, age: (old.age ?? 0) + dt,
      hasSettled: old.hasSettled || old.settled };
    if (particle.life <= 0) continue;
    if (particle.settled && particle.surfaceId) {
      const support = world.platforms?.find(p => p.id === particle.surfaceId);
      if (!moveAttachedBloodV275(particle, support)) {
        // A broken ledge cannot leave a hovering stain. It becomes a short drop
        // from the last real point, without resetting its remaining lifetime.
        particle.settled = false; particle.surfaceId = undefined;
        particle.surfaceOffsetX = undefined; particle.surfaceOffsetY = undefined;
        particle.surfaceX = undefined; particle.surfaceY = undefined;
        particle.surfaceNormalX = undefined; particle.surfaceNormalY = undefined;
        particle.life = Math.min(particle.life, .8);
        particle.velocityX = 0; particle.velocityY = 8;
      }
    }
    if (!particle.settled && world.reducedMotion) {
      // Quiet an already flying burst at its current point. Keep its original
      // alpha budget and never restart that old trajectory when motion returns.
      particle.stationary = true;
      particle.velocityX = 0; particle.velocityY = 0;
      particle.life = Math.min(particle.life, .22);
    }
    if (!particle.settled && !particle.stationary) {
      particle.velocityY += 720 * dt;
      particle.x += particle.velocityX * dt;
      particle.y += particle.velocityY * dt;
      const hit = firstBloodImpactV275(old, particle, world);
      if (hit) {
        particle.x = hit.x + hit.normalX * .5; particle.y = hit.y + hit.normalY * .5;
        particle.surfaceX = hit.x; particle.surfaceY = hit.y;
        particle.surfaceNormalX = hit.normalX; particle.surfaceNormalY = hit.normalY;
        particle.surfaceId = hit.support?.id;
        particle.surfaceOffsetX = hit.support ? hit.x - hit.support.x : undefined;
        particle.surfaceOffsetY = hit.support ? hit.y - hit.support.y : undefined;
        particle.velocityX = 0; particle.velocityY = 0; particle.settled = true;
        // Splatters last briefly on the real ledge, while reduced gore keeps only small impact dots.
        if (!particle.hasSettled) particle.life = particle.maxLife = particle.reduced ? .18 : 2.2 + Math.min(1.3, particle.radius * .3);
        particle.hasSettled = true;
      }
    }
    if (particle.settled && ++stains > HUNT_BLOOD_STAIN_LIMIT_V270) continue;
    result.push(particle);
    if (result.length >= HUNT_BLOOD_LIMIT_V270) break;
  }
  return result.reverse();
}
/** Local, tapered outline. The leading end stays round enough to read as fluid;
 * the trailing end stretches only with the particle's actual velocity. */
function traceBloodFleckV273(context: CanvasRenderingContext2D, radius: number, tail: number,
  width: number, variation: number): void {
  context.beginPath(); context.moveTo(-tail, width * (variation - .5) * .3);
  context.quadraticCurveTo(-radius * .15, -width, radius * .4, -width * (.72 + variation * .2));
  context.quadraticCurveTo(radius * .98, -width * .2, radius * .62, width * .50);
  context.quadraticCurveTo(radius * .05, width * (1.02 - variation * .16), -tail, width * (variation - .5) * .3);
  context.closePath();
}
/** An irregular flattened deposit, with its entire silhouette attached to the
 * same impact point. No additional simulated drops or render-time RNG. */
function traceBloodStainV273(context: CanvasRenderingContext2D, width: number, height: number,
  variation: number): void {
  context.beginPath(); context.moveTo(-width, height * .12);
  context.quadraticCurveTo(-width * .78, -height * .38, -width * .42, -height * .43);
  context.quadraticCurveTo(-width * .2, -height * (1.1 + variation * .18), width * .05, -height * .67);
  context.quadraticCurveTo(width * .36, -height * .97, width * .51, -height * .33);
  context.quadraticCurveTo(width * .82, -height * .45, width, height * .06);
  context.quadraticCurveTo(width * .68, height * .35, width * .42, height * .14);
  context.quadraticCurveTo(width * .1, height * (.72 - variation * .15), -width * .12, height * .23);
  context.quadraticCurveTo(-width * .52, height * .40, -width, height * .12);
  context.closePath();
}
export function drawHuntBloodV270(context: CanvasRenderingContext2D, particles: readonly HuntBloodParticleV270[],
  options: { reducedGore?: boolean; reducedMotion?: boolean;
    /** The scene supplies its active vision; fluorescence is never heat/technology evidence. */
    wrapParticle?: (particle: Readonly<HuntBloodParticleV270>, draw: () => void) => void } = {}): void {
  context.save();
  try {
    for (const particle of particles) {
      if (![particle.x, particle.y, particle.velocityX, particle.velocityY, particle.life,
        particle.maxLife, particle.radius].every(Number.isFinite) ||
        particle.life <= 0 || particle.maxLife <= 0 || particle.radius <= 0) continue;
      const draw = () => {
        context.save();
        try {
          const reducedGore = !!options.reducedGore || !!particle.reduced;
          const quiet = !!options.reducedMotion || !!particle.stationary;
          // Four is the largest authored radius; cosmetic outlines stay bounded
          // even if an old transient particle contains malformed finite values.
          const radius = Math.min(4, particle.radius);
          const spread = Number.isFinite(particle.spread) ? clamp(particle.spread!, 1, 3) : 2.2;
          // Spread was seeded once at emission and never changes during flight,
          // support movement or fade. It also supplies a stable shape variation.
          const variation = clamp((spread - 1.8) / 1.2, 0, 1);
          const alpha = context.globalAlpha * clamp(particle.life / particle.maxLife, 0, 1) * (reducedGore ? .72 : 1);
          const glow = (Number.isFinite(particle.glow) ? clamp(particle.glow!, 0, reducedGore ? 3.6 : 12) : 0) *
            (particle.settled ? .7 : 1);
          context.globalAlpha = alpha;
          context.shadowColor = particle.color; context.shadowBlur = glow;
          context.fillStyle = particle.settled && !glow ? particle.dark ?? particle.color : particle.color;
          context.translate(particle.x, particle.y);
          if (particle.settled) {
            const normal = bloodSurfaceNormalV275(particle);
            if (normal.x || normal.y > 0) context.rotate(Math.atan2(normal.x, -normal.y));
          }
          if (reducedGore) {
            context.beginPath();
            if (particle.settled) context.ellipse(0, 0, Math.min(1.2, radius), .6, 0, 0, Math.PI * 2);
            else context.arc(0, 0, Math.min(1.2, radius), 0, Math.PI * 2);
            context.fill();
          } else if (particle.settled) {
            const width = radius * spread, height = Math.max(.6, radius * .35);
            traceBloodStainV273(context, width, height, variation); context.fill();
            // A narrow wet core follows the same stain; neither a circular
            // highlight nor a second glowing disk can turn it into a bead.
            context.shadowBlur = 0; context.globalAlpha = alpha * (glow ? .65 : .45);
            context.fillStyle = glow ? particle.highlight ?? particle.color : particle.color;
            traceBloodStainV273(context, width * .58, height * .35, variation); context.fill();
          } else {
            const speed = quiet ? 0 : Math.min(420, Math.hypot(particle.velocityX, particle.velocityY));
            context.rotate(speed > .1 ? Math.atan2(particle.velocityY, particle.velocityX) : (variation - .5) * Math.PI);
            const tail = radius * .58 + Math.min(5.5, speed * .022);
            const width = radius * (.46 + variation * .13);
            traceBloodFleckV273(context, radius, tail, width, variation); context.fill();
            if (glow > 0) {
              context.shadowBlur = 0; context.globalAlpha = alpha * .65;
              context.fillStyle = particle.highlight ?? '#dcff9d';
              traceBloodFleckV273(context, radius * .40, tail * .55, width * .28, variation); context.fill();
            }
          }
        } finally { context.restore(); }
      };
      if (options.wrapParticle) options.wrapParticle(particle, draw); else draw();
    }
  } finally { context.restore(); }
}
