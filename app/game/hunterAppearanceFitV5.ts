/**
 * A logical piece may have a dedicated drawing for another body, or reuse its
 * unchanged pixels after an explicit fit review. Morphology labels alone never
 * prove either. The strict V3 registry remains authoritative for source art.
 */
import {
  HUNTER_APPEARANCE_VIEWS_V3, resolveHunterPieceViewV3,
  type HunterAnatomicalSideV3, type HunterAppearanceChoicesV3,
  type HunterAppearanceRegistryV3, type HunterAppearanceViewV3,
  type HunterBodyRegistrationV3, type HunterMaterialZoneMaskV3,
  type HunterPieceViewAssetV3, type HunterPieceViewRequestV3,
} from "./hunterAppearanceViewsV3.ts";
import { PIECE_LAYERS_V187 } from "./hunterPartViewsV187.ts";

type Context = Omit<HunterPieceViewRequestV3, "tintRequested">;
type Offset = { readonly x: number; readonly y: number };

/** All geometry/material revisions to which a reuse review actually applies. */
export interface HunterPieceFitSourceV5 extends Context {
  readonly assetId: string;
  readonly version: string;
  readonly src: string;
  readonly sha256: string;
  readonly width: number;
  readonly height: number;
  readonly offset: Offset;
  readonly zoneMask: HunterMaterialZoneMaskV3 | null;
  readonly mirroredFromAssetId: string | null;
}

export interface HunterPieceReuseProofV5 {
  readonly proofId: string;
  readonly version: string;
  /** No rescale, warp, rotation or mirror is admitted by this contract. */
  readonly kind: "unchanged-pixels-fit";
  readonly status: "draft" | "art-reviewed";
  readonly source: HunterPieceFitSourceV5;
  readonly target: Context;
  /** The original pixel rectangle is translated onto this target body canvas. */
  readonly targetOffset: Offset;
  readonly review?: {
    readonly reviewerId: string;
    readonly record: string;
    readonly checks: {
      readonly silhouette: boolean;
      readonly anchors: boolean;
      readonly articulationClearance: boolean;
      readonly occlusion: boolean;
      readonly materialAlignment: boolean;
      readonly nativePixelScale: boolean;
    };
  };
}

export type HunterPieceFitStatusV5 = "ready" | "unreviewed" | "adaptation-required" | "missing" | "incompatible";
export interface HunterPieceFitResolutionV5 {
  readonly request: HunterPieceViewRequestV3;
  readonly status: HunterPieceFitStatusV5;
  readonly reason: string;
  readonly strategy: "dedicated" | "reused" | "none";
  /** Existing asset object: reuse never fabricates a new asset or body binding. */
  readonly asset: HunterPieceViewAssetV3 | null;
  readonly candidate: HunterPieceViewAssetV3 | null;
  readonly tintable: boolean;
  readonly reuseProof: HunterPieceReuseProofV5 | null;
  /** Required by a compositor: a reused asset still carries its SOURCE body. */
  readonly placement: {
    readonly body: HunterBodyRegistrationV3;
    readonly morphId: string;
    readonly offset: Offset;
    readonly transform: "translation-only";
  } | null;
}

/** No certificates or new art-ready registrations are installed by this module. */
export const HUNTER_PIECE_FIT_REASON_LABELS_V5: Readonly<Record<string, string>> = Object.freeze({
  "exact-reviewed-registration": "Dessin dédié à ce corps, revu et compatible.",
  "art-review-required": "Le dessin adapté existe et attend sa revue artistique.",
  "piece-not-registered": "La pièce logique n’a pas encore de calques enregistrés.",
  "view-pose-state-frame-not-produced": "Ce cadrage, cette pose ou cet état reste à produire.",
  "body-registration-required": "Le corps de référence doit être enregistré avant de vérifier le raccord.",
  "adaptation-or-reviewed-reuse-required": "Il faut un dessin adapté à ce corps ou une preuve de réemploi validée.",
  "invalid-fit-request": "La demande ne décrit pas un corps et un cadrage valides.",
  "reviewed-unchanged-pixels-reuse": "Le dessin existant est réutilisable sans déformation, sur preuve validée.",
  "reuse-proof-not-reviewed": "Le réemploi proposé attend sa revue artistique.",
  "reuse-review-evidence-missing": "Les contrôles et la trace de revue du raccord sont incomplets.",
  "reuse-source-not-found": "La source indiquée par la preuve n’est plus disponible.",
  "reuse-source-revision-mismatch": "La source ou son corps a changé depuis la revue du raccord.",
  "reuse-material-mask-revision-mismatch": "Le masque de matière a changé depuis la revue du raccord.",
  "reuse-cross-context-forbidden": "Le réemploi ne peut pas changer la pièce, le cadrage, la pose, l’état, le côté ou la couche.",
  "reuse-target-morph-not-declared": "La morphologie cible n’est pas déclarée pour cette pièce.",
  "reuse-placement-invalid": "Le placement n’est pas entier ou dépasse la toile du corps cible.",
  "reuse-proof-invalid": "La preuve de réemploi est invalide.",
  "duplicate-reuse-proof-id": "Plusieurs preuves portent le même identifiant.",
  "ambiguous-reviewed-reuse": "Plusieurs réemplois validés correspondent à cette demande.",
  "ambiguous-reuse-candidate": "Plusieurs candidats de réemploi demandent une sélection explicite.",
});

const SIDES: readonly HunterAnatomicalSideV3[] = ["left", "right", "center", "bilateral", "unspecified"];
const hash = (value: string) => typeof value === "string" && /^[a-f\d]{64}$/i.test(value);
const text = (value: string) => typeof value === "string" && value.trim().length > 0;
const sameBody = (a: HunterBodyRegistrationV3, b: HunterBodyRegistrationV3) =>
  a.assetId === b.assetId && a.version === b.version && a.sha256 === b.sha256 && a.width === b.width && a.height === b.height;
const validBody = (body: HunterBodyRegistrationV3) => !!body && text(body.assetId) && text(body.version) && hash(body.sha256) &&
  Number.isInteger(body.width) && body.width > 0 && Number.isInteger(body.height) && body.height > 0;
const sameContext = (a: Context, b: Context) => a.pieceId === b.pieceId && a.slot === b.slot && a.view === b.view &&
  a.pose === b.pose && a.state === b.state && a.frame === b.frame && a.layer === b.layer && a.anatomicalSide === b.anatomicalSide;
const sameTarget = (a: Context, b: Context) => sameContext(a, b) && a.morphId === b.morphId && sameBody(a.body, b.body);
const validContext = (request: Context) => !!request && text(request.pieceId) && text(request.slot) && text(request.morphId) &&
  text(request.pose) && text(request.state) && Number.isInteger(request.frame) && request.frame >= 0 &&
  HUNTER_APPEARANCE_VIEWS_V3.includes(request.view) && SIDES.includes(request.anatomicalSide) &&
  PIECE_LAYERS_V187.includes(request.layer) && validBody(request.body);
const validPlacement = (offset: Offset, asset: HunterPieceViewAssetV3, body: HunterBodyRegistrationV3) => !!offset &&
  Number.isInteger(offset.x) && Number.isInteger(offset.y) && offset.x >= 0 && offset.y >= 0 &&
  offset.x + asset.width <= body.width && offset.y + asset.height <= body.height;
const sameMask = (a: HunterMaterialZoneMaskV3 | null | undefined, b: HunterMaterialZoneMaskV3 | null | undefined) =>
  a == null || b == null ? a === b : a.src === b.src && a.width === b.width && a.height === b.height && a.sha256 === b.sha256 &&
    a.schema === b.schema && a.targetAssetSha256 === b.targetAssetSha256 && a.targetAssetVersion === b.targetAssetVersion &&
    a.review === b.review && a.channels?.red === b.channels?.red && a.channels?.green === b.channels?.green &&
    a.channels?.blue === b.channels?.blue && a.channels?.black === b.channels?.black;

/** Capture from the actual source record when authoring a review; not a review itself. */
export function captureHunterPieceFitSourceV5(asset: HunterPieceViewAssetV3): HunterPieceFitSourceV5 {
  const { pieceId, slot, view, pose, state, frame, morphId, anatomicalSide, body, layer,
    assetId, version, src, sha256, width, height, offset } = asset;
  return structuredClone({ pieceId, slot, view, pose, state, frame, morphId, anatomicalSide, body, layer,
    assetId, version, src, sha256, width, height, offset, zoneMask: asset.zoneMask ?? null,
    mirroredFromAssetId: asset.mirroredFromAssetId ?? null });
}

function proofIssue(registry: HunterAppearanceRegistryV3, proof: HunterPieceReuseProofV5): string | null {
  if (!text(proof.proofId) || !text(proof.version) || proof.kind !== "unchanged-pixels-fit" ||
    !["draft", "art-reviewed"].includes(proof.status) || !validContext(proof.source) || !validContext(proof.target)) return "reuse-proof-invalid";
  const sources = registry.assets.filter(asset => asset.assetId === proof.source.assetId);
  if (sources.length !== 1) return "reuse-source-not-found";
  const source = sources[0], stamp = proof.source;
  if (!validContext(source) || !validPlacement(source.offset, source, source.body) || !sameTarget(source, stamp) ||
    source.version !== stamp.version || source.src !== stamp.src || source.sha256 !== stamp.sha256 ||
    source.width !== stamp.width || source.height !== stamp.height || source.offset?.x !== stamp.offset?.x || source.offset?.y !== stamp.offset?.y ||
    (source.mirroredFromAssetId ?? null) !== stamp.mirroredFromAssetId) return "reuse-source-revision-mismatch";
  if (!sameMask(source.zoneMask ?? null, stamp.zoneMask)) return "reuse-material-mask-revision-mismatch";
  if (!sameContext(source, proof.target)) return "reuse-cross-context-forbidden";
  const pieces = registry.pieces.filter(piece => piece.pieceId === proof.target.pieceId);
  if (pieces.length !== 1 || !pieces[0].compatibleMorphs?.includes(proof.target.morphId)) return "reuse-target-morph-not-declared";
  if (!validPlacement(proof.targetOffset, source, proof.target.body)) return "reuse-placement-invalid";
  if (proof.status === "art-reviewed") {
    const review = proof.review;
    if (!review || !text(review.reviewerId) || !text(review.record) || !review.checks ||
      ![review.checks.silhouette, review.checks.anchors, review.checks.articulationClearance,
        review.checks.occlusion, review.checks.materialAlignment, review.checks.nativePixelScale].every(value => value === true)) {
      return "reuse-review-evidence-missing";
    }
  }
  return null;
}

export interface HunterPieceReuseIssueV5 { readonly proofId: string; readonly code: string }
export function validateHunterPieceReuseProofsV5(
  registry: HunterAppearanceRegistryV3, proofs: readonly HunterPieceReuseProofV5[],
): HunterPieceReuseIssueV5[] {
  const issues: HunterPieceReuseIssueV5[] = [], ids = new Set<string>();
  for (const proof of proofs) {
    if (ids.has(proof.proofId)) issues.push({ proofId: proof.proofId, code: "duplicate-reuse-proof-id" });
    ids.add(proof.proofId);
    const code = proofIssue(registry, proof);
    if (code) issues.push({ proofId: proof.proofId, code });
  }
  return issues;
}

/** Dedicated art first; otherwise exactly reviewed reuse or an explicit production gap. */
export function resolveHunterPieceFitV5({ registry, request, reuseProofs = [] }: {
  readonly registry: HunterAppearanceRegistryV3;
  readonly request: HunterPieceViewRequestV3;
  readonly reuseProofs?: readonly HunterPieceReuseProofV5[];
}): HunterPieceFitResolutionV5 {
  const fail = (status: HunterPieceFitStatusV5, reason: string, candidate: HunterPieceViewAssetV3 | null = null,
    proof: HunterPieceReuseProofV5 | null = null, strategy: HunterPieceFitResolutionV5["strategy"] = "none"): HunterPieceFitResolutionV5 =>
    ({ request, status, reason, strategy, asset: null, candidate, tintable: false, reuseProof: proof, placement: null });
  if (!validContext(request) || (request.tintRequested !== undefined && typeof request.tintRequested !== "boolean")) return fail("incompatible", "invalid-fit-request");
  const exact = resolveHunterPieceViewV3(registry, request);
  if (exact.status === "ready" && exact.asset) return {
    ...exact, strategy: "dedicated", reuseProof: null,
    placement: { body: request.body, morphId: request.morphId, offset: exact.asset.offset, transform: "translation-only" },
  };
  if (exact.candidate || !["morph-not-declared", "body-morph-or-anatomical-side-mismatch", "view-pose-state-frame-not-produced"].includes(exact.reason)) {
    return fail(exact.status, exact.reason, exact.candidate, null, exact.candidate ? "dedicated" : "none");
  }

  const matching = reuseProofs.filter(proof => validContext(proof.target) && sameTarget(proof.target, request));
  const issues = validateHunterPieceReuseProofsV5(registry, reuseProofs);
  const attempts = matching.map(proof => {
    const issue = issues.find(item => item.proofId === proof.proofId);
    const source = registry.assets.find(asset => asset.assetId === proof.source?.assetId) ?? null;
    if (issue) return fail("incompatible", issue.code, source, proof);
    if (!source) return fail("incompatible", "reuse-source-not-found", null, proof);
    const original = resolveHunterPieceViewV3(registry, { ...source, tintRequested: request.tintRequested });
    if (original.status !== "ready") return fail(original.status, original.reason, source, proof);
    if (proof.status !== "art-reviewed") return fail("unreviewed", "reuse-proof-not-reviewed", source, proof);
    return {
      request, status: "ready", reason: "reviewed-unchanged-pixels-reuse", strategy: "reused", asset: source,
      candidate: source, tintable: original.tintable, reuseProof: proof,
      placement: { body: request.body, morphId: request.morphId, offset: proof.targetOffset, transform: "translation-only" },
    } satisfies HunterPieceFitResolutionV5;
  });
  const ready = attempts.filter(attempt => attempt.status === "ready");
  if (ready.length > 1) return fail("incompatible", "ambiguous-reviewed-reuse");
  if (ready.length === 1) return ready[0];
  const unreviewed = attempts.filter(attempt => attempt.status === "unreviewed");
  if (unreviewed.length > 1) return fail("incompatible", "ambiguous-reuse-candidate");
  if (unreviewed.length === 1) return unreviewed[0];
  if (attempts.length) return attempts[0];
  if (exact.reason === "view-pose-state-frame-not-produced") return fail("missing", exact.reason);
  return fail("adaptation-required", "adaptation-or-reviewed-reuse-required");
}

export interface HunterAppearanceFitViewPlanV5 {
  readonly choices: HunterAppearanceChoicesV3;
  readonly view: HunterAppearanceViewV3;
  readonly pieces: readonly HunterPieceFitResolutionV5[];
}
/** Changing a fit or camera never writes another copy of model, skin or pigment choices. */
export function resolveHunterAppearanceFitViewV5({ choices, view, pieces, registry, reuseProofs = [] }: {
  readonly choices: HunterAppearanceChoicesV3;
  readonly view: HunterAppearanceViewV3;
  readonly pieces: readonly Omit<HunterPieceViewRequestV3, "view">[];
  readonly registry: HunterAppearanceRegistryV3;
  readonly reuseProofs?: readonly HunterPieceReuseProofV5[];
}): HunterAppearanceFitViewPlanV5 {
  return { choices, view, pieces: pieces.map(piece => resolveHunterPieceFitV5({ registry, request: { ...piece, view }, reuseProofs })) };
}
