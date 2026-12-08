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
  surfaceY?: number;
  surfaceId?: string;
  surfaceOffsetX?: number;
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
export interface HuntBloodWorldV270 { floorY: number; platforms?: readonly HuntBloodSurfaceV270[] }
export function stepHuntBloodV270(particles: readonly HuntBloodParticleV270[], delta: number, world: HuntBloodWorldV270): HuntBloodParticleV270[] {
  if (!Number.isFinite(delta) || delta <= 0 || !Number.isFinite(world.floorY)) return particles.slice();
  const dt = Math.min(delta, .1);
  let stains = 0;
  const result: HuntBloodParticleV270[] = [];
  // Newest stains survive a crowded scene; old blood is cosmetic, never a save key.
  for (let index = particles.length - 1; index >= 0; index--) {
    const old = particles[index];
    if (![old.x, old.y, old.life, old.velocityX, old.velocityY, old.radius].every(Number.isFinite)) continue;
    const particle = { ...old, life: old.life - dt, previousX: old.x, previousY: old.y, age: (old.age ?? 0) + dt,
      hasSettled: old.hasSettled || old.settled };
    if (particle.life <= 0) continue;
    if (particle.settled && particle.surfaceId) {
      const support = world.platforms?.find(p => p.id === particle.surfaceId && p.collision !== 'none' &&
        [p.x, p.y, p.width].every(Number.isFinite) && p.width > 0);
      const offset = particle.surfaceOffsetX;
      if (support && offset !== undefined && Number.isFinite(offset) && offset >= -particle.radius && offset <= support.width + particle.radius) {
        particle.x = support.x + offset; particle.y = support.y - .5; particle.surfaceY = support.y;
      } else {
        // A broken ledge cannot leave a hovering stain. It becomes a short drop
        // from the last real point, without resetting its remaining lifetime.
        particle.settled = false; particle.surfaceId = undefined; particle.surfaceOffsetX = undefined;
        particle.surfaceY = undefined; particle.life = Math.min(particle.life, .8);
        particle.velocityX = 0; particle.velocityY = 8;
      }
    }
    if (!particle.settled && !particle.stationary) {
      particle.velocityY += 720 * dt;
      particle.x += particle.velocityX * dt;
      particle.y += particle.velocityY * dt;
      let surfaceY = world.floorY;
      let support: HuntBloodSurfaceV270 | undefined;
      let hitX = particle.x;
      if (particle.velocityY >= 0) for (const platform of world.platforms ?? []) {
        if (platform.collision === 'none' || ![platform.x, platform.y, platform.width].every(Number.isFinite) || platform.width <= 0) continue;
        if (old.y + particle.radius > platform.y + .5 || particle.y + particle.radius < platform.y || platform.y > surfaceY) continue;
        const crossing = clamp((platform.y - old.y - particle.radius) / Math.max(.001, particle.y - old.y), 0, 1);
        const crossingX = old.x + (particle.x - old.x) * crossing;
        if (crossingX + particle.radius < platform.x || crossingX - particle.radius > platform.x + platform.width) continue;
        surfaceY = platform.y; support = platform; hitX = crossingX;
      }
      if (particle.velocityY >= 0 && particle.y + particle.radius >= surfaceY) {
        particle.x = hitX;
        particle.y = surfaceY - .5; particle.surfaceY = surfaceY;
        particle.surfaceId = support?.id; particle.surfaceOffsetX = support ? hitX - support.x : undefined;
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
export function drawHuntBloodV270(context: CanvasRenderingContext2D, particles: readonly HuntBloodParticleV270[],
  options: { reducedGore?: boolean; reducedMotion?: boolean;
    /** The scene supplies its active vision; fluorescence is never heat/technology evidence. */
    wrapParticle?: (particle: Readonly<HuntBloodParticleV270>, draw: () => void) => void } = {}): void {
  context.save();
  for (const particle of particles) {
    const draw = () => {
    const alpha = clamp(particle.life / Math.max(.001, particle.maxLife), 0, 1);
    context.globalAlpha = alpha * (options.reducedGore ? .72 : 1);
    const glow = (particle.glow ?? 0) * (particle.settled ? .7 : 1);
    context.shadowColor = particle.color; context.shadowBlur = glow;
    context.fillStyle = particle.settled && !glow ? particle.dark ?? particle.color : particle.color;
    if (!particle.settled && !options.reducedMotion && !particle.stationary && !options.reducedGore) {
      context.strokeStyle = particle.color; context.lineWidth = Math.max(.6, particle.radius * .65);
      const tailX = particle.x - clamp(particle.velocityX * .012, -9, 9);
      const tailY = particle.y - clamp(particle.velocityY * .012, -9, 9);
      context.beginPath(); context.moveTo(tailX, tailY); context.lineTo(particle.x, particle.y); context.stroke();
    }
    context.beginPath();
    if (particle.settled) context.ellipse(particle.x, particle.y,
      particle.radius * (options.reducedGore ? 1 : particle.spread ?? 2.2), Math.max(.6, particle.radius * .35), 0, 0, Math.PI * 2);
    else context.arc(particle.x, particle.y, options.reducedGore ? Math.min(1.2, particle.radius) : particle.radius, 0, Math.PI * 2);
    context.fill();
    if (glow > 0 && !options.reducedGore) {
      context.shadowBlur = 0; context.globalAlpha = alpha * .65; context.fillStyle = particle.highlight ?? '#dcff9d';
      context.beginPath(); context.arc(particle.x - particle.radius * .15, particle.y - particle.radius * .2,
        Math.max(.45, particle.radius * .35), 0, Math.PI * 2); context.fill();
    }
    };
    if (options.wrapParticle) options.wrapParticle(particle, draw); else draw();
  }
  context.restore();
}
