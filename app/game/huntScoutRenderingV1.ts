import { drawHuntSupportSpriteV1, huntSupportSpriteV1, type HuntSupportAssetBankV1 } from "./huntSupportArtV1";
import { HUNT_SCOUT_PROFILES_V1, type HuntScoutStateV1 } from "./systems/huntScoutV1";

const inFlight = (scout: HuntScoutStateV1) => ["deploying", "following", "holding", "scouting", "patrolling", "returning"].includes(scout.phase);
const available = (bank: HuntSupportAssetBankV1, id: string) => {
  const image = bank[id], asset = huntSupportSpriteV1(id);
  return !!asset && !!image?.naturalWidth && image.naturalWidth === asset.width && image.naturalHeight === asset.height;
};

/** Uses actual discrete drawings only. If one animal pose is unavailable,
 * another loaded native drawing stays visible without inventing wing frames. */
export function huntScoutSpriteIdV1(bank: HuntSupportAssetBankV1, scout: HuntScoutStateV1): string | null {
  if (scout.phase === "spent") return null;
  if (scout.kind === "falconer-drone") {
    if (scout.phase === "docked") return null;
    const id = scout.facing === -1 ? "falconer-flight-left" : "falconer-flight-right";
    return available(bank, id) ? id : null;
  }
  if (scout.kind === "witch-scout-drone-phg") {
    return scout.phase !== "docked" && available(bank, scout.kind) ? scout.kind : null;
  }
  const up = "clan-wing-scout-flight-right", down = "clan-wing-scout-flight-down-right", perched = "clan-wing-scout-perched-right";
  const airborne = inFlight(scout);
  const preferred = Math.floor(scout.elapsedSeconds * 4) % 2 === 0 ? up : down;
  const ids = airborne ? [preferred, preferred === up ? down : up, perched] : [perched, up, down];
  return ids.find(id => available(bank, id)) ?? null;
}

/** Draw after applying the scene camera transform. Observation markers use
 * only their recorded x/y and timestamp; no enemy coordinates are consulted. */
export function drawHuntScoutV1(context: CanvasRenderingContext2D, bank: HuntSupportAssetBankV1, scout: HuntScoutStateV1): boolean {
  const profile = HUNT_SCOUT_PROFILES_V1[scout.kind], animal = !profile.technology;
  const color = animal ? "#e2cb8c" : "#8dd9cf";
  context.save();
  for (const observation of scout.observations) {
    const remaining = observation.expiresAt - scout.elapsedSeconds;
    if (remaining <= 0) continue;
    const age = Math.max(0, scout.elapsedSeconds - observation.observedAt);
    const opacity = 0.25 + 0.6 * Math.min(1, remaining / profile.observationLifetime);
    const x = observation.x, y = observation.y;
    context.save(); context.globalAlpha *= opacity; context.strokeStyle = color; context.fillStyle = color; context.lineWidth = 1.5;
    context.shadowColor = "rgba(0,0,0,0.8)"; context.shadowBlur = 2; context.shadowOffsetX = 0; context.shadowOffsetY = 0;
    context.setLineDash(age > profile.pulseInterval ? [3, 3] : []);
    context.beginPath();
    context.moveTo(x - 9, y - 3); context.lineTo(x - 9, y - 9); context.lineTo(x - 3, y - 9);
    context.moveTo(x + 3, y - 9); context.lineTo(x + 9, y - 9); context.lineTo(x + 9, y - 3);
    context.moveTo(x + 9, y + 3); context.lineTo(x + 9, y + 9); context.lineTo(x + 3, y + 9);
    context.moveTo(x - 3, y + 9); context.lineTo(x - 9, y + 9); context.lineTo(x - 9, y + 3); context.stroke();
    context.font = "11px sans-serif"; context.textAlign = "center"; context.textBaseline = "bottom";
    const label = age < 0.1 ? "Repéré" : `Dernière vue · ${age.toFixed(1).replace(".", ",")} s`;
    context.setLineDash([]); context.strokeStyle = "#071014"; context.lineWidth = 2.2; context.lineJoin = "round";
    context.strokeText(label, x, y - 15); context.fillText(label, x, y - 15);
    context.restore();
  }
  if (inFlight(scout) && scout.pulseVisualSeconds > 0) {
    const progress = 1 - scout.pulseVisualSeconds / 0.3;
    context.save(); context.globalAlpha *= (1 - progress) * 0.35; context.strokeStyle = color; context.lineWidth = 1;
    context.setLineDash([]); context.beginPath(); context.arc(scout.x, scout.y, 13 + progress * 35, 0, Math.PI * 2); context.stroke(); context.restore();
  }
  const id = huntScoutSpriteIdV1(bank, scout);
  let drawn = false;
  if (id) {
    const perched = id === "clan-wing-scout-perched-right";
    const width = animal ? perched ? 59 : 108 : scout.kind === "falconer-drone" ? 70 : 60;
    const opacity = scout.cloaked ? 0.24 : scout.phase === "damaged" ? 0.58 : 1;
    const rotation = inFlight(scout) ? Math.max(-0.12, Math.min(0.12, scout.velocityY / 900)) * scout.facing : 0;
    drawn = drawHuntSupportSpriteV1(context, bank, id, scout.x, scout.y, { width, facing: scout.facing, opacity,
      rotation, anchor: "center" });
  }
  context.restore();
  return drawn;
}
