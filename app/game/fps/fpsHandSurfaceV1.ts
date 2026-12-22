import type { HuntBloodParticleV270, HuntFluidV270 } from "../systems/huntBloodV270";

/** Presentation samples only. No particle, timer or injury is owned by a draw. */
type Fluid = Exclude<HuntFluidV270, "mechanical">;
type Weather = "clear" | "rain" | "snow" | "dust" | "ash" | "fog";
interface Exposure { readonly weather: Weather; readonly intensity: number }
interface Condition {
  readonly health: number;
  readonly maxHealth: number;
  readonly reducedGore: boolean;
  readonly reducedMotion: boolean;
}
interface Contact { readonly fluid: Fluid; readonly strength: number }
export interface FpsHandSurfaceV1 extends Condition, Exposure {
  readonly contact?: Contact | null;
}

const clear: Exposure = { weather: "clear", intensity: 0 };
const wet: Exposure = { weather: "rain", intensity: 1 };
const unit = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

/** Surface forecasts stop at a doorway. Actual water contact still applies indoors. */
export function islesHandSurfaceV1(input: Condition & {
  climate?: string; sheltered: boolean; swimming: boolean; wading: boolean;
  secondsSinceContact: number;
}): FpsHandSurfaceV1 {
  let exposure = clear;
  switch (input.sheltered ? "" : input.climate) {
    case "pluie": exposure = { weather: "rain", intensity: .72 }; break;
    case "orage": case "tempete": exposure = wet; break;
    case "neige": exposure = { weather: "snow", intensity: .65 }; break;
    case "blizzard": exposure = { weather: "snow", intensity: 1 }; break;
    case "tempete-de-sable": exposure = { weather: "dust", intensity: 1 }; break;
    case "cendres": exposure = { weather: "ash", intensity: .85 }; break;
    case "brouillard": exposure = { weather: "fog", intensity: .7 }; break;
  }
  if (input.swimming) exposure = wet;
  else if (input.wading && exposure === clear) exposure = { weather: "rain", intensity: .48 };
  const age = input.secondsSinceContact;
  const strength = input.reducedGore || age < 0 || input.swimming ? 0
    : unit(1 - age / (exposure.weather === "rain" ? 1.6 : 4));
  return { ...exposure, health: input.health, maxHealth: input.maxHealth,
    reducedGore: input.reducedGore, reducedMotion: input.reducedMotion,
    contact: strength ? { fluid: "human", strength } : null };
}

/** Whether an accepted Isles blow leaves a trace. The host classifies the body:
 * `human` is false for a child, a minor, a dog or an unknown target. */
export function islesHumanBladeContactV1({ hit, accepted, healthBefore, healthAfter, human }: {
  hit: { readonly melee: boolean; readonly status?: string; readonly contact?: string; readonly source?: string };
  accepted: boolean; healthBefore: number; healthAfter: number; human: boolean;
}): boolean {
  return human && accepted && hit.melee && !hit.status && hit.contact !== "status" &&
    (!hit.source || hit.source === "hunter") && healthBefore > healthAfter;
}

interface Bounds { x: number; y: number; width: number; height: number }
function touches(a: Bounds, b: Bounds) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** Only recent, airborne fluid inside the hunter's reach. Dried ground stains,
 * remote fights, blocked impacts and reduced-gore particles leave no trace. */
function recentContact(player: Bounds, particles: readonly HuntBloodParticleV270[]): Contact | null {
  const x = player.x + player.width * .5, y = player.y + player.height * .48;
  const radius = Math.max(1, player.height);
  let nearest: Contact | null = null;
  for (const p of particles) {
    if (!p.fluid || p.fluid === "mechanical" || p.reduced || p.settled || p.hasSettled ||
        !(p.life > 0) || !(p.maxLife > 0)) continue;
    const distance = ((x - p.x) ** 2 + (y - p.y) ** 2) / (radius * radius);
    const strength = unit(1 - distance) * unit(p.life / p.maxLife);
    if (strength > (nearest?.strength ?? 0)) nearest = { fluid: p.fluid, strength };
  }
  return nearest;
}

/** Evaluate only zones occupied by this actor, using the host's hazard phase.
 * A snow-covered floor or a distant warning never invents a blizzard. */
export function huntHandSurfaceV1<H extends Bounds & { kind: string }>(input: {
  player: Bounds & { health: number; maxHealth: number; grounded: boolean };
  track?: Bounds & { material: string };
  hazards: readonly H[]; active: (hazard: H) => boolean;
  particles: readonly HuntBloodParticleV270[];
  reducedGore: boolean; reducedMotion: boolean;
}): FpsHandSurfaceV1 {
  const { player, track, reducedGore, reducedMotion } = input;
  let exposure = clear;
  if (track && player.grounded && player.x + player.width > track.x && player.x < track.x + track.width &&
      player.y + player.height >= track.y - 12 && player.y + player.height <= track.y + track.height + 4) {
    if (track.material === "water") exposure = { weather: "rain", intensity: .66 };
    if (track.material === "snow") exposure = { weather: "snow", intensity: .28 };
    if (track.material === "ash") exposure = { weather: "ash", intensity: .38 };
    if (track.material === "sand") exposure = { weather: "dust", intensity: .28 };
  }
  for (const hazard of input.hazards) {
    if (!touches(player, hazard) || !input.active(hazard)) continue;
    switch (hazard.kind) {
      case "flash-flood": case "tidal-surge": case "rogue-wave": exposure = wet; break;
      case "whiteout": case "falling-ice": exposure = { weather: "snow", intensity: 1 }; break;
      case "ash-squall": exposure = { weather: "ash", intensity: 1 }; break;
      case "sand-collapse": case "glass-storm": exposure = { weather: "dust", intensity: 1 }; break;
      case "steam-vent": case "abyssal-vent": exposure = { weather: "fog", intensity: .8 }; break;
    }
  }
  return { ...exposure, health: player.health, maxHealth: player.maxHealth, reducedGore, reducedMotion,
    contact: reducedGore ? null : recentContact(player, input.particles) };
}

/** A reduced-gore preference removes both kinds of fluid, including player
 * blood. Damaged equipment still shows non-biological surface wear. */
export function resolveFpsHandSurfaceV1(sample?: FpsHandSurfaceV1) {
  if (!sample) return null;
  const injury = sample.maxHealth > 0 && Number.isFinite(sample.maxHealth)
    ? unit(1 - sample.health / sample.maxHealth) : 0;
  const intensity = sample.weather === "clear" ? 0 : unit(sample.intensity);
  const contact = !sample.reducedGore && sample.contact && unit(sample.contact.strength) > 0
    ? { fluid: sample.contact.fluid, strength: unit(sample.contact.strength) } : null;
  if (!intensity && !injury && !contact) return null;
  return { weather: sample.weather, intensity, injury, contact,
    bleed: sample.reducedGore ? 0 : Math.sqrt(injury), still: sample.reducedMotion };
}
