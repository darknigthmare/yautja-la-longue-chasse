/** One existing tentacle, explicitly seated on either upper-chest socket.
 * NECA's collar receivers are not in this kit. This is a working 2D placement,
 * using the unmodified connector; no receiver, hidden face or second item is drawn. */
import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";
import type { ProducedArsenalVisual, ProducedArsenalAsset } from "./producedArsenal";
import { HUNTER_RIG_BIND_POINTS, transformPoint, type AffineMatrix, type HunterRigFrame } from "./hunterRig";
import { CLAN_LEADER_TENTACLE_V264, applyClanLeaderTentacleSelectionV264,
  clanLeaderSelectedVisualV264 } from "./hunterClanLeaderTentacleV266";

export type ClanLeaderShoulderMountV265 = "shoulder-left" | "shoulder-right";
export const CLAN_LEADER_TENTACLE_V265 = Object.freeze({
  ...CLAN_LEADER_TENTACLE_V264,
  leftShoulderReference: "v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche",
  rightShoulderReference: "v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite",
  rotationDegrees: 35,
});
const c = CLAN_LEADER_TENTACLE_V265;
const choices: readonly (readonly [HunterOfficialSlotV181, string])[] = [
  ["bras-gauche", c.leftReference], ["bras-droit", c.rightReference],
  ["epaule-gauche", c.leftShoulderReference], ["epaule-droite", c.rightShoulderReference],
];
export type ClanLeaderAppearanceV265 = Pick<HunterAppearance,
  "clanLeaderTentacleMountV265" | "clanLeaderTentacleMountV264" | "producedArsenalSelections" | "officialSelectionsV181">;

/** Old references were wishes. Only a new explicit, unambiguous choice mounts a shoulder. */
export function normalizeClanLeaderTentacleMountV265(raw: unknown, appearance: ClanLeaderAppearanceV265): ClanLeaderShoulderMountV265 | undefined {
  if ((raw !== "shoulder-left" && raw !== "shoulder-right")
    || appearance.producedArsenalSelections?.whip !== c.modelId || appearance.clanLeaderTentacleMountV264 !== undefined) return;
  const expected = raw === "shoulder-left" ? c.leftShoulderReference : c.rightShoulderReference;
  return choices.every(([slot, reference]) => reference === expected
    ? appearance.officialSelectionsV181?.[slot] === reference : appearance.officialSelectionsV181?.[slot] !== reference) ? raw : undefined;
}

export function applyClanLeaderTentacleSelectionV265(appearance: HunterAppearance, referenceId: string, modelId: string): HunterAppearance {
  if (modelId !== c.modelId || !choices.some(([, reference]) => reference === referenceId)) return appearance;
  const next = { ...appearance, officialSelectionsV181: { ...appearance.officialSelectionsV181 } };
  for (const [slot, reference] of choices) if (reference !== referenceId && next.officialSelectionsV181[slot] === reference)
    delete next.officialSelectionsV181[slot];
  delete next.clanLeaderTentacleMountV265;
  if (referenceId === c.leftShoulderReference || referenceId === c.rightShoulderReference) {
    delete next.clanLeaderTentacleMountV264;
    next.clanLeaderTentacleMountV265 = referenceId === c.leftShoulderReference ? "shoulder-left" : "shoulder-right";
    return next;
  }
  return applyClanLeaderTentacleSelectionV264(next, referenceId, modelId);
}

/** A different revision, mirrored source or altered registration needs another review. */
export function clanLeaderShoulderSourceV265(visual: ProducedArsenalAsset | null | undefined): visual is ProducedArsenalAsset {
  return !!visual && visual.id === c.visualId && visual.sha256 === c.sha256
    && visual.src === "/assets/produced-arsenal/clan-leader-tentacle-neca.png"
    && visual.width === 1774 && visual.height === 887 && visual.pivot.x === 82 && visual.pivot.y === 580
    && visual.bytes === 548637 && visual.bounds.x === 52 && visual.bounds.y === 254
    && visual.bounds.width === 1678 && visual.bounds.height === 386 && visual.muzzle === undefined
    && visual.artStatus === "generated-unvalidated" && visual.canonicalFidelity === "not-certified-1-to-1"
    && visual.referenceIds.includes("clan-leader-tentacle-neca-reference") && visual.sourceUrls.includes(c.sourceUrl)
    && visual.registration.anchor === "wrist-gauntlet" && visual.registration.wristSide === undefined
    && visual.registration.shoulderBone === undefined && visual.registration.flipX === undefined
    && visual.registration.rigPivot.x === 205 && visual.registration.rigPivot.y === 220
    && visual.registration.rotationDegrees === 0 && visual.registration.longSideRigPx === 225
    && visual.registration.status === "working-placement";
}

export function clanLeaderShoulderSelectedV265(appearance: ClanLeaderAppearanceV265,
  visual: ProducedArsenalAsset | null | undefined): ClanLeaderShoulderMountV265 | undefined {
  return clanLeaderShoulderSourceV265(visual)
    ? normalizeClanLeaderTentacleMountV265(appearance.clanLeaderTentacleMountV265, appearance) : undefined;
}

/** The durable visual remains the original object. A renderer applies the torso adapter below. */
export function clanLeaderSelectedVisualV265(appearance: ClanLeaderAppearanceV265, visual: ProducedArsenalVisual): ProducedArsenalVisual {
  return clanLeaderShoulderSelectedV265(appearance, visual) ? visual : clanLeaderSelectedVisualV264(appearance, visual);
}

/** Input must already be retargeted to the displayed anatomy. Shoulder joint origins
 * locate the collar; their rotations never drive it. The 75/15/10 blend seats the
 * connector inward and below its shoulder, in front of the upper chest. This is an
 * authored game fit, not a reconstruction of NECA's absent collar geometry. */
export function clanLeaderShoulderMountV265(appearance: ClanLeaderAppearanceV265,
  visual: ProducedArsenalAsset | null | undefined, frame: HunterRigFrame) {
  const mount = clanLeaderShoulderSelectedV265(appearance, visual);
  if (!mount || !visual) return null;
  const ownerBone = mount === "shoulder-left" ? "armFrontUpper" as const : "armBackUpper" as const;
  const opposite = ownerBone === "armFrontUpper" ? "armBackUpper" : "armFrontUpper";
  const own = frame.localMatrices[ownerBone], other = frame.localMatrices[opposite];
  const localSocket = { x: own.e * .75 + other.e * .15, y: own.f * .75 + other.f * .15 };
  const bindSocket = { x: HUNTER_RIG_BIND_POINTS.torso.x + localSocket.x, y: HUNTER_RIG_BIND_POINTS.torso.y + localSocket.y };
  const angle = c.rotationDegrees * Math.PI / 180, cosine = Math.cos(angle), sine = Math.sin(angle), pivot = visual.registration.rigPivot;
  const registration: AffineMatrix = { a: cosine, b: sine, c: -sine, d: cosine,
    e: bindSocket.x - cosine * pivot.x + sine * pivot.y,
    f: bindSocket.y - sine * pivot.x - cosine * pivot.y };
  return { mount, ownerBone, renderBone: "torso" as const, z: 35, registration,
    localSocket, socket: transformPoint(frame.bones.torso, localSocket) };
}
