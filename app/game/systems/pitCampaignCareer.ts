import { PIT_CAMPAIGN_RIVALS, type PitCampaignRival } from "./pitCampaignRivals";
import type { PitCombatState, PitInput } from "./pitCombat";
import { PIT_CAREER_RULES_VERSION, PIT_CAREER_TITLES } from "./pitCampaignCareerSave";
export type { PitCampaignRival } from "./pitCampaignRivals";

export type PitCareerKind = "duel" | "relay" | "melee" | "champion";
export interface PitCareerEvent { index: number; tier: number; kind: PitCareerKind; rivals: PitCampaignRival[] }
export interface PitCareerDuel { tier: number; champion: boolean; remainingHealth?: number }
export const PIT_CAREER_EVENTS: PitCareerEvent[] = PIT_CAREER_TITLES.flatMap((_, rank) => {
  const tier = rank + 1;
  const five = PIT_CAMPAIGN_RIVALS.filter(rival => rival.tier === tier);
  return [
    { index: rank * 3, tier, kind: "duel", rivals: five.slice(0, 1) },
    { index: rank * 3 + 1, tier, kind: tier === 4 ? "melee" : "relay", rivals: five.slice(1, 4) },
    { index: rank * 3 + 2, tier, kind: "champion", rivals: five.slice(4, 5) },
  ];
});

export interface PitCareerAttempt {
  eventIndex: number;
  rules: typeof PIT_CAREER_RULES_VERSION;
  leg: number;
  hp?: number;
  replay: boolean;
  phase: "registered" | "fight" | "between" | "lost" | "earned" | "unsaved" | "leave";
}

export function startPitCareerAttempt(completed: number, eventIndex: number): PitCareerAttempt | null {
  if (!Number.isInteger(completed) || completed < 0 || completed > PIT_CAREER_EVENTS.length ||
      !Number.isInteger(eventIndex) || eventIndex > completed || !PIT_CAREER_EVENTS[eventIndex]) return null;
  return { eventIndex, rules: PIT_CAREER_RULES_VERSION, leg: 0, replay: eventIndex < completed, phase: "fight" };
}

/** A relay leg never writes a partial win. Only the last verdict can reach the campaign. */
export function pitCareerVerdict(attempt: PitCareerAttempt, won: boolean, health: number): PitCareerAttempt {
  if (attempt.phase !== "fight") return attempt;
  const event = PIT_CAREER_EVENTS[attempt.eventIndex];
  if (!won) return { ...attempt, phase: "lost" };
  if (event.kind === "relay" && attempt.leg + 1 < event.rivals.length) {
    if (!Number.isFinite(health) || health <= 0) return { ...attempt, phase: "lost" };
    return { ...attempt, hp: health, leg: attempt.leg + 1, phase: "between" };
  }
  return { ...attempt, phase: attempt.replay ? "earned" : "unsaved" };
}

export function confirmPitCareerVerdict(attempt: PitCareerAttempt, onWin: (index: number, rules: number) => boolean): PitCareerAttempt {
  if (attempt.phase !== "unsaved" || attempt.replay || attempt.rules !== PIT_CAREER_RULES_VERSION) return attempt;
  const event = PIT_CAREER_EVENTS[attempt.eventIndex];
  if (!event || attempt.leg !== (event.kind === "relay" ? event.rivals.length - 1 : 0)) return attempt;
  return onWin(attempt.eventIndex, attempt.rules) ? { ...attempt, phase: "earned" } : attempt;
}

export function preparePitCareerDuel(state: PitCombatState, duel: PitCareerDuel): PitCombatState {
  const [player, rival] = state.fighters;
  return { ...state, fighters: [
    { ...player, roundsWon: 1, health: Math.min(player.health, Math.max(1, duel.remainingHealth ?? player.health)) },
    { ...rival, roundsWon: 1, health: Math.round(rival.health * (duel.champion ? 1 : 0.55 + 0.075 * duel.tier)) },
  ] };
}

export function pitCareerCpuInput(state: PitCombatState, input: PitInput, duel: PitCareerDuel): PitInput {
  const recovery = Math.max(0, 86 - duel.tier * 12 - (duel.champion ? 14 : 0));
  return state.fighters[1].phase === "idle" && state.frame % 210 < recovery ? {} : input;
}

export function pitCareerHazard(frame: number, tier: number) {
  const period = 390 - tier * 24;
  const warnFrames = 90 - tier * 5;
  const beat = frame % period;
  const cycle = Math.floor(frame / period);
  const center = [480, 280, 680][cycle % 3];
  const halfWidth = 48 + 6 * tier;
  const phase: "warning" | "active" | "recovery" = beat < warnFrames ? "warning" : beat < warnFrames + 42 ? "active" : "recovery";
  return { phase, left: center - halfWidth, right: center + halfWidth, center,
    pulse: phase === "active" && (beat - warnFrames) % 14 === 0 };
}

export function applyPitCareerHazard(state: PitCombatState, tier: number): PitCombatState {
  if (state.phase !== "round") return state;
  const hazard = pitCareerHazard(state.frame, tier);
  if (!hazard.pulse) return state;
  const hit = (fighter: PitCombatState["fighters"][number]) =>
    fighter.y <= 20 && fighter.x >= hazard.left && fighter.x <= hazard.right
      ? { ...fighter, health: Math.max(0, fighter.health - (12 + 5 * tier)) } : fighter;
  return { ...state, fighters: [hit(state.fighters[0]), hit(state.fighters[1])] };
}

export function drawPitCareerHazard(ctx: CanvasRenderingContext2D, state: PitCombatState, tier: number, groundY: number) {
  const hazard = pitCareerHazard(state.frame, tier);
  ctx.save();
  const color = hazard.phase === "warning" ? "#ffcb51" : hazard.phase === "active" ? "#fff5ce" : "#8ea7a4";
  const width = hazard.right - hazard.left;
  ctx.strokeStyle = color;
  ctx.fillStyle = hazard.phase === "active" ? "#ff5d24" : "#15252b";
  ctx.fillRect(hazard.left, groundY - 5, width, 10);
  ctx.lineWidth = 3;
  ctx.setLineDash(hazard.phase === "warning" ? [8, 5] : []);
  ctx.strokeRect(hazard.left, groundY - 5, width, 10);
  ctx.setLineDash([]);
  if (hazard.phase !== "recovery") {
    for (let x = hazard.left + 6; x < hazard.right - 6; x += 18) {
      ctx.beginPath(); ctx.moveTo(x, groundY - 7);
      ctx.lineTo(x + 6, groundY - (hazard.phase === "active" ? 28 : 14));
      ctx.lineTo(x + 12, groundY - 7); ctx.stroke();
    }
  }
  ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
  const label = hazard.phase === "warning" ? "⚠ SIGNAL" : hazard.phase === "active" ? "▲ PIÈGE ACTIF" : "RECHARGE";
  const labelWidth = ctx.measureText(label).width + 12;
  ctx.fillStyle = "#101719"; ctx.fillRect(hazard.center - labelWidth / 2, groundY + 9, labelWidth, 19);
  ctx.fillStyle = color; ctx.fillText(label, hazard.center, groundY + 23);
  ctx.restore();
}
