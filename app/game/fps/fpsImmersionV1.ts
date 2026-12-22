import type { HuntRiteActionV77, RitesOfHuntV77 } from "../systems/ritesOfHuntV77";
import type { MedicompPresentationV270 } from "../systems/medicompPresentationV270";
import type { TrophyRitualAction, TrophyRitualState } from "../systems/trophyRitual";

export interface FpsImmersionV1 {
  kind: "medicomp" | "rite";
  phase: string;
  label: string;
  progress: number;
  /** Time within the current gesture, independent of the number already accepted. */
  gesture: number;
  reducedMotion: boolean;
  cue?: TrophyRitualAction;
  steps?: number;
}
const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Every timed action has its own name. Carrying, dropping or leaving a prize
 * takes no work time, so those never hold the hands. */
const gestures: Readonly<Record<Exclude<HuntRiteActionV77, "carry" | "drop" | "leave">, string>> = {
  analyze: "Examen de la prise", mark: "Marque de chasse", flay: "Préparation de la peau", hang: "Suspension de la prise",
  "harvest-bone": "Prélèvement de l’os", "harvest-hide": "Prélèvement de la peau", "harvest-tissue": "Prélèvement du tissu",
  "harvest-skull": "Prélèvement du trophée", "harvest-head": "Prélèvement du trophée", "harvest-spine": "Prélèvement du trophée",
  "harvest-limb": "Prélèvement du membre", "harvest-finger": "Prélèvement du doigt", "harvest-ear": "Prélèvement de l’oreille",
  "harvest-eye": "Prélèvement de l’œil", "harvest-tooth": "Prélèvement de la dent", "harvest-hand": "Prélèvement de la main",
  "harvest-mandible": "Prélèvement de la mandibule", "harvest-claw": "Prélèvement de la griffe",
  "harvest-horn": "Prélèvement de la corne", "harvest-jaw": "Prélèvement de la mâchoire",
  "harvest-component": "Prélèvement de la pièce", erase: "Effacement de la trace",
};
const cues: Record<TrophyRitualAction, string> = { left: "Gauche", right: "Droite", melee: "Lames", interact: "Valider" };

/** No input or independent clock. Native treatment, trophy and field-work
 * states stay authoritative even if the player switches presentation. */
export function fpsImmersionV1(input: {
  health: number; reducedMotion: boolean;
  medical?: Pick<MedicompPresentationV270, "stage" | "label" | "progress" | "contact"> | null;
  islesHealing?: number;
  trophy?: TrophyRitualState | null;
  cueMeter?: number;
  rites: RitesOfHuntV77;
  duration: (action: HuntRiteActionV77, species: string) => number;
}): FpsImmersionV1 | null {
  const { medical, trophy, reducedMotion, rites } = input;
  if (!(input.health > 0)) return null;
  if (medical) return { kind: "medicomp", phase: medical.stage, label: medical.label, progress: medical.progress,
    gesture: medical.contact, reducedMotion };
  if (input.islesHealing && input.islesHealing > 0 && input.islesHealing <= 2) {
    // The Isles own one continuous 2 s application. This does not invent a
    // preparation cost or duplicate the hunt's clamp and vocal events.
    const progress = 1 - input.islesHealing / 2;
    return { kind: "medicomp", phase: "apply", label: "Application du médicomp", progress,
      gesture: Math.sin(progress * Math.PI), reducedMotion };
  }
  if (trophy?.status === "active") {
    const cue = trophy.sequence[trophy.cueIndex];
    if (!cue) return null;
    return { kind: "rite", phase: trophy.phase, cue, steps: trophy.sequence.length, reducedMotion,
      label: (trophy.phase === "ready" ? "Observe · " : "Glyphe · ") + cues[cue],
      progress: trophy.cueIndex / trophy.sequence.length, gesture: clamp(input.cueMeter ?? 0) };
  }
  const op = rites?.operation;
  if (!op) return null;
  const body = rites.corpses.find(c => c.id === op.corpseId && !c.erased);
  const label = (gestures as Partial<Record<HuntRiteActionV77, string>>)[op.action];
  if (!body || !label || !Number.isFinite(op.elapsed) || op.elapsed < 0) return null;
  // V77 stores elapsed in base seconds, already adjusted for tool and method.
  const length = input.duration(op.action, body.sourceEnemyId);
  if (!(length > 0)) return null;
  const progress = clamp(op.elapsed / length);
  return { kind: "rite", phase: op.action, label, progress, gesture: progress, reducedMotion };
}

/** A clan mark the hunter has already scanned and still stands beside. */
export interface FpsMaskSignalV1 { id: string; number: number }
export function fpsMaskSignalV1(input: {
  campaignCinder: boolean; phase: string; busy: boolean;
  player: { x: number; y: number; width: number; height: number; health: number; maskOn: boolean };
  nodes: readonly { id: string; x: number; y: number; scanned: boolean }[];
  range: number;
}): FpsMaskSignalV1 | null {
  const { campaignCinder, player, nodes } = input;
  if (!campaignCinder || !player.maskOn || !(player.health > 0) || input.busy ||
      (input.phase !== "tracking" && input.phase !== "target")) return null;
  let nearest: FpsMaskSignalV1 | null = null, distance = input.range;
  for (const [index, node] of nodes.entries()) {
    if (!node.scanned) continue;
    const d = Math.hypot(node.x - player.x - player.width / 2, node.y - player.y - player.height / 2);
    if (d <= distance) { distance = d; nearest = { id: node.id, number: index + 1 }; }
  }
  return nearest;
}

/** The six cells reflect accepted inputs. The moving timing window stays on
 * the accessible native control, including its unlimited and hold modes. */
export function drawFpsImmersionMeterV1(ctx: CanvasRenderingContext2D, step: FpsImmersionV1, below = 0): void {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const font = Math.max(10, Math.min(h * .024, w * .031)), width = Math.min(w * .77, font * 20);
  const x = (w - width) / 2, y = Math.max(h * (step.kind === "medicomp" ? .355 : .56), below + font * 1.8);
  if (y + font * 2 > h * .85) return;
  const ink = step.kind === "medicomp" ? "#a3f6eb" : "#ffd79c";
  ctx.save();
  ctx.fillStyle = "#071212df";
  ctx.beginPath(); ctx.moveTo(x, y - font * 1.15); ctx.lineTo(x + width, y - font * 1.15);
  ctx.lineTo(x + width - font * .7, y + font * 1.15); ctx.lineTo(x + font * .7, y + font * 1.15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = "bold " + font + "px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(step.label, w / 2, y - font * .14, width - font * 1.8);
  const count = step.steps ?? 1, interval = (width - font * 2) / count;
  for (let i = 0; i < count; i++) {
    const left = x + font + i * interval, size = interval - font * .2;
    ctx.fillStyle = "#485145"; ctx.fillRect(left, y + font * .63, size, font * .19);
    ctx.fillStyle = ink; ctx.fillRect(left, y + font * .63, size * clamp(step.progress * count - i), font * .19);
  }
  ctx.restore();
}
